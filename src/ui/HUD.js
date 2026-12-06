import { ITEM_DEFS } from '../player/Inventory.js'
import { RECIPES } from '../player/Crafting.js'

export class HUD {
  constructor(inventory, craftingSystem, handlers = {}) {
    this.inventory = inventory
    this.craftingSystem = craftingSystem
    this.onUseItem = handlers.onUseItem
    this.onEquipWeapon = handlers.onEquipWeapon
    this.onEquipOutfit = handlers.onEquipOutfit
    this.onCraft = handlers.onCraft
    this.onBreakthrough = handlers.onBreakthrough
    this.onAllocateStat = handlers.onAllocateStat
    this.onHealInjury = handlers.onHealInjury
    this.onSave = handlers.onSave
    this.onResetSave = handlers.onResetSave

    this.isBagOpen = false
    this.isCraftOpen = false
    this._toastTimer = null

    this._injectStyles()
    this._buildDOM()

    this.inventory.onChange((items, equippedId, equippedOutfitId) => {
      this._renderItems(items, equippedId, equippedOutfitId)
      this._renderRecipes()
    })
  }

  _injectStyles() {
    const style = document.createElement('style')
    style.textContent = `
      .th-hud {
        position: fixed;
        inset: 0;
        pointer-events: none;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        color: #f5f5f5;
        user-select: none;
        z-index: 20;
      }
      .th-left-stack {
        position: absolute;
        top: 16px;
        left: 16px;
        width: 266px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .th-cult-box,
      .th-quest-box {
        background: rgba(16, 22, 32, 0.85);
        border: 1px solid rgba(212, 175, 55, 0.55);
        border-radius: 10px;
        padding: 10px 13px;
        backdrop-filter: blur(4px);
      }
      .th-realm-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        margin-bottom: 4px;
      }
      .th-realm-name {
        font-size: 13.5px;
        font-weight: 700;
        color: #ffd54f;
      }
      .th-env-tag {
        font-size: 11px;
        color: #b2ebf2;
        margin-bottom: 6px;
      }
      .th-med-badge {
        font-size: 10.5px;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(77, 208, 225, 0.22);
        color: #80deea;
        border: 1px solid rgba(77, 208, 225, 0.5);
        display: none;
        flex-shrink: 0;
      }
      .th-med-badge.active {
        display: inline-block;
      }
      .th-inj-badge {
        font-size: 10.5px;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(239, 83, 80, 0.24);
        color: #ff8a80;
        border: 1px solid rgba(239, 83, 80, 0.6);
        display: none;
        flex-shrink: 0;
      }
      .th-inj-badge.active {
        display: inline-block;
      }
      .th-stat-line {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-top: 6px;
        margin-bottom: 3px;
      }
      .th-bar-track {
        height: 7px;
        background: rgba(255, 255, 255, 0.14);
        border-radius: 999px;
        overflow: hidden;
      }
      .th-hp-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #e53935, #ff7043);
        transition: width 0.15s ease;
      }
      .th-qi-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #0288d1, #4dd0e1);
        transition: width 0.15s ease;
      }
      .th-stam-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #43a047, #9ccc65);
        transition: width 0.12s ease;
      }
      .th-exp-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #8e24aa, #f48fb1);
        transition: width 0.12s ease;
      }
      .th-attr-panel {
        margin-top: 8px;
        padding-top: 7px;
        border-top: 1px dashed rgba(255, 255, 255, 0.16);
        font-size: 11.5px;
      }
      .th-attr-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        color: #cfd8dc;
        margin-bottom: 5px;
      }
      .th-attr-pts {
        color: #ffd54f;
        font-weight: 700;
      }
      .th-attr-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .th-attr-btn {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 4px 7px;
        border-radius: 5px;
        border: 1px solid rgba(128, 222, 234, 0.45);
        background: rgba(38, 50, 68, 0.78);
        color: #e0f7fa;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        pointer-events: auto;
      }
      .th-attr-btn:hover:not(:disabled) {
        background: rgba(77, 208, 225, 0.25);
        border-color: #4dd0e1;
      }
      .th-attr-btn:disabled {
        opacity: 0.45;
        cursor: default;
      }
      .th-heal-btn {
        margin-top: 8px;
        width: 100%;
        padding: 6px 10px;
        border-radius: 6px;
        border: 1px solid #ff8a80;
        background: linear-gradient(90deg, #c62828, #e53935);
        color: #fff;
        font-weight: 700;
        font-size: 11.5px;
        cursor: pointer;
        pointer-events: auto;
        display: none;
      }
      .th-heal-btn.visible {
        display: block;
      }
      .th-bt-btn {
        margin-top: 8px;
        width: 100%;
        padding: 6px 10px;
        border-radius: 6px;
        border: 1px solid #ffd54f;
        background: linear-gradient(90deg, #b8860b, #d4af37);
        color: #14181f;
        font-weight: 700;
        font-size: 12px;
        cursor: pointer;
        pointer-events: auto;
        display: none;
      }
      .th-bt-btn.ready {
        display: block;
        animation: thPulse 1.3s infinite;
      }
      @keyframes thPulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.03); }
      }
      .th-quest-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12.5px;
        font-weight: 700;
        color: #ffe082;
        margin-bottom: 6px;
      }
      .th-quest-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 11px;
      }
      .th-quest-item {
        display: flex;
        justify-content: space-between;
        gap: 6px;
        color: #cfd8dc;
      }
      .th-quest-item.done {
        color: #80cbc4;
        text-decoration: line-through;
        opacity: 0.85;
      }
      .th-quest-footer {
        margin-top: 6px;
        padding-top: 5px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        font-size: 11px;
        color: #80deea;
      }
      .th-top-right {
        position: absolute;
        top: 16px;
        right: 16px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
      }
      .th-save-bar {
        display: flex;
        gap: 6px;
        pointer-events: auto;
      }
      .th-mini-btn {
        background: rgba(18, 24, 32, 0.85);
        color: #ffe082;
        border: 1px solid rgba(212, 175, 55, 0.55);
        border-radius: 6px;
        padding: 4px 9px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .th-mini-btn:hover {
        background: rgba(212, 175, 55, 0.22);
      }
      .th-quickbar {
        display: flex;
        flex-wrap: wrap;
        max-width: 640px;
        justify-content: flex-end;
        gap: 8px 12px;
        background: rgba(18, 24, 32, 0.78);
        border: 1px solid rgba(212, 175, 55, 0.45);
        border-radius: 8px;
        padding: 8px 14px;
        backdrop-filter: blur(4px);
      }
      .th-quick-item {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 12.5px;
      }
      .th-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        display: inline-block;
      }
      .th-boss-bar {
        position: absolute;
        top: 78px;
        left: 50%;
        transform: translateX(-50%);
        width: 340px;
        background: rgba(26, 14, 20, 0.86);
        border: 1px solid rgba(255, 112, 67, 0.75);
        border-radius: 8px;
        padding: 7px 12px;
        display: none;
      }
      .th-boss-bar.visible {
        display: block;
      }
      .th-boss-title {
        display: flex;
        justify-content: space-between;
        font-size: 12.5px;
        font-weight: 700;
        color: #ff8a65;
        margin-bottom: 4px;
      }
      .th-boss-fill {
        height: 8px;
        width: 100%;
        background: linear-gradient(90deg, #bf360c, #ff7043);
        border-radius: 999px;
        transition: width 0.15s ease;
      }
      .th-prompt {
        position: absolute;
        bottom: 24%;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 20, 28, 0.85);
        border: 1px solid #d4af37;
        padding: 8px 18px;
        border-radius: 20px;
        font-size: 15px;
        letter-spacing: 0.3px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
        transition: opacity 0.15s ease;
      }
      .th-prompt.hidden {
        opacity: 0;
      }
      .th-key {
        display: inline-block;
        background: #d4af37;
        color: #14181f;
        font-weight: 700;
        padding: 1px 7px;
        border-radius: 4px;
        margin-right: 6px;
      }
      .th-toast {
        position: absolute;
        bottom: 31%;
        left: 50%;
        transform: translateX(-50%);
        color: #ffe082;
        font-weight: 600;
        font-size: 15px;
        text-shadow: 0 2px 6px rgba(0, 0, 0, 0.85);
        opacity: 0;
        transition: opacity 0.25s ease;
      }
      .th-toast.show {
        opacity: 1;
      }
      .th-modal {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 440px;
        max-height: 78vh;
        overflow-y: auto;
        background: rgba(20, 26, 36, 0.96);
        border: 2px solid #c5a059;
        border-radius: 10px;
        padding: 18px 20px;
        pointer-events: auto;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7);
      }
      .th-modal.hidden {
        display: none;
      }
      .th-modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid rgba(197, 160, 89, 0.35);
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      .th-modal-title {
        font-size: 18px;
        font-weight: 700;
        color: #f3d285;
      }
      .th-close-btn {
        background: transparent;
        border: 1px solid rgba(255, 255, 255, 0.3);
        color: #ddd;
        border-radius: 4px;
        padding: 2px 8px;
        cursor: pointer;
      }
      .th-close-btn:hover {
        background: rgba(255, 255, 255, 0.12);
      }
      .th-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .th-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        background: rgba(255, 255, 255, 0.05);
        padding: 10px 12px;
        border-radius: 6px;
        border-left: 3px solid #c5a059;
      }
      .th-desc {
        font-size: 12px;
        color: #b0bec5;
        margin-top: 2px;
      }
      .th-cost-line {
        font-size: 11.5px;
        color: #90caf9;
        margin-top: 4px;
      }
      .th-row-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .th-count {
        font-size: 14px;
        font-weight: 700;
        color: #ffd54f;
      }
      .th-action-btn {
        padding: 5px 9px;
        font-size: 11.5px;
        font-weight: 700;
        border-radius: 4px;
        border: 1px solid rgba(255, 213, 79, 0.7);
        background: rgba(255, 213, 79, 0.16);
        color: #ffe082;
        cursor: pointer;
      }
      .th-action-btn.equipped {
        background: rgba(77, 208, 225, 0.25);
        border-color: #4dd0e1;
        color: #80deea;
      }
      .th-action-btn:hover:not(:disabled) {
        background: rgba(255, 213, 79, 0.34);
      }
      .th-action-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .th-controls-tip {
        position: absolute;
        bottom: 14px;
        left: 16px;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.75);
        background: rgba(0, 0, 0, 0.45);
        padding: 6px 10px;
        border-radius: 6px;
      }
      .th-req-box {
        margin-top: 7px;
        padding: 6px 8px;
        border-radius: 6px;
        background: rgba(255, 213, 79, 0.08);
        border: 1px solid rgba(255, 213, 79, 0.35);
        font-size: 11px;
        line-height: 1.45;
        color: #ffe082;
        display: none;
      }
      .th-req-box.visible {
        display: block;
      }
    `
    document.head.appendChild(style)
  }

