export type ItemType = 'weapon' | 'armor' | 'boots' | 'accessory'
export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary'

export interface ItemDef {
  id: string
  name: string
  type: ItemType
  rarity: ItemRarity
  baseAttack: number
  baseDefense: number
  baseSpeed: number
  baseMaxHp: number
  description: string
}

export interface Item extends ItemDef {
  upgradeLevel: number
  instanceId: string
}

export const RARITY_COLOR: Record<ItemRarity, string> = {
  common: '#aaaaaa',
  rare: '#4488ff',
  epic: '#aa44ff',
  legendary: '#ffaa00',
}

export const BASE_ITEMS: ItemDef[] = [
  // Weapons
  { id: 'rusty_sword',   name: 'Rusty Sword',    type: 'weapon',    rarity: 'common',    baseAttack: 8,  baseDefense: 0,  baseSpeed: 0, baseMaxHp: 0,  description: 'A worn blade, better than nothing.' },
  { id: 'iron_sword',    name: 'Iron Sword',      type: 'weapon',    rarity: 'common',    baseAttack: 12, baseDefense: 0,  baseSpeed: 0, baseMaxHp: 0,  description: 'Standard iron blade.' },
  { id: 'steel_blade',   name: 'Steel Blade',     type: 'weapon',    rarity: 'rare',      baseAttack: 20, baseDefense: 0,  baseSpeed: 0, baseMaxHp: 0,  description: 'Forged from quality steel.' },
  { id: 'shadowfang',    name: 'Shadowfang',      type: 'weapon',    rarity: 'epic',      baseAttack: 32, baseDefense: 0,  baseSpeed: 2, baseMaxHp: 0,  description: 'Gleams with dark energy.' },
  { id: 'ruinblade',     name: 'Ruinblade',       type: 'weapon',    rarity: 'legendary', baseAttack: 50, baseDefense: 0,  baseSpeed: 3, baseMaxHp: 0,  description: 'Carved from the Ruin itself.' },
  // Armor
  { id: 'leather_vest',  name: 'Leather Vest',    type: 'armor',     rarity: 'common',    baseAttack: 0,  baseDefense: 5,  baseSpeed: 0, baseMaxHp: 10, description: 'Basic protection.' },
  { id: 'chainmail',     name: 'Chainmail',       type: 'armor',     rarity: 'common',    baseAttack: 0,  baseDefense: 10, baseSpeed: -1, baseMaxHp: 20, description: 'Interlocked rings of iron.' },
  { id: 'plate_vest',    name: 'Plate Vest',      type: 'armor',     rarity: 'rare',      baseAttack: 0,  baseDefense: 18, baseSpeed: -2, baseMaxHp: 35, description: 'Heavy but protective.' },
  { id: 'shadow_shroud', name: 'Shadow Shroud',   type: 'armor',     rarity: 'epic',      baseAttack: 0,  baseDefense: 28, baseSpeed: 1,  baseMaxHp: 50, description: 'Woven from shadow-thread.' },
  { id: 'ruinplate',     name: 'Ruinplate',       type: 'armor',     rarity: 'legendary', baseAttack: 0,  baseDefense: 45, baseSpeed: 0,  baseMaxHp: 80, description: 'Armored in ruin-forged metal.' },
  // Boots
  { id: 'worn_boots',    name: 'Worn Boots',      type: 'boots',     rarity: 'common',    baseAttack: 0,  baseDefense: 1,  baseSpeed: 1, baseMaxHp: 0,  description: 'Old but serviceable.' },
  { id: 'leather_boots', name: 'Leather Boots',   type: 'boots',     rarity: 'common',    baseAttack: 0,  baseDefense: 2,  baseSpeed: 2, baseMaxHp: 0,  description: 'Soft leather soles.' },
  { id: 'iron_greaves',  name: 'Iron Greaves',    type: 'boots',     rarity: 'rare',      baseAttack: 0,  baseDefense: 5,  baseSpeed: 1, baseMaxHp: 0,  description: 'Heavy but protective.' },
  { id: 'swiftwalkers',  name: 'Swiftwalkers',    type: 'boots',     rarity: 'epic',      baseAttack: 0,  baseDefense: 3,  baseSpeed: 5, baseMaxHp: 0,  description: 'Enchanted for speed.' },
  { id: 'ruin_treads',   name: 'Ruin Treads',     type: 'boots',     rarity: 'legendary', baseAttack: 0,  baseDefense: 8,  baseSpeed: 6, baseMaxHp: 0,  description: 'Walk without sound.' },
  // Accessories
  { id: 'iron_ring',     name: 'Iron Ring',       type: 'accessory', rarity: 'common',    baseAttack: 2,  baseDefense: 2,  baseSpeed: 0, baseMaxHp: 5,  description: 'A plain ring.' },
  { id: 'vigor_amulet',  name: 'Amulet of Vigor', type: 'accessory', rarity: 'rare',      baseAttack: 3,  baseDefense: 3,  baseSpeed: 0, baseMaxHp: 15, description: 'Pulses with vitality.' },
  { id: 'eye_of_ruin',   name: 'Eye of Ruin',     type: 'accessory', rarity: 'epic',      baseAttack: 8,  baseDefense: 5,  baseSpeed: 2, baseMaxHp: 20, description: 'Watches the darkness.' },
  { id: 'ruin_crown',    name: 'Crown of Abyss',  type: 'accessory', rarity: 'legendary', baseAttack: 15, baseDefense: 10, baseSpeed: 3, baseMaxHp: 40, description: 'Authority of the deep.' },
]

let instanceCounter = 0
export function createItemInstance(def: ItemDef, upgradeLevel = 0): Item {
  return { ...def, upgradeLevel, instanceId: `item_${++instanceCounter}_${Date.now()}` }
}

export function getItemStats(item: Item) {
  const mult = 1 + item.upgradeLevel * 0.15
  return {
    attack:  Math.round(item.baseAttack  * mult),
    defense: Math.round(item.baseDefense * mult),
    speed:   item.baseSpeed,
    maxHp:   Math.round(item.baseMaxHp  * mult),
  }
}

export function itemsByRarity(rarity: ItemRarity): ItemDef[] {
  return BASE_ITEMS.filter(i => i.rarity === rarity)
}
