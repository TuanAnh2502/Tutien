export class Minimap {
    constructor(worldScale = 120) {
      this.worldScale = worldScale
      this.size = 156
      this.radius = this.size / 2 - 10
  
      this._buildDOM()
    }
  
    _buildDOM() {
      const wrap = document.createElement('div')
      wrap.style.cssText = `
        position: fixed;
        right: 16px;
        bottom: 16px;
        width: ${this.size}px;
        height: ${this.size}px;
        border-radius: 50%;
        overflow: hidden;
        border: 2px solid rgba(212, 175, 55, 0.72);
        background: rgba(14, 22, 30, 0.84);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
        pointer-events: none;
        z-index: 22;
      `
  
      this.canvas = document.createElement('canvas')
      this.canvas.width = this.size
      this.canvas.height = this.size
      wrap.appendChild(this.canvas)
      document.body.appendChild(wrap)
  
      this.ctx = this.canvas.getContext('2d')
    }
  
    _worldToMap(wx, wz, playerX, playerZ) {
      const cx = this.size / 2
      const cy = this.size / 2
      const dx = (wx - playerX) / this.worldScale
      const dz = (wz - playerZ) / this.worldScale
  
      let mx = cx + dx * this.radius
      let my = cy + dz * this.radius
  
      const offX = mx - cx
      const offY = my - cy
      const dist = Math.hypot(offX, offY)
      if (dist > this.radius - 4) {
        const ratio = (this.radius - 4) / dist
        mx = cx + offX * ratio
        my = cy + offY * ratio
      }
      return { x: mx, y: my }
    }
  
    update({ playerPos, playerFacing, veins = [], boss = null }) {
      const ctx = this.ctx
      const cx = this.size / 2
      const cy = this.size / 2
  
      ctx.clearRect(0, 0, this.size, this.size)
  
      // Vòng lưới định hướng
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, this.radius * 0.5, 0, Math.PI * 2)
      ctx.arc(cx, cy, this.radius, 0, Math.PI * 2)
      ctx.stroke()
  
      // Các công trình chính (Sơn Môn, Đình, Tháp)
      const landmarks = [
        { x: 0, z: -16, color: '#ffd54f' },
        { x: -24, z: -12, color: '#80cbc4' },
        { x: 34, z: -34, color: '#ffcc80' },
      ]
      for (const lm of landmarks) {
        const pt = this._worldToMap(lm.x, lm.z, playerPos.x, playerPos.z)
        ctx.fillStyle = lm.color
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2)
        ctx.fill()
      }
  
      // Các Linh Mạch
      for (const v of veins) {
        const pt = this._worldToMap(v.x, v.z, playerPos.x, playerPos.z)
        ctx.fillStyle = '#4dd0e1'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2)
        ctx.fill()
      }
  
      // Boss Yêu Vương
      if (boss && boss.active) {
        const pt = this._worldToMap(boss.spawnX, boss.spawnZ, playerPos.x, playerPos.z)
        ctx.fillStyle = '#ff5252'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2)
        ctx.fill()
      }
  
      // Nhân vật & hướng nhìn
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-playerFacing + Math.PI)
  
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.moveTo(0, -6.5)
      ctx.lineTo(4.8, 5)
      ctx.lineTo(0, 2.5)
      ctx.lineTo(-4.8, 5)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }