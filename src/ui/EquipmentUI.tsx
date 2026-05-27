import React from 'react'
import { usePlayerStore } from '../store/playerStore'
import { useInventoryStore } from '../store/inventoryStore'
import { ItemCard } from './components/ItemCard'
import { getItemStats } from '../data/items'

interface Props { onClose: () => void }

const SLOT_LABELS = { weapon: 'Weapon', armor: 'Armor', boots: 'Boots', accessory: 'Accessory' }

export function EquipmentUI({ onClose }: Props) {
  const { gear, unequip, stats } = usePlayerStore()
  const { addToStash } = useInventoryStore()

  const handleUnequip = (slot: keyof typeof gear) => {
    const item = gear[slot]
    if (!item) return
    addToStash(item)
    unequip(slot)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Equipment</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="equip-layout">
          <div className="equip-slots">
            {(['weapon', 'armor', 'boots', 'accessory'] as const).map(slot => (
              <div key={slot} className="equip-slot">
                <div className="equip-slot-label">{SLOT_LABELS[slot]}</div>
                {gear[slot]
                  ? (
                    <div className="equip-slot-item">
                      <ItemCard item={gear[slot]!} />
                      <button className="btn-secondary btn-sm" onClick={() => handleUnequip(slot)}>
                        Unequip
                      </button>
                    </div>
                  )
                  : <div className="equip-empty">— empty —</div>
                }
              </div>
            ))}
          </div>

          <div className="equip-stats">
            <h3>Character Stats</h3>
            <table className="stats-table">
              <tbody>
                <tr><td>Max HP</td><td>{stats.maxHp}</td></tr>
                <tr><td>Current HP</td><td>{stats.currentHp}</td></tr>
                <tr><td>Attack</td><td>{stats.attack}</td></tr>
                <tr><td>Defense</td><td>{stats.defense}</td></tr>
                <tr><td>Speed</td><td>{stats.speed}</td></tr>
              </tbody>
            </table>
            <p className="equip-note">Unequipping sends item back to stash.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
