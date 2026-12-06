import { ITEM_DEFS } from './Inventory.js'

export const RECIPES = [
  {
    id: 'craft_tu_khi_dan',
    outputId: 'tu_khi_dan',
    outputQty: 1,
    tab: 'alchemy',
    title: 'Luyện Tụ Khí Đan',
    desc: 'Ngưng tụ linh khí giúp tăng 55 Tu Vi và hồi 20 Linh Lực.',
    costs: [
      { itemId: 'linh_thao', qty: 2 },
      { itemId: 'linh_thach', qty: 1 },
    ],
  },
  {
    id: 'craft_hoi_xuan_dan',
    outputId: 'hoi_xuan_dan',
    outputQty: 1,
    tab: 'alchemy',
    title: 'Luyện Hồi Xuân Đan',
    desc: 'Hồi phục 60 Sinh Mệnh khi giao chiến với yêu thú.',
    costs: [
      { itemId: 'linh_thao', qty: 2 },
      { itemId: 'thit_linh_thu', qty: 1 },
    ],
  },
  {
    id: 'craft_hoi_xuan_dan_cao',
    outputId: 'hoi_xuan_dan_cao',
    outputQty: 1,
    tab: 'alchemy',
    title: 'Luyện Cửu Chuyển Hồi Xuân Đan',
    desc: 'Thần đan chữa thương hiếm có, hồi 140 HP và trị thương đột phá.',
    costs: [
      { itemId: 'hoi_xuan_dan', qty: 2 },
      { itemId: 'linh_thao', qty: 3 },
    ],
  },
  {
    id: 'craft_linh_thach_cao',
    outputId: 'linh_thach_cao',
    outputQty: 1,
    tab: 'forge',
    title: 'Cô Đọng Cực Phẩm Linh Thạch',
    desc: 'Luyện hóa nhiều Linh Thạch thành Cực Phẩm Linh Thạch để đột phá.',
    costs: [
      { itemId: 'linh_thach', qty: 4 },
      { itemId: 'linh_thao', qty: 1 },
    ],
  },
  {
    id: 'craft_yeu_dan_cao',
    outputId: 'yeu_dan_cao',
    outputQty: 1,
    tab: 'alchemy',
    title: 'Ngưng Luyện Yêu Đan Cao Cấp',
    desc: 'Cô đặc Yêu Đan Sơ Cấp và Linh Thạch làm nguyên liệu đột phá đại cảnh giới.',
    costs: [
      { itemId: 'yeu_dan', qty: 3 },
      { itemId: 'linh_thach', qty: 2 },
    ],
  },
  {
    id: 'craft_thanh_phong_kiem',
    outputId: 'thanh_phong_kiem',
    outputQty: 1,
    tab: 'forge',
    title: 'Rèn Thanh Phong Phi Kiếm',
    desc: 'Phi kiếm linh hoạt, phóng kiếm khí tầm xa tiêu hao 12 Linh Lực.',
    costs: [
      { itemId: 'linh_moc', qty: 4 },
      { itemId: 'linh_thach', qty: 3 },
    ],
  },
  {
    id: 'craft_huyen_thiet_kiem',
    outputId: 'huyen_thiet_kiem',
    outputQty: 1,
    tab: 'forge',
    title: 'Rèn Huyền Thiết Trọng Kiếm',
    desc: 'Pháp khí thượng phẩm dung hợp yêu đan, kiếm khí sát thương cao.',
    costs: [
      { itemId: 'linh_moc', qty: 6 },
      { itemId: 'linh_thach', qty: 5 },
      { itemId: 'yeu_dan', qty: 1 },
    ],
  },
  {
    id: 'craft_xich_diem_bao',
    outputId: 'xich_diem_bao',
    outputQty: 1,
    tab: 'forge',
    title: 'May Xích Diễm Liệt Hỏa Bào',
    desc: 'Tiên bào đỏ son viền vàng kim, có giáp vai và vầng hào quang sau lưng.',
    costs: [
      { itemId: 'linh_thao', qty: 3 },
      { itemId: 'linh_thach', qty: 3 },
      { itemId: 'yeu_dan', qty: 1 },
    ],
  },
]

export class CraftingSystem {
  constructor(inventory) {
    this.inventory = inventory
  }

  canCraft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId)
    if (!recipe) return false
    return recipe.costs.every((c) => this.inventory.has(c.itemId, c.qty))
  }

  craft(recipeId) {
    const recipe = RECIPES.find((r) => r.id === recipeId)
    if (!recipe) return { ok: false, message: 'Công thức không tồn tại.' }
    if (!this.canCraft(recipeId)) {
      return { ok: false, message: 'Không đủ nguyên liệu!' }
    }

    for (const c of recipe.costs) {
      this.inventory.remove(c.itemId, c.qty)
    }
    this.inventory.add(recipe.outputId, recipe.outputQty)

    const outName = ITEM_DEFS[recipe.outputId]?.name || recipe.outputId
    return {
      ok: true,
      outputId: recipe.outputId,
      message: `Chế tạo thành công +${recipe.outputQty} ${outName}!`,
    }
  }
}