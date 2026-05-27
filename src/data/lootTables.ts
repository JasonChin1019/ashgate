import { BASE_ITEMS, ItemDef, ItemRarity, itemsByRarity } from './items'
import { RelicGrade, getRelicGrade } from './relics'

export type LootDrop =
  | { type: 'gold'; amount: number }
  | { type: 'item'; item: ItemDef }
  | { type: 'relic'; grade: RelicGrade; amount: number }

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function rollRarity(floor: number): ItemRarity {
  const r = Math.random()
  if (floor >= 7  && r < 0.10) return 'legendary'
  if (floor >= 5  && r < 0.30) return 'epic'
  if (floor >= 3  && r < 0.55) return 'rare'
  return 'common'
}

export function rollEnemyLoot(floor: number, enemyType: 'grunt' | 'archer' | 'brute'): LootDrop[] {
  const drops: LootDrop[] = []
  const grade = getRelicGrade(floor)

  drops.push({ type: 'gold', amount: Math.round(5 + floor * 3 + Math.random() * 10) })

  const relicChance = enemyType === 'brute' ? 0.40 : enemyType === 'archer' ? 0.20 : 0.10
  if (Math.random() < relicChance) drops.push({ type: 'relic', grade, amount: 1 })

  const itemChance = enemyType === 'brute' ? 0.35 : enemyType === 'archer' ? 0.20 : 0.10
  if (Math.random() < itemChance) {
    const rarity = rollRarity(floor)
    const pool = itemsByRarity(rarity)
    if (pool.length > 0) drops.push({ type: 'item', item: pickRandom(pool) })
  }

  return drops
}

export function rollChestLoot(floor: number): LootDrop[] {
  const drops: LootDrop[] = []
  const grade = getRelicGrade(floor)

  drops.push({ type: 'gold', amount: Math.round(20 + floor * 10 + Math.random() * 20) })
  drops.push({ type: 'relic', grade, amount: 1 + Math.floor(Math.random() * 2) })

  const rarity = rollRarity(floor)
  const pool = itemsByRarity(rarity)
  if (pool.length > 0) drops.push({ type: 'item', item: pickRandom(pool) })

  return drops
}

export function getMerchantInventory(maxRarity: ItemRarity): ItemDef[] {
  const rarities: ItemRarity[] = ['common']
  if (maxRarity === 'rare' || maxRarity === 'epic' || maxRarity === 'legendary') rarities.push('rare')
  if (maxRarity === 'epic' || maxRarity === 'legendary') rarities.push('epic')
  if (maxRarity === 'legendary') rarities.push('legendary')

  return BASE_ITEMS.filter(i => rarities.includes(i.rarity))
    .sort(() => Math.random() - 0.5)
    .slice(0, 8)
}

export function getItemPrice(def: ItemDef, upgradeLevel = 0): number {
  const base: Record<ItemRarity, number> = { common: 30, rare: 80, epic: 200, legendary: 500 }
  return Math.round(base[def.rarity] * (1 + upgradeLevel * 0.5))
}

export function getSellPrice(def: ItemDef, upgradeLevel = 0): number {
  return Math.round(getItemPrice(def, upgradeLevel) * 0.4)
}
