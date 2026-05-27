export type RelicGrade = 'crude' | 'carved' | 'runed' | 'forged'

export interface RelicInfo {
  grade: RelicGrade
  name: string
  color: string
}

export const RELIC_INFO: Record<RelicGrade, RelicInfo> = {
  crude:  { grade: 'crude',  name: 'Crude Relic',  color: '#888888' },
  carved: { grade: 'carved', name: 'Carved Relic', color: '#44aa99' },
  runed:  { grade: 'runed',  name: 'Runed Relic',  color: '#8844ff' },
  forged: { grade: 'forged', name: 'Forged Relic', color: '#ff8800' },
}

export const RUIN_INTERVALS: { floors: [number, number]; ms: number }[] = [
  { floors: [1, 2], ms: 10 * 60 * 1000 },
  { floors: [3, 4], ms: 6 * 60 * 1000 },
  { floors: [5, 6], ms: 3 * 60 * 1000 },
  { floors: [7, 99], ms: 90 * 1000 },
]

export function getRuinInterval(floor: number): number {
  for (const entry of RUIN_INTERVALS) {
    if (floor >= entry.floors[0] && floor <= entry.floors[1]) return entry.ms
  }
  return 90 * 1000
}

export function getRelicGrade(floor: number): RelicGrade {
  if (floor <= 2) return 'crude'
  if (floor <= 4) return 'carved'
  if (floor <= 6) return 'runed'
  return 'forged'
}
