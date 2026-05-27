import { usePlayerStore, EquippedGear } from '../store/playerStore'
import { useInventoryStore, RelicPouch } from '../store/inventoryStore'
import { useHubStore } from '../store/hubStore'
import { Item } from '../data/items'

const KEYS = {
  hub:         'ashgate_hub',
  player:      'ashgate_player',
  runSnapshot: 'ashgate_run_snapshot',
}

interface HubSave {
  level: number
  stashItems: Item[]
  gold: number
  relicPouch: RelicPouch
}

interface PlayerSave {
  equippedGear: EquippedGear
}

interface RunSnapshot {
  gear: EquippedGear
  dungeonItems: Item[]
}

export function saveGame() {
  const inv = useInventoryStore.getState()
  const hub = useHubStore.getState()
  const player = usePlayerStore.getState()

  const hubSave: HubSave = {
    level: hub.level,
    stashItems: inv.stashItems,
    gold: inv.gold,
    relicPouch: inv.relicPouch,
  }
  const playerSave: PlayerSave = { equippedGear: player.gear }

  localStorage.setItem(KEYS.hub,    JSON.stringify(hubSave))
  localStorage.setItem(KEYS.player, JSON.stringify(playerSave))
}

export function loadGame() {
  const rawHub = localStorage.getItem(KEYS.hub)
  const rawPlayer = localStorage.getItem(KEYS.player)

  if (rawHub) {
    const save: HubSave = JSON.parse(rawHub)
    useHubStore.getState().setLevel(save.level)
    useInventoryStore.getState().setStashItems(save.stashItems)
    useInventoryStore.getState().setGold(save.gold)
    useInventoryStore.getState().setRelicPouch(save.relicPouch)
  }
  if (rawPlayer) {
    const save: PlayerSave = JSON.parse(rawPlayer)
    usePlayerStore.getState().setGear(save.equippedGear)
  }
}

export function snapshotRun() {
  const player = usePlayerStore.getState()
  const inv    = useInventoryStore.getState()
  const snap: RunSnapshot = { gear: player.gear, dungeonItems: inv.dungeonItems }
  localStorage.setItem(KEYS.runSnapshot, JSON.stringify(snap))
}

export function clearRunSnapshot() {
  localStorage.removeItem(KEYS.runSnapshot)
}

export function getRunSnapshot(): RunSnapshot | null {
  const raw = localStorage.getItem(KEYS.runSnapshot)
  return raw ? JSON.parse(raw) : null
}

export function applyDeath() {
  const snap = getRunSnapshot()
  if (!snap) return null

  // Destroy all equipped gear and dungeon items
  usePlayerStore.getState().setGear({ weapon: null, armor: null, boots: null, accessory: null })
  useInventoryStore.getState().clearDungeonItems()
  clearRunSnapshot()

  saveGame()
  return snap
}

export function applySuccessfulReturn() {
  useInventoryStore.getState().mergeRunLoot()
  clearRunSnapshot()
  saveGame()
}
