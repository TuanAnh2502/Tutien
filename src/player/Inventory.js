export const ITEM_DEFS = {
  linh_moc: {
    name: 'Linh Mộc',
    color: '#8d6e63',
    category: 'material',
    desc: 'Gỗ chứa linh khí, dùng chế tạo pháp khí.',
  },
  linh_thach: {
    name: 'Linh Thạch',
    color: '#4fc3f7',
    category: 'material',
    desc: 'Đá kết tinh linh khí thiên địa, dùng cho đột phá cảnh giới sơ/trung.',
  },
  linh_thach_cao: {
    name: 'Cực Phẩm Linh Thạch',
    color: '#29b6f6',
    category: 'material',
    desc: 'Linh thạch tinh thuần bậc cao, nguyên liệu đột phá đại cảnh giới.',
  },
  linh_thao: {
    name: 'Linh Thảo',
    color: '#ba68c8',
    category: 'material',
    desc: 'Thảo dược quý dùng để luyện đan.',
  },
  thit_linh_thu: {
    name: 'Thịt Linh Thú',
    color: '#ef5350',
    category: 'consumable',
    useLabel: 'Ăn (+25 HP)',
    desc: 'Thịt tươi linh thú, ăn vào giúp hồi phục Sinh Mệnh.',
  },
  yeu_dan: {
    name: 'Yêu Đan Sơ Cấp',
    color: '#ff8a65',
    category: 'consumable',
    useLabel: 'Hấp thụ (+45 Tu Vi)',
    desc: 'Nội đan yêu thú, hấp thụ giúp tăng nhanh điểm Tu Vi.',
  },
  yeu_dan_cao: {
    name: 'Yêu Đan Cao Cấp',
    color: '#ff5722',
    category: 'material',
    desc: 'Yêu đan cô đặc linh lực mạnh mẽ, dùng đột phá cảnh giới cao.',
  },
  tu_khi_dan: {
    name: 'Tụ Khí Đan',
    color: '#ce93d8',
    category: 'consumable',
    useLabel: 'Dùng (+55 Tu Vi, +20 Qi)',
    desc: 'Linh đan luyện từ linh thảo & linh thạch, trợ giúp tu luyện.',
  },
  hoi_xuan_dan: {
    name: 'Hồi Xuân Đan',
    color: '#81c784',
    category: 'consumable',
    useLabel: 'Dùng (+60 HP)',
    desc: 'Đan dược trị thương, hồi phục Sinh Mệnh & hỗ trợ trị thương đột phá.',
  },
  hoi_xuan_dan_cao: {
    name: 'Cửu Chuyển Hồi Xuân Đan',
    color: '#4caf50',
    category: 'consumable',
    useLabel: 'Dùng (+140 HP)',
    desc: 'Thần đan chữa thương hiếm có khi đột phá đại cảnh giới thất bại.',
  },
  thanh_phong_kiem: {
    name: 'Thanh Phong Phi Kiếm',
    color: '#4dd0e1',
    category: 'weapon',
    bonusDmg: 16,
    qiCost: 12,
    swordColor: 0x4dd0e1,
    desc: 'Phi kiếm sơ cấp, cho phép ngự kiếm phóng kiếm khí tầm xa (+16 Sát thương).',
  },
  huyen_thiet_kiem: {
    name: 'Huyền Thiết Trọng Kiếm',
    color: '#ffd54f',
    category: 'weapon',
    bonusDmg: 34,
    qiCost: 18,
    swordColor: 0xffd54f,
    desc: 'Pháp khí huyền thiết dung hợp yêu đan, kiếm khí uy lực lớn (+34 Sát thương).',
  },
  xich_diem_bao: {
    name: 'Xích Diễm Liệt Hỏa Bào',
    color: '#ff7043',
    category: 'outfit',
    outfitId: 'xich_diem',
    desc: 'Trang phục tiên bào đỏ kim rực rỡ, mở khóa trong tủ trang phục.',
  },
}

export class Inventory {
  constructor() {
    this.items = {
      linh_moc: 0,
      linh_thach: 0,
      linh_thach_cao: 0,
      linh_thao: 0,
      thit_linh_thu: 0,
      yeu_dan: 0,
      yeu_dan_cao: 0,
      tu_khi_dan: 0,
      hoi_xuan_dan: 0,
      hoi_xuan_dan_cao: 0,
      thanh_phong_kiem: 0,
      huyen_thiet_kiem: 0,
      xich_diem_bao: 0,
    }
    this.equippedWeaponId = null
    this.equippedOutfitId = 'thanh_sam'
    this._listeners = new Set()
  }

  add(itemId, amount = 1) {
    if (!(itemId in this.items)) return
    this.items[itemId] += amount
    this._notify()
  }

  remove(itemId, amount = 1) {
    if (!this.has(itemId, amount)) return false
    this.items[itemId] -= amount
    if (this.items[itemId] <= 0 && this.equippedWeaponId === itemId) {
      this.equippedWeaponId = null
    }
    this._notify()
    return true
  }

  equipWeapon(itemId) {
    const def = ITEM_DEFS[itemId]
    if (!def || def.category !== 'weapon' || !this.has(itemId, 1)) return false
    this.equippedWeaponId = this.equippedWeaponId === itemId ? null : itemId
    this._notify()
    return true
  }

  setOutfit(outfitId) {
    this.equippedOutfitId = outfitId
    this._notify()
  }

  getEquippedWeapon() {
    if (!this.equippedWeaponId || !this.has(this.equippedWeaponId, 1)) return null
    return { id: this.equippedWeaponId, ...ITEM_DEFS[this.equippedWeaponId] }
  }

  has(itemId, amount = 1) {
    return (this.items[itemId] || 0) >= amount
  }

  getCount(itemId) {
    return this.items[itemId] || 0
  }

  onChange(callback) {
    this._listeners.add(callback)
    callback(this.items, this.equippedWeaponId, this.equippedOutfitId)
  }

  _notify() {
    for (const cb of this._listeners) {
      cb(this.items, this.equippedWeaponId, this.equippedOutfitId)
    }
  }
}