import * as THREE from 'three'
import { config } from '../config.js'

function hash2D(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function valueNoise(x, z) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz

  const ux = fx * fx * (3 - 2 * fx)
  const uz = fz * fz * (3 - 2 * fz)

  const a = hash2D(ix, iz)
  const b = hash2D(ix + 1, iz)
  const c = hash2D(ix, iz + 1)
  const d = hash2D(ix + 1, iz + 1)

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}

function fbm(x, z, octaves = 4) {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i += 1) {
    value += amp * valueNoise(x * freq, z * freq)
    freq *= 2.03
    amp *= 0.5
  }
  return value
}

export function getTerrainHeight(x, z) {
  const distFromOrigin = Math.hypot(x, z)

  // Dải sông uốn lượn chạy ngang qua bản đồ
  const riverCenterZ = Math.sin(x * 0.022) * 26 + Math.cos(x * 0.009) * 14 - 28
  const distToRiver = Math.abs(z - riverCenterZ)
  const riverCarve = Math.max(0, 1 - distToRiver / 15)
  const smoothRiver = riverCarve * riverCarve * (3 - 2 * riverCarve)

  // Hồ nhỏ yên tĩnh phía đông bắc
  const lakeDist = Math.hypot(x - 52, z + 65)
  const lakeCarve = Math.max(0, 1 - lakeDist / 22)
  const smoothLake = lakeCarve * lakeCarve * (3 - 2 * lakeCarve)

  // Đồi núi nhấp nhô, cao dần khi ra xa trung tâm
  const n = fbm(x * 0.018 + 11.3, z * 0.018 - 7.1, 4)
  const ridge = 1 - Math.abs(fbm(x * 0.012 - 4.2, z * 0.012 + 19.5, 3) * 2 - 1)
  const outerFactor = THREE.MathUtils.smoothstep(distFromOrigin, 22, 165)
  const flatSafeZone = THREE.MathUtils.smoothstep(distFromOrigin, 4, 16)

  let height = (n - 0.36) * 14 * flatSafeZone + Math.pow(ridge, 2.2) * 24 * outerFactor
  height -= smoothRiver * 4.2
  height -= smoothLake * 3.6

  return height
}

function createGrassTexture() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')

  context.fillStyle = '#5c9449'
  context.fillRect(0, 0, size, size)

  for (let i = 0; i < 110; i += 1) {
    const green = 115 + Math.random() * 50
    context.fillStyle = `rgba(${48 + Math.random() * 26}, ${green}, ${38}, 0.26)`
    context.beginPath()
    context.ellipse(
      Math.random() * size,
      Math.random() * size,
      16 + Math.random() * 28,
      8 + Math.random() * 16,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    )
    context.fill()
  }

  for (let i = 0; i < 950; i += 1) {
    context.strokeStyle = `rgba(${28 + Math.random() * 28}, ${82 + Math.random() * 75}, ${28}, 0.6)`
    context.lineWidth = 1
    const x = Math.random() * size
    const y = Math.random() * size
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + (Math.random() - 0.5) * 4, y - 5 - Math.random() * 9)
    context.stroke()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.repeat.set(44, 44)
  return texture
}

export function createGround() {
  const group = new THREE.Group()
  const size = config.world.terrainSize
  const segments = 240

  const geometry = new THREE.PlaneGeometry(size, size, segments, segments)
  geometry.rotateX(-Math.PI / 2)

  const pos = geometry.attributes.position
  const colors = new Float32Array(pos.count * 3)

  const sandColor = new THREE.Color(0xc8b98a)
  const grassColor = new THREE.Color(0x88b878)
  const highlandColor = new THREE.Color(0x5f8c58)
  const rockColor = new THREE.Color(0x7d858c)
  const snowPeakColor = new THREE.Color(0xeef4f8)
  const temp = new THREE.Color()

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = getTerrainHeight(x, z)
    pos.setY(i, y)

    if (y < config.world.waterLevel + 0.45) {
      temp.copy(sandColor)
    } else if (y < 5.5) {
      const t = THREE.MathUtils.clamp((y - (config.world.waterLevel + 0.45)) / 5.0, 0, 1)
      temp.copy(grassColor).lerp(highlandColor, t)
    } else if (y < 14.5) {
      const t = THREE.MathUtils.clamp((y - 5.5) / 9.0, 0, 1)
      temp.copy(highlandColor).lerp(rockColor, t)
    } else {
      const t = THREE.MathUtils.clamp((y - 14.5) / 8.0, 0, 1)
      temp.copy(rockColor).lerp(snowPeakColor, t)
    }

    colors[i * 3] = temp.r
    colors[i * 3 + 1] = temp.g
    colors[i * 3 + 2] = temp.b
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()

  const terrain = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map: createGrassTexture(),
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
    }),
  )
  terrain.receiveShadow = true
  group.add(terrain)

  // Mặt nước sông & hồ
  const waterGeo = new THREE.PlaneGeometry(size, size)
  waterGeo.rotateX(-Math.PI / 2)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2980b9,
    emissive: 0x092638,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
  })
  const water = new THREE.Mesh(waterGeo, waterMat)
  water.position.y = config.world.waterLevel
  water.receiveShadow = true
  group.add(water)

  return { group, water }
}