import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import { simulateArrival } from './simulation'

const canalMissions = workspace()
  .missions.filter((mission) => mission.rotationId === 'rot-canal')
  .map((mission) =>
    mission.id === 'm-3'
      ? {
          ...mission,
          assigneeId: 'paul',
          start: '2025-03-14T11:15:00.000Z',
          end: '2025-03-14T11:25:00.000Z',
          status: 'accepted' as const,
        }
      : mission,
  )

describe('simulateArrival', () => {
  it('shows a 25 minute overrun when the canal guest arrives at 12 h 30', () => {
    const simulation = simulateArrival(
      '2025-03-14T15:00:00.000Z',
      '2025-03-14T11:30:00.000Z',
      canalMissions,
    )

    expect(simulation.before).toMatchObject({ kind: 'known', minutes: 185 })
    expect(simulation.after).toMatchObject({ kind: 'known', minutes: -25 })
    expect(simulation.lateSteps.map((step) => step.mission.id)).toEqual(['m-2', 'm-3'])
  })

  it('reports nothing late when the guest keeps the planned time', () => {
    const simulation = simulateArrival(
      '2025-03-14T15:00:00.000Z',
      '2025-03-14T15:00:00.000Z',
      canalMissions,
    )
    expect(simulation.lateSteps).toEqual([])
  })
})
