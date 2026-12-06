import * as THREE from 'three'
import { config } from '../config.js'

export class ThirdPersonCamera {
  constructor(camera) {
    this.camera = camera
    this.yaw = 0
    this.pitch = 0.25
    this.forward = new THREE.Vector3(0, 0, -1)
    this.right = new THREE.Vector3(1, 0, 0)
    this.lookDir = new THREE.Vector3(0, 0, -1)
    this._look = new THREE.Vector3()
  }

  applyMouse(delta) {
    const sensitivity = config.camera?.sensitivity ?? 0.0022
    const minPitch = config.camera?.minPitch ?? -1.25
    const maxPitch = config.camera?.maxPitch ?? 1.25

    // Xoay 360 độ theo trục ngang không giới hạn
    this.yaw -= delta.x * sensitivity
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + delta.y * sensitivity,
      minPitch,
      maxPitch,
    )

    this.forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize()
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize()
    this.lookDir
      .set(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        -Math.sin(this.pitch),
        -Math.cos(this.yaw) * Math.cos(this.pitch),
      )
      .normalize()
  }

  update(target) {
    const distance = config.camera?.distance ?? 7.5
    const lookHeight = config.camera?.lookHeight ?? 1.65
    const minGroundClearance = config.camera?.minHeight ?? 0.8

    const horizontal = distance * Math.cos(this.pitch)
    this._look.set(target.x, target.y + lookHeight, target.z)

    const rawCameraY = this._look.y + distance * Math.sin(this.pitch)
    const minAllowedY = target.y + minGroundClearance
    const cameraY = Math.max(minAllowedY, rawCameraY)

    this.camera.position.set(
      this._look.x + Math.sin(this.yaw) * horizontal,
      cameraY,
      this._look.z + Math.cos(this.yaw) * horizontal,
    )
    this.camera.lookAt(this._look)
  }
}