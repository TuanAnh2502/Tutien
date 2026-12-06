import * as THREE from 'three'
import { getTerrainHeight } from './Ground.js'

export class SwordProjectileManager {
  constructor(scene) {
    this.scene = scene
    this.projectiles = []
    this.sparks = []
  }

  spawn(originPos, yaw, damage, colorHex = 0x4dd0e1) {
    const group = new THREE.Group()

    const bladeMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.3,
    })
    const guardMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      roughness: 0.4,
      metalness: 0.5,
    })

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 1.35), bladeMat)
    blade.position.set(0, 0, 0.45)
    group.add(blade)

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), bladeMat)
    tip.rotation.x = Math.PI / 2
    tip.position.set(0, 0, 1.28)
    group.add(tip)

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), guardMat)
    guard.position.set(0, 0, -0.18)
    group.add(guard)

    group.position.set(originPos.x, originPos.y + 1.15, originPos.z)
    group.rotation.y = yaw
    this.scene.add(group)

    const speed = 28
    this.projectiles.push({
      mesh: group,
      vx: Math.sin(yaw) * speed,
      vz: Math.cos(yaw) * speed,
      damage,
      life: 1.35,
      hitRadius: 1.65,
    })
  }

  _spawnSpark(pos, colorHex) {
    const geo = new THREE.OctahedronGeometry(0.35, 0)
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.copy(pos)
    this.scene.add(mesh)
    this.sparks.push({ mesh, life: 0.25 })
  }

  update(dt, animalManager, bossManager, onHitAnimal, onHitBoss) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i]
      p.life -= dt
      p.mesh.position.x += p.vx * dt
      p.mesh.position.z += p.vz * dt

      const groundY = getTerrainHeight(p.mesh.position.x, p.mesh.position.z)
      p.mesh.position.y = Math.max(groundY + 0.65, p.mesh.position.y)

      let hitSomething = false

      if (bossManager && bossManager.isHitByPoint(p.mesh.position, 2.3)) {
        this._spawnSpark(p.mesh.position, 0xff8a65)
        if (onHitBoss) onHitBoss(p.damage)
        hitSomething = true
      }

      if (!hitSomething) {
        for (const animal of animalManager.animals) {
          if (!animal.active) continue
          const dx = animal.mesh.position.x - p.mesh.position.x
          const dz = animal.mesh.position.z - p.mesh.position.z
          const distSq = dx * dx + dz * dz
          if (distSq <= p.hitRadius * p.hitRadius) {
            this._spawnSpark(p.mesh.position, 0xffe082)
            if (onHitAnimal) {
              onHitAnimal(animal, p.damage, p.mesh.position)
            }
            hitSomething = true
            break
          }
        }
      }

      if (hitSomething || p.life <= 0) {
        this.scene.remove(p.mesh)
        this.projectiles.splice(i, 1)
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i]
      s.life -= dt
      const scale = 1 + (0.25 - Math.max(0, s.life)) * 5
      s.mesh.scale.setScalar(scale)
      s.mesh.material.opacity = Math.max(0, (s.life / 0.25) * 0.9)
      if (s.life <= 0) {
        this.scene.remove(s.mesh)
        this.sparks.splice(i, 1)
      }
    }
  }
}