import { create } from 'zustand'
import { Item, getItemStats } from '../data/items'

export interface EquippedGear {
  weapon:    Item | null
  armor:     Item | null
  boots:     Item | null
  accessory: Item | null
}

export interface PlayerStats {
  maxHp:     number
  currentHp: number
  attack:    number
  defense:   number
  speed:     number
}

export function computeStats(gear: EquippedGear): Omit<PlayerStats, 'currentHp'> {
  let attack = 5, defense = 0, speed = 5, maxHp = 50
  for (const item of Object.values(gear)) {
    if (!item) continue
    const s = getItemStats(item)
    attack  += s.attack
    defense += s.defense
    speed   += s.speed
    maxHp   += s.maxHp
  }
  return { maxHp, attack, defense, speed: Math.max(2, speed) }
}

interface PlayerState {
  gear:        EquippedGear
  stats:       PlayerStats
  equip:       (item: Item) => void
  unequip:     (slot: keyof EquippedGear) => void
  setCurrentHp:(hp: number) => void
  takeDamage:  (dmg: number) => void
  healFull:    () => void
  setGear:     (gear: EquippedGear) => void
  isAlive:     () => boolean
}

const EMPTY_GEAR: EquippedGear = { weapon: null, armor: null, boots: null, accessory: null }

export const usePlayerStore = create<PlayerState>((set, get) => ({
  gear:  EMPTY_GEAR,
  stats: { ...computeStats(EMPTY_GEAR), currentHp: 50 },

  equip: (item) => set(state => {
    const gear  = { ...state.gear, [item.type]: item }
    const base  = computeStats(gear)
    const delta = base.maxHp - computeStats(state.gear).maxHp
    return { gear, stats: { ...base, currentHp: Math.min(state.stats.currentHp + Math.max(0, delta), base.maxHp) } }
  }),

  unequip: (slot) => set(state => {
    const gear  = { ...state.gear, [slot]: null }
    const base  = computeStats(gear)
    return { gear, stats: { ...base, currentHp: Math.min(state.stats.currentHp, base.maxHp) } }
  }),

  setCurrentHp: (hp) => set(state => ({ stats: { ...state.stats, currentHp: Math.max(0, Math.min(hp, state.stats.maxHp)) } })),

  takeDamage: (dmg) => set(state => {
    const reduced = Math.max(1, dmg - state.stats.defense)
    return { stats: { ...state.stats, currentHp: Math.max(0, state.stats.currentHp - reduced) } }
  }),

  healFull: () => set(state => ({ stats: { ...state.stats, currentHp: state.stats.maxHp } })),

  setGear: (gear) => set(() => {
    const base = computeStats(gear)
    return { gear, stats: { ...base, currentHp: base.maxHp } }
  }),

  isAlive: () => get().stats.currentHp > 0,
}))
