export const REALMS = [
    { name: 'Luyện Khí - Tầng 1', needExp: 100, maxHp: 100, maxQi: 100, bonusDmg: 0, speedGain: 16 },
    { name: 'Luyện Khí - Tầng 2', needExp: 160, maxHp: 135, maxQi: 140, bonusDmg: 8, speedGain: 21 },
    { name: 'Luyện Khí - Tầng 3', needExp: 240, maxHp: 180, maxQi: 190, bonusDmg: 18, speedGain: 27 },
    { name: 'Trúc Cơ - Sơ Kỳ', needExp: 360, maxHp: 250, maxQi: 260, bonusDmg: 32, speedGain: 35 },
    { name: 'Trúc Cơ - viên mãn', needExp: 520, maxHp: 340, maxQi: 350, bonusDmg: 50, speedGain: 45 },
    { name: 'Kim Đan - Cảnh', needExp: 999999, maxHp: 500, maxQi: 500, bonusDmg: 80, speedGain: 60 },
  ]
  
  export class Cultivation {
    constructor() {
      this.realmIndex = 0
      this.exp = 0
      this.stamina = 100
      this.maxStamina = 100
      this.qi = REALMS[0].maxQi
      this.hp = REALMS[0].maxHp
      this.isMeditating = false
      this._listeners = new Set()
    }
  
    get currentRealm() {
      return REALMS[this.realmIndex] || REALMS[REALMS.length - 1]
    }
  
    get maxHp() {
      return this.currentRealm.maxHp
    }
  
    get maxQi() {
      return this.currentRealm.maxQi
    }
  
    get attackPower() {
      return 25 + this.currentRealm.bonusDmg
    }
  
    get canBreakthrough() {
      return this.realmIndex < REALMS.length - 1 && this.exp >= this.currentRealm.needExp
    }
  
    addExp(amount) {
      if (this.realmIndex >= REALMS.length - 1) return
      this.exp = Math.min(this.currentRealm.needExp, this.exp + amount)
      this._notify()
    }
  
    healHp(amount) {
      this.hp = Math.min(this.maxHp, this.hp + amount)
      this._notify()
    }
  
    takeDamage(amount) {
      this.hp = Math.max(0, this.hp - amount)
      this._notify()
      return this.hp <= 0
    }
  
    reviveFull() {
      this.hp = this.maxHp
      this.qi = this.maxQi
      this.stamina = this.maxStamina
      this._notify()
    }
  
    tryBreakthrough() {
      if (!this.canBreakthrough) {
        return { ok: false, reason: 'Tu vi chưa đạt viên mãn (cần 100%)!' }
      }
      this.realmIndex += 1
      this.exp = 0
      this.hp = this.maxHp
      this.qi = this.maxQi
      this.stamina = this.maxStamina
      this._notify()
      return { ok: true, realmName: this.currentRealm.name }
    }
  
    update(dt, wantsMeditate, isMoving) {
      const realm = this.currentRealm
      let changed = false
  
      if (wantsMeditate && !isMoving && this.stamina > 2) {
        this.isMeditating = true
        const staminaCost = 14 * dt
        this.stamina = Math.max(0, this.stamina - staminaCost)
  
        if (this.realmIndex < REALMS.length - 1 && this.exp < realm.needExp) {
          const gain = realm.speedGain * dt
          this.exp = Math.min(realm.needExp, this.exp + gain)
        }
  
        this.qi = Math.min(this.maxQi, this.qi + 22 * dt)
        this.hp = Math.min(this.maxHp, this.hp + 8 * dt)
        changed = true
      } else {
        this.isMeditating = false
        const prevStamina = this.stamina
        const prevQi = this.qi
        const regenRate = isMoving ? 8 : 16
        this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt)
        this.qi = Math.min(this.maxQi, this.qi + 5 * dt)
        if (this.stamina !== prevStamina || this.qi !== prevQi) {
          changed = true
        }
      }
  
      if (changed) {
        this._notify()
      }
    }
  
    onChange(callback) {
      this._listeners.add(callback)
      callback(this.getSnapshot())
    }
  
    getSnapshot() {
      const realm = this.currentRealm
      const isMaxRealm = this.realmIndex >= REALMS.length - 1
      return {
        realmName: realm.name,
        realmIndex: this.realmIndex,
        isMaxRealm,
        exp: this.exp,
        needExp: realm.needExp,
        canBreakthrough: this.canBreakthrough,
        hp: this.hp,
        maxHp: this.maxHp,
        qi: this.qi,
        maxQi: this.maxQi,
        stamina: this.stamina,
        maxStamina: this.maxStamina,
        isMeditating: this.isMeditating,
        attackPower: this.attackPower,
      }
    }
  
    _notify() {
      const snap = this.getSnapshot()
      for (const cb of this._listeners) {
        cb(snap)
      }
    }
  }