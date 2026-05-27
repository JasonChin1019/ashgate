import { useDungeonStore } from '../store/dungeonStore'
import { useInventoryStore } from '../store/inventoryStore'
import { getRuinInterval, RELIC_INFO, RelicGrade } from '../data/relics'

export class RuinTimer {
  private elapsed  = 0
  private interval: number
  private floor:    number
  onRuinTrigger: ((destroyed: RelicGrade | null) => void) | null = null

  constructor(floor: number) {
    this.floor    = floor
    this.interval = getRuinInterval(floor)
  }

  update(delta: number) {
    const store = useDungeonStore.getState()
    if (!store.inDungeon) return

    this.elapsed += delta * 1000
    const progress = this.elapsed / this.interval
    store.setRuinProgress(progress)

    if (this.elapsed >= this.interval) {
      this.elapsed = 0
      store.resetRuinProgress()
      const destroyed = useInventoryStore.getState().destroyRandomRelic()
      this.onRuinTrigger?.(destroyed)
    }
  }

  reset() {
    this.elapsed = 0
    useDungeonStore.getState().resetRuinProgress()
  }

  dispose() { /* nothing */ }
}
