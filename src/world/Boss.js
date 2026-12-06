import * as THREE from 'three'
import { getTerrainHeight } from './Ground.js'

export class BossManager {
  constructor(scene) {
    this.scene = scene
    this.spawnX = 52
    this.spawnZ = -52
    this.maxHp = 260
    this.hp = this.maxHp
    this.active = true
    this.respawnTimer = 0
    this.attackCooldown = 0
    this.walkPhase = 0
    this.yaw = 0

    const built = this._buildMesh()
    this.mesh = built.group
    this.legs = built.legs
    this.tail = built.tail

    const y = getTerrainHeight(this.spawnX, this.spawnZ)
    this.mesh.position.set(this.spawnX, y, this.spawnZ)
    this.scene.add(this.mesh)
  }

  _buildMesh() {
    const group = new THREE.Group()
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x3b1826,
      roughness: 0.58,
      metalness: 0.22,
    })
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.72,
    })
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xff7043,
      emissive: 0xd84315,
      emissiveIntensity: 0.85,
    })

    // Thân uốn cong + giáp lưng kim loại
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 2.3, 16), bodyMat)
    torso.rotation.x = Math.PI / 2
    torso.position.set(0, 1.55, 0)
    torso.castShadow = true
    group.add(torso)

    const spinePlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 1.85), armorMat)
    spinePlate.position.set(0, 2.25, -0.05)
    spinePlate.castShadow = true
    group.add(spinePlate)

    // Đầu kỳ lân + mõm + cặp sừng đôi
    const headGroup = new THREE.Group()
    headGroup.position.set(0, 2.15, 1.38)

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), bodyMat)
    head.castShadow = true
    headGroup.add(head)

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.62), bodyMat)
    snout.position.set(0, -0.1, 0.52)
    snout.castShadow = true
    headGroup.add(snout)

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.25, 7), hornMat)
      horn.position.set(side * 0.34, 0.78, 0.12)
      horn.rotation.set(-0.35, 0, -side * 0.28)
      horn.castShadow = true
      headGroup.add(horn)

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), hornMat)
      eye.position.set(side * 0.24, 0.1, 0.42)
      headGroup.add(eye)
    }

    group.add(headGroup)

    // Đuôi dài có chùm lửa/kim loại
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.45, 10), bodyMat)
    tail.position.set(0, 1.65, -1.65)
    tail.rotation.x = -0.95
    tail.castShadow = true
    group.add(tail)

    const makeLeg = (x, z) => {
      const pivot = new THREE.Group()
      pivot.position.set(x, 1.15, z)
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 1.15, 10), bodyMat)
      leg.position.y = -0.58
      leg.castShadow = true
      pivot.add(leg)
      return pivot
    }

    const legs = [
      makeLeg(-0.52, 0.85),
      makeLeg(0.52, 0.85),
      makeLeg(-0.52, -0.85),
      makeLeg(0.52, -0.85),
    ]
    for (const leg of legs) group.add(leg)

    return { group, legs, tail }
  }

  update(dt, playerPos, onPlayerDamaged) {
    if (!this.active) {
      this.respawnTimer -= dt
      if (this.respawnTimer <= 0) {
        this.hp = this.maxHp
        this.active = true
        this.mesh.visible = true
        const y = getTerrainHeight(this.spawnX, this.spawnZ)
        this.mesh.position.set(this.spawnX, y, this.spawnZ)
      }
      return null
    }

    if (this.attackCooldown > 0) {
      this.attackCooldown -= dt
    }

    const dx = playerPos.x - this.mesh.position.x
    const dz = playerPos.z - this.mesh.position.z
    const dist = Math.hypot(dx, dz)

    if (dist < 24) {
      this.yaw = Math.atan2(dx, dz)
      let diff = this.yaw - this.mesh.rotation.y
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      this.mesh.rotation.y += diff * Math.min(1, 5 * dt)

      if (dist > 3.2) {
        const speed = 5.6
        const nx = this.mesh.position.x + Math.sin(this.mesh.rotation.y) * speed * dt
        const nz = this.mesh.position.z + Math.cos(this.mesh.rotation.y) * speed * dt
        this.mesh.position.x = nx
        this.mesh.position.z = nz
        this.mesh.position.y = getTerrainHeight(nx, nz)

        this.walkPhase += dt * 7.5
        const swing = Math.sin(this.walkPhase) * 0.45
        this.legs[0].rotation.x = swing
        this.legs[1].rotation.x = -swing
        this.legs[2].rotation.x = -swing
        this.legs[3].rotation.x = swing
        this.tail.rotation.z = Math.sin(this.walkPhase) * 0.2
      } else if (this.attackCooldown <= 0) {
        this.attackCooldown = 1.6
        if (onPlayerDamaged) {
          onPlayerDamaged(22, 'Hỏa Kỳ Yêu Vương')
        }
      }
    } else {
      this.mesh.position.y = getTerrainHeight(this.mesh.position.x, this.mesh.position.z)
      for (const leg of this.legs) leg.rotation.x *= 0.85
    }

    return dist <= 22 ? { name: 'Hỏa Kỳ Yêu Vương', hp: this.hp, maxHp: this.maxHp } : null
  }

  isHitByPoint(pos, radius = 2.2) {
    if (!this.active) return false
    const dx = pos.x - this.mesh.position.x
    const dz = pos.z - this.mesh.position.z
    return dx * dx + dz * dz <= radius * radius
  }

  findTargetInFront(playerPos, playerFacing, range) {
    if (!this.active) return false
    const dx = this.mesh.position.x - playerPos.x
    const dz = this.mesh.position.z - playerPos.z
    const dist = Math.hypot(dx, dz)
    if (dist > range + 1.2 || dist < 0.001) return false
    const dirX = Math.sin(playerFacing)
    const dirZ = Math.cos(playerFacing)
    const dot = (dx / dist) * dirX + (dz / dist) * dirZ
    return dot > 0.2
  }

  damageBoss(amount) {
    if (!this.active) return null
    this.hp = Math.max(0, this.hp - amount)
    if (this.hp > 0) {
      return { killed: false, hp: this.hp, maxHp: this.maxHp }
    }
    this.active = false
    this.mesh.visible = false
    this.respawnTimer = 60
    return {
      killed: true,
      expReward: 85,
      drops: [
        { itemId: 'yeu_dan', quantity: 3 },
        { itemId: 'linh_thach', quantity: 6 },
      ],
    }
  }
}