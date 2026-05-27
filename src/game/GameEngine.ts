import * as THREE from 'three'
import { HubScene } from './HubScene'
import { DungeonScene } from './DungeonScene'
import { input } from '../systems/InputManager'
import { loadGame, saveGame, snapshotRun, applyDeath, applySuccessfulReturn } from '../systems/Persistence'
import { usePlayerStore } from '../store/playerStore'
import { RelicGrade } from '../data/relics'
import { EquippedGear } from '../store/playerStore'

type GamePhase = 'hub' | 'dungeon' | 'death'

export interface GameCallbacks {
  onPhaseChange:      (phase: GamePhase) => void
  onZoneEnter:        (zone: string | null) => void
  onRuinEvent:        (destroyed: RelicGrade | null) => void
  onEscalationPhase:  (phase: number) => void
  onDeathData:        (lostGear: EquippedGear) => void
}

export class GameEngine {
  renderer: THREE.WebGLRenderer
  camera:   THREE.PerspectiveCamera
  private clock = new THREE.Clock()
  private hub:    HubScene | null = null
  private dungeon: DungeonScene | null = null
  private phase:  GamePhase = 'hub'
  private raf:    number = 0
  private callbacks: GameCallbacks

  constructor(canvas: HTMLCanvasElement, callbacks: GameCallbacks) {
    this.callbacks = callbacks

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(window.devicePixelRatio)
    this.renderer.shadowMap.enabled = true
    this.renderer.setSize(window.innerWidth, window.innerHeight)

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200)

    input.init()
    loadGame()

    this.enterHub()
    this.startLoop()

    window.addEventListener('resize', this.onResize)
  }

  private enterHub() {
    this.dungeon?.dispose()
    this.dungeon = null
    this.hub     = new HubScene(this.camera)
    this.phase   = 'hub'

    this.hub.onZoneEnter    = (zone) => this.callbacks.onZoneEnter(zone)
    this.hub.onZoneInteract = (zone) => {
      if (zone === 'dungeon') {
        // Delegate to UI — game waits for UI to call enterDungeon(floor)
        this.callbacks.onPhaseChange('hub')
      }
    }

    usePlayerStore.getState().healFull()
    this.callbacks.onPhaseChange('hub')
    this.callbacks.onZoneEnter(null)
  }

  enterDungeon(floor: number) {
    this.hub?.dispose()
    this.hub    = null
    this.dungeon = new DungeonScene(this.camera, floor)
    this.phase   = 'dungeon'

    snapshotRun()

    this.dungeon.onReturnToHub = () => {
      applySuccessfulReturn()
      saveGame()
      this.enterHub()
    }
    this.dungeon.onDescend = (next) => {
      applySuccessfulReturn()
      this.dungeon?.dispose()
      this.dungeon = null
      this.enterDungeonInternal(next)
    }
    this.dungeon.onPlayerDeath = () => {
      const snap = applyDeath()
      this.phase = 'death'
      this.callbacks.onDeathData(snap?.gear ?? { weapon: null, armor: null, boots: null, accessory: null })
      this.callbacks.onPhaseChange('death')
    }
    this.dungeon.onRuinEvent    = (d) => this.callbacks.onRuinEvent(d)
    this.dungeon.onEscalationPhase = (p) => this.callbacks.onEscalationPhase(p)

    this.callbacks.onZoneEnter(null)
    this.callbacks.onPhaseChange('dungeon')
  }

  private enterDungeonInternal(floor: number) {
    this.dungeon = new DungeonScene(this.camera, floor)
    this.phase   = 'dungeon'
    snapshotRun()

    this.dungeon.onReturnToHub = () => {
      applySuccessfulReturn()
      saveGame()
      this.enterHub()
    }
    this.dungeon.onDescend = (next) => {
      applySuccessfulReturn()
      this.dungeon?.dispose()
      this.dungeon = null
      this.enterDungeonInternal(next)
    }
    this.dungeon.onPlayerDeath = () => {
      const snap = applyDeath()
      this.phase = 'death'
      this.callbacks.onDeathData(snap?.gear ?? { weapon: null, armor: null, boots: null, accessory: null })
      this.callbacks.onPhaseChange('death')
    }
    this.dungeon.onRuinEvent    = (d) => this.callbacks.onRuinEvent(d)
    this.dungeon.onEscalationPhase = (p) => this.callbacks.onEscalationPhase(p)
  }

  returnToHubAfterDeath() {
    this.enterHub()
  }

  private startLoop() {
    const loop = () => {
      this.raf = requestAnimationFrame(loop)
      const delta = Math.min(this.clock.getDelta(), 0.1)

      if (this.phase === 'hub' && this.hub) {
        this.hub.update(delta)
        this.renderer.render(this.hub.scene, this.camera)
      } else if ((this.phase === 'dungeon' || this.phase === 'death') && this.dungeon) {
        if (this.phase === 'dungeon') this.dungeon.update(delta)
        this.renderer.render(this.dungeon.scene, this.camera)
      }
    }
    loop()
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.hub?.dispose()
    this.dungeon?.dispose()
    window.removeEventListener('resize', this.onResize)
  }
}
