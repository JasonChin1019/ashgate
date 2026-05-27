import React, { useEffect, useState } from 'react'
import { RelicGrade } from '../data/relics'
import { RELIC_INFO } from '../data/relics'

interface Props {
  ruinEvent: { destroyed: RelicGrade | null; id: number } | null
}

export function RuinFlash({ ruinEvent }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!ruinEvent) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 3500)
    return () => clearTimeout(t)
  }, [ruinEvent?.id])

  if (!visible || !ruinEvent) return null

  return (
    <div className="ruin-flash">
      <div className="ruin-flash-text">A Relic is consumed by the Ruin.</div>
      {ruinEvent.destroyed
        ? (
          <div className="ruin-flash-relic" style={{ color: RELIC_INFO[ruinEvent.destroyed].color }}>
            {RELIC_INFO[ruinEvent.destroyed].name} destroyed
          </div>
        )
        : <div className="ruin-flash-safe">Your pouch was empty — the Ruin found nothing.</div>
      }
    </div>
  )
}
