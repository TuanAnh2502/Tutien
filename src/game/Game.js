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
import { StarterQuestSystem } from '../player/StarterQuests.js'
import { CraftingSystem } from '../player/Crafting.js'
import { SwordProjectileManager } from '../world/SwordProjectiles.js'
import { HUD } from '../ui/HUD.js'
import { OUTFIT_DEFS } from '../player/Outfits.js'
import { Minimap } from '../ui/Minimap.js'

const SAVE_KEY = 'tien_hiep_3d_save_v1'

export class Game {
  constructor(container) {
    this.minimap = new Minimap(120)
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

    this.starterQuests = new StarterQuestSystem(() => {
      this.cultivation.unlockQiManual()
      this.hud.showToast(
        'Hoàn thành 5 nhiệm vụ nhập môn! Nhận Bí Kíp Luyện Khí — bắt đầu tu luyện!',
      )
      this.saveProgress(false)
    })

    this.hud = new HUD(this.inventory, this.crafting, {
      onUseItem: (itemId) => this._handleUseItem(itemId),
      onEquipWeapon: (itemId) => this._handleEquipWeapon(itemId),
      onEquipOutfit: (outfitId) => this._handleEquipOutfit(outfitId),
      onCraft: (recipeId) => this._handleCraft(recipeId),
      onBreakthrough: () => this._handleBreakthrough(),
      onAllocateStat: (statType) => this._handleAllocateStat(statType),
      onHealInjury: () => this._handleHealInjury(),
      onSave: () => this.saveProgress(true),
      onResetSave: () => this.resetProgress(),
    })

    this.cultivation.onChange((snap) => this.hud.updateCultivation(snap))
    if (typeof this.hud.updateStarterQuests === 'function') {
      this.starterQuests.onChange((qSnap) => this.hud.updateStarterQuests(qSnap))
    }

    this.loadProgress()
    this.starterQuests.advance('q1_greet_village', 1)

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
        level: this.cultivation.level,
        exp: this.cultivation.exp,
        hasQiManual: this.cultivation.hasQiManual,
        injured: this.cultivation.injured,
        physique: this.cultivation.physique,
        spirit: this.cultivation.spirit,
        statPoints: this.cultivation.statPoints,
        hp: this.cultivation.hp,
        qi: this.cultivation.qi,
        stamina: this.cultivation.stamina,
        questProgress: this.starterQuests.progress,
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
      this.character.setFlying(false)

      if (typeof data.level === 'number') {
        this.cultivation.level = Math.max(0, data.level)
      }
      if (typeof data.exp === 'number') this.cultivation.exp = Math.max(0, data.exp)
      if (typeof data.hasQiManual === 'boolean') {
        this.cultivation.hasQiManual = data.hasQiManual
      }
      if (typeof data.injured === 'boolean') {
        this.cultivation.injured = data.injured
      }
      if (typeof data.physique === 'number') {
        this.cultivation.physique = Math.max(0, data.physique)
      }
      if (typeof data.spirit === 'number') {
        this.cultivation.spirit = Math.max(0, data.spirit)
      }
      if (typeof data.statPoints === 'number') {
        this.cultivation.statPoints = Math.max(0, data.statPoints)
      }
      if (typeof data.hp === 'number') {
        this.cultivation.hp = Math.min(this.cultivation.maxHp, Math.max(0, data.hp))
      }
      if (typeof data.qi === 'number') {
        this.cultivation.qi = Math.min(this.cultivation.maxQi, Math.max(0, data.qi))
      }
      if (typeof data.stamina === 'number') {
        this.cultivation.stamina = Math.min(this.cultivation.maxStamina, Math.max(0, data.stamina))
      }

      if (data.questProgress && typeof data.questProgress === 'object') {
        for (const key of Object.keys(this.starterQuests.progress)) {
          if (typeof data.questProgress[key] === 'number') {
            this.starterQuests.progress[key] = data.questProgress[key]
          }
        }
        this.starterQuests.completedAll = this.starterQuests.completedCount >= 5
        if (this.starterQuests.completedAll) {
          this.cultivation.hasQiManual = true
        }
        this.starterQuests._notify()
      }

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
    return {
      isNight,
      label: isNight ? 'Đêm Tĩnh Lặng' : daylight < 0.55 ? 'Bình Minh / Hoàng Hôn' : 'Ban Ngày',
    }
  }

