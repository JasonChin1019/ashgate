import React from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useInventoryStore } from '../store/inventoryStore'
import { useDungeonStore } from '../store/dungeonStore'
import { RELIC_INFO } from '../data/relics'
import { RuinGauge } from './RuinGauge'
import { Minimap } from './Minimap'

const PHASE_LABELS = ['Calm', 'Stirring', 'Respawning', 'Elite Patrol', 'OVERWHELMING']
const PHASE_COLORS = ['#44ff44', '#ffff44', '#ffaa00', '#ff6600', '#ff0000']

export function HUD() {
  const { stats, gear } = usePlayerStore()
  const { relicPouch, gold } = useInventoryStore()
  const { currentFloor, escalationPhase, enemiesKilled, totalEnemies } = useDungeonStore()

  const hpPct = stats.maxHp > 0 ? (stats.currentHp / stats.maxHp) * 100 : 0
  const hpColor = hpPct > 50 ? '#44ff44' : hpPct > 25 ? '#ffaa00' : '#ff2222'

  return (
    <div className="hud">
      {/* Top-left: HP + floor */}
      <div className="hud-topleft">
        <div className="hud-floor">Floor {currentFloor}</div>
        <div className="hud-hp-label">HP {stats.currentHp} / {stats.maxHp}</div>
        <div className="hud-hp-track">
          <div className="hud-hp-fill" style={{ width: `${hpPct}%`, background: hpColor }} />
        </div>
      </div>

      {/* Top-right: Relics + gold */}
      <div className="hud-topright">
        <div className="hud-gold">Gold: {gold}</div>
        <div className="hud-relics">
          {(['crude', 'carved', 'runed', 'forged'] as const).map(grade => (
            <div key={grade} className="hud-relic-row" style={{ color: RELIC_INFO[grade].color }}>
              {RELIC_INFO[grade].name}: {relicPouch[grade]}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom-center: gear slots */}
      <div className="hud-gear">
        {(['weapon', 'armor', 'boots', 'accessory'] as const).map(slot => (
          <div key={slot} className={`hud-slot${gear[slot] ? ' filled' : ''}`} title={slot}>
            <div className="hud-slot-label">{slot.substring(0, 3).toUpperCase()}</div>
            {gear[slot] && <div className="hud-slot-name">{gear[slot]!.name}</div>}
          </div>
        ))}
      </div>

      {/* Bottom-right: minimap */}
      <div className="hud-minimap-wrap">
        <Minimap />
      </div>

      {/* Ruin gauge (above gear bar) */}
      <div className="hud-ruin">
        <RuinGauge />
      </div>

      {/* Escalation warning */}
      <div className="hud-escalation" style={{ color: PHASE_COLORS[escalationPhase] }}>
        {escalationPhase > 0 && `PHASE ${escalationPhase}: ${PHASE_LABELS[escalationPhase]}`}
      </div>

      {/* Kill counter */}
      <div className="hud-kills">
        Kills: {enemiesKilled} / {totalEnemies}
      </div>

      {/* Controls hint */}
      <div className="hud-hint">
        RMB drag: camera  ·  WASD: move  ·  LMB: attack  ·  E: interact
      </div>
    </div>
  )
}
