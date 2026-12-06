export const MAJOR_REALMS = [
  'Luyện Khí',
  'Trúc Cơ',
  'Kim Đan',
  'Nguyên Anh',
  'Hóa Thần',
  'Độ Kiếp',
  'Địa Tiên',
  'Thiên Tiên',
  'Đại La Kim Tiên',
  'Thần',
  'Sáng Thế Chi Chủ',
]

export function getMajorBonusPoints(majorIndex) {
  // Dãy thưởng điểm tự do khi đột phá đại cảnh giới: 2, 4, 16, 256...
  if (majorIndex <= 0) return 2
  if (majorIndex === 1) return 4
  let val = 16
  for (let i = 2; i < majorIndex; i++) {
    val = val * val
  }
  return val
}

export function getMinorBreakthroughGain(majorIndex) {
  // Nền +2 Thể Chất và +2 Tinh Thần, nhân cấp số nhân theo đại cảnh giới
  const multiplier = Math.pow(2, Math.max(0, majorIndex))
  return {
    physique: 2 * multiplier,
    spirit: 2 * multiplier,
  }
}

export class Cultivation {
  constructor() {
    this.level = 0 // 0 = Phàm Nhân; 1..10 Luyện Khí; 11..20 Trúc Cơ...
    this.exp = 0
    this.hasQiManual = false
    this.injured = false

    // Chỉ số khởi tạo mặc định: 0 Thể Chất, 0 Tinh Thần, 0 điểm tự do
    this.physique = 0
    this.spirit = 0
    this.statPoints = 0

    this.hp = this.maxHp
    this.qi = this.maxQi
    this.stamina = this.maxStamina
    this.isMeditating = false

    this._listeners = new Set()
  }

  get baseMaxHp() {
    return 100 + this.level * 15
  }

  get baseMaxQi() {
    return 80 + this.level * 12
  }

  get maxHp() {
    return this.baseMaxHp + this.physique * 10
  }

  get maxQi() {
    return this.baseMaxQi + this.spirit * 10
  }

  get maxStamina() {
    return 100 + Math.floor(this.physique * 2)
  }

  get attackPower() {
    return 12 + this.level * 4 + Math.floor(this.physique * 1.5) + Math.floor(this.spirit * 2.5)
  }

  get majorIndex() {
    if (this.level <= 0) return -1
    return Math.min(MAJOR_REALMS.length - 1, Math.floor((this.level - 1) / 10))
  }

  get majorRealmName() {
    if (this.level <= 0 || this.majorIndex < 0) return 'Phàm Nhân'
    return MAJOR_REALMS[this.majorIndex]
  }

  get stageInMajor() {
    if (this.level <= 0) return 'Phàm Thể'
    const step = ((this.level - 1) % 10) + 1 // 1..10
    if (step <= 3) return 'Sơ Kỳ'
    if (step <= 6) return 'Trung Kỳ'
    if (step <= 9) return 'Hậu Kỳ'
    return this.isVienMan ? 'Viên Mãn' : 'Đỉnh Phong (Chờ Viên Mãn)'
  }

  get realmTitle() {
    if (this.level <= 0) return 'Phàm Nhân (Lv 0)'
    return `${this.majorRealmName} ${this.stageInMajor} (Lv ${this.level})`
  }

  get maxExp() {
    if (this.level <= 0) return 0
    const major = Math.max(0, this.majorIndex)
    const step = ((this.level - 1) % 10) + 1 // 1..10 trong mỗi đại cảnh giới

    // Mốc cơ bản của Luyện Khí (Lv 1 = 10000, mỗi cấp tăng lên 1 nửa = x1.5)
    const qiBaseExp = 10000 * Math.pow(1.5, step - 1)

    // Từ Lv 11-20 (major = 1) gấp 10 lần Luyện Khí; các đại cảnh giới sau nhân tiếp x10 mỗi bậc
    const realmMultiplier = Math.pow(10, major)
    return Math.round(qiBaseExp * realmMultiplier)
  }

  get isAtMajorBoundaryLevel() {
    // Cấp 10, 20, 30... (cấp cuối của mỗi chu kỳ 10 cấp)
    return this.level >= 10 && this.level % 10 === 0
  }

  get isVienMan() {
    return this.isAtMajorBoundaryLevel && this.exp >= this.maxExp
  }

  get canAttemptMajorBreakthrough() {
    if (this.injured) return false
    if (this.majorIndex < 0 || this.majorIndex >= MAJOR_REALMS.length - 1) return false
    return this.isAtMajorBoundaryLevel
  }

  get canBreakthrough() {
    return this.canAttemptMajorBreakthrough
  }

