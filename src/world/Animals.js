import * as THREE from 'three'
import { config } from '../config.js'
import { getTerrainHeight } from './Ground.js'

const ANIMAL_TYPES = [
  {
    id: 'linh_loc',
    label: 'Linh Lộc',
    hp: 50,
    speed: 4.2,
    fleeSpeed: 8.8,
    aggressive: false,
    detectRadius: 9,
    attackRadius: 0,
    damage: 0,
    respawnTime: 26,
    drops: [
      { itemId: 'thit_linh_thu', min: 1, max: 2, chance: 1.0 },
      { itemId: 'linh_thao', min: 1, max: 1, chance: 0.45 },
    ],
    buildMesh() {
      const group = new THREE.Group()
      const furMat = new THREE.MeshStandardMaterial({ color: 0xc98a55, roughness: 0.68 })
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xf7e7ce, roughness: 0.72 })
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xf0dfc0, roughness: 0.45, metalness: 0.1 })

      // Thân thuôn + bụng sáng màu
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.02, 14), furMat)
      body.rotation.x = Math.PI / 2
      body.position.set(0, 0.72, 0)
      body.castShadow = true
      group.add(body)

      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.78), bellyMat)
      belly.position.set(0, 0.56, 0.02)
      group.add(belly)

      // Đốm trắng trên lưng
      for (const [sx, sz] of [
        [-0.1, 0.12],
        [0.11, 0.02],
        [-0.08, -0.14],
        [0.09, -0.22],
      ]) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), bellyMat)
        spot.position.set(sx, 0.94, sz)
        group.add(spot)
      }

      // Cổ vươn cao + đầu thon + tai vểnh + gạc phân nhánh
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.45, 10), furMat)
      neck.position.set(0, 1.05, 0.44)
      neck.rotation.x = 0.42
      neck.castShadow = true
      group.add(neck)

      const headGroup = new THREE.Group()
      headGroup.position.set(0, 1.28, 0.62)

      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), furMat)
      cranium.scale.set(0.95, 0.95, 1.15)
      cranium.castShadow = true
      headGroup.add(cranium)

      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 10), furMat)
      snout.rotation.x = Math.PI / 2
      snout.position.set(0, -0.03, 0.22)
      snout.castShadow = true
      headGroup.add(snout)

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), furMat)
        ear.position.set(side * 0.16, 0.14, -0.02)
        ear.rotation.z = -side * 0.78
        headGroup.add(ear)

        const mainAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.46, 7), antlerMat)
        mainAntler.position.set(side * 0.11, 0.34, -0.04)
        mainAntler.rotation.set(-0.25, 0, -side * 0.32)
        headGroup.add(mainAntler)

        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.22, 6), antlerMat)
        branch.position.set(side * 0.2, 0.44, 0.03)
        branch.rotation.set(0.35, 0, -side * 0.72)
        headGroup.add(branch)
      }

      group.add(headGroup)

      // Đuôi nhỏ
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), bellyMat)
      tail.position.set(0, 0.82, -0.54)
      tail.rotation.x = -0.7
      group.add(tail)

      // 4 chân có khớp để chạy mượt
      const makeLeg = (x, z) => {
        const pivot = new THREE.Group()
        pivot.position.set(x, 0.56, z)
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.54, 8), furMat)
        leg.position.y = -0.27
        leg.castShadow = true
        pivot.add(leg)
        return pivot
      }

      const legs = [
        makeLeg(-0.16, 0.34),
        makeLeg(0.16, 0.34),
        makeLeg(-0.16, -0.34),
        makeLeg(0.16, -0.34),
      ]
      for (const leg of legs) group.add(leg)

      return { group, legs, tail }
    },
  },
  {
    id: 'hac_lang',
    label: 'Hắc Lang',
    hp: 75,
    speed: 5.0,
    fleeSpeed: 7.5,
    aggressive: true,
    detectRadius: 11,
    attackRadius: 2.0,
    damage: 10,
    respawnTime: 30,
    drops: [
      { itemId: 'thit_linh_thu', min: 1, max: 3, chance: 1.0 },
      { itemId: 'yeu_dan', min: 1, max: 1, chance: 0.65 },
    ],
    buildMesh() {
      const group = new THREE.Group()
      const wolfMat = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.68, metalness: 0.12 })
      const maneMat = new THREE.MeshStandardMaterial({ color: 0x3a4759, roughness: 0.78 })
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xff5252,
        emissive: 0xff1744,
        emissiveIntensity: 0.85,
      })

      // Thân dũng mãnh + bờm cổ
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 1.12, 14), wolfMat)
      body.rotation.x = Math.PI / 2
      body.position.set(0, 0.66, 0)
      body.castShadow = true
      group.add(body)

      const mane = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.52, 10), maneMat)
      mane.rotation.x = Math.PI / 2
      mane.position.set(0, 0.78, 0.34)
      mane.castShadow = true
      group.add(mane)

      // Đầu sói + mõm dài + tai nhọn + mắt đỏ
      const headGroup = new THREE.Group()
      headGroup.position.set(0, 0.92, 0.66)

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), wolfMat)
      head.castShadow = true
      headGroup.add(head)

      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), wolfMat)
      muzzle.position.set(0, -0.04, 0.22)
      muzzle.castShadow = true
      headGroup.add(muzzle)

      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 6), maneMat)
        ear.position.set(side * 0.13, 0.22, -0.02)
        ear.rotation.z = -side * 0.22
        headGroup.add(ear)

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat)
        eye.position.set(side * 0.09, 0.05, 0.16)
        headGroup.add(eye)
      }

      group.add(headGroup)

      // Đuôi dài xù
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.68, 9), maneMat)
      tail.position.set(0, 0.78, -0.78)
      tail.rotation.x = -0.85
      tail.castShadow = true
      group.add(tail)

      // 4 chân sói
      const makeLeg = (x, z) => {
        const pivot = new THREE.Group()
        pivot.position.set(x, 0.5, z)
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.48, 8), wolfMat)
        leg.position.y = -0.24
        leg.castShadow = true
        pivot.add(leg)
        return pivot
      }

      const legs = [
        makeLeg(-0.18, 0.38),
        makeLeg(0.18, 0.38),
        makeLeg(-0.18, -0.38),
        makeLeg(0.18, -0.38),
      ]
      for (const leg of legs) group.add(leg)

      return { group, legs, tail }
    },
  },
]

