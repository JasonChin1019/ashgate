import React, { useState, useMemo } from 'react'
import { useInventoryStore } from '../store/inventoryStore'
import { useHubStore } from '../store/hubStore'
import { ItemCard } from './components/ItemCard'
import { Item, createItemInstance } from '../data/items'
import { getMerchantInventory, getItemPrice, getSellPrice } from '../data/lootTables'

interface Props { onClose: () => void }

export function MerchantUI({ onClose }: Props) {
  const { gold, addGold, spendGold, stashItems, addToStash, removeFromStash } = useInventoryStore()
  const hubConfig = useHubStore(s => s.getConfig())
  const [message, setMessage] = useState('')
  const [sellSelected, setSellSelected] = useState<Item | null>(null)

  const stock = useMemo(() =>
    getMerchantInventory(hubConfig.merchantRarity), [hubConfig.merchantRarity])

  const buy = (def: typeof stock[0]) => {
    const price = getItemPrice(def)
    if (!spendGold(price)) { setMessage('Not enough gold!'); return }
    addToStash(createItemInstance(def))
    setMessage(`Bought ${def.name} for ${price}g`)
  }

  const sell = (item: Item) => {
    const price = getSellPrice(item, item.upgradeLevel)
    removeFromStash(item.instanceId)
    addGold(price)
    setSellSelected(null)
    setMessage(`Sold ${item.name} for ${price}g`)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel modal-wide" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Merchant <span className="modal-sub">Gold: {gold}</span></h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="merchant-layout">
          <div className="merchant-buy">
            <h3>Buy</h3>
            <div className="stash-grid">
              {stock.map(def => (
                <div key={def.id} className="merchant-item" onClick={() => buy(def)}>
                  <ItemCard item={createItemInstance(def)} />
                  <div className="merchant-price">{getItemPrice(def)}g</div>
                </div>
              ))}
            </div>
          </div>

          <div className="merchant-sell">
            <h3>Sell (Stash)</h3>
            <div className="stash-grid">
              {stashItems.map(item => (
                <div
                  key={item.instanceId}
                  className="merchant-item"
                  onClick={() => setSellSelected(item)}
                >
                  <ItemCard item={item} selected={sellSelected?.instanceId === item.instanceId} compact />
                  <div className="merchant-price">{getSellPrice(item, item.upgradeLevel)}g</div>
                </div>
              ))}
            </div>
            {sellSelected && (
              <div className="modal-actions">
                <button className="btn-danger" onClick={() => sell(sellSelected)}>
                  Sell {sellSelected.name} for {getSellPrice(sellSelected, sellSelected.upgradeLevel)}g
                </button>
                <button className="btn-secondary" onClick={() => setSellSelected(null)}>Cancel</button>
              </div>
            )}
          </div>
        </div>

        {message && <p className="merchant-message">{message}</p>}
      </div>
    </div>
  )
}
