import { describe, expect, it } from 'vitest'
import { createDemoState } from '../data/demo'
import { simulateArrival } from './simulation'

const loftMissions = createDemoState().missions.filter(
  (mission) => mission.rotationId === 'rot-loft-1017',
)

describe('simulateArrival', () => {
  it('shows a 25 minute overrun when the loft prado guest arrives at 14 h 30', () => {
    const simulation = simulateArrival(
      '2025-10-17T15:00:00+02:00',
      '2025-10-17T14:30:00+02:00',
      loftMissions,
    )

    expect(simulation.before).toMatchObject({ kind: 'known', minutes: 5 })
    expect(simulation.after).toMatchObject({ kind: 'known', minutes: -25 })
    expect(simulation.lateSteps.map((step) => step.mission.id)).toEqual([
      'm-loft-cleaning',
      'm-loft-inspection',
    ])
  })

  it('reports nothing late when the guest keeps the planned time', () => {
    const simulation = simulateArrival(
      '2025-10-17T15:00:00+02:00',
      '2025-10-17T15:00:00+02:00',
      loftMissions,
    )
    expect(simulation.lateSteps).toEqual([])
  })
})
