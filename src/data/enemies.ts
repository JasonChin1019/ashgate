export type EnemyType = 'grunt' | 'archer' | 'brute' | 'elite_grunt' | 'elite_archer' | 'elite_brute'

export interface EnemyDef {
  type: EnemyType
  name: string
  baseHp: number
  attack: number
  speed: number
  detectionRange: number
  attackRange: number
  attackCooldown: number
  isRanged: boolean
  isElite: boolean
  color: number
  scale: number
}

export const ENEMY_DEFS: Record<EnemyType, EnemyDef> = {
  grunt:        { type: 'grunt',        name: 'Grunt',        baseHp: 30,  attack: 8,  speed: 3,   detectionRange: 10, attackRange: 1.8, attackCooldown: 1200, isRanged: false, isElite: false, color: 0x8b4513, scale: 1.0 },
  archer:       { type: 'archer',       name: 'Archer',       baseHp: 25,  attack: 12, speed: 2.5, detectionRange: 14, attackRange: 12,  attackCooldown: 2000, isRanged: true,  isElite: false, color: 0x228b22, scale: 0.9 },
  brute:        { type: 'brute',        name: 'Brute',        baseHp: 80,  attack: 20, speed: 1.5, detectionRange: 8,  attackRange: 2.2, attackCooldown: 2200, isRanged: false, isElite: false, color: 0x800000, scale: 1.4 },
  elite_grunt:  { type: 'elite_grunt',  name: 'Elite Grunt',  baseHp: 60,  attack: 16, speed: 3.5, detectionRange: 12, attackRange: 1.8, attackCooldown: 900,  isRanged: false, isElite: true,  color: 0xff6b35, scale: 1.1 },
  elite_archer: { type: 'elite_archer', name: 'Elite Archer', baseHp: 50,  attack: 22, speed: 3,   detectionRange: 16, attackRange: 14,  attackCooldown: 1500, isRanged: true,  isElite: true,  color: 0x7cfc00, scale: 1.0 },
  elite_brute:  { type: 'elite_brute',  name: 'Elite Brute',  baseHp: 160, attack: 38, speed: 2,   detectionRange: 10, attackRange: 2.5, attackCooldown: 1600, isRanged: false, isElite: true,  color: 0xff0000, scale: 1.6 },
}

export function getEnemyStatsForFloor(def: EnemyDef, floor: number) {
  const mult = 1 + (floor - 1) * 0.3
  return { hp: Math.round(def.baseHp * mult), attack: Math.round(def.attack * mult) }
}

export function getFloorEnemyTypes(floor: number): EnemyType[] {
  if (floor <= 2) return ['grunt', 'grunt', 'grunt', 'archer']
  if (floor <= 4) return ['grunt', 'archer', 'brute', 'grunt']
  if (floor <= 6) return ['archer', 'brute', 'grunt', 'brute']
  return ['brute', 'archer', 'brute', 'archer']
}