  _handleUseItem(itemId) {
    if (!this.inventory.has(itemId, 1)) return

    if (itemId === 'thit_linh_thu') {
      this.inventory.remove(itemId, 1)
      this.cultivation.healHp(25)
      this.hud.showToast('Ăn Thịt Linh Thú (+25 Sinh Mệnh)')
    } else if (itemId === 'yeu_dan') {
      this.inventory.remove(itemId, 1)
      const res = this.cultivation.addExp(45)
      if (res.blockedByManual) {
        this.hud.showToast('Chưa có Bí Kíp Luyện Khí — chưa thể hấp thụ Tu Vi!')
      } else {
        this.hud.showToast('Hấp thụ Yêu Đan Sơ Cấp (+45 Tu Vi)')
      }
    } else if (itemId === 'tu_khi_dan') {
      this.inventory.remove(itemId, 1)
      const res = this.cultivation.addExp(55)
      this.cultivation.qi = Math.min(this.cultivation.maxQi, this.cultivation.qi + 20)
      this.cultivation._notify()
      if (res.blockedByManual) {
        this.hud.showToast('Dùng Tụ Khí Đan (+20 Linh Lực; cần Bí Kíp Luyện Khí để tăng Tu Vi)')
      } else {
        this.hud.showToast('Dùng Tụ Khí Đan (+55 Tu Vi, +20 Linh Lực)')
      }
    } else if (itemId === 'hoi_xuan_dan') {
      this.inventory.remove(itemId, 1)
      this.cultivation.healHp(60)
      this.hud.showToast('Dùng Hồi Xuân Đan (+60 Sinh Mệnh)')
    }else if (itemId === 'hoi_xuan_dan_cao') {
      this.inventory.remove(itemId, 1)
      this.cultivation.healHp(140)
      this.hud.showToast('Dùng Cửu Chuyển Hồi Xuân Đan (+140 Sinh Mệnh)')
    }
  }

  _handleEquipWeapon(itemId) {
    if (!this.inventory.equipWeapon(itemId)) return
    const equipped = this.inventory.getEquippedWeapon()
    this.character.setEquippedSword(equipped)
    if (equipped) {
      this.hud.showToast(`Đã trang bị ${equipped.name}`)
    } else {
      this._setFlying(false)
      this.hud.showToast('Đã thu hồi Phi Kiếm')
    }
  }

  _setFlying(active, reason = null) {
    if (active) {
      const equipped = this.inventory.getEquippedWeapon()
      if (!equipped) {
        this.hud.showToast('Cần trang bị Phi Kiếm trong Túi đồ để ngự kiếm phi hành!')
        return false
      }
      if (this.cultivation.qi < 8) {
        this.hud.showToast('Linh Lực không đủ để khởi động Ngự Kiếm Phi Hành!')
        return false
      }
      this.character.setFlying(true, equipped.swordColor || 0x4dd0e1)
      this.hud.showToast(
        reason || 'Khởi động Ngự Kiếm Phi Hành (WASD + chuột để bay, G để hạ cánh)',
      )
      return true
    } else {
      if (this.character.isFlying) {
        this.character.setFlying(false)
        if (reason) this.hud.showToast(reason)
      }
      return false
    }
  }

  _handleCraft(recipeId) {
    const res = this.crafting.craft(recipeId)
    this.hud.showToast(res.message)
  }

  _handleAllocateStat(statType) {
    if (this.cultivation.allocateStat(statType)) {
      const label = statType === 'physique' ? 'Thể Chất (+10 HP tối đa)' : 'Tinh Thần (+10 Linh Lực tối đa)'
      this.hud.showToast(`Đã cộng +1 ${label}`)
      this.saveProgress(false)
    }
  }

  _handleHealInjury() {
    const res = this.cultivation.healInjury(this.inventory)
    this.hud.showToast(res.reason)
    if (res.ok) this.saveProgress(false)
  }

  _handleBreakthrough() {
    const res = this.cultivation.tryMajorBreakthrough(this.inventory)
    if (res.ok) {
      this.character.triggerBreakthroughEffect()
      this.saveProgress(false)
      this.hud.showToast(
        `Đột phá thành công lên ${res.realmName}! Nhận +${res.bonusStatPoints} điểm tự do.`,
      )
    } else {
      this.hud.showToast(res.reason)
    }
  }

  _onAnimalHit(animal, dmg, originPos) {
    const hit = this.animals.damageAnimal(animal, dmg, originPos)
    if (!hit) return
    if (hit.killed) {
      this.starterQuests.advance('q5_hunt_beast', 1)
      const gainedText = []
      for (const drop of hit.drops) {
        this.inventory.add(drop.itemId, drop.quantity)
        const name = ITEM_DEFS[drop.itemId]?.name || drop.itemId
        gainedText.push(`+${drop.quantity} ${name}`)
      }
      if (this.cultivation.hasQiManual) {
        this.cultivation.addExp(12)
        this.hud.showToast(`Hạ gục ${hit.label}! ${gainedText.join(', ')} (+12 Tu Vi)`)
      } else {
        this.hud.showToast(`Hạ gục ${hit.label}! ${gainedText.join(', ')} (Chưa có Bí Kíp Luyện Khí)`)
      }
    } else {
      this.hud.showToast(`Trúng ${hit.label} (-${dmg} HP)`)
    }
  }

