import * as THREE from 'three'

export function createLighting() {
  const group = new THREE.Group()

  const hemisphere = new THREE.HemisphereLight(0xd5e4f5, 0x3f6a34, 1.4)
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 160
  sun.shadow.bias = -0.0004

  const extent = 28
  sun.shadow.camera.left = -extent
  sun.shadow.camera.right = extent
  sun.shadow.camera.top = extent
  sun.shadow.camera.bottom = -extent

  group.add(hemisphere, sun, sun.target)
  return { group, sun }
}

export function followPlayer(sun, position) {
  sun.position.set(position.x + 36, 54, position.z + 18)
  sun.target.position.set(position.x, 0, position.z)
  sun.target.updateMatrixWorld()
}
