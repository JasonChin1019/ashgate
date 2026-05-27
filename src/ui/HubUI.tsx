import React, { useState } from 'react'
import { StashUI } from './StashUI'
import { ForgeUI } from './ForgeUI'
import { MerchantUI } from './MerchantUI'
import { EquipmentUI } from './EquipmentUI'
import { HubZone } from '../game/HubScene'
import { useInventoryStore } from '../store/inventoryStore'
import { useHubStore } from '../store/hubStore'
import { usePlayerStore } from '../store/playerStore'
import { RELIC_INFO } from '../data/relics'
import { HUB_CONFIGS } from '../data/hubUpgrades'
import { saveGame } from '../systems/Persistence'

interface Props {
  activeZone:     HubZone | null
  onEnterDungeon: (floor: number) => void
  onOpenMenu:     (zone: HubZone) => void
  openMenu:       HubZone | null
  onCloseMenu:    () => void
}

export function HubUI({ activeZone, onEnterDungeon, openMenu, onCloseMenu }: Props) {
  const [selectedFloor, setSelectedFloor] = useState(1)
  const { relicPouch, gold, removeRelic } = useInventoryStore()
  const { level: hubLevel, setLevel, getConfig } = useHubStore()
  const hubConfig = getConfig()
  const [upgradeMsg, setUpgradeMsg] = useState('')

  const tryUpgradeHub = () => {
    if (hubLevel >= 4) { setUpgradeMsg('Hub is already at max level.'); return }
    const nextConfig = HUB_CONFIGS[hubLevel]  // index = target level - 1
    const cost = nextConfig.upgradeCost
    if (!cost) return
    if (relicPouch[cost.grade] < cost.amount) {
      setUpgradeMsg(`Need ${cost.amount}x ${RELIC_INFO[cost.grade].name}`)
      return
    }
    removeRelic(cost.grade, cost.amount)
    setLevel(hubLevel + 1)
    setUpgradeMsg(`Hub upgraded to ${nextConfig.name}!`)
    saveGame()
  }

  const maxFloor = hubConfig.maxFloor === 999 ? 10 : hubConfig.maxFloor
  const availableFloors = Array.from({ length: maxFloor }, (_, i) => i + 1)

  return (
    <>
      {/* Zone prompt */}
      {activeZone && !openMenu && (
        <div className="zone-prompt">
          Press <kbd>E</kbd> to interact with <strong>{activeZone.toUpperCase()}</strong>
        </div>
      )}

      {/* Hub status bar */}
      <div className="hub-statusbar">
        <span>Sanctuary {hubConfig.name}</span>
        <span>Gold: {gold}</span>
        <span>
          {(['crude', 'carved', 'runed', 'forged'] as const).map(g => (
            <span key={g} style={{ color: RELIC_INFO[g].color, marginLeft: 8 }}>
              {relicPouch[g]} {g.substring(0, 1).toUpperCase()}
            </span>
          ))}
        </span>
        {hubLevel < 4 && (
          <button className="btn-primary btn-sm" onClick={tryUpgradeHub}>
            Upgrade Hub
          </button>
        )}
        {upgradeMsg && <span className="upgrade-msg">{upgradeMsg}</span>}
      </div>

      {/* Dungeon gate modal */}
      {openMenu === 'dungeon' && (
        <div className="modal-overlay" onClick={onCloseMenu}>
          <div className="modal-panel dungeon-panel" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Dungeon Gate</h2>
              <button className="modal-close" onClick={onCloseMenu}>✕</button>
            </div>
            <p>Select a floor to enter. Deeper floors have better loot — and the Ruin ticks faster.</p>
            <div className="floor-grid">
              {availableFloors.map(f => (
                <button
                  key={f}
                  className={`floor-btn${selectedFloor === f ? ' active' : ''}`}
                  onClick={() => setSelectedFloor(f)}
                >
                  Floor {f}
                </button>
              ))}
            </div>
            <button className="btn-primary" onClick={() => { onCloseMenu(); onEnterDungeon(selectedFloor) }}>
              Enter Floor {selectedFloor}
            </button>
          </div>
        </div>
      )}

      {openMenu === 'stash'     && <StashUI     onClose={onCloseMenu} />}
      {openMenu === 'forge'     && <ForgeUI     onClose={onCloseMenu} />}
      {openMenu === 'merchant'  && <MerchantUI  onClose={onCloseMenu} />}
      {openMenu === 'equipment' && <EquipmentUI onClose={onCloseMenu} />}
    </>
  )
}
