import * as THREE from 'three'
import { rollChestLoot } from '../data/lootTables'
import { useInventoryStore } from '../store/inventoryStore'
import { createItemInstance } from '../data/items'

export type PuzzleType = 'lever' | 'pressure' | 'symbol'

export interface Puzzle {
  type:       PuzzleType
  solved:     boolean
  mesh:       THREE.Group
  position:   THREE.Vector3
  interactFn: () => PuzzleResult | null
  stateFn:    () => PuzzleState
}

export interface PuzzleState {
  type:        PuzzleType
  solved:      boolean
  progress:    string
}

export type PuzzleResult = { reward: string }

export class PuzzleManager {
  private scene:   THREE.Scene
  private puzzles: Puzzle[] = []
  private floor:   number

  constructor(scene: THREE.Scene, floor: number) {
    this.scene = scene
    this.floor = floor
  }

  createLeverPuzzle(position: THREE.Vector3): Puzzle {
    const group   = new THREE.Group()
    group.position.copy(position)
    const sequence  = [0, 2, 1]          // correct order
    const activated: number[] = []
    const levers: THREE.Mesh[] = []
    let revealed = false

    for (let i = 0; i < 3; i++) {
      const lever = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.8, 0.3),
        new THREE.MeshLambertMaterial({ color: 0xaa6633 }),
      )
      lever.position.set((i - 1) * 1.2, 0.4, 0)
      levers.push(lever)
      group.add(lever)
    }
    // Chest
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.6, 0.5),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 }),
    )
    chest.position.set(0, 0.3, -2)
    chest.userData.isChest = true
    group.add(chest)
    this.scene.add(group)

    let solved = false
    const puzzle: Puzzle = {
      type: 'lever', solved: false, mesh: group, position,
      interactFn: () => {
        if (solved) return null
        if (!revealed) {
          // Flash sequence
          revealed = true
          sequence.forEach((idx, t) => {
            setTimeout(() => {
              levers[idx].material = new THREE.MeshLambertMaterial({ color: 0xffff00 })
              setTimeout(() => {
                levers[idx].material = new THREE.MeshLambertMaterial({ color: 0xaa6633 })
              }, 400)
            }, t * 700)
          })
          return null
        }
        // Activate levers in order
        const next = sequence[activated.length]
        if (next === undefined) return null
        activated.push(next)
        levers[next].material = new THREE.MeshLambertMaterial({ color: 0x00ff44 })
        if (activated.length === sequence.length) {
          solved = true
          puzzle.solved = true
          chest.material = new THREE.MeshLambertMaterial({ color: 0xffd700 })
          this.grantChestLoot()
          return { reward: 'Puzzle chest unlocked!' }
        }
        return null
      },
      stateFn: () => ({
        type: 'lever',
        solved,
        progress: solved ? 'SOLVED' : `Activate ${sequence.length - activated.length} more lever(s)`,
      }),
    }
    this.puzzles.push(puzzle)
    return puzzle
  }

  createPressurePuzzle(position: THREE.Vector3): Puzzle {
    const group = new THREE.Group()
    group.position.copy(position)
    const plates: THREE.Mesh[] = []
    const activated = new Set<number>()
    const timeLimit = 5000   // ms
    let timer = 0
    let active = false
    let solved = false

    for (let i = 0; i < 4; i++) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 0.9),
        new THREE.MeshLambertMaterial({ color: 0x555555 }),
      )
      plate.position.set((i % 2) * 2 - 1, 0.04, Math.floor(i / 2) * 2 - 1)
      plates.push(plate)
      group.add(plate)
    }

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 3, 0.2),
      new THREE.MeshLambertMaterial({ color: 0x332211 }),
    )
    door.position.set(0, 1.5, -3)
    group.add(door)
    this.scene.add(group)

    const puzzle: Puzzle = {
      type: 'pressure', solved: false, mesh: group, position,
      interactFn: () => {
        if (solved) return null
        active = true; timer = 0; activated.clear()
        plates.forEach(p => p.material = new THREE.MeshLambertMaterial({ color: 0x555555 }))
        return null
      },
      stateFn: () => ({ type: 'pressure', solved, progress: solved ? 'SOLVED' : active ? `Step on all 4 plates!` : 'Interact to start' }),
    }
    // Tick is handled externally; expose via stateUpdate
    ;(puzzle as any).tick = (delta: number, playerPos: THREE.Vector3) => {
      if (!active || solved) return
      timer += delta * 1000
      plates.forEach((p, i) => {
        const wp = new THREE.Vector3()
        p.getWorldPosition(wp)
        if (wp.distanceTo(new THREE.Vector3(playerPos.x, wp.y, playerPos.z)) < 0.6) {
          if (!activated.has(i)) {
            activated.add(i)
            p.material = new THREE.MeshLambertMaterial({ color: 0x00ff44 })
          }
        }
      })
      if (activated.size === 4) {
        solved = true; puzzle.solved = true; active = false
        door.visible = false
        this.grantChestLoot()
      }
      if (timer > timeLimit) {
        active = false
        plates.forEach(p => p.material = new THREE.MeshLambertMaterial({ color: 0x555555 }))
      }
    }
    this.puzzles.push(puzzle)
    return puzzle
  }

  update(delta: number, playerPos: THREE.Vector3) {
    for (const puzzle of this.puzzles) {
      if ((puzzle as any).tick) (puzzle as any).tick(delta, playerPos)
    }
  }

  private grantChestLoot() {
    const drops = rollChestLoot(this.floor)
    const inv   = useInventoryStore.getState()
    for (const drop of drops) {
      if (drop.type === 'gold')  inv.addGold(drop.amount)
      if (drop.type === 'relic') inv.addRelic(drop.grade, drop.amount)
      if (drop.type === 'item')  inv.addToDungeon(createItemInstance(drop.item))
    }
  }

  getNearestPuzzle(pos: THREE.Vector3, maxDist = 3): Puzzle | null {
    let nearest: Puzzle | null = null
    let bestDist = maxDist
    for (const p of this.puzzles) {
      const d = p.position.distanceTo(pos)
      if (d < bestDist) { bestDist = d; nearest = p }
    }
    return nearest
  }

  dispose() {
    for (const p of this.puzzles) this.scene.remove(p.mesh)
    this.puzzles = []
  }
}