  getBreakthroughSuccessChance() {
    if (!this.canAttemptMajorBreakthrough) return 0
    const expRatio = this.maxExp > 0 ? Math.min(1, this.exp / this.maxExp) : 0
    const baseChance = Math.max(0.15, 0.45 - this.majorIndex * 0.035)
    const fullExpBonus = this.isVienMan ? 0.4 : expRatio * 0.25
    return Math.min(0.95, Number((baseChance + fullExpBonus).toFixed(2)))
  }

  getBreakthroughRequirements() {
    const idx = Math.max(0, this.majorIndex)
    const rareCount = Math.min(12, 1 + idx * 2)
    return {
      // Tài nguyên đột phá tăng độ hiếm theo cảnh giới
      materials: [
        { itemId: idx >= 2 ? 'linh_thach_cao' : 'linh_thach', quantity: 2 + idx * 2 },
        { itemId: idx >= 1 ? 'yeu_dan_cao' : 'yeu_dan', quantity: rareCount },
      ],
      // Tài nguyên chữa thương khi đột phá thất bại
      healingMaterials: [
        {
          itemId: idx >= 1 ? 'hoi_xuan_dan_cao' : 'hoi_xuan_dan',
          quantity: 1 + Math.floor(idx / 2),
        },
      ],
    }
  }

  unlockQiManual() {
    if (this.hasQiManual) return
    this.hasQiManual = true
    if (this.level === 0) {
      this.level = 1
      this.physique += 1
      this.spirit += 1
      this.statPoints += 3
      this.hp = this.maxHp
      this.qi = this.maxQi
      this.stamina = this.maxStamina
    }
    this._notify()
  }

  allocateStat(statType) {
    if (this.statPoints <= 0) return false
    if (statType !== 'physique' && statType !== 'spirit') return false

    this.statPoints -= 1
    if (statType === 'physique') {
      this.physique += 1
      this.hp = Math.min(this.maxHp, this.hp + 10)
    } else {
      this.spirit += 1
      this.qi = Math.min(this.maxQi, this.qi + 10)
    }
    this._notify()
    return true
  }

  _applyMinorBreakthroughIfNeeded(prevLevel, nextLevel) {
    // Các mốc chuyển tiểu cảnh giới trong cùng đại cảnh giới: 3->4 (Sơ -> Trung), 6->7 (Trung -> Hậu)
    const prevMajor = Math.floor((prevLevel - 1) / 10)
    const nextMajor = Math.floor((nextLevel - 1) / 10)
    if (prevMajor !== nextMajor || nextLevel <= 1) return null

    const prevStep = ((prevLevel - 1) % 10) + 1
    const nextStep = ((nextLevel - 1) % 10) + 1
    const crossedMinor = (prevStep === 3 && nextStep === 4) || (prevStep === 6 && nextStep === 7)
    if (!crossedMinor) return null

    const gain = getMinorBreakthroughGain(prevMajor)
    this.physique += gain.physique
    this.spirit += gain.spirit
    return gain
  }

  addExp(amount) {
    if (!this.hasQiManual || amount <= 0 || this.injured) {
      return { gained: 0, leveledUp: false, blockedByManual: !this.hasQiManual }
    }

    let gained = amount
    let leveledUp = false
    const minorGains = []

    while (gained > 0) {
      // Nếu đang ở cấp cuối đại cảnh giới (10, 20, 30...) và đã chạm maxExp (Viên Mãn), giữ EXP ở mức maxExp để đột phá
      if (this.isAtMajorBoundaryLevel && this.exp >= this.maxExp) {
        this.exp = this.maxExp
        gained = 0
        break
      }

      const needed = this.maxExp - this.exp
      if (gained < needed) {
        this.exp += gained
        gained = 0
      } else {
        gained -= needed
        const prevLevel = this.level
        const nextLevel = prevLevel + 1
        this.level = nextLevel
        this.exp = 0
        leveledUp = true

        // Tăng cấp mặc định: +1 Thể Chất, +1 Tinh Thần, +3 điểm tự do
        this.physique += 1
        this.spirit += 1
        this.statPoints += 3

        const minorGain = this._applyMinorBreakthroughIfNeeded(prevLevel, nextLevel)
        if (minorGain) minorGains.push(minorGain)

        this.hp = this.maxHp
        this.qi = this.maxQi
        this.stamina = this.maxStamina
      }
    }

    this._notify()
    return { gained: amount, leveledUp, minorGains }
  }

