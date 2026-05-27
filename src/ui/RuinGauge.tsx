import React from 'react'
import { useDungeonStore } from '../store/dungeonStore'

export function RuinGauge() {
  const progress = useDungeonStore(s => s.ruinProgress)
  const nearTrigger = progress >= 0.9
  const pct = Math.round(progress * 100)

  return (
    <div className={`ruin-gauge${nearTrigger ? ' ruin-pulse' : ''}`}>
      <div className="ruin-label">
        <span className="ruin-skull">☠</span> RUIN
      </div>
      <div className="ruin-track">
        <div
          className="ruin-fill"
          style={{
            width: `${pct}%`,
            background: nearTrigger
              ? `linear-gradient(90deg, #aa0000, #ff2200)`
              : `linear-gradient(90deg, #330033, #880088)`,
          }}
        />
      </div>
    </div>
  )
}