export class AnimalManager {
  constructor(scene) {
    this.scene = scene
    this.animals = []
    this._spawnInitial()
  }

  _pickSpawnPosition() {
    const { minSpawnRadius, maxSpawnRadius } = config.animals
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const angle = Math.random() * Math.PI * 2
      const dist = minSpawnRadius + Math.random() * (maxSpawnRadius - minSpawnRadius)
      const x = Math.cos(angle) * dist
      const z = Math.sin(angle) * dist
      const y = getTerrainHeight(x, z)
      if (y > config.world.waterLevel + 0.35 && y < 13) {
        return { x, y, z }
      }
    }
    return { x: 18, y: getTerrainHeight(18, 18), z: 18 }
  }

  _spawnInitial() {
    for (let i = 0; i < config.animals.count; i += 1) {
      const type = ANIMAL_TYPES[i % ANIMAL_TYPES.length]
      const pos = this._pickSpawnPosition()
      const built = type.buildMesh()
      built.group.position.set(pos.x, pos.y, pos.z)
      built.group.rotation.y = Math.random() * Math.PI * 2
      this.scene.add(built.group)

      this.animals.push({
        type,
        mesh: built.group,
        legs: built.legs,
        tail: built.tail,
        hp: type.hp,
        active: true,
        respawnTimer: 0,
        wanderTimer: 1 + Math.random() * 2.5,
        walkPhase: Math.random() * Math.PI * 2,
        yaw: built.group.rotation.y,
        hitFlashTimer: 0,
        attackCooldown: 0,
      })
    }
  }

  update(dt, playerPos, onPlayerDamaged) {
    for (const animal of this.animals) {
      if (!animal.active) {
        animal.respawnTimer -= dt
        if (animal.respawnTimer <= 0) {
          const pos = this._pickSpawnPosition()
          animal.hp = animal.type.hp
          animal.active = true
          animal.mesh.visible = true
          animal.mesh.position.set(pos.x, pos.y, pos.z)
        }
        continue
      }

      if (animal.hitFlashTimer > 0) {
        animal.hitFlashTimer -= dt
      }
      if (animal.attackCooldown > 0) {
        animal.attackCooldown -= dt
      }

      const dx = playerPos.x - animal.mesh.position.x
      const dz = playerPos.z - animal.mesh.position.z
      const dist = Math.hypot(dx, dz)

      let moveSpeed = 0
      let desiredYaw = animal.yaw

      if (animal.type.aggressive && dist < animal.type.detectRadius) {
        desiredYaw = Math.atan2(dx, dz)
        if (dist > animal.type.attackRadius * 0.85) {
          moveSpeed = animal.type.speed * 1.15
        } else if (animal.attackCooldown <= 0) {
          animal.attackCooldown = 1.25
          if (onPlayerDamaged) {
            onPlayerDamaged(animal.type.damage, animal.type.label)
          }
        }
      } else if (!animal.type.aggressive && dist < animal.type.detectRadius) {
        desiredYaw = Math.atan2(-dx, -dz)
        moveSpeed = animal.type.fleeSpeed
      } else {
        animal.wanderTimer -= dt
        if (animal.wanderTimer <= 0) {
          animal.wanderTimer = 1.8 + Math.random() * 2.8
          if (Math.random() < 0.65) {
            animal.yaw += (Math.random() - 0.5) * Math.PI * 1.3
          } else {
            moveSpeed = 0
          }
        }
        moveSpeed = animal.type.speed * 0.45
      }

      let angleDiff = desiredYaw - animal.yaw
      angleDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff))
      animal.yaw += angleDiff * Math.min(1, 7 * dt)
      animal.mesh.rotation.y = animal.yaw

      if (moveSpeed > 0) {
        const nextX = animal.mesh.position.x + Math.sin(animal.yaw) * moveSpeed * dt
        const nextZ = animal.mesh.position.z + Math.cos(animal.yaw) * moveSpeed * dt
        const nextY = getTerrainHeight(nextX, nextZ)

        if (nextY >= config.world.waterLevel - 0.15) {
          animal.mesh.position.x = nextX
          animal.mesh.position.z = nextZ
          animal.mesh.position.y = nextY
        } else {
          animal.yaw += Math.PI * 0.75
        }

        animal.walkPhase += dt * (moveSpeed * 2.2)
        const swing = Math.sin(animal.walkPhase) * 0.55
        if (animal.legs?.length === 4) {
          animal.legs[0].rotation.x = swing
          animal.legs[1].rotation.x = -swing
          animal.legs[2].rotation.x = -swing
          animal.legs[3].rotation.x = swing
        }
        if (animal.tail) {
          animal.tail.rotation.z = Math.sin(animal.walkPhase * 1.4) * 0.25
        }
      } else {
        animal.mesh.position.y = getTerrainHeight(animal.mesh.position.x, animal.mesh.position.z)
        if (animal.legs?.length === 4) {
          for (const leg of animal.legs) leg.rotation.x *= 0.85
        }
      }
    }
  }

  findTargetInFront(playerPos, playerFacing, range) {
    const dirX = Math.sin(playerFacing)
    const dirZ = Math.cos(playerFacing)
    let best = null
    let bestDist = range

    for (const animal of this.animals) {
      if (!animal.active) continue
      const dx = animal.mesh.position.x - playerPos.x
      const dz = animal.mesh.position.z - playerPos.z
      const dist = Math.hypot(dx, dz)
      if (dist > bestDist || dist < 0.001) continue

      const dot = (dx / dist) * dirX + (dz / dist) * dirZ
      if (dot > 0.25) {
        bestDist = dist
        best = animal
      }
    }
    return best
  }

  damageAnimal(animal, amount, playerPos) {
    if (!animal || !animal.active) return null
    animal.hp -= amount
    animal.hitFlashTimer = 0.15

    const pushX = animal.mesh.position.x - playerPos.x
    const pushZ = animal.mesh.position.z - playerPos.z
    const len = Math.hypot(pushX, pushZ) || 1
    animal.mesh.position.x += (pushX / len) * 0.55
    animal.mesh.position.z += (pushZ / len) * 0.55
    animal.mesh.position.y = getTerrainHeight(animal.mesh.position.x, animal.mesh.position.z)

    if (animal.hp > 0) {
      return { killed: false, label: animal.type.label, hp: animal.hp, drops: [] }
    }

    animal.active = false
    animal.mesh.visible = false
    animal.respawnTimer = animal.type.respawnTime

    const drops = []
    for (const drop of animal.type.drops) {
      if (Math.random() <= drop.chance) {
        const qty = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1))
        drops.push({ itemId: drop.itemId, quantity: qty })
      }
    }

    return { killed: true, label: animal.type.label, hp: 0, drops }
  }
}