import * as THREE from 'three'
import { getTerrainHeight } from './Ground.js'

export class LandmarkManager {
  constructor(scene) {
    this.scene = scene
    this.animatedLanterns = []
    this.towerOrb = null
    this._buildAll()
  }

  _buildAll() {
    this._createSectGate(0, -16)
    this._createPavilion(-24, -12)
    this._createTower(34, -34)
    this._createStoneClusters([
      { x: 18, z: 24, scale: 1.15 },
      { x: -36, z: -38, scale: 1.35 },
      { x: 42, z: 14, scale: 1.0 },
    ])
  }

  _createSectGate(x, z) {
    const y = getTerrainHeight(x, z)
    const group = new THREE.Group()
    group.position.set(x, y, z)

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x607080,
      roughness: 0.88,
      metalness: 0.08,
    })
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.4,
      metalness: 0.55,
    })
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x4dd0e1,
      emissive: 0x00acc1,
      emissiveIntensity: 0.75,
    })

    // Bậc thềm
    const step = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 4.2), stoneMat)
    step.position.set(0, 0.22, 0)
    step.castShadow = true
    step.receiveShadow = true
    group.add(step)

    // Hai trụ cổng lớn
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 6.4, 1.15), stoneMat)
      pillar.position.set(side * 3.4, 3.4, 0)
      pillar.castShadow = true
      pillar.receiveShadow = true
      group.add(pillar)

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.5), trimMat)
      cap.position.set(side * 3.4, 6.75, 0)
      cap.castShadow = true
      group.add(cap)

      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 1.2), runeMat)
      runeStrip.position.set(side * 3.4, 3.3, 0)
      group.add(runeStrip)
    }

    // Xà ngang & bảng hiệu cổng
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.75, 1.35), stoneMat)
    lintel.position.set(0, 5.95, 0)
    lintel.castShadow = true
    group.add(lintel)

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.28), trimMat)
    plaque.position.set(0, 6.05, 0.72)
    plaque.castShadow = true
    group.add(plaque)

    const coreSign = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.32), runeMat)
    coreSign.position.set(0, 6.05, 0.74)
    group.add(coreSign)

    this.scene.add(group)
  }

  _createPavilion(x, z) {
    const y = getTerrainHeight(x, z)
    const group = new THREE.Group()
    group.position.set(x, y, z)

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x78848e, roughness: 0.9 })
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d2620, roughness: 0.75 })
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x1f5f6b,
      roughness: 0.5,
      metalness: 0.15,
    })
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffb74d,
      emissive: 0xff8f00,
      emissiveIntensity: 0.85,
    })

    // Sàn đình
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.5, 6), baseMat)
    floor.position.y = 0.25
    floor.castShadow = true
    floor.receiveShadow = true
    group.add(floor)

    // 6 cột gỗ bao quanh
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2
      const px = Math.cos(angle) * 2.9
      const pz = Math.sin(angle) * 2.9

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.4, 8), woodMat)
      post.position.set(px, 2.15, pz)
      post.castShadow = true
      group.add(post)

      if (i % 2 === 0) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), lanternMat)
        lantern.position.set(px * 0.86, 3.45, pz * 0.86)
        group.add(lantern)
        this.animatedLanterns.push({
          mesh: lantern,
          baseY: 3.45,
          phase: i * 1.4,
        })
      }
    }

    // Mái đình lục giác
    const roofLower = new THREE.Mesh(new THREE.ConeGeometry(4.5, 1.6, 6), roofMat)
    roofLower.position.y = 4.45
    roofLower.castShadow = true
    group.add(roofLower)

    const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.5, 6), roofMat)
    roofUpper.position.y = 5.65
    roofUpper.castShadow = true
    group.add(roofUpper)

    this.scene.add(group)
  }

  _createTower(x, z) {
    const y = getTerrainHeight(x, z)
    const group = new THREE.Group()
    group.position.set(x, y, z)

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4b5866, roughness: 0.88 })
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xc5a059,
      roughness: 0.42,
      metalness: 0.45,
    })
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xff8a65,
      emissive: 0xff5722,
      emissiveIntensity: 0.85,
    })

    const tiers = [
      { radius: 3.2, height: 2.8, y: 1.4 },
      { radius: 2.4, height: 2.4, y: 4.0 },
      { radius: 1.7, height: 2.1, y: 6.25 },
    ]

    for (const t of tiers) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(t.radius * 0.88, t.radius, t.height, 8), stoneMat)
      body.position.y = t.y
      body.castShadow = true
      body.receiveShadow = true
      group.add(body)

      const eave = new THREE.Mesh(new THREE.ConeGeometry(t.radius * 1.25, 0.85, 8), trimMat)
      eave.position.y = t.y + t.height * 0.5 + 0.35
      eave.castShadow = true
      group.add(eave)
    }

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), orbMat)
    orb.position.y = 8.45
    group.add(orb)
    this.towerOrb = orb

    this.scene.add(group)
  }

  _createStoneClusters(spots) {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7785, roughness: 0.92 })

    for (const spot of spots) {
      const baseY = getTerrainHeight(spot.x, spot.z)
      const cluster = new THREE.Group()
      cluster.position.set(spot.x, baseY, spot.z)
      cluster.scale.setScalar(spot.scale)

      const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5.8, 6), rockMat)
      mainSpire.position.set(0, 2.7, 0)
      mainSpire.rotation.set(0.06, 0.4, -0.05)
      mainSpire.castShadow = true
      mainSpire.receiveShadow = true
      cluster.add(mainSpire)

      const sideSpire = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 5), rockMat)
      sideSpire.position.set(1.5, 1.6, 0.8)
      sideSpire.rotation.set(-0.08, 1.1, 0.14)
      sideSpire.castShadow = true
      cluster.add(sideSpire)

      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), rockMat)
      boulder.position.set(-1.35, 0.8, 0.6)
      boulder.scale.set(1.2, 0.85, 1.0)
      boulder.castShadow = true
      cluster.add(boulder)

      this.scene.add(cluster)
    }
  }

  update(dt, elapsed) {
    for (const item of this.animatedLanterns) {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.4 + item.phase) * 0.08
    }
    if (this.towerOrb) {
      this.towerOrb.rotation.y += dt * 1.5
      this.towerOrb.rotation.x += dt * 0.7
    }
  }
}