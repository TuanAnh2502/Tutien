import * as THREE from 'three'
import { config } from '../config.js'

export class ThirdPersonCamera {
  constructor(camera) {
    this.camera = camera
    this.yaw = 0
    this.pitch = 0.28
    this.forward = new THREE.Vector3(0, 0, -1)
    this.right = new THREE.Vector3(1, 0, 0)
    this._look = new THREE.Vector3()
  }

  applyMouse(delta) {
    const { sensitivity, minPitch, maxPitch } = config.camera
    this.yaw -= delta.x * sensitivity
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + delta.y * sensitivity,
      minPitch,
      maxPitch,
    )
    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
  }

  update(target) {
    const { distance, lookHeight, minHeight } = config.camera
    const horizontal = distance * Math.cos(this.pitch)
    this._look.set(target.x, target.y + lookHeight, target.z)

    const cameraY = Math.max(minHeight, this._look.y + distance * Math.sin(this.pitch))
    this.camera.position.set(
      this._look.x + Math.sin(this.yaw) * horizontal,
      cameraY,
      this._look.z + Math.cos(this.yaw) * horizontal,
    )
    this.camera.lookAt(this._look)
  }
}
