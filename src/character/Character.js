import * as THREE from 'three'
import { config } from '../config.js'
import { getTerrainHeight } from '../world/Ground.js'
import { OUTFIT_DEFS } from '../player/Outfits.js'

function makeMat(color, { roughness = 0.65, metalness = 0.08, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  })
}

export class Character {
  constructor() {
    this.materials = {
      robe: makeMat(0x225763, { roughness: 0.72, metalness: 0.05 }),
      trim: makeMat(0xd8e6eb, { roughness: 0.35, metalness: 0.55 }),
      under: makeMat(0x16363e, { roughness: 0.85, metalness: 0.05 }),
      accent: makeMat(0x4dd0e1, { roughness: 0.25, metalness: 0.2, emissive: 0x00acc1, emissiveIntensity: 0.45 }),
      skin: makeMat(0xf0ceb0, { roughness: 0.62, metalness: 0.02 }),
      hair: makeMat(0x14171d, { roughness: 0.75, metalness: 0.08 }),
      jade: makeMat(0x4db6ac, { roughness: 0.2, metalness: 0.15, emissive: 0x00796b, emissiveIntensity: 0.35 }),
    }

    const built = this._buildCharacter()
    this.group = built.group
    this.bodyRoot = built.bodyRoot
    this.leftArm = built.leftArm
    this.rightArm = built.rightArm
    this.leftLeg = built.leftLeg
    this.rightLeg = built.rightLeg
    this.coatTailBack = built.coatTailBack
    this.coatTailFront = built.coatTailFront
    this.shoulderGuards = built.shoulderGuards
    this.backHalo = built.backHalo
    this.swordGroup = built.swordGroup
    this.swordMat = built.swordMat
    this.slashMesh = built.slashMesh
    this.auraRing = built.auraRing
    this.breakthroughPillar = built.breakthroughPillar

    this.slashTimer = 0
    this.breakthroughTimer = 0
    this.auraAngle = 0
    this.orbitAngle = 0
    this.walkCycle = 0
    this.velocityY = 0
    this.grounded = true
    this.facing = Math.PI
    this.group.rotation.y = this.facing
    this._wish = new THREE.Vector3()

    this.mountSword = built.mountSword
    this.mountSwordMat = built.mountSwordMat
    this.isFlying = false
    this.flySpeed = config.player?.flySpeed ?? 16.5
    this._flyMoveDir = new THREE.Vector3()

    this.applyOutfit('thanh_sam')

    this.dashTimer = 0
    this.dashDir = new THREE.Vector3()
  }

