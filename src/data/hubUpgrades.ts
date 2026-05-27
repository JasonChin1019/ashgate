import { RelicGrade } from './relics'
import { ItemRarity } from './items'

export interface HubConfig {
  level: number
  name: string
  forgeTier: number
  maxForgeLevel: number
  stashSlots: number
  maxFloor: number
  merchantRarity: ItemRarity
  upgradeCost: { grade: RelicGrade; amount: number } | null
  description: string
}

export const HUB_CONFIGS: HubConfig[] = [
  {
    level: 1, name: 'Sanctuary I', forgeTier: 1, maxForgeLevel: 3, stashSlots: 20,
    maxFloor: 4, merchantRarity: 'common', upgradeCost: null,
    description: 'The beginning. Basic forge, common goods.',
  },
  {
    level: 2, name: 'Sanctuary II', forgeTier: 2, maxForgeLevel: 5, stashSlots: 30,
    maxFloor: 6, merchantRarity: 'rare', upgradeCost: { grade: 'carved', amount: 10 },
    description: 'Expand the forge and breach floor 5.',
  },
  {
    level: 3, name: 'Sanctuary III', forgeTier: 3, maxForgeLevel: 7, stashSlots: 40,
    maxFloor: 999, merchantRarity: 'epic', upgradeCost: { grade: 'runed', amount: 8 },
    description: 'Breach the abyss. Floor 7+ unlocked.',
  },
  {
    level: 4, name: 'Sanctuary IV', forgeTier: 4, maxForgeLevel: 10, stashSlots: 60,
    maxFloor: 999, merchantRarity: 'legendary', upgradeCost: { grade: 'forged', amount: 5 },
    description: 'Master the ruin. Maximum hub power.',
  },
]

export function getHubConfig(level: number): HubConfig {
  return HUB_CONFIGS[Math.min(level, 4) - 1]
}

export function getForgeUpgradeCost(currentLevel: number): { grade: RelicGrade; amount: number } {
  if (currentLevel < 3) return { grade: 'crude',  amount: currentLevel + 1 }
  if (currentLevel < 5) return { grade: 'carved', amount: currentLevel - 1 }
  if (currentLevel < 7) return { grade: 'runed',  amount: currentLevel - 3 }
  return { grade: 'forged', amount: currentLevel - 5 }
}
