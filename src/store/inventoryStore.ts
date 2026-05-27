import { create } from 'zustand'
import { Item } from '../data/items'
import { RelicGrade } from '../data/relics'

export interface RelicPouch {
  crude:  number
  carved: number
  runed:  number
  forged: number
}

interface InventoryState {
  stashItems:   Item[]
  dungeonItems: Item[]
  relicPouch:   RelicPouch
  gold:         number

  addToStash:        (item: Item) => void
  removeFromStash:   (instanceId: string) => void
  addToDungeon:      (item: Item) => void
  clearDungeonItems: () => void
  mergeRunLoot:      () => void
  addGold:           (amount: number) => void
  spendGold:         (amount: number) => boolean
  addRelic:          (grade: RelicGrade, amount?: number) => void
  removeRelic:       (grade: RelicGrade, amount?: number) => boolean
  destroyRandomRelic:() => RelicGrade | null
  getTotalRelics:    () => number
  setStashItems:     (items: Item[]) => void
  setRelicPouch:     (pouch: RelicPouch) => void
  setGold:           (gold: number) => void
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  stashItems:   [],
  dungeonItems: [],
  relicPouch:   { crude: 0, carved: 0, runed: 0, forged: 0 },
  gold:         100,

  addToStash:   (item)  => set(s => ({ stashItems: [...s.stashItems, item] })),
  removeFromStash: (id) => set(s => ({ stashItems: s.stashItems.filter(i => i.instanceId !== id) })),
  addToDungeon: (item)  => set(s => ({ dungeonItems: [...s.dungeonItems, item] })),
  clearDungeonItems:    () => set({ dungeonItems: [] }),
  mergeRunLoot: ()      => set(s => ({ stashItems: [...s.stashItems, ...s.dungeonItems], dungeonItems: [] })),

  addGold:  (a) => set(s => ({ gold: s.gold + a })),
  spendGold: (a) => {
    if (get().gold < a) return false
    set(s => ({ gold: s.gold - a }))
    return true
  },

  addRelic: (grade, amount = 1) =>
    set(s => ({ relicPouch: { ...s.relicPouch, [grade]: s.relicPouch[grade] + amount } })),

  removeRelic: (grade, amount = 1) => {
    if (get().relicPouch[grade] < amount) return false
    set(s => ({ relicPouch: { ...s.relicPouch, [grade]: s.relicPouch[grade] - amount } }))
    return true
  },

  destroyRandomRelic: () => {
    const p = get().relicPouch
    const total = p.crude + p.carved + p.runed + p.forged
    if (total === 0) return null
    const pool: RelicGrade[] = []
    for (let i = 0; i < p.crude;  i++) pool.push('crude')
    for (let i = 0; i < p.carved; i++) pool.push('carved')
    for (let i = 0; i < p.runed;  i++) pool.push('runed')
    for (let i = 0; i < p.forged; i++) pool.push('forged')
    const victim = pool[Math.floor(Math.random() * pool.length)]
    set(s => ({ relicPouch: { ...s.relicPouch, [victim]: s.relicPouch[victim] - 1 } }))
    return victim
  },

  getTotalRelics: () => {
    const p = get().relicPouch
    return p.crude + p.carved + p.runed + p.forged
  },

  setStashItems:  (items) => set({ stashItems: items }),
  setRelicPouch:  (pouch) => set({ relicPouch: pouch }),
  setGold:        (gold)  => set({ gold }),
}))
