import { describe, expect, it } from 'vitest'
import { workspace } from '../test/fixtures'
import { simulateArrival, simulationVerdict } from './simulation'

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

  it('moves the deadline with the arrival and names the steps to move', () => {
    const simulation = simulateArrival(
      '2025-03-14T15:00:00.000Z',
      '2025-03-14T11:30:00.000Z',
      canalMissions,
    )
    const verdict = simulationVerdict(simulation)

    expect([simulation.currentDeadline, simulation.deadline]).toEqual([
      '2025-03-14T14:30:00.000Z',
      '2025-03-14T11:00:00.000Z',
    ])
    expect(verdict.kind === 'move' && verdict.steps.map((step) => step.mission.assigneeId)).toEqual(
      ['hugo', 'paul'],
    )
  })

  it('accepts an earlier arrival that still leaves a margin', () => {
    const simulation = simulateArrival(
      '2025-03-14T15:00:00.000Z',
      '2025-03-14T13:30:00.000Z',
      canalMissions,
    )

    expect(simulationVerdict(simulation)).toEqual({
      kind: 'fits',
      end: '2025-03-14T11:25:00.000Z',
      minutes: 95,
    })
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
