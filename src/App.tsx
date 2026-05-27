import React, { useEffect, useRef, useState, useCallback } from 'react'
import { GameEngine } from './game/GameEngine'
import { HUD } from './ui/HUD'
import { HubUI } from './ui/HubUI'
import { DeathScreen } from './ui/DeathScreen'
import { RuinFlash } from './ui/RuinFlash'
import { HubZone } from './game/HubScene'
import { EquippedGear } from './store/playerStore'
import { RelicGrade } from './data/relics'

type Phase = 'hub' | 'dungeon' | 'death'

export default function App() {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const engineRef    = useRef<GameEngine | null>(null)
  const [phase, setPhase]       = useState<Phase>('hub')
  const [activeZone, setZone]   = useState<HubZone | null>(null)
  const [openMenu, setMenu]     = useState<HubZone | null>(null)
  const [lostGear, setLostGear] = useState<EquippedGear | null>(null)
  const [ruinEvent, setRuinEvent] = useState<{ destroyed: RelicGrade | null; id: number } | null>(null)
  const ruinIdRef = useRef(0)

  useEffect(() => {
    if (!canvasRef.current) return
    const engine = new GameEngine(canvasRef.current, {
      onPhaseChange:   (p) => setPhase(p as Phase),
      onZoneEnter:     (z) => setZone(z as HubZone | null),
      onRuinEvent:     (d) => setRuinEvent({ destroyed: d, id: ++ruinIdRef.current }),
      onEscalationPhase: () => {},
      onDeathData:     (gear) => setLostGear(gear),
    })
    engineRef.current = engine
    return () => engine.dispose()
  }, [])

  const handleZoneInteract = useCallback((zone: HubZone) => {
    setMenu(zone)
  }, [])

  const handleEnterDungeon = useCallback((floor: number) => {
    setMenu(null)
    engineRef.current?.enterDungeon(floor)
  }, [])

  const handleReturnAfterDeath = useCallback(() => {
    setLostGear(null)
    engineRef.current?.returnToHubAfterDeath()
  }, [])

  // Register zone interaction globally so HubScene can trigger it
  useEffect(() => {
    if (!engineRef.current?.['hub']) return
    const hub = (engineRef.current as any).hub
    if (hub) hub.onZoneInteract = handleZoneInteract
  })

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Three.js canvas */}
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />

      {/* React UI overlay */}
      <div className="ui-overlay">
        {phase === 'dungeon' && <HUD />}

        {phase === 'hub' && (
          <HubUI
            activeZone={activeZone}
            openMenu={openMenu}
            onEnterDungeon={handleEnterDungeon}
            onOpenMenu={handleZoneInteract}
            onCloseMenu={() => setMenu(null)}
          />
        )}

        {phase === 'death' && lostGear && (
          <DeathScreen lostGear={lostGear} onContinue={handleReturnAfterDeath} />
        )}

        <RuinFlash ruinEvent={ruinEvent} />
      </div>
    </div>
  )
}