  _onBossHit(dmg) {
    const res = this.boss.damageBoss(dmg)
    if (!res) return
    if (res.killed) {
      this.starterQuests.advance('q5_hunt_beast', 1)
      const gainedText = []
      for (const drop of res.drops) {
        this.inventory.add(drop.itemId, drop.quantity)
        const name = ITEM_DEFS[drop.itemId]?.name || drop.itemId
        gainedText.push(`+${drop.quantity} ${name}`)
      }
      if (this.cultivation.hasQiManual) {
        this.cultivation.addExp(res.expReward)
        this.hud.showToast(
          `Trảm sát Hỏa Kỳ Yêu Vương! ${gainedText.join(', ')} (+${res.expReward} Tu Vi)`,
        )
      } else {
        this.hud.showToast(
          `Trảm sát Hỏa Kỳ Yêu Vương! ${gainedText.join(', ')} (Chưa có Bí Kíp Luyện Khí)`,
        )
      }
      this.saveProgress(false)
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
      if (this.input.consumeDash()) {
        if (this.cultivation.isMeditating) {
          this.cultivation.setMeditating(false)
        }

        const dashCost = 18
        if (this.cultivation.stamina >= dashCost) {
          this.cultivation.stamina = Math.max(0, this.cultivation.stamina - dashCost)
          this.cultivation._notify()

          const { strafe, forward } = this.input.move
          const wishDir = new THREE.Vector3()
            .addScaledVector(this.rig.forward, forward)
            .addScaledVector(this.rig.right, strafe)

          if (wishDir.lengthSq() > 0.001) {
            wishDir.normalize()
          } else {
            wishDir.set(Math.sin(this.character.facing), 0, Math.cos(this.character.facing)).normalize()
          }

          this.character.triggerDash(wishDir)
        } else {
          this.hud.showToast('Không đủ Thể Lực để lướt gió!')
        }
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

      if (this.input.consumeFlyToggle()) {
        if (this.character.isFlying) {
          this._setFlying(false, 'Đã thu phi kiếm, hạ cánh an toàn.')
        } else {
          this._setFlying(true)
        }
      }

      const playerPos = this.character.group.position
      const activeVein = this.veins.getActiveVeinAt(playerPos)
      const spiritBonus = (activeVein ? 1.65 : 1.0) * (dayInfo.isNight ? 1.25 : 1.0)
      const flyLabel = this.character.isFlying ? ' • Ngự Kiếm Phi Hành [G]' : ''
      this.hud.setEnvironmentInfo(
        `${dayInfo.label} • ${
          activeVein ? `${activeVein.name} (x${spiritBonus.toFixed(1)} tu luyện)` : 'Linh khí thường'
        }${flyLabel}`,
      )

      const moveVec = this.input.move
      const isMoving = Math.abs(moveVec.strafe) > 0 || Math.abs(moveVec.forward) > 0

      // Không cho ngồi đả tọa khi đang ngự kiếm trên không
      const meditateInput = this.character.isFlying ? false : this.input.meditateHeld
      this.cultivation.update(dt * spiritBonus, meditateInput, isMoving)

      if (this.cultivation.isMeditating || isMoving) {
        this.starterQuests.advance('q4_practice_breath', 1)
      }

      // Tiêu hao Linh Lực khi đang Ngự Kiếm Phi Hành
      if (this.character.isFlying) {
        const qiDrainRate = isMoving ? 6.5 : 3.2
        this.cultivation.qi = Math.max(0, this.cultivation.qi - qiDrainRate * dt)
        this.cultivation._notify()

        if (this.cultivation.qi <= 0) {
          this._setFlying(false, 'Linh Lực cạn kiệt, phi kiếm tự động hạ cánh!')
        }
      }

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

      if (this.cultivation.injured) {
        this.hud.setInteractPrompt('Đang bị thương / tẩu hỏa nhập ma — Hãy chữa thương!')
      } else if (this.cultivation.canBreakthrough) {
        const pct = Math.round(this.cultivation.getBreakthroughSuccessChance() * 100)
        this.hud.setInteractPrompt(
          `<span class="th-key">B</span> Đột Phá Đại Cảnh Giới (Tỷ lệ: ${pct}%${
            this.cultivation.isVienMan ? ' • Viên Mãn' : ' • Chưa Max EXP'
          })`,
        )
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
          this.starterQuests.advance('q2_gather_herb_1', 1)
          this.starterQuests.advance('q3_gather_herb_2', 1)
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
      this.minimap.update({
        playerPos,
        playerFacing: this.character.facing,
        veins: this.veins.veins,
        boss: this.boss,
      })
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