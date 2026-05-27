import React, { useState } from 'react'
import { useInventoryStore } from '../store/inventoryStore'
import { usePlayerStore } from '../store/playerStore'
import { useHubStore } from '../store/hubStore'
import { ItemCard } from './components/ItemCard'
import { Item, getItemStats } from '../data/items'
import { getForgeUpgradeCost } from '../data/hubUpgrades'
import { RELIC_INFO } from '../data/relics'

interface Props { onClose: () => void }

export function ForgeUI({ onClose }: Props) {
  const { stashItems, setStashItems, removeRelic, relicPouch } = useInventoryStore()
  const { gear, setGear } = usePlayerStore()
  const hubConfig = useHubStore(s => s.getConfig())
  const [selected, setSelected] = useState<Item | null>(null)
  const [message, setMessage] = useState('')

  const allItems: Item[] = [
    ...stashItems,
    ...Object.values(gear).filter(Boolean) as Item[],
  ]

  const tryUpgrade = (item: Item) => {
    if (item.upgradeLevel >= hubConfig.maxForgeLevel) {
      setMessage(`Cannot upgrade past +${hubConfig.maxForgeLevel} at this forge tier.`)
      return
    }
    const cost = getForgeUpgradeCost(item.upgradeLevel)
    if (relicPouch[cost.grade] < cost.amount) {
      setMessage(`Need ${cost.amount}x ${RELIC_INFO[cost.grade].name}`)
      return
    }
    removeRelic(cost.grade, cost.amount)

    const upgraded: Item = { ...item, upgradeLevel: item.upgradeLevel + 1 }

    // Update wherever the item lives
    const inStash = stashItems.some(i => i.instanceId === item.instanceId)
    if (inStash) {
      setStashItems(stashItems.map(i => i.instanceId === item.instanceId ? upgraded : i))
    } else {
      const newGear = { ...gear }
      const slot = item.type
      if (gear[slot]?.instanceId === item.instanceId) newGear[slot] = upgraded
      setGear(newGear)
    }

    setSelected(upgraded)
    setMessage(`Upgraded to +${upgraded.upgradeLevel}!`)
  }

  const cost = selected ? getForgeUpgradeCost(selected.upgradeLevel) : null
  const canAfford = cost ? relicPouch[cost.grade] >= cost.amount : false
  const maxed = selected ? selected.upgradeLevel >= hubConfig.maxForgeLevel : false

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel modal-wide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Forge <span className="modal-sub">Tier {hubConfig.forgeTier} · Max +{hubConfig.maxForgeLevel}</span></h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="forge-layout">
          <div className="forge-items">
            <h3>Select an Item</h3>
            <div className="stash-grid">
              {allItems.map(item => (
                <ItemCard
                  key={item.instanceId}
                  item={item}
                  selected={selected?.instanceId === item.instanceId}
                  onClick={setSelected}
                />
              ))}
            </div>
          </div>

          <div className="forge-panel">
            {selected ? (
              <>
                <h3>{selected.name} +{selected.upgradeLevel}</h3>
                <div className="forge-stats">
                  {(() => {
                    const s = getItemStats(selected)
                    return <>
                      {s.attack  > 0 && <div>ATK: {s.attack}</div>}
                      {s.defense > 0 && <div>DEF: {s.defense}</div>}
                      {s.maxHp   > 0 && <div>HP: +{s.maxHp}</div>}
                    </>
                  })()}
                </div>
                {!maxed && cost && (
                  <div className="forge-cost">
                    Cost: <span style={{ color: RELIC_INFO[cost.grade].color }}>
                      {cost.amount}x {RELIC_INFO[cost.grade].name}
                    </span>
                    {' '}(have: {relicPouch[cost.grade]})
                  </div>
                )}
                {maxed
                  ? <p className="forge-maxed">MAXED at +{hubConfig.maxForgeLevel}</p>
                  : (
                    <button
                      className={`btn-primary${!canAfford ? ' disabled' : ''}`}
                      onClick={() => !maxed && tryUpgrade(selected)}
                      disabled={!canAfford}
                    >
                      Upgrade to +{selected.upgradeLevel + 1}
                    </button>
                  )
                }
                {message && <p className="forge-message">{message}</p>}
              </>
            ) : (
              <p className="modal-empty">Select an item to upgrade</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
