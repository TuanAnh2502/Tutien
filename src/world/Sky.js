import * as THREE from 'three'

const RADIUS = 700

export function createSky() {
  const geometry = new THREE.SphereGeometry(RADIUS, 32, 20)
  const positions = geometry.attributes.position
  const colors = new Float32Array(positions.count * 3)
  const zenith = new THREE.Color(0x2f6fbe)
  const horizon = new THREE.Color(0xc5dcc0)
  const below = new THREE.Color(0x7ea06e)
  const color = new THREE.Color()

  for (let i = 0; i < positions.count; i += 1) {
    const height = positions.getY(i) / RADIUS
    if (height >= 0) {
      const blend = Math.pow(Math.min(1, height * 2.4), 0.7)
      color.copy(horizon).lerp(zenith, blend)
    } else {
      color.copy(horizon).lerp(below, Math.min(1, -height * 2.2))
    }
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }

  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const sky = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  )
  sky.frustumCulled = false
  return sky
}
