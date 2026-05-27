import { create } from 'zustand'

export interface MinimapRoom {
  id:          number
  x:           number
  y:           number
  w:           number
  h:           number
  type:        'combat' | 'loot' | 'puzzle' | 'empty' | 'start'
  explored:    boolean
  hasPortal:   boolean
  hasStairs:   boolean
  hasChest:    boolean
}

interface DungeonState {
  currentFloor:    number
  inDungeon:       boolean
  rooms:           MinimapRoom[]
  currentRoomId:   number
  enemiesKilled:   number
  totalEnemies:    number
  escalationPhase: number
  ruinProgress:    number
  ruinInterval:    number
  portalSpawned:   boolean

  enterDungeon:      (floor: number) => void
  exitDungeon:       () => void
  setRooms:          (rooms: MinimapRoom[]) => void
  setCurrentRoom:    (id: number) => void
  exploreRoom:       (id: number) => void
  incrementKills:    () => boolean   // returns true when portal should spawn
  setTotalEnemies:   (n: number) => void
  setEscalationPhase:(phase: number) => void
  setRuinProgress:   (p: number) => void
  setPortalSpawned:  (v: boolean) => void
  resetRuinProgress: () => void
}

export const useDungeonStore = create<DungeonState>((set, get) => ({
  currentFloor:    1,
  inDungeon:       false,
  rooms:           [],
  currentRoomId:   0,
  enemiesKilled:   0,
  totalEnemies:    0,
  escalationPhase: 0,
  ruinProgress:    0,
  ruinInterval:    10 * 60 * 1000,
  portalSpawned:   false,

  enterDungeon: (floor) => set({
    currentFloor: floor, inDungeon: true, enemiesKilled: 0,
    escalationPhase: 0, ruinProgress: 0, portalSpawned: false, rooms: [],
  }),
  exitDungeon: () => set({ inDungeon: false, rooms: [], ruinProgress: 0 }),

  setRooms:       (rooms) => set({ rooms }),
  setCurrentRoom: (id)    => set({ currentRoomId: id }),
  exploreRoom:    (id)    => set(s => ({
    rooms: s.rooms.map(r => r.id === id ? { ...r, explored: true } : r),
  })),

  incrementKills: () => {
    const s = get()
    const killed     = s.enemiesKilled + 1
    const threshold  = Math.ceil(s.totalEnemies * 0.6)
    const spawnPortal = !s.portalSpawned && killed >= threshold && s.totalEnemies > 0
    set({ enemiesKilled: killed, portalSpawned: s.portalSpawned || spawnPortal })
    return spawnPortal
  },

  setTotalEnemies:    (n)     => set({ totalEnemies: n }),
  setEscalationPhase: (phase) => set({ escalationPhase: phase }),
  setRuinProgress:    (p)     => set({ ruinProgress: Math.min(1, Math.max(0, p)) }),
  setPortalSpawned:   (v)     => set({ portalSpawned: v }),
  resetRuinProgress:  ()      => set({ ruinProgress: 0 }),
}))