  _buildDOM() {
    this.root = document.createElement('div')
    this.root.className = 'th-hud'

    this.leftStack = document.createElement('div')
    this.leftStack.className = 'th-left-stack'

    this.cultBox = document.createElement('div')
    this.cultBox.className = 'th-cult-box'
    this.cultBox.innerHTML = `
      <div class="th-realm-row">
        <span class="th-realm-name" id="th-realm-name">Phàm Nhân (Lv 0)</span>
        <span class="th-inj-badge" id="th-inj-badge">Trọng Thương</span>
        <span class="th-med-badge" id="th-med-badge">Đang Đả Tọa</span>
      </div>
      <div class="th-env-tag" id="th-env-tag">Ban Ngày • Linh khí thường</div>

      <div class="th-stat-line"><span>Sinh Mệnh</span><strong id="th-hp-text">100 / 100</strong></div>
      <div class="th-bar-track"><div class="th-hp-fill" id="th-hp-fill"></div></div>

      <div class="th-stat-line"><span>Linh Lực</span><strong id="th-qi-text">80 / 80</strong></div>
      <div class="th-bar-track"><div class="th-qi-fill" id="th-qi-fill"></div></div>

      <div class="th-stat-line"><span>Thể Lực</span><strong id="th-stam-text">100 / 100</strong></div>
      <div class="th-bar-track"><div class="th-stam-fill" id="th-stam-fill"></div></div>

      <div class="th-stat-line"><span>Tu Vi</span><strong id="th-exp-text">0 / 0</strong></div>
      <div class="th-bar-track"><div class="th-exp-fill" id="th-exp-fill"></div></div>

      <div class="th-attr-panel">
        <div class="th-attr-header">
          <span>Thuộc tính tự do</span>
          <span class="th-attr-pts" id="th-stat-points">0 điểm</span>
        </div>
        <div class="th-attr-grid">
          <button class="th-attr-btn" id="th-add-phy" type="button">
            <span>Thể Chất: <strong id="th-phy-val">0</strong></span>
            <span>+1</span>
          </button>
          <button class="th-attr-btn" id="th-add-spi" type="button">
            <span>Tinh Thần: <strong id="th-spi-val">0</strong></span>
            <span>+1</span>
          </button>
        </div>
      </div>
      <div class="th-req-box" id="th-req-box"></div>
      <button class="th-heal-btn" id="th-heal-btn" type="button">CHỮA THƯƠNG HỒI PHỤC</button>
      <button class="th-bt-btn" id="th-bt-btn" type="button">ĐỘT PHÁ CẢNH GIỚI [B]</button>
    `
    this.reqBoxEl = this.cultBox.querySelector('#th-req-box')

    this.questBox = document.createElement('div')
    this.questBox.className = 'th-quest-box'
    this.questBox.innerHTML = `
      <div class="th-quest-header">
        <span>Nhiệm Vụ Nhập Môn</span>
        <span id="th-quest-progress">0 / 5</span>
      </div>
      <div class="th-quest-list" id="th-quest-list"></div>
      <div class="th-quest-footer" id="th-quest-footer">Hoàn thành đủ 5 nhiệm vụ để nhận Bí Kíp Luyện Khí.</div>
    `

    this.leftStack.append(this.cultBox, this.questBox)

    this.realmNameEl = this.cultBox.querySelector('#th-realm-name')
    this.injBadgeEl = this.cultBox.querySelector('#th-inj-badge')
    this.medBadgeEl = this.cultBox.querySelector('#th-med-badge')
    this.envTagEl = this.cultBox.querySelector('#th-env-tag')
    this.hpTextEl = this.cultBox.querySelector('#th-hp-text')
    this.hpFillEl = this.cultBox.querySelector('#th-hp-fill')
    this.qiTextEl = this.cultBox.querySelector('#th-qi-text')
    this.qiFillEl = this.cultBox.querySelector('#th-qi-fill')
    this.stamTextEl = this.cultBox.querySelector('#th-stam-text')
    this.stamFillEl = this.cultBox.querySelector('#th-stam-fill')
    this.expTextEl = this.cultBox.querySelector('#th-exp-text')
    this.expFillEl = this.cultBox.querySelector('#th-exp-fill')
    this.statPointsEl = this.cultBox.querySelector('#th-stat-points')
    this.phyValEl = this.cultBox.querySelector('#th-phy-val')
    this.spiValEl = this.cultBox.querySelector('#th-spi-val')
    this.addPhyBtn = this.cultBox.querySelector('#th-add-phy')
    this.addSpiBtn = this.cultBox.querySelector('#th-add-spi')
    this.healBtnEl = this.cultBox.querySelector('#th-heal-btn')
    this.btBtnEl = this.cultBox.querySelector('#th-bt-btn')

    this.questProgressEl = this.questBox.querySelector('#th-quest-progress')
    this.questListEl = this.questBox.querySelector('#th-quest-list')
    this.questFooterEl = this.questBox.querySelector('#th-quest-footer')

    this.addPhyBtn.addEventListener('click', () => {
      if (this.onAllocateStat) this.onAllocateStat('physique')
    })
    this.addSpiBtn.addEventListener('click', () => {
      if (this.onAllocateStat) this.onAllocateStat('spirit')
    })
    this.healBtnEl.addEventListener('click', () => {
      if (this.onHealInjury) this.onHealInjury()
    })
    this.btBtnEl.addEventListener('click', () => {
      if (this.onBreakthrough) this.onBreakthrough()
    })

    this.topRight = document.createElement('div')
    this.topRight.className = 'th-top-right'

    this.saveBar = document.createElement('div')
    this.saveBar.className = 'th-save-bar'
    this.saveBar.innerHTML = `
      <button class="th-mini-btn" id="th-save-btn" type="button">Lưu tiến trình</button>
      <button class="th-mini-btn" id="th-reset-btn" type="button">Chơi lại từ đầu</button>
    `
    this.saveBar.querySelector('#th-save-btn').addEventListener('click', () => {
      if (this.onSave) this.onSave()
    })
    this.saveBar.querySelector('#th-reset-btn').addEventListener('click', () => {
      if (this.onResetSave) this.onResetSave()
    })

    this.quickbar = document.createElement('div')
    this.quickbar.className = 'th-quickbar'
    this.topRight.append(this.saveBar, this.quickbar)

    this.bossBar = document.createElement('div')
    this.bossBar.className = 'th-boss-bar'
    this.bossBar.innerHTML = `
      <div class="th-boss-title"><span id="th-boss-name">Hỏa Kỳ Yêu Vương</span><span id="th-boss-hp">260 / 260</span></div>
      <div class="th-bar-track"><div class="th-boss-fill" id="th-boss-fill"></div></div>
    `
    this.bossNameEl = this.bossBar.querySelector('#th-boss-name')
    this.bossHpEl = this.bossBar.querySelector('#th-boss-hp')
    this.bossFillEl = this.bossBar.querySelector('#th-boss-fill')

    this.promptEl = document.createElement('div')
    this.promptEl.className = 'th-prompt hidden'

    this.toastEl = document.createElement('div')
    this.toastEl.className = 'th-toast'

    this.bagModal = document.createElement('div')
    this.bagModal.className = 'th-modal hidden'
    this.bagModal.innerHTML = `
      <div class="th-modal-header">
        <span class="th-modal-title">Túi Trữ Vật (Phím I)</span>
        <button class="th-close-btn" type="button">Đóng</button>
      </div>
      <div class="th-list"></div>
    `
    this.bagListEl = this.bagModal.querySelector('.th-list')
    this.bagModal.querySelector('.th-close-btn').addEventListener('click', () => {
      this.setBagOpen(false)
    })

    this.bagListEl.addEventListener('click', (event) => {
      const btn = event.target.closest('.th-action-btn')
      if (!btn || btn.disabled) return
      const { action, itemId, outfitId } = btn.dataset
      if (action === 'use' && this.onUseItem) this.onUseItem(itemId)
      if (action === 'equip' && this.onEquipWeapon) this.onEquipWeapon(itemId)
      if (action === 'outfit' && this.onEquipOutfit) this.onEquipOutfit(outfitId)
    })

    this.craftModal = document.createElement('div')
    this.craftModal.className = 'th-modal hidden'
    this.craftModal.innerHTML = `
      <div class="th-modal-header">
        <span class="th-modal-title">Luyện Đan & Chế Tạo (Phím H)</span>
        <button class="th-close-btn" type="button">Đóng</button>
      </div>
      <div class="th-list"></div>
    `
    this.craftListEl = this.craftModal.querySelector('.th-list')
    this.craftModal.querySelector('.th-close-btn').addEventListener('click', () => {
      this.setCraftOpen(false)
    })

    this.craftListEl.addEventListener('click', (event) => {
      const btn = event.target.closest('.th-action-btn')
      if (!btn || btn.disabled) return
      const recipeId = btn.dataset.recipeId
      if (recipeId && this.onCraft) this.onCraft(recipeId)
    })

    const tip = document.createElement('div')
    tip.className = 'th-controls-tip'
    tip.textContent =
      'WASD: Di chuyển | Space: Nhảy | G: Ngự kiếm | Shift: Lướt gió | C (giữ): Đả tọa | B: Đột phá | E: Thu thập | F: Tấn công | I: Túi đồ | H: Luyện đan & Rèn'

    this.root.append(
      this.leftStack,
      this.topRight,
      this.bossBar,
      this.promptEl,
      this.toastEl,
      this.bagModal,
      this.craftModal,
      tip,
    )
    document.body.appendChild(this.root)
  }

