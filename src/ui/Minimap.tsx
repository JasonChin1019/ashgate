import React from 'react'
import { useDungeonStore } from '../store/dungeonStore'

const SCALE = 1.4
const ROOM_TYPE_COLORS: Record<string, string> = {
  start:   '#33ff33',
  combat:  '#cc3333',
  loot:    '#ffcc00',
  puzzle:  '#8844ff',
  empty:   '#445566',
}

export function Minimap() {
  const rooms      = useDungeonStore(s => s.rooms)
  const currentId  = useDungeonStore(s => s.currentRoomId)

  if (rooms.length === 0) return null

  const exploredRooms = rooms.filter(r => r.explored)
  const allX = rooms.map(r => r.x)
  const allY = rooms.map(r => r.y)
  const minX = Math.min(...allX) - 2
  const minY = Math.min(...allY) - 2

  return (
    <div className="minimap">
      <div className="minimap-title">MAP</div>
      <svg
        width={120}
        height={120}
        style={{ display: 'block' }}
      >
        {exploredRooms.map(room => {
          const x = (room.x - minX) * SCALE
          const y = (room.y - minY) * SCALE
          const w = room.w * SCALE
          const h = room.h * SCALE
          const isCurrent = room.id === currentId
          const color = ROOM_TYPE_COLORS[room.type] ?? '#445566'

          return (
            <g key={room.id}>
              <rect
                x={x} y={y} width={w} height={h}
                fill={color}
                stroke={isCurrent ? '#ffffff' : '#222233'}
                strokeWidth={isCurrent ? 1.5 : 0.5}
                opacity={0.85}
              />
              {room.hasPortal && (
                <circle cx={x + w / 2} cy={y + h / 2} r={2.5} fill="#00ccff" />
              )}
              {room.hasStairs && (
                <rect x={x + w / 2 - 2} y={y + h / 2 - 2} width={4} height={4} fill="#00ff44" />
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
