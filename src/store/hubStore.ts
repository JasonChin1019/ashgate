import { create } from 'zustand'
import { getHubConfig, HubConfig } from '../data/hubUpgrades'

interface HubState {
  level:     number
  getConfig: () => HubConfig
  setLevel:  (n: number) => void
}

export const useHubStore = create<HubState>((set, get) => ({
  level: 1,
  getConfig: () => getHubConfig(get().level),
  setLevel:  (n) => set({ level: n }),
}))