  setEnvironmentInfo(text) {
    this.envTagEl.textContent = text
  }

  setBossStatus(info) {
    if (!info) {
      this.bossBar.classList.remove('visible')
      return
    }
    this.bossBar.classList.add('visible')
    this.bossNameEl.textContent = info.name
    this.bossHpEl.textContent = `${Math.ceil(info.hp)} / ${info.maxHp}`
    this.bossFillEl.style.width = `${Math.max(0, Math.min(100, (info.hp / info.maxHp) * 100))}%`
  }

  updateCultivation(snap) {
    this.realmNameEl.textContent = snap.realmTitle || snap.realmName || 'Phàm Nhân'
    this.injBadgeEl.classList.toggle('active', Boolean(snap.injured))
    this.medBadgeEl.classList.toggle('active', Boolean(snap.isMeditating))

    const hp = Math.round(snap.hp)
    this.hpTextEl.textContent = `${hp} / ${snap.maxHp}`
    this.hpFillEl.style.width = `${Math.max(0, Math.min(100, (hp / Math.max(1, snap.maxHp)) * 100))}%`

    const qi = Math.round(snap.qi)
    this.qiTextEl.textContent = `${qi} / ${snap.maxQi}`
    this.qiFillEl.style.width = `${Math.max(0, Math.min(100, (qi / Math.max(1, snap.maxQi)) * 100))}%`

    const stam = Math.round(snap.stamina)
    this.stamTextEl.textContent = `${stam} / ${snap.maxStamina}`
    this.stamFillEl.style.width = `${Math.max(0, Math.min(100, (stam / Math.max(1, snap.maxStamina)) * 100))}%`

    const maxExp = snap.maxExp ?? snap.needExp ?? 0
    if (!snap.hasQiManual) {
      this.expTextEl.textContent = 'Chưa có Bí Kíp'
      this.expFillEl.style.width = '0%'
    } else if (snap.isMaxRealm) {
      this.expTextEl.textContent = 'Đỉnh Phong'
      this.expFillEl.style.width = '100%'
    } else {
      const exp = Math.floor(snap.exp)
      this.expTextEl.textContent = `${exp} / ${maxExp}`
      this.expFillEl.style.width = `${Math.max(0, Math.min(100, maxExp > 0 ? (exp / maxExp) * 100 : 0))}%`
    }

    const pts = snap.statPoints ?? 0
    this.phyValEl.textContent = String(snap.physique ?? 0)
    this.spiValEl.textContent = String(snap.spirit ?? 0)
    this.statPointsEl.textContent = `${pts} điểm`
    this.addPhyBtn.disabled = pts <= 0
    this.addSpiBtn.disabled = pts <= 0

    this.healBtnEl.classList.toggle('visible', Boolean(snap.injured))
    this.btBtnEl.classList.toggle('ready', Boolean(snap.canBreakthrough) && !snap.injured)

    // Hiển thị tài nguyên đột phá / chữa thương khi đủ điều kiện
    const req = snap.breakthroughRequirements
    if (this.reqBoxEl && req && (snap.canBreakthrough || snap.injured)) {
      const renderItems = (list) =>
        (list || [])
          .map((item) => {
            const name = ITEM_DEFS[item.itemId]?.name || item.itemId
            const have = this.inventory.getCount(item.itemId)
            const color = have >= item.quantity ? '#a5d6a7' : '#ef9a9a'
            return `<span style="color:${color}">${name}: ${have}/${item.quantity}</span>`
          })
          .join(' • ')

      const lines = []
      if (snap.canBreakthrough && !snap.injured) {
        const pct = Math.round((snap.breakthroughChance || 0) * 100)
        lines.push(`Tỷ lệ đột phá: <strong>${pct}%</strong>`)
        lines.push(`Cần: ${renderItems(req.materials)}`)
      }
      if (snap.injured) {
        lines.push(`Chữa thương: ${renderItems(req.healingMaterials)}`)
      }

      this.reqBoxEl.innerHTML = lines.join('<br>')
      this.reqBoxEl.classList.add('visible')
    } else if (this.reqBoxEl) {
      this.reqBoxEl.innerHTML = ''
      this.reqBoxEl.classList.remove('visible')
    }
  }