  _buildCharacter() {
    const group = new THREE.Group()
    const bodyRoot = new THREE.Group()
    group.add(bodyRoot)

    const { robe, trim, under, accent, skin, hair, jade } = this.materials

    // Chân trái & chân phải (khớp hông)
    const buildLeg = (xOffset) => {
      const pivot = new THREE.Group()
      pivot.position.set(xOffset, 0.76, 0)

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.38, 12), under)
      thigh.position.y = -0.19
      thigh.castShadow = true
      pivot.add(thigh)

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.22), robe)
      boot.position.set(0, -0.55, 0.02)
      boot.castShadow = true
      pivot.add(boot)

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.26), trim)
      sole.position.set(0, -0.74, 0.04)
      sole.castShadow = true
      pivot.add(sole)

      return pivot
    }

    const leftLeg = buildLeg(-0.14)
    const rightLeg = buildLeg(0.14)
    bodyRoot.add(leftLeg, rightLeg)

    // Thân áo bào & đai ngọc
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.76, 16), robe)
    torso.position.set(0, 1.12, 0)
    torso.scale.set(1.15, 1, 0.78)
    torso.castShadow = true
    bodyRoot.add(torso)

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 16), trim)
    sash.position.set(0, 0.84, 0)
    sash.scale.set(1.18, 1, 0.82)
    sash.castShadow = true
    bodyRoot.add(sash)

    const jadePendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), jade)
    jadePendant.position.set(0.16, 0.72, 0.24)
    bodyRoot.add(jadePendant)

    // Vạt áo trước và sau (chuyển động theo bước chạy)
    const coatTailBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.05), robe)
    coatTailBack.position.set(0, 0.56, -0.22)
    coatTailBack.castShadow = true
    bodyRoot.add(coatTailBack)

    const coatTailFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.04), trim)
    coatTailFront.position.set(0, 0.58, 0.22)
    coatTailFront.castShadow = true
    bodyRoot.add(coatTailFront)

    // Tay trái & tay phải (khớp vai)
    const buildArm = (xOffset) => {
      const pivot = new THREE.Group()
      pivot.position.set(xOffset, 1.42, 0)

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.44, 12), robe)
      sleeve.position.y = -0.2
      sleeve.castShadow = true
      pivot.add(sleeve)

      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.07, 12), trim)
      cuff.position.y = -0.4
      pivot.add(cuff)

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skin)
      hand.position.y = -0.49
      hand.castShadow = true
      pivot.add(hand)

      return pivot
    }

    const leftArm = buildArm(-0.34)
    const rightArm = buildArm(0.34)
    bodyRoot.add(leftArm, rightArm)

    // Giáp vai (hiện khi mặc trang phục chiến bào/tiên bào)
    const shoulderGuards = new THREE.Group()
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), trim)
      pad.position.set(side * 0.35, 1.46, 0)
      pad.rotation.z = -side * 0.35
      pad.castShadow = true
      shoulderGuards.add(pad)
    }
    shoulderGuards.visible = false
    bodyRoot.add(shoulderGuards)

    // Đầu, mái tóc mượt, búi tóc & trâm ngọc
    const headGroup = new THREE.Group()
    headGroup.position.set(0, 1.67, 0.02)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), skin)
    head.scale.set(0.95, 1.06, 0.98)
    head.castShadow = true
    headGroup.add(head)

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.182, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hair,
    )
    hairCap.position.set(0, 0.02, -0.01)
    hairCap.rotation.x = -0.18
    hairCap.castShadow = true
    headGroup.add(hairCap)

    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.08), hair)
    longHair.position.set(0, -0.22, -0.14)
    longHair.rotation.x = 0.14
    longHair.castShadow = true
    headGroup.add(longHair)

    const topKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.14, 12), hair)
    topKnot.position.set(0, 0.22, -0.02)
    topKnot.castShadow = true
    headGroup.add(topKnot)

    const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), jade)
    hairpin.rotation.z = Math.PI / 2
    hairpin.position.set(0, 0.22, -0.02)
    headGroup.add(hairpin)

    bodyRoot.add(headGroup)

    // Hào quang pháp bảo sau lưng (trang phục cao cấp)
    const backHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 10, 32), accent)
    backHalo.position.set(0, 1.38, -0.26)
    backHalo.visible = false
    bodyRoot.add(backHalo)

    // Phi kiếm hộ thể bay lượn khi đã trang bị
    const swordGroup = new THREE.Group()
    const swordMat = new THREE.MeshStandardMaterial({
      color: 0x4dd0e1,
      emissive: 0x00acc1,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.4,
    })
    const mountSword = new THREE.Group()
    const mountSwordMat = new THREE.MeshStandardMaterial({
      color: 0x4dd0e1,
      emissive: 0x00bcd4,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.5,
    })
    const mountBlade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 2.35), mountSwordMat)
    mountBlade.castShadow = true
    mountSword.add(mountBlade)

    const mountGuard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.14), trim)
    mountGuard.position.set(0, 0.02, -0.78)
    mountSword.add(mountGuard)

    const mountHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), under)
    mountHilt.rotation.x = Math.PI / 2
    mountHilt.position.set(0, 0.02, -1.04)
    mountSword.add(mountHilt)

    mountSword.position.set(0, 0.04, 0.15)
    mountSword.visible = false
    group.add(mountSword)
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 1.25), swordMat)
    blade.rotation.x = -Math.PI * 0.22
    swordGroup.add(blade)
    swordGroup.visible = false
    group.add(swordGroup)

    // Hiệu ứng luồng kiếm khí ngắn khi tấn công cận chiến
    const slashGeo = new THREE.RingGeometry(1.15, 1.72, 20, 1, -Math.PI * 0.35, Math.PI * 0.7)
    slashGeo.rotateX(-Math.PI / 2)
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0x80deea,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
    const slashMesh = new THREE.Mesh(slashGeo, slashMat)
    slashMesh.position.set(0, 1.05, 0.85)
    group.add(slashMesh)

    // Vòng linh khí khi ngồi đả tọa
    const auraGeo = new THREE.RingGeometry(1.08, 1.5, 32)
    auraGeo.rotateX(-Math.PI / 2)
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0x4dd0e1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
    const auraRing = new THREE.Mesh(auraGeo, auraMat)
    auraRing.position.set(0, 0.08, 0)
    group.add(auraRing)

    // Cột sáng khi đột phá cảnh giới
    const pillarGeo = new THREE.CylinderGeometry(0.95, 1.25, 6.5, 24, 1, true)
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xffd54f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
    const breakthroughPillar = new THREE.Mesh(pillarGeo, pillarMat)
    breakthroughPillar.position.set(0, 3.25, 0)
    group.add(breakthroughPillar)

    return {
      group,
      bodyRoot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      coatTailBack,
      coatTailFront,
      shoulderGuards,
      backHalo,
      swordGroup,
      swordMat,
      slashMesh,
      auraRing,
      breakthroughPillar,
      mountSword,
      mountSwordMat,
    }
  }

  applyOutfit(outfitId) {
    const def = OUTFIT_DEFS[outfitId] || OUTFIT_DEFS.thanh_sam
    this.materials.robe.color.setHex(def.robeColor)
    this.materials.trim.color.setHex(def.robeTrimColor)
    this.materials.under.color.setHex(def.underColor)
    this.materials.accent.color.setHex(def.accentColor)
    this.materials.accent.emissive.setHex(def.accentColor)
    this.shoulderGuards.visible = Boolean(def.hasShoulderArmor)
    this.backHalo.visible = Boolean(def.hasBackHalo)
  }

  setEquippedSword(weapon) {
    if (!weapon) {
      this.swordGroup.visible = false
      return
    }
    this.swordGroup.visible = true
    const hex = weapon.swordColor || 0x4dd0e1
    this.swordMat.color.setHex(hex)
    this.swordMat.emissive.setHex(hex)
  }
  setFlying(active, swordColor=null){
    this.isFlying=Boolean(active)
    this.mountSword.visible=this.isFlying
    if (swordColor !== null) {
      this.mountSwordMat.color.setHex(swordColor)
      this.mountSwordMat.emissive.setHex(swordColor)
    }
  
    if (this.isFlying) {
      this.dashTimer = 0
      this.velocityY = 0
      this.grounded = false
      const minFlyY = getTerrainHeight(this.group.position.x, this.group.position.z) + 0.35
      this.group.position.y = Math.max(this.group.position.y + 1.1, minFlyY + 1.1)
    } else {
      this.bodyRoot.rotation.set(0, 0, 0)
      const groundY = getTerrainHeight(this.group.position.x, this.group.position.z)
      if (this.group.position.y < groundY) {
        this.group.position.y = groundY
      }
    }
  }
  triggerSlashEffect() {
    this.slashTimer = 0.2
    this.slashMesh.material.opacity = 0.85
    this.rightArm.rotation.x = -1.25
  }

  triggerBreakthroughEffect() {
    this.breakthroughTimer = 1.15
    this.breakthroughPillar.material.opacity = 0.75
  }

  triggerDash(dirVector) {
    if (this.dashTimer > 0) return false
    if (dirVector.lengthSq() > 0.001) {
      this.dashDir.copy(dirVector).normalize()
    } else {
      this.dashDir.set(Math.sin(this.facing), 0, Math.cos(this.facing)).normalize()
    }
    this.dashTimer = 0.22
    this.velocityY = Math.max(this.velocityY, 2.5)
    this.grounded = false
    return true
  }

  update(dt, input, cameraRig, isMeditating = false) {
    if (this.slashTimer > 0) {
      this.slashTimer -= dt
      this.slashMesh.material.opacity = Math.max(0, (this.slashTimer / 0.2) * 0.85)
    }
    if (this.dashTimer > 0) {
      this.dashTimer -= dt
      this.group.position.addScaledVector(this.dashDir, dt * 10.0)
      this.group.position.y = Math.max(
        this.group.position.y,
        getTerrainHeight(this.group.position.x, this.group.position.z),
      )
      this.bodyRoot.rotation.x = 0.24
    } else {
      this.bodyRoot.rotation.x = THREE.MathUtils.lerp(this.bodyRoot.rotation.x, 0, dt * 10)
    }
    if (this.breakthroughTimer > 0) {
      this.breakthroughTimer -= dt
      const t = Math.max(0, this.breakthroughTimer / 1.15)
      this.breakthroughPillar.material.opacity = t * 0.75
      this.breakthroughPillar.scale.set(1 + (1 - t) * 0.5, 1, 1 + (1 - t) * 0.5)
    }

    if (this.swordGroup.visible) {
      this.orbitAngle += dt * 3.0
      this.swordGroup.position.set(
        Math.cos(this.orbitAngle) * 1.15,
        1.5 + Math.sin(this.orbitAngle * 2) * 0.14,
        Math.sin(this.orbitAngle) * 1.15,
      )
      this.swordGroup.rotation.y = -this.orbitAngle
    }

    if (this.backHalo.visible) {
      this.backHalo.rotation.z += dt * 0.75
    }
    
    const { strafe, forward } = input.move
    this._wish
      .set(0, 0, 0)
      .addScaledVector(cameraRig.forward, forward)
      .addScaledVector(cameraRig.right, strafe)

    const hasHorizInput = this._wish.lengthSq() > 0.001
    if (this._wish.lengthSq() > 1) this._wish.normalize()

    // Ngự kiếm phi hành: không rơi trọng lực, bay theo WASD + hướng ngắm chuột
    if (this.isFlying) {
      input.consumeJump()
      this.velocityY = 0
      this.grounded = false
      this.mountSword.visible = true
      this.auraRing.material.opacity = THREE.MathUtils.lerp(this.auraRing.material.opacity, 0, dt * 10)
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, 0.14, dt * 10)

      if (hasHorizInput) {
        this._flyMoveDir.copy(this._wish).multiplyScalar(this.flySpeed)
        this.group.position.x += this._flyMoveDir.x * dt
        this.group.position.z += this._flyMoveDir.z * dt

        const targetFacing = Math.atan2(this._wish.x, this._wish.z)
        let delta = targetFacing - this.facing
        delta = Math.atan2(Math.sin(delta), Math.cos(delta))
        this.facing += delta * Math.min(1, config.player.turnRate * 1.15 * dt)
        this.group.rotation.y = this.facing
      }

      const lookPitchY = cameraRig.lookDir?.y ?? 0
      if (Math.abs(forward) > 0.001 && Math.abs(lookPitchY) > 0.02) {
        this.group.position.y += lookPitchY * forward * this.flySpeed * dt
      }

      const groundY = getTerrainHeight(this.group.position.x, this.group.position.z)
      const minFlyY = groundY + 0.35
      const maxFlyY = groundY + 75
      if (this.group.position.y < minFlyY) {
        this.group.position.y = minFlyY
      } else if (this.group.position.y > maxFlyY) {
        this.group.position.y = maxFlyY
      }

      this.bodyRoot.rotation.x = THREE.MathUtils.lerp(
        this.bodyRoot.rotation.x,
        hasHorizInput ? 0.22 : 0.04,
        dt * 10,
      )
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -0.06, dt * 10)
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0.08, dt * 10)
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.25, dt * 10)
      if (this.slashTimer <= 0) {
        this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.25, dt * 10)
      }
      this.coatTailBack.rotation.x = -0.52 - (hasHorizInput ? 0.16 : 0)
      this.coatTailFront.rotation.x = -0.24
      this.mountSword.position.y = 0.04 + Math.sin(performance.now() * 0.008) * 0.05
      return
    }
    this.mountSword.visible = false

    const groundY = getTerrainHeight(this.group.position.x, this.group.position.z)
    const inWater = groundY < config.world.waterLevel - 0.15
    const speedMultiplier = inWater ? 0.68 : 1.0

    const isMoving = this._wish.lengthSq() > 0.001
    if (this._wish.lengthSq() > 1) this._wish.normalize()
    this._wish.multiplyScalar(config.player.speed * speedMultiplier)

    this.group.position.x += this._wish.x * dt
    this.group.position.z += this._wish.z * dt

    const nextGroundY = getTerrainHeight(this.group.position.x, this.group.position.z)

    if (isMoving) {
      const targetFacing = Math.atan2(this._wish.x, this._wish.z)
      let delta = targetFacing - this.facing
      delta = Math.atan2(Math.sin(delta), Math.cos(delta))
      this.facing += delta * Math.min(1, config.player.turnRate * dt)
      this.group.rotation.y = this.facing
    }

    if (this.grounded && input.consumeJump()) {
      this.velocityY = config.player.jumpSpeed
      this.grounded = false
    } else {
      input.consumeJump()
    }

    this.velocityY -= config.player.gravity * dt
    this.group.position.y += this.velocityY * dt

    if (this.group.position.y <= nextGroundY) {
      this.group.position.y = nextGroundY
      this.velocityY = 0
      this.grounded = true
    }

    // Hoạt ảnh bước chạy / đả tọa / đứng thở
    if (isMeditating) {
      this.auraAngle += dt * 2.4
      this.auraRing.rotation.z = this.auraAngle
      this.auraRing.material.opacity = 0.58 + Math.sin(this.auraAngle * 2.5) * 0.18
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, -0.34, dt * 10)
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -1.15, dt * 10)
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -1.15, dt * 10)
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.55, dt * 10)
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.55, dt * 10)
      this.coatTailBack.rotation.x = THREE.MathUtils.lerp(this.coatTailBack.rotation.x, -0.35, dt * 10)
    } else {
      this.auraRing.material.opacity = THREE.MathUtils.lerp(this.auraRing.material.opacity, 0, dt * 10)
      this.bodyRoot.position.y = THREE.MathUtils.lerp(this.bodyRoot.position.y, 0, dt * 10)

      if (isMoving && this.grounded) {
        this.walkCycle += dt * 10.5
        const swing = Math.sin(this.walkCycle) * 0.62
        this.leftLeg.rotation.x = swing
        this.rightLeg.rotation.x = -swing
        this.leftArm.rotation.x = -swing * 0.72
        if (this.slashTimer <= 0) {
          this.rightArm.rotation.x = swing * 0.72
        }
        this.coatTailBack.rotation.x = -0.28 - Math.abs(Math.sin(this.walkCycle)) * 0.18
        this.coatTailFront.rotation.x = -0.12 - Math.abs(Math.cos(this.walkCycle)) * 0.12
      } else {
        this.walkCycle += dt * 2.0
        const idleBreath = Math.sin(this.walkCycle) * 0.04
        this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 10)
        this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 10)
        this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, idleBreath, dt * 10)
        if (this.slashTimer <= 0) {
          this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -idleBreath, dt * 10)
        }
        this.coatTailBack.rotation.x = THREE.MathUtils.lerp(this.coatTailBack.rotation.x, -0.06, dt * 8)
        this.coatTailFront.rotation.x = THREE.MathUtils.lerp(this.coatTailFront.rotation.x, -0.04, dt * 8)
      }
    }
  }
}