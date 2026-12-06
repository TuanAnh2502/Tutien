import * as THREE from 'three'
import { config } from '../config.js'
import { getTerrainHeight } from './Ground.js'

const RESOURCE_TYPES = [
  {
    id: 'linh_moc',
    label: 'Cây Linh Mộc',
    itemId: 'linh_moc',
    amount: [2, 4],
    respawnTime: 25,
    buildMesh() {
      const group = new THREE.Group()
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 })
      const leafMat = new THREE.MeshStandardMaterial({
        color: 0x2e7d5b,
        emissive: 0x0b2e1f,
        roughness: 0.75,
      })

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8), trunkMat)
      trunk.position.y = 1.6
      trunk.castShadow = true
      trunk.receiveShadow = true
      group.add(trunk)

      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), leafMat)
      crown1.position.set(0, 3.5, 0)
      crown1.castShadow = true
      group.add(crown1)

      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat)
      crown2.position.set(0.6, 4.3, 0.3)
      crown2.castShadow = true
      group.add(crown2)

      return group
    },
  },
  {
    id: 'linh_thach',
    label: 'Mỏ Linh Thạch',
    itemId: 'linh_thach',
    amount: [1, 3],
    respawnTime: 30,
    buildMesh() {
      const group = new THREE.Group()
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x546e7a, roughness: 0.92 })
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x4fc3f7,
        emissive: 0x0288d1,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.1,
      })

      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), rockMat)
      base.position.y = 0.45
      base.scale.set(1.2, 0.7, 1.1)
      base.castShadow = true
      base.receiveShadow = true
      group.add(base)

      const offsets = [
        [0, 0.95, 0, 0.25, 1.2, 0, 0],
        [-0.35, 0.75, 0.25, 0.18, 0.85, 0.3, 0.2],
        [0.32, 0.8, -0.2, 0.2, 0.95, -0.25, -0.3],
      ]
      for (const [x, y, z, r, h, rx, rz] of offsets) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), crystalMat)
        shard.position.set(x, y, z)
        shard.rotation.set(rx, Math.random() * Math.PI, rz)
        shard.castShadow = true
        group.add(shard)
      }

      return group
    },
  },
  {
    id: 'linh_thao',
    label: 'Bụi Linh Thảo',
    itemId: 'linh_thao',
    amount: [1, 2],
    respawnTime: 18,
    buildMesh() {
      const group = new THREE.Group()
      const leafMat = new THREE.MeshStandardMaterial({
        color: 0x6a1b9a,
        emissive: 0x2a0845,
        roughness: 0.7,
      })
      const flowerMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xffb300,
        emissiveIntensity: 0.6,
        roughness: 0.4,
      })

      for (let i = 0; i < 5; i += 1) {
        const angle = (i / 5) * Math.PI * 2
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 4), leafMat)
        blade.position.set(Math.cos(angle) * 0.22, 0.35, Math.sin(angle) * 0.22)
        blade.rotation.set(Math.sin(angle) * 0.35, angle, -Math.cos(angle) * 0.35)
        blade.castShadow = true
        group.add(blade)
      }

      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flowerMat)
      bud.position.y = 0.72
      group.add(bud)

      return group
    },
  },
]

export class ResourceManager {
  constructor(scene) {
    this.scene = scene
    this.nodes = []
    this._spawnInitial()
  }

  _pickValidGroundPosition() {
    const { minSpawnRadius, maxSpawnRadius } = config.resources
    for (let i = 0; i < 20; i += 1) {
      const angle = Math.random() * Math.PI * 2
      const dist = minSpawnRadius + Math.random() * (maxSpawnRadius - minSpawnRadius)
      const x = Math.cos(angle) * dist
      const z = Math.sin(angle) * dist
      const y = getTerrainHeight(x, z)
      if (y > config.world.waterLevel + 0.4 && y < 14) {
        return { x, y, z }
      }
    }
    return { x: 10, y: getTerrainHeight(10, 10), z: 10 }
  }

  _spawnInitial() {
    for (let i = 0; i < config.resources.count; i += 1) {
      const type = RESOURCE_TYPES[i % RESOURCE_TYPES.length]
      const pos = this._pickValidGroundPosition()
      const mesh = type.buildMesh()
      mesh.position.set(pos.x, pos.y, pos.z)
      mesh.rotation.y = Math.random() * Math.PI * 2
      this.scene.add(mesh)

      this.nodes.push({
        type,
        mesh,
        position: mesh.position,
        active: true,
        respawnTimer: 0,
      })
    }
  }

  update(dt) {
    for (const node of this.nodes) {
      if (!node.active) {
        node.respawnTimer -= dt
        if (node.respawnTimer <= 0) {
          const pos = this._pickValidGroundPosition()
          node.mesh.position.set(pos.x, pos.y, pos.z)
          node.active = true
          node.mesh.visible = true
        }
      }
    }
  }

  findNearest(playerPos) {
    const maxRangeSq = config.resources.interactDistance ** 2
    let nearest = null
    let bestDistSq = maxRangeSq

    for (const node of this.nodes) {
      if (!node.active) continue
      const dx = node.position.x - playerPos.x
      const dz = node.position.z - playerPos.z
      const distSq = dx * dx + dz * dz
      if (distSq <= bestDistSq) {
        bestDistSq = distSq
        nearest = node
      }
    }
    return nearest
  }

  harvest(node) {
    if (!node || !node.active) return null
    node.active = false
    node.mesh.visible = false
    node.respawnTimer = node.type.respawnTime

    const [min, max] = node.type.amount
    const quantity = min + Math.floor(Math.random() * (max - min + 1))
    return {
      itemId: node.type.itemId,
      label: node.type.label,
      quantity,
    }
  }
}