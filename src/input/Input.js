const MOVEMENT_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'])

export class Input {
  constructor(domElement) {
    this.domElement = domElement
    this.keys = new Set()
    this.mouseX = 0
    this.mouseY = 0
    this.jumpQueued = false
    this.interactQueued = false
    this.bagToggleQueued = false
    this.craftToggleQueued = false
    this.attackQueued = false
    this.breakthroughQueued = false
    this.locked = false
    this.dashPressed = false
    this.flyTogglePressed = false

    this._onKeyDown = (event) => {
      if (event.repeat) return
      this.keys.add(event.code)
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        if (!event.repeat) this.dashPressed = true
      }
      if (event.code === 'KeyG' && !event.repeat)this.flyTogglePressed = true
      if (event.code === 'Space') this.jumpQueued = true
      if (event.code === 'KeyE') this.interactQueued = true
      if (event.code === 'KeyI') this.bagToggleQueued = true
      if (event.code === 'KeyH') this.craftToggleQueued = true
      if (event.code === 'KeyF') this.attackQueued = true
      if (event.code === 'KeyB') this.breakthroughQueued = true
      if (MOVEMENT_CODES.has(event.code)) event.preventDefault()
    }

    this._onKeyUp = (event) => {
      this.keys.delete(event.code)
    }

    this._onMouseMove = (event) => {
      if (document.pointerLockElement !== this.domElement) return
      this.mouseX += event.movementX
      this.mouseY += event.movementY
    }

    this._onMouseDown = (event) => {
      if (document.pointerLockElement === this.domElement && event.button === 0) {
        this.attackQueued = true
      }
    }

    this._onClick = () => {
      if (document.pointerLockElement !== this.domElement) {
        this.domElement.requestPointerLock()
      }
    }

    this._onLockChange = () => {
      this.locked = document.pointerLockElement === this.domElement
      if (!this.locked) {
        this.mouseX = 0
        this.mouseY = 0
      }
    }

    window.addEventListener('keydown', this._onKeyDown)
    window.addEventListener('keyup', this._onKeyUp)
    document.addEventListener('mousemove', this._onMouseMove)
    this.domElement.addEventListener('mousedown', this._onMouseDown)
    this.domElement.addEventListener('click', this._onClick)
    document.addEventListener('pointerlockchange', this._onLockChange)
  }

  get move() {
    let strafe = 0
    let forward = 0
    if (this.keys.has('KeyA')) strafe -= 1
    if (this.keys.has('KeyD')) strafe += 1
    if (this.keys.has('KeyW')) forward += 1
    if (this.keys.has('KeyS')) forward -= 1
    return { strafe, forward }
  }

  get meditateHeld() {
    return this.keys.has('KeyC')
  }
  consumeFlyToggle() {
    const pressed = this.flyTogglePressed
    this.flyTogglePressed = false
    return pressed
  }
  consumeDash() {
    const v = this.dashPressed
    this.dashPressed = false
    return v
  }

  consumeMouse() {
    const delta = { x: this.mouseX, y: this.mouseY }
    this.mouseX = 0
    this.mouseY = 0
    return delta
  }

  consumeJump() {
    const jump = this.jumpQueued
    this.jumpQueued = false
    return jump
  }

  consumeInteract() {
    const interact = this.interactQueued
    this.interactQueued = false
    return interact
  }

  consumeBagToggle() {
    const toggle = this.bagToggleQueued
    this.bagToggleQueued = false
    return toggle
  }

  consumeCraftToggle() {
    const toggle = this.craftToggleQueued
    this.craftToggleQueued = false
    return toggle
  }

  consumeAttack() {
    const atk = this.attackQueued
    this.attackQueued = false
    return atk
  }

  consumeBreakthrough() {
    const bt = this.breakthroughQueued
    this.breakthroughQueued = false
    return bt
  }
}