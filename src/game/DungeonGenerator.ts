import { MinimapRoom } from '../store/dungeonStore'

export interface DungeonRoom {
  id:        number
  x:         number   // world X center
  z:         number   // world Z center
  width:     number
  depth:     number
  type:      'combat' | 'loot' | 'puzzle' | 'empty' | 'start'
  hasPortal: boolean
  hasStairs: boolean
  hasChest:  boolean
  enemyCount:number
}

export interface DungeonCorridor {
  x1: number; z1: number
  x2: number; z2: number
}

export interface GeneratedFloor {
  rooms:     DungeonRoom[]
  corridors: DungeonCorridor[]
  startRoom: DungeonRoom
}

interface BSPNode {
  x: number; z: number; w: number; d: number
  left?: BSPNode; right?: BSPNode
  room?: { x: number; z: number; w: number; d: number }
}

const GRID = 3       // units per tile
const MIN_LEAF = 7   // tiles

function rnd(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function splitNode(node: BSPNode, depth = 0): void {
  if (depth > 5) return
  const horizontal = node.w > node.d ? Math.random() < 0.6 : Math.random() < 0.4

  if (horizontal) {
    if (node.w < MIN_LEAF * 2) return
    const split = rnd(MIN_LEAF, node.w - MIN_LEAF)
    node.left  = { x: node.x,          z: node.z, w: split,           d: node.d }
    node.right = { x: node.x + split,  z: node.z, w: node.w - split,  d: node.d }
  } else {
    if (node.d < MIN_LEAF * 2) return
    const split = rnd(MIN_LEAF, node.d - MIN_LEAF)
    node.left  = { x: node.x, z: node.z,          w: node.w, d: split }
    node.right = { x: node.x, z: node.z + split,  w: node.w, d: node.d - split }
  }
  splitNode(node.left!,  depth + 1)
  splitNode(node.right!, depth + 1)
}

function createRooms(node: BSPNode): BSPNode[] {
  if (!node.left && !node.right) {
    // Leaf: place a room inside the node
    const margin = 2
    const rw = rnd(Math.max(4, node.w - margin * 2 - 2), node.w - margin * 2)
    const rd = rnd(Math.max(4, node.d - margin * 2 - 2), node.d - margin * 2)
    const rx = node.x + margin + rnd(0, node.w - rw - margin * 2)
    const rz = node.z + margin + rnd(0, node.d - rd - margin * 2)
    node.room = { x: rx, z: rz, w: rw, d: rd }
    return [node]
  }
  const leaves: BSPNode[] = []
  if (node.left)  leaves.push(...createRooms(node.left))
  if (node.right) leaves.push(...createRooms(node.right))
  return leaves
}

function connectRooms(a: BSPNode, b: BSPNode): DungeonCorridor[] {
  const ra = a.room!, rb = b.room!
  const cx1 = ra.x + Math.floor(ra.w / 2)
  const cz1 = ra.z + Math.floor(ra.d / 2)
  const cx2 = rb.x + Math.floor(rb.w / 2)
  const cz2 = rb.z + Math.floor(rb.d / 2)
  // L-shaped corridor
  return [
    { x1: cx1, z1: cz1, x2: cx2, z2: cz1 },
    { x1: cx2, z1: cz1, x2: cx2, z2: cz2 },
  ]
}

function assignRoomTypes(rooms: DungeonRoom[]): void {
  // First room is always start
  rooms[0].type = 'start'
  for (let i = 1; i < rooms.length; i++) {
    const r = Math.random()
    if      (r < 0.40) rooms[i].type = 'combat'
    else if (r < 0.65) rooms[i].type = 'loot'
    else if (r < 0.80) rooms[i].type = 'puzzle'
    else               rooms[i].type = 'empty'
  }
}

export function generateFloor(floor: number, targetRoomCount = 10): GeneratedFloor {
  const GRID_W = 70
  const GRID_D = 70
  const root: BSPNode = { x: 0, z: 0, w: GRID_W, d: GRID_D }
  splitNode(root)
  const leaves = createRooms(root)

  // Build DungeonRoom list
  const rooms: DungeonRoom[] = leaves
    .filter(l => l.room)
    .slice(0, targetRoomCount)
    .map((l, i) => {
      const r = l.room!
      return {
        id: i,
        x: (r.x + r.w / 2) * GRID,
        z: (r.z + r.d / 2) * GRID,
        width:     r.w * GRID,
        depth:     r.d * GRID,
        type:      'empty' as const,
        hasPortal: false,
        hasStairs: false,
        hasChest:  false,
        enemyCount: 0,
      }
    })

  assignRoomTypes(rooms)

  // Set enemy counts for combat rooms
  rooms.forEach(r => {
    if (r.type === 'combat') r.enemyCount = rnd(2, 4 + Math.floor(floor / 2))
    if (r.type === 'loot')   r.hasChest   = true
  })

  // Corridors between consecutive rooms
  const corridors: DungeonCorridor[] = []
  const roomLeaves = leaves.filter(l => l.room).slice(0, targetRoomCount)
  for (let i = 0; i < roomLeaves.length - 1; i++) {
    corridors.push(...connectRooms(roomLeaves[i], roomLeaves[i + 1]))
  }

  // Place stairs in deepest non-start room (floors 1–6 only)
  if (floor < 7) {
    const candidate = rooms.slice(1).find(r => r.type !== 'start')
    if (candidate) candidate.hasStairs = true
  }

  return { rooms, corridors, startRoom: rooms[0] }
}

export function floorsToMinimapRooms(rooms: DungeonRoom[]): MinimapRoom[] {
  return rooms.map(r => ({
    id:        r.id,
    x:         r.x / 3,
    y:         r.z / 3,
    w:         r.width  / 3,
    h:         r.depth  / 3,
    type:      r.type,
    explored:  r.type === 'start',
    hasPortal: r.hasPortal,
    hasStairs: r.hasStairs,
    hasChest:  r.hasChest,
  }))
}
