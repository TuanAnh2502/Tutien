import * as THREE from 'three'
import { getTerrainHeight } from './Ground.js'

const VEIN_COORDS = [
  { x: 26, z: -22, name: 'Thanh Vân Linh Mạch' },
  { x: -48, z: 34, name: 'U Cốc Linh Mạch' },
  { x: 64, z: 58, name: 'Vân Đỉnh Linh Mạch' },
]

export class SpiritVeinManager {
  constructor(scene) {
    this.scene = scene
    this.veins = []
    this._build()
  }

  _build() {
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x37474f,
      roughness: 0.85,
    })
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x4dd0e1,
      emissive: 0x00bcd4,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
    const ringGeo = new THREE.RingGeometry(2.2, 2.75, 32)
    ringGeo.rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x80deea,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    })

    for (const item of VEIN_COORDS) {
      const y = getTerrainHeight(item.x, item.z)
      const group = new THREE.Group()
      group.position.set(item.x, y, item.z)

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.4, 6), baseMat)
      pillar.position.y = 1.2
      pillar.castShadow = true
      group.add(pillar)

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), coreMat)
      crystal.position.y = 2.95
      crystal.castShadow = true
      group.add(crystal)

      const ring = new THREE.Mesh(ringGeo, ringMat.clone())
      ring.position.y = 0.08
      group.add(ring)

      this.scene.add(group)
      this.veins.push({
        name: item.name,
        x: item.x,
        z: item.z,
        radius: 6.5,
        crystal,
        ring,
      })
    }
  }

  update(dt, elapsed) {
    for (const v of this.veins) {
      v.crystal.rotation.y += dt * 1.4
      v.crystal.position.y = 2.95 + Math.sin(elapsed * 2.5) * 0.16
      v.ring.rotation.z = elapsed * 0.6
    }
  }

  getActiveVeinAt(pos) {
    for (const v of this.veins) {
      const dist = Math.hypot(pos.x - v.x, pos.z - v.z)
      if (dist <= v.radius) return v
    }
    return null
  }
}