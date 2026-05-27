import React, { useState } from 'react'
import { useInventoryStore } from '../store/inventoryStore'
import { usePlayerStore } from '../store/playerStore'
import { ItemCard } from './components/ItemCard'
import { Item } from '../data/items'
import { useHubStore } from '../store/hubStore'

interface Props { onClose: () => void }

export function StashUI({ onClose }: Props) {
  const { stashItems, removeFromStash } = useInventoryStore()
  const { equip, gear } = usePlayerStore()
  const hubConfig = useHubStore(s => s.getConfig())
  const [selected, setSelected] = useState<Item | null>(null)

  const handleEquip = (item: Item) => {
    const equipped = gear[item.type]
    if (equipped) {
      // Move old to stash first (handled by equip replacing slot)
      // Just re-add old one to stash
      // Actually: equip replaces the slot, old item isn't auto-stashed
      // We'll move old item to stash manually
      useInventoryStore.getState().addToStash(equipped)
    }
    equip(item)
    removeFromStash(item.instanceId)
    setSelected(null)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Stash <span className="modal-sub">({stashItems.length} / {hubConfig.stashSlots} slots)</span></h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {stashItems.length === 0
          ? <p className="modal-empty">Your stash is empty.</p>
          : (
            <div className="stash-grid">
              {stashItems.map(item => (
                <ItemCard
                  key={item.instanceId}
                  item={item}
                  selected={selected?.instanceId === item.instanceId}
                  onClick={setSelected}
                />
              ))}
            </div>
          )
        }

        {selected && (
          <div className="modal-actions">
            <button className="btn-primary" onClick={() => handleEquip(selected)}>
              Equip {selected.name}
            </button>
            <button className="btn-secondary" onClick={() => setSelected(null)}>Cancel</button>
          </div>
        )}
      </div>
    </div>
  )
}
