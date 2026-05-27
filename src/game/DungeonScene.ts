import * as THREE from 'three'
import { PlayerController } from '../systems/PlayerController'
import { EnemyManager } from '../systems/EnemyManager'
import { EscalationTimer } from '../systems/EscalationTimer'
import { RuinTimer } from '../systems/RuinTimer'
import { PuzzleManager } from '../systems/PuzzleManager'
import { generateFloor, GeneratedFloor } from './DungeonGenerator'
import { useDungeonStore } from '../store/dungeonStore'
import { useInventoryStore } from '../store/inventoryStore'
import { usePlayerStore } from '../store/playerStore'
import { input } from '../systems/InputManager'
import { getFloorEnemyTypes } from '../data/enemies'
import { rollChestLoot } from '../data/lootTables'
import { createItemInstance } from '../data/items'
import { RelicGrade } from '../data/relics'

interface ChestObject {
  mesh:    THREE.Mesh
  pos:     THREE.Vector3
  opened:  boolean
  roomId:  number
}

interface PortalObject {
  mesh:  THREE.Group
  pos:   THREE.Vector3
  type:  'return' | 'stairs'
}

export class DungeonScene {
  scene:    THREE.Scene
  private camera:     THREE.PerspectiveCamera
  private player:     PlayerController
  private enemies:    EnemyManager
  private escalation: EscalationTimer
  private ruin:       RuinTimer
  private puzzles:    PuzzleManager
  private floor:      GeneratedFloor
  private walls:      THREE.Mesh[] = []
  private chests:     ChestObject[] = []
  private portals:    PortalObject[] = []
  private stairsPos:  THREE.Vector3 | null = null
  private attackCooldown = 0
  private floorNum: number

  onReturnToHub:   (() => void) | null = null
  onDescend:       ((nextFloor: number) => void) | null = null
  onPlayerDeath:   (() => void) | null = null
  onRuinEvent:     ((destroyed: RelicGrade | null) => void) | null = null
  onEscalationPhase: ((phase: number) => void) | null = null

  constructor(camera: THREE.PerspectiveCamera, floorNumber: number) {
    this.floorNum = floorNumber
    this.camera   = camera
    this.scene    = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0a0a0f)
    this.scene.fog = new THREE.Fog(0x0a0a0f, 12, 35)

    this.floor    = generateFloor(floorNumber, 10)
    this.enemies  = new EnemyManager(this.scene, floorNumber)
    this.escalation = new EscalationTimer(floorNumber)
    this.ruin     = new RuinTimer(floorNumber)
    this.puzzles  = new PuzzleManager(this.scene, floorNumber)

    this.buildScene()

    this.player = new PlayerController(this.scene, camera)
    const start = this.floor.startRoom
    this.player.setPosition(start.x, 0, start.z)
    this.player.setWalls(this.walls)
    this.player.speed = usePlayerStore.getState().stats.speed

    // Wire enemy death to dungeon kill counter
    this.enemies.onEnemyDied = () => {
      const spawnPortal = useDungeonStore.getState().incrementKills()
      if (spawnPortal) this.spawnReturnPortal()
    }

    // Wire escalation
    this.escalation.onSpawnWave = (types) => this.enemies.respawnEnemies(types)
    this.escalation.onPhaseChange = (p) => this.onEscalationPhase?.(p)

    // Wire ruin
    this.ruin.onRuinTrigger = (destroyed) => this.onRuinEvent?.(destroyed)

    // Wire input
    input.onInteract = () => this.tryInteract()
    input.onAttack   = () => this.tryAttack()

    useDungeonStore.getState().enterDungeon(floorNumber)
  }

  private buildScene() {
    // Ambient light
    this.scene.add(new THREE.AmbientLight(0x111122, 0.6))

    // Build rooms
    for (const room of this.floor.rooms) {
      // Floor plane
      const floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(room.width, room.depth),
        new THREE.MeshLambertMaterial({ color: room.type === 'start' ? 0x1a2a1a : 0x111118 }),
      )
      floorMesh.rotation.x = -Math.PI / 2
      floorMesh.position.set(room.x, 0, room.z)
      floorMesh.receiveShadow = true
      this.scene.add(floorMesh)

      // Ceiling
      const ceilMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(room.width, room.depth),
        new THREE.MeshLambertMaterial({ color: 0x080808 }),
      )
      ceilMesh.rotation.x = Math.PI / 2
      ceilMesh.position.set(room.x, 3.5, room.z)
      this.scene.add(ceilMesh)

      // Walls
      const wallMat = new THREE.MeshLambertMaterial({ color: 0x1c1c28 })
      const wallDefs = [
        { dx: 0,            dz: -room.depth / 2, w: room.width, d: 0.3 },
        { dx: 0,            dz:  room.depth / 2, w: room.width, d: 0.3 },
        { dx: -room.width / 2, dz: 0, w: 0.3, d: room.depth },
        { dx:  room.width / 2, dz: 0, w: 0.3, d: room.depth },
      ]
      for (const wd of wallDefs) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(wd.w, 3.5, wd.d), wallMat)
        wall.position.set(room.x + wd.dx, 1.75, room.z + wd.dz)
        wall.castShadow = true
        this.scene.add(wall)
        this.walls.push(wall)
      }

      // Room light
      const light = new THREE.PointLight(
        room.type === 'loot' ? 0xffd700 : room.type === 'puzzle' ? 0x8844ff : 0x334455,
        1.2, room.width * 0.8,
      )
      light.position.set(room.x, 2.8, room.z)
      this.scene.add(light)

      // Spawn enemies
      if (room.type === 'combat') {
        const types = getFloorEnemyTypes(this.floorNum)
        for (let i = 0; i < room.enemyCount; i++) {
          const angle = (i / room.enemyCount) * Math.PI * 2
          const r = 2 + Math.random() * 2
          const pos = new THREE.Vector3(room.x + Math.cos(angle) * r, 0, room.z + Math.sin(angle) * r)
          this.enemies.spawnEnemy(types[i % types.length], pos)
        }
      }

      // Chest in loot rooms
      if (room.hasChest) {
        const chest = this.createChest(room.x, room.z - room.depth * 0.3, room.id)
        this.chests.push(chest)
      }

      // Puzzle rooms
      if (room.type === 'puzzle') {
        const pos = new THREE.Vector3(room.x, 0, room.z)
        if (Math.random() < 0.5) {
          this.puzzles.createLeverPuzzle(pos)
        } else {
          this.puzzles.createPressurePuzzle(pos)
        }
      }

      // Stairs (floors 1-6)
      if (room.hasStairs && this.floorNum < 7) {
        this.createStairs(room.x + 2, room.z - 2)
        this.stairsPos = new THREE.Vector3(room.x + 2, 0, room.z - 2)
      }
    }

    // Build corridors
    for (const corridor of this.floor.corridors) {
      this.buildCorridor(corridor.x1 * 3, corridor.z1 * 3, corridor.x2 * 3, corridor.z2 * 3)
    }

    // Update total enemy count
    const total = this.enemies.enemies.length
    useDungeonStore.getState().setTotalEnemies(total)
    const rooms = this.floor.rooms.map(r => ({
      id: r.id, x: r.x, y: r.z, w: r.width, h: r.depth,
      type: r.type, explored: r.type === 'start',
      hasPortal: false, hasStairs: r.hasStairs, hasChest: r.hasChest,
    }))
    useDungeonStore.getState().setRooms(rooms)
  }

  private buildCorridor(x1: number, z1: number, x2: number, z2: number) {
    const CW = 2.5
    const dx = Math.abs(x2 - x1), dz = Math.abs(z2 - z1)
    const mat = new THREE.MeshLambertMaterial({ color: 0x0d0d14 })

    if (dx > 0.1) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(dx, CW), mat)
      f.rotation.x = -Math.PI / 2
      f.position.set((x1 + x2) / 2, 0.01, z1)
      this.scene.add(f)
    }
    if (dz > 0.1) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(CW, dz), mat)
      f.rotation.x = -Math.PI / 2
      f.position.set(x2, 0.01, (z1 + z2) / 2)
      this.scene.add(f)
    }
  }

  private createChest(x: number, z: number, roomId: number): ChestObject {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.65, 0.6),
      new THREE.MeshLambertMaterial({ color: 0x8b6914 }),
    )
    mesh.position.set(x, 0.325, z)
    this.scene.add(mesh)
    const light = new THREE.PointLight(0xffd700, 1, 3)
    light.position.set(x, 1.5, z)
    this.scene.add(light)
    return { mesh, pos: new THREE.Vector3(x, 0, z), opened: false, roomId }
  }

  private createStairs(x: number, z: number) {
    const group = new THREE.Group()
    for (let i = 0; i < 4; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.2, 0.5),
        new THREE.MeshLambertMaterial({ color: 0x334433 }),
      )
      step.position.set(x, i * 0.2, z + i * 0.5)
      this.scene.add(step)
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x00ff44, side: THREE.DoubleSide }),
    )
    sign.position.set(x, 2, z)
    this.scene.add(sign)
  }

  private spawnReturnPortal() {
    const store = useDungeonStore.getState()
    // Pick a random explored room for the portal
    const rooms = store.rooms
    const candidates = rooms.filter(r => r.type !== 'start')
    if (candidates.length === 0) return
    const target = candidates[Math.floor(Math.random() * candidates.length)]

    const group = new THREE.Group()
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.15, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00ccff }),
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 1.5
    const inner = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 24),
      new THREE.MeshBasicMaterial({ color: 0x003366, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
    )
    inner.rotation.x = Math.PI / 2
    inner.position.y = 1.5
    group.add(ring, inner)
    group.position.set(target.x * 3, 0, target.y * 3)
    this.scene.add(group)

    const light = new THREE.PointLight(0x00ccff, 2, 5)
    light.position.set(target.x * 3, 2, target.y * 3)
    this.scene.add(light)

    this.portals.push({
      mesh: group,
      pos:  new THREE.Vector3(target.x * 3, 0, target.y * 3),
      type: 'return',
    })

    store.setPortalSpawned(true)
    store.setRooms(store.rooms.map(r => r.id === target.id ? { ...r, hasPortal: true } : r))
  }

  private tryAttack() {
    if (this.attackCooldown > 0) return
    const playerStats = usePlayerStore.getState().stats
    const attackDmg   = playerStats.attack
    this.attackCooldown = 600
    this.player.triggerAttackAnim(600)
    const sphere = this.player.getAttackSphere()
    const hit    = this.enemies.getEnemiesInSphere(sphere)
    for (const e of hit) {
      this.enemies.damageEnemy(e, attackDmg)
    }
  }

  private tryInteract() {
    const pos = this.player.getPosition()

    // Check chests
    for (const chest of this.chests) {
      if (!chest.opened && pos.distanceTo(chest.pos) < 2) {
        chest.opened = true
        ;(chest.mesh.material as THREE.MeshLambertMaterial).color.set(0x555555)
        const drops = rollChestLoot(this.floorNum)
        const inv   = useInventoryStore.getState()
        for (const drop of drops) {
          if (drop.type === 'gold')  inv.addGold(drop.amount)
          if (drop.type === 'relic') inv.addRelic(drop.grade, drop.amount)
          if (drop.type === 'item')  inv.addToDungeon(createItemInstance(drop.item))
        }
        return
      }
    }

    // Check puzzles
    const puzzle = this.puzzles.getNearestPuzzle(pos)
    if (puzzle) { puzzle.interactFn(); return }

    // Check portals
    for (const portal of this.portals) {
      if (pos.distanceTo(portal.pos) < 2.5) {
        if (portal.type === 'return') this.onReturnToHub?.()
        else this.onDescend?.(this.floorNum + 1)
        return
      }
    }

    // Check stairs
    if (this.stairsPos && pos.distanceTo(this.stairsPos) < 2.5) {
      this.onDescend?.(this.floorNum + 1)
    }
  }

  update(delta: number) {
    if (this.attackCooldown > 0) this.attackCooldown -= delta * 1000

    const playerStats = usePlayerStore.getState()
    this.player.speed = playerStats.stats.speed

    this.player.update(delta)

    const playerPos = this.player.getPosition()

    // Update current room
    const dstore = useDungeonStore.getState()
    for (const room of this.floor.rooms) {
      const dx = Math.abs(playerPos.x - room.x)
      const dz = Math.abs(playerPos.z - room.z)
      if (dx < room.width / 2 + 1 && dz < room.depth / 2 + 1) {
        if (dstore.currentRoomId !== room.id) {
          dstore.setCurrentRoom(room.id)
          dstore.exploreRoom(room.id)
        }
      }
    }

    this.enemies.update(
      delta,
      playerPos,
      null,
      (dmg) => {
        usePlayerStore.getState().takeDamage(dmg)
        if (!usePlayerStore.getState().isAlive()) {
          this.onPlayerDeath?.()
        }
      },
    )

    this.escalation.update(delta)
    this.ruin.update(delta)
    this.puzzles.update(delta, playerPos)

    // Animate portals
    for (const p of this.portals) {
      p.mesh.rotation.y += delta * 0.5
    }
  }

  dispose() {
    this.enemies.dispose()
    this.puzzles.dispose()
    this.ruin.dispose()
    this.player.dispose()
    input.onInteract = null
    input.onAttack   = null
    useDungeonStore.getState().exitDungeon()
  }
}
