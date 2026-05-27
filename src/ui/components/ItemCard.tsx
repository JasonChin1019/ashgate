import React from 'react'
import { Item, RARITY_COLOR, getItemStats } from '../../data/items'

interface Props {
  item:      Item
  onClick?:  (item: Item) => void
  selected?: boolean
  compact?:  boolean
}

export function ItemCard({ item, onClick, selected, compact }: Props) {
  const stats = getItemStats(item)
  const color = RARITY_COLOR[item.rarity]

  return (
    <div
      className={`item-card${selected ? ' selected' : ''}${compact ? ' compact' : ''}`}
      style={{ borderColor: color }}
      onClick={() => onClick?.(item)}
    >
      <div className="item-card-name" style={{ color }}>{item.name}</div>
      {item.upgradeLevel > 0 && <span className="item-upgrade">+{item.upgradeLevel}</span>}
      {!compact && (
        <>
          <div className="item-card-type">{item.type} · {item.rarity}</div>
          <div className="item-card-stats">
            {stats.attack  > 0 && <span>ATK {stats.attack}</span>}
            {stats.defense > 0 && <span>DEF {stats.defense}</span>}
            {stats.speed   !== 0 && <span>SPD {stats.speed > 0 ? '+' : ''}{stats.speed}</span>}
            {stats.maxHp   > 0 && <span>HP +{stats.maxHp}</span>}
          </div>
          <div className="item-card-desc">{item.description}</div>
        </>
      )}
    </div>
  )
}