  updateStarterQuests(qSnap) {
    if (!qSnap) return
    this.questProgressEl.textContent = `${qSnap.completedCount} / ${qSnap.totalCount}`
    this.questListEl.innerHTML = (qSnap.quests || [])
      .map(
        (q) => `
        <div class="th-quest-item ${q.done ? 'done' : ''}">
          <span>${q.title}</span>
          <span>${Math.min(q.current, q.target)}/${q.target}</span>
        </div>
      `,
      )
      .join('')

    if (qSnap.completedAll) {
      this.questFooterEl.textContent = 'Đã nhận Bí Kíp Luyện Khí — có thể tu luyện tích lũy Tu Vi!'
    } else {
      this.questFooterEl.textContent = 'Hoàn thành đủ 5 nhiệm vụ để nhận Bí Kíp Luyện Khí.'
    }
  }

  _renderItems(items, equippedId, equippedOutfitId) {
    this.quickbar.innerHTML = Object.entries(ITEM_DEFS)
      .map(
        ([id, def]) => `
        <div class="th-quick-item">
          <span class="th-dot" style="background:${def.color}"></span>
          <span>${def.name}: <strong>${items[id] || 0}</strong></span>
        </div>
      `,
      )
      .join('')

    this.bagListEl.innerHTML = Object.entries(ITEM_DEFS)
      .map(([id, def]) => {
        const count = items[id] || 0
        let btnHtml = ''
        if (def.category === 'consumable') {
          btnHtml = `<button class="th-action-btn" type="button" data-action="use" data-item-id="${id}" ${count <= 0 ? 'disabled' : ''}>${def.useLabel}</button>`
        } else if (def.category === 'weapon') {
          const isEquipped = equippedId === id && count > 0
          const label = isEquipped ? 'Đang dùng (Tháo)' : 'Trang bị'
          btnHtml = `<button class="th-action-btn ${isEquipped ? 'equipped' : ''}" type="button" data-action="equip" data-item-id="${id}" ${count <= 0 ? 'disabled' : ''}>${label}</button>`
        } else if (def.category === 'outfit') {
          const isWearing = equippedOutfitId === def.outfitId && count > 0
          btnHtml = `<button class="th-action-btn ${isWearing ? 'equipped' : ''}" type="button" data-action="outfit" data-outfit-id="${def.outfitId}" ${count <= 0 ? 'disabled' : ''}>${isWearing ? 'Đang mặc' : 'Mặc bào'}</button>`
        }

        return `
        <div class="th-row" style="border-left-color:${def.color}">
          <div>
            <div style="font-weight:600; color:${def.color}">${def.name}</div>
            <div class="th-desc">${def.desc}</div>
          </div>
          <div class="th-row-right">
            <span class="th-count">x${count}</span>
            ${btnHtml}
          </div>
        </div>
      `
      })
      .join('')
  }

