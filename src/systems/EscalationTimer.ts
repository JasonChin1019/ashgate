import { useDungeonStore } from '../store/dungeonStore'
import { EnemyType, getFloorEnemyTypes } from '../data/enemies'

const PHASE_TIMES = [0, 120, 240, 360, 480]  // seconds for phases 0-4

export class EscalationTimer {
  private elapsed    = 0
  private floor:     number
  private phase      = 0
  onSpawnWave: ((types: EnemyType[]) => void) | null = null
  onPhaseChange: ((phase: number) => void) | null = null
  private phaseTriggered = [false, false, false, false, false]

  constructor(floor: number) {
    this.floor = floor
    this.phaseTriggered[0] = true  // phase 0 is default
  }

  update(delta: number) {
    this.elapsed += delta
    const store = useDungeonStore.getState()

    let newPhase = 0
    for (let i = PHASE_TIMES.length - 1; i >= 0; i--) {
      if (this.elapsed >= PHASE_TIMES[i]) { newPhase = i; break }
    }

    if (newPhase !== this.phase) {
      this.phase = newPhase
      store.setEscalationPhase(newPhase)
      this.onPhaseChange?.(newPhase)
    }

    // Trigger wave spawns
    if (newPhase >= 2 && !this.phaseTriggered[2]) {
      this.phaseTriggered[2] = true
      this.triggerWave(getFloorEnemyTypes(this.floor).slice(0, 2))
    }
    if (newPhase >= 3 && !this.phaseTriggered[3]) {
      this.phaseTriggered[3] = true
      this.triggerWave(getFloorEnemyTypes(this.floor))
    }
    if (newPhase >= 4 && !this.phaseTriggered[4]) {
      this.phaseTriggered[4] = true
      const eliteTypes: EnemyType[] = this.floor >= 7
        ? ['elite_brute', 'elite_archer']
        : this.floor >= 5
          ? ['elite_grunt', 'elite_archer']
          : ['elite_grunt', 'elite_grunt']
      this.triggerWave(eliteTypes)
    }
  }

  private triggerWave(types: EnemyType[]) {
    this.onSpawnWave?.(types)
  }

  getPhase() { return this.phase }

  reset() {
    this.elapsed = 0
    this.phase   = 0
    this.phaseTriggered = [true, false, false, false, false]
    useDungeonStore.getState().setEscalationPhase(0)
  }
}