  tryMajorBreakthrough(inventory) {
    if (this.injured) {
      return { ok: false, reason: 'Đang bị thương / tẩu hỏa nhập ma, cần chữa thương trước khi đột phá!' }
    }
    if (!this.canAttemptMajorBreakthrough) {
      return { ok: false, reason: 'Chưa đạt cấp độ cuối của đại cảnh giới hiện tại!' }
    }

    const req = this.getBreakthroughRequirements()
    for (const mat of req.materials) {
      if (!inventory || !inventory.has(mat.itemId, mat.quantity)) {
        return { ok: false, reason: `Thiếu tài nguyên đột phá: cần ${mat.quantity}x ${mat.itemId}` }
      }
    }

    const chance = this.getBreakthroughSuccessChance()
    const roll = Math.random()
    const success = roll <= chance

    if (success) {
      for (const mat of req.materials) {
        inventory.remove(mat.itemId, mat.quantity)
      }
      const prevMajorIdx = this.majorIndex
      const bonusStatPoints = getMajorBonusPoints(prevMajorIdx)
      this.level += 1
      this.exp = 0
      this.statPoints += bonusStatPoints
      this.hp = this.maxHp
      this.qi = this.maxQi
      this.stamina = this.maxStamina
      this._notify()

      return {
        ok: true,
        realmName: this.realmTitle,
        bonusStatPoints,
        chance,
      }
    }

    // Thất bại: tiêu hao một nửa tài nguyên đột phá (tối thiểu 1), gây thương tích
    for (const mat of req.materials) {
      const lost = Math.max(1, Math.floor(mat.quantity * 0.5))
      inventory.remove(mat.itemId, Math.min(lost, mat.quantity))
    }
    this.injured = true
    this.hp = Math.max(1, Math.floor(this.maxHp * 0.35))
    this._notify()

    return {
      ok: false,
      injured: true,
      chance,
      reason: `Đột phá thất bại (tỷ lệ ${Math.round(chance * 100)}%)! Bị thương, cần dùng tài nguyên chữa thương để hồi phục.`,
    }
  }

  healInjury(inventory) {
    if (!this.injured) return { ok: false, reason: 'Nhân vật hiện không bị thương.' }
    const req = this.getBreakthroughRequirements()
    for (const mat of req.healingMaterials) {
      if (!inventory || !inventory.has(mat.itemId, mat.quantity)) {
        return { ok: false, reason: `Thiếu tài nguyên chữa thương: cần ${mat.quantity}x ${mat.itemId}` }
      }
    }
    for (const mat of req.healingMaterials) {
      inventory.remove(mat.itemId, mat.quantity)
    }
    this.injured = false
    this.hp = this.maxHp
    this.qi = this.maxQi
    this._notify()
    return { ok: true, reason: 'Đã dùng dược liệu chữa thương, kinh mạch thông suốt!' }
  }

  setMeditating(active) {
    this.isMeditating = Boolean(active) && !this.injured
    this._notify()
  }

  takeDamage(dmg) {
    this.hp = Math.max(0, this.hp - dmg)
    this._notify()
    return this.hp <= 0
  }

  healHp(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount)
    this._notify()
  }

  reviveFull() {
    this.hp = this.maxHp
    this.qi = this.maxQi
    this.stamina = this.maxStamina
    this._notify()
  }

  update(dt, meditateHeld, isMoving) {
    if (meditateHeld && !isMoving && !this.injured) {
      this.isMeditating = true
      const qiGain = 14 * dt
      this.qi = Math.min(this.maxQi, this.qi + qiGain)
      this.stamina = Math.min(this.maxStamina, this.stamina + 18 * dt)
      // Chỉ cộng EXP tu luyện khi đã có Bí Kíp Luyện Khí
      if (this.hasQiManual) {
        this.addExp(10 * dt)
      }
    } else {
      this.isMeditating = false
      if (!isMoving) {
        this.stamina = Math.min(this.maxStamina, this.stamina + 10 * dt)
      }
    }
    this._notify()
  }

  getSnapshot() {
    return {
      level: this.level,
      exp: this.exp,
      maxExp: this.maxExp,
      realmTitle: this.realmTitle,
      majorRealmName: this.majorRealmName,
      stageInMajor: this.stageInMajor,
      isVienMan: this.isVienMan,
      hasQiManual: this.hasQiManual,
      injured: this.injured,
      physique: this.physique,
      spirit: this.spirit,
      statPoints: this.statPoints,
      hp: Math.floor(this.hp),
      maxHp: this.maxHp,
      qi: Math.floor(this.qi),
      maxQi: this.maxQi,
      stamina: Math.floor(this.stamina),
      maxStamina: this.maxStamina,
      attackPower: this.attackPower,
      canBreakthrough: this.canBreakthrough,
      breakthroughChance: this.getBreakthroughSuccessChance(),
      breakthroughRequirements:
        this.canAttemptMajorBreakthrough || this.injured
          ? this.getBreakthroughRequirements()
          : null,
    }
  }

  onChange(fn) {
    this._listeners.add(fn)
    fn(this.getSnapshot())
    return () => this._listeners.delete(fn)
  }

  _notify() {
    const snap = this.getSnapshot()
    for (const fn of this._listeners) fn(snap)
  }
}