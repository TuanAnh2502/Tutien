import * as THREE from 'three'
import { config } from '../config.js'
import { Input } from '../input/Input.js'
import { createWorld } from '../world/World.js'
import { followPlayer } from '../world/Lighting.js'
import { getTerrainHeight } from '../world/Ground.js'
import { Character } from '../character/Character.js'
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.js'
import { Inventory, ITEM_DEFS } from '../player/Inventory.js'
import { Cultivation } from '../player/Cultivation.js'
import { CraftingSystem } from '../player/Crafting.js'
import { SwordProjectileManager } from '../world/SwordProjectiles.js'
import { HUD } from '../ui/HUD.js'
import { OUTFIT_DEFS } from '../player/Outfits.js'

const SAVE_KEY = 'tien_hiep_3d_save_v1'

export class Game {
  constructor(container) {
    this.container = container
    const world = createWorld()
    this.scene = world.scene
    this.sun = world.sun
    this.fog = world.fog
    this.baseFogColor = world.baseFogColor
    this.resources = world.resources
    this.animals = world.animals
    this.veins = world.veins
    this.boss = world.boss
    this.water = world.water

    this.projectiles = new SwordProjectileManager(this.scene)
    this.attackCooldown = 0
    this.elapsed = 0
    this.dayCycle = 0.25 // Bắt đầu vào ban ngày

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1200)
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.appendChild(this.renderer.domElement)

    this.character = new Character()
    this.scene.add(this.character.group)
    this.rig = new ThirdPersonCamera(this.camera)
    this.input = new Input(this.renderer.domElement)
    this.inventory = new Inventory()
    this.cultivation = new Cultivation()
    this.crafting = new CraftingSystem(this.inventory)

    this.hud = new HUD(this.inventory, this.crafting, {
      onUseItem: (itemId) => this._handleUseItem(itemId),
      onEquipWeapon: (itemId) => this._handleEquipWeapon(itemId),
      onEquipOutfit: (outfitId) => this._handleEquipOutfit(outfitId),
      onCraft: (recipeId) => this._handleCraft(recipeId),
      onBreakthrough: () => this._handleBreakthrough(),
      onSave: () => this.saveProgress(true),
      onResetSave: () => this.resetProgress(),
    })

    this.cultivation.onChange((snap) => this.hud.updateCultivation(snap))
    this.loadProgress()

    this.clock = new THREE.Clock()
    this._onResize = () => this.resize()
    window.addEventListener('resize', this._onResize)
    this.resize()
    this.rig.applyMouse({ x: 0, y: 0 })
    this.rig.update(this.character.group.position)
    this.landmarks = world.landmarks
  }

  saveProgress(showNotify = false) {
    try {
      const pos = this.character.group.position
      const payload = {
        realmIndex: this.cultivation.realmIndex,
        exp: this.cultivation.exp,
        hp: this.cultivation.hp,
        qi: this.cultivation.qi,
        stamina: this.cultivation.stamina,
        items: this.inventory.items,
        equippedWeaponId: this.inventory.equippedWeaponId,
        equippedOutfitId: this.inventory.equippedOutfitId,
        position: { x: pos.x, z: pos.z },
        dayCycle: this.dayCycle,
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload))
      if (showNotify) this.hud.showToast('Đã lưu tiến trình tu luyện!')
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      if (!raw) return
      const data = JSON.parse(raw)

      if (typeof data.realmIndex === 'number') {
        this.cultivation.realmIndex = Math.max(0, Math.min(5, data.realmIndex))
      }
      if (typeof data.exp === 'number') this.cultivation.exp = data.exp
      if (typeof data.hp === 'number') this.cultivation.hp = data.hp
      if (typeof data.qi === 'number') this.cultivation.qi = data.qi
      if (typeof data.stamina === 'number') this.cultivation.stamina = data.stamina

      if (data.items && typeof data.items === 'object') {
        for (const key of Object.keys(this.inventory.items)) {
          if (typeof data.items[key] === 'number') {
            this.inventory.items[key] = data.items[key]
          }
        }
        this.inventory._notify()
      }

      if (data.equippedOutfitId) {
        const validOutfit =
          data.equippedOutfitId !== 'xich_diem' || this.inventory.has('xich_diem_bao', 1)
            ? data.equippedOutfitId
            : 'thanh_sam'
        this.inventory.setOutfit(validOutfit)
        this.character.applyOutfit(validOutfit)
      }

      if (data.equippedWeaponId && this.inventory.has(data.equippedWeaponId, 1)) {
        this.inventory.equippedWeaponId = data.equippedWeaponId
        this.inventory._notify()
        this.character.setEquippedSword(this.inventory.getEquippedWeapon())
      }

      if (data.position && typeof data.position.x === 'number' && typeof data.position.z === 'number') {
        const y = getTerrainHeight(data.position.x, data.position.z)
        this.character.group.position.set(data.position.x, y, data.position.z)
      }

      if (typeof data.dayCycle === 'number') {
        this.dayCycle = data.dayCycle
      }

      this.cultivation._notify()
    } catch {
      // Dữ liệu lỗi thì bỏ qua
    }
  }

  resetProgress() {
    localStorage.removeItem(SAVE_KEY)
    window.location.reload()
  }

  _updateDayNight(dt) {
    // 1 chu kỳ đầy đủ mất ~160 giây
    this.dayCycle = (this.dayCycle + dt / 160) % 1
    const sunFactor = Math.sin(this.dayCycle * Math.PI * 2) // -1 (nửa đêm) -> +1 (giữa trưa)
    const daylight = THREE.MathUtils.clamp(sunFactor * 0.5 + 0.5, 0, 1)

    this.sun.intensity = 0.65 + daylight * 2.15
    const nightColor = new THREE.Color(0x1f2d46)
    const blendedFog = nightColor.clone().lerp(this.baseFogColor, daylight)
    this.scene.background.copy(blendedFog)
    this.fog.color.copy(blendedFog)

    const isNight = daylight < 0.32
    return { isNight, label: isNight ? 'Đêm Tĩnh Lặng' : daylight < 0.55 ? 'Bình Minh / Hoàng Hôn' : 'Ban Ngày' }
  }

  _handleUseItem(itemId) {
    if (!this.inventory.has(itemId, 1)) return

    if (itemId === 'thit_linh_thu') {
      this.inventory.remove(itemId, 1)
      this.cultivation.healHp(25)
      this.hud.showToast('Ăn Thịt Linh Thú (+25 Sinh Mệnh)')
    } else if (itemId === 'yeu_dan') {
      this.inventory.remove(itemId, 1)
      this.cultivation.addExp(45)
      this.hud.showToast('Hấp thụ Yêu Đan Sơ Cấp (+45 Tu Vi)')
    } else if (itemId === 'tu_khi_dan') {
      this.inventory.remove(itemId, 1)
      this.cultivation.addExp(55)
      this.cultivation.qi = Math.min(this.cultivation.maxQi, this.cultivation.qi + 20)
      this.cultivation._notify()
      this.hud.showToast('Dùng Tụ Khí Đan (+55 Tu Vi, +20 Linh Lực)')
    } else if (itemId === 'hoi_xuan_dan') {
      this.inventory.remove(itemId, 1)
      this.cultivation.healHp(60)
      this.hud.showToast('Dùng Hồi Xuân Đan (+60 Sinh Mệnh)')
    }
  }

  _handleEquipWeapon(itemId) {
    if (!this.inventory.equipWeapon(itemId)) return
    const equipped = this.inventory.getEquippedWeapon()
    this.character.setEquippedSword(equipped)
    if (equipped) {
      this.hud.showToast(`Đã trang bị ${equipped.name}`)
    } else {
      this.hud.showToast('Đã thu hồi Phi Kiếm')
    }
  }

  _handleCraft(recipeId) {
    const res = this.crafting.craft(recipeId)
    this.hud.showToast(res.message)
  }

  _handleBreakthrough() {
    const res = this.cultivation.tryBreakthrough()
    if (res.ok) {
      this.character.triggerBreakthroughEffect()
      this.saveProgress(false)
      this.hud.showToast(`Đột phá thành công! Tiến vào ${res.realmName}!`)
    } else {
      this.hud.showToast(res.reason)
    }
  }

  _onAnimalHit(animal, dmg, originPos) {
    const hit = this.animals.damageAnimal(animal, dmg, originPos)
    if (!hit) return
    if (hit.killed) {
      const gainedText = []
      for (const drop of hit.drops) {
        this.inventory.add(drop.itemId, drop.quantity)
        const name = ITEM_DEFS[drop.itemId]?.name || drop.itemId
        gainedText.push(`+${drop.quantity} ${name}`)
      }
      this.cultivation.addExp(12)
      this.hud.showToast(`Hạ gục ${hit.label}! ${gainedText.join(', ')} (+12 Tu Vi)`)
    } else {
      this.hud.showToast(`Trúng ${hit.label} (-${dmg} HP)`)
    }
  }

  _onBossHit(dmg) {
    const res = this.boss.damageBoss(dmg)
    if (!res) return
    if (res.killed) {
      const gainedText = []
      for (const drop of res.drops) {
        this.inventory.add(drop.itemId, drop.quantity)
        const name = ITEM_DEFS[drop.itemId]?.name || drop.itemId
        gainedText.push(`+${drop.quantity} ${name}`)
      }
      this.cultivation.addExp(res.expReward)
      this.saveProgress(false)
      this.hud.showToast(`Trảm sát Hỏa Kỳ Yêu Vương! ${gainedText.join(', ')} (+${res.expReward} Tu Vi)`)
    } else {
      this.hud.showToast(`Trúng Hỏa Kỳ Yêu Vương (-${dmg} HP)`)
    }
  }

  resize() {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight
    this.camera.aspect = width / Math.max(height, 1)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  start() {
    const frame = () => {
      this._frame = requestAnimationFrame(frame)
      const dt = Math.min(this.clock.getDelta(), 0.05)
      this.elapsed += dt

      if (this.attackCooldown > 0) {
        this.attackCooldown -= dt
      }

      if (this.water) {
        this.water.position.y = config.world.waterLevel + Math.sin(this.elapsed * 2.2) * 0.04
      }

      const dayInfo = this._updateDayNight(dt)
      this.veins.update(dt, this.elapsed)

      if (this.input.consumeBagToggle()) {
        this.hud.toggleBag()
      }
      if (this.input.consumeCraftToggle()) {
        this.hud.toggleCraft()
      }
      if (this.input.consumeBreakthrough()) {
        this._handleBreakthrough()
      }

      const playerPos = this.character.group.position
      const activeVein = this.veins.getActiveVeinAt(playerPos)
      const spiritBonus = (activeVein ? 1.65 : 1.0) * (dayInfo.isNight ? 1.25 : 1.0)
      this.hud.setEnvironmentInfo(
        `${dayInfo.label} • ${activeVein ? `${activeVein.name} (x${spiritBonus.toFixed(1)} tu luyện)` : 'Linh khí thường'}`,
      )

      const moveVec = this.input.move
      const isMoving = Math.abs(moveVec.strafe) > 0 || Math.abs(moveVec.forward) > 0
      this.cultivation.update(dt * spiritBonus, this.input.meditateHeld, isMoving)

      this.rig.applyMouse(this.input.consumeMouse())
      this.character.update(dt, this.input, this.rig, this.cultivation.isMeditating)

      this.resources.update(dt)
      this.animals.update(dt, playerPos, (dmg, attackerName) => {
        const dead = this.cultivation.takeDamage(dmg)
        this.hud.showToast(`${attackerName} tấn công (-${dmg} HP)`)
        if (dead) {
          this.cultivation.reviveFull()
          this.hud.showToast('Tâm mạch trấn tĩnh, hồi phục toàn bộ trạng thái!')
        }
      })

      const bossInfo = this.boss.update(dt, playerPos, (dmg, bossName) => {
        const dead = this.cultivation.takeDamage(dmg)
        this.hud.showToast(`${bossName} chấn động (-${dmg} HP)`)
        if (dead) {
          this.cultivation.reviveFull()
          this.hud.showToast('Tâm mạch trấn tĩnh, hồi phục toàn bộ trạng thái!')
        }
      })
      this.hud.setBossStatus(bossInfo)

      this.projectiles.update(
        dt,
        this.animals,
        this.boss,
        (animal, dmg, hitPos) => this._onAnimalHit(animal, dmg, hitPos),
        (dmg) => this._onBossHit(dmg),
      )

      const nearestNode = this.resources.findNearest(playerPos)
      const preyTarget = this.animals.findTargetInFront(
        playerPos,
        this.character.facing,
        config.player.attackRange,
      )
      const canHitBossMelee = this.boss.findTargetInFront(
        playerPos,
        this.character.facing,
        config.player.attackRange,
      )

      if (this.cultivation.canBreakthrough) {
        this.hud.setInteractPrompt('<span class="th-key">B</span> Tu Vi viên mãn — Đột Phá Cảnh Giới!')
      } else if (nearestNode) {
        this.hud.setInteractPrompt(`<span class="th-key">E</span> Thu thập ${nearestNode.type.label}`)
      } else if (preyTarget) {
        this.hud.setInteractPrompt(
          `<span class="th-key">F</span> Tấn công ${preyTarget.type.label} (HP: ${preyTarget.hp}/${preyTarget.type.hp})`,
        )
      } else if (canHitBossMelee) {
        this.hud.setInteractPrompt(
          `<span class="th-key">F</span> Tấn công Hỏa Kỳ Yêu Vương (HP: ${this.boss.hp}/${this.boss.maxHp})`,
        )
      } else {
        this.hud.setInteractPrompt(null)
      }

      if (this.input.consumeInteract() && nearestNode) {
        const result = this.resources.harvest(nearestNode)
        if (result) {
          this.inventory.add(result.itemId, result.quantity)
          const itemName = ITEM_DEFS[result.itemId]?.name || result.itemId
          this.hud.showToast(`+ ${result.quantity} ${itemName}`)
        }
      }

      if (this.input.consumeAttack()) {
        if (this.attackCooldown <= 0) {
          this.attackCooldown = config.player.attackCooldown
          this.character.triggerSlashEffect()

          const equipped = this.inventory.getEquippedWeapon()
          const baseDmg = this.cultivation.attackPower + (equipped ? equipped.bonusDmg : 0)

          if (equipped && this.cultivation.qi >= equipped.qiCost) {
            this.cultivation.qi -= equipped.qiCost
            this.cultivation._notify()
            this.projectiles.spawn(
              playerPos,
              this.character.facing,
              baseDmg,
              equipped.swordColor || 0x4dd0e1,
            )
          } else if (preyTarget) {
            this._onAnimalHit(preyTarget, baseDmg, playerPos)
          } else if (canHitBossMelee) {
            this._onBossHit(baseDmg)
          }
        }
      }

      followPlayer(this.sun, playerPos)
      this.rig.update(playerPos)
      this.renderer.render(this.scene, this.camera)
      this.landmarks.update(dt, this.elapsed)
    }
    frame()
  }

  _handleEquipOutfit(outfitId) {
    if (!this.inventory.has('xich_diem_bao', 1) && outfitId !== 'thanh_sam') return
    this.inventory.setOutfit(outfitId)
    this.character.applyOutfit(outfitId)
    const name = OUTFIT_DEFS[outfitId]?.name || outfitId
    this.hud.showToast(`Đã thay sang ${name}`)
    this.saveProgress(false)
  }
}