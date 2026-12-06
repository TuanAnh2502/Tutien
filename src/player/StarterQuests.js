export const STARTER_QUEST_DEFS = [
    {
      id: 'q1_greet_village',
      title: '1. Chào hỏi Trưởng Lão & Dân Làng',
      desc: 'Làm quen đầu thôn và mở túi hành trang/môi trường quanh làng.',
      target: 1,
    },
    {
      id: 'q2_gather_herb_1',
      title: '2. Hái Linh Thảo Đầu Tiên',
      desc: 'Thu thập linh thảo/dược liệu ngoài thôn để làm quen hái dược.',
      target: 2,
    },
    {
      id: 'q3_gather_herb_2',
      title: '3. Thu Thập Dược Liệu Nhập Môn',
      desc: 'Hái thêm dược liệu/khoáng thạch phục vụ luyện đan & rèn kiếm.',
      target: 4,
    },
    {
      id: 'q4_practice_breath',
      title: '4. Cảm Nhận Linh Khí Thiên Địa',
      desc: 'Ngồi đả tọa điều tức (phím C) hoặc di chuyển khám phá linh mạch.',
      target: 1,
    },
    {
      id: 'q5_hunt_beast',
      title: '5. Thử Luyện Với Yêu Thú Nhỏ',
      desc: 'Hạ gục hoặc gây sát thương cho linh thú để rèn luyện tâm tính.',
      target: 1,
    },
  ]
  
  export class StarterQuestSystem {
    constructor(onCompleteAll) {
      this.onCompleteAll = onCompleteAll
      this.progress = Object.fromEntries(STARTER_QUEST_DEFS.map((q) => [q.id, 0]))
      this.completedAll = false
      this._listeners = new Set()
    }
  
    get completedCount() {
      return STARTER_QUEST_DEFS.filter((q) => (this.progress[q.id] || 0) >= q.target).length
    }
  
    get activeQuest() {
      return STARTER_QUEST_DEFS.find((q) => (this.progress[q.id] || 0) < q.target) || null
    }
  
    advance(questId, amount = 1) {
      if (this.completedAll) return false
      const def = STARTER_QUEST_DEFS.find((q) => q.id === questId)
      if (!def) return false
  
      const prev = this.progress[questId] || 0
      const next = Math.min(def.target, prev + amount)
      if (next === prev) return false
  
      this.progress[questId] = next
      const justFinishedQuest = next >= def.target
  
      if (this.completedCount >= STARTER_QUEST_DEFS.length && !this.completedAll) {
        this.completedAll = true
        if (typeof this.onCompleteAll === 'function') {
          this.onCompleteAll()
        }
      }
  
      this._notify()
      return justFinishedQuest
    }
  
    getSnapshot() {
      return {
        completedCount: this.completedCount,
        totalCount: STARTER_QUEST_DEFS.length,
        completedAll: this.completedAll,
        activeQuest: this.activeQuest
          ? {
              ...this.activeQuest,
              current: this.progress[this.activeQuest.id] || 0,
            }
          : null,
        quests: STARTER_QUEST_DEFS.map((q) => ({
          ...q,
          current: this.progress[q.id] || 0,
          done: (this.progress[q.id] || 0) >= q.target,
        })),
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