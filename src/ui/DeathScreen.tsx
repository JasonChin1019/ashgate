import React from 'react'
import { EquippedGear } from '../store/playerStore'
import { useInventoryStore } from '../store/inventoryStore'
import { RELIC_INFO } from '../data/relics'
import { getItemStats } from '../data/items'

interface Props {
  lostGear:    EquippedGear
  onContinue:  () => void
}

export function DeathScreen({ lostGear, onContinue }: Props) {
  const { relicPouch } = useInventoryStore()
  const lostItems = Object.values(lostGear).filter(Boolean)

  return (
    <div className="death-screen">
      <div className="death-overlay" />
      <div className="death-panel">
        <h1 className="death-title">YOU DIED</h1>
        <p className="death-sub">All equipped gear has been lost to the dungeon.</p>

        <div className="death-section">
          <h3>Lost Equipment</h3>
          {lostItems.length === 0
            ? <p className="death-empty">Nothing equipped — you died as you lived.</p>
            : lostItems.map(item => {
                const stats = getItemStats(item!)
                return (
                  <div key={item!.instanceId} className="death-item">
                    <span className="death-item-name">{item!.name}</span>
                    {item!.upgradeLevel > 0 && <span className="death-item-upgrade">+{item!.upgradeLevel}</span>}
                    <span className="death-item-stats">
                      {stats.attack > 0 && ` ATK ${stats.attack}`}
                      {stats.defense > 0 && ` DEF ${stats.defense}`}
                    </span>
                  </div>
                )
              })
          }
        </div>

        <div className="death-section">
          <h3>Relics Kept</h3>
          <div className="death-relics">
            {(['crude', 'carved', 'runed', 'forged'] as const).map(grade => (
              relicPouch[grade] > 0 && (
                <div key={grade} style={{ color: RELIC_INFO[grade].color }}>
                  {RELIC_INFO[grade].name}: {relicPouch[grade]}
                </div>
              )
            ))}
          </div>
          {(relicPouch.crude + relicPouch.carved + relicPouch.runed + relicPouch.forged) === 0 &&
            <p className="death-empty">No relics in pouch.</p>
          }
        </div>

        <button className="death-btn" onClick={onContinue}>
          Return to Sanctuary
        </button>
      </div>
    </div>
  )
}