  _renderRecipes() {
    this.craftListEl.innerHTML = RECIPES.map((r) => {
      const outDef = ITEM_DEFS[r.outputId]
      const canMake = this.craftingSystem.canCraft(r.id)
      const costText = r.costs
        .map((c) => {
          const def = ITEM_DEFS[c.itemId]
          const have = this.inventory.getCount(c.itemId)
          return `${def?.name || c.itemId}: ${have}/${c.qty}`
        })
        .join(' • ')

      return `
        <div class="th-row" style="border-left-color:${outDef?.color || '#c5a059'}">
          <div>
            <div style="font-weight:700; color:${outDef?.color || '#ffd54f'}">${r.title}</div>
            <div class="th-desc">${r.desc}</div>
            <div class="th-cost-line">Nguyên liệu: ${costText}</div>
          </div>
          <div class="th-row-right">
            <button class="th-action-btn" type="button" data-recipe-id="${r.id}" ${canMake ? '' : 'disabled'}>Chế tạo</button>
          </div>
        </div>
      `
    }).join('')
  }

  setInteractPrompt(htmlOrNull) {
    if (!htmlOrNull) {
      this.promptEl.classList.add('hidden')
      return
    }
    this.promptEl.innerHTML = htmlOrNull
    this.promptEl.classList.remove('hidden')
  }

  showToast(message) {
    this.toastEl.textContent = message
    this.toastEl.classList.add('show')
    clearTimeout(this._toastTimer)
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('show')
    }, 1800)
  }

  _syncPointerLockOnModalToggle() {
    const anyOpen = this.isBagOpen || this.isCraftOpen
    if (anyOpen && document.pointerLockElement) {
      document.exitPointerLock()
    } else if (!anyOpen && document.pointerLockElement !== document.querySelector('canvas')) {
      const canvas = document.querySelector('canvas')
      if (canvas && canvas.requestPointerLock) {
        canvas.requestPointerLock()
      }
    }
  }

  setBagOpen(open) {
    this.isBagOpen = open
    if (open) this.isCraftOpen = false
    this.bagModal.classList.toggle('hidden', !this.isBagOpen)
    this.craftModal.classList.toggle('hidden', !this.isCraftOpen)
    this._syncPointerLockOnModalToggle()
  }

  setCraftOpen(open) {
    this.isCraftOpen = open
    if (open) this.isBagOpen = false
    this.craftModal.classList.toggle('hidden', !this.isCraftOpen)
    this.bagModal.classList.toggle('hidden', !this.isBagOpen)
    if (open) this._renderRecipes()
    this._syncPointerLockOnModalToggle()
  }

  toggleBag() {
    this.setBagOpen(!this.isBagOpen)
    return this.isBagOpen
  }

  toggleCraft() {
    this.setCraftOpen(!this.isCraftOpen)
    return this.isCraftOpen
  }
}