import { describe, expect, it } from 'vitest'
import { preparationMargin } from './schedule'
import type { Mission } from './types'

const at = (time: string) => `2025-10-17T${time}:00+02:00`

function step(id: string, order: number, start: string | null, end: string | null): Mission {
  return {
    id,
    rotationId: 'rot-loft',
    kind: 'cleaning',
    label: id,
    required: true,
    order,
    assigneeId: 'malik',
    start: start && at(start),
    end: end && at(end),
    due: null,
    status: 'accepted',
    instructions: '',
  }
}

describe('preparationMargin', () => {
  const loftPrado = [step('Ménage', 1, '11:30', '14:10'), step('Contrôle', 2, '14:10', '14:25')]

  it('leaves 5 minutes before a 15 h arrival', () => {
    const margin = preparationMargin(at('15:00'), loftPrado)
    expect(margin).toMatchObject({ kind: 'known', minutes: 5 })
  })

  it('goes 25 minutes over for a 14 h 30 arrival', () => {
    const margin = preparationMargin(at('14:30'), loftPrado)
    expect(margin).toMatchObject({ kind: 'known', minutes: -25 })
  })

  it('pushes the inspection back when the cleaning runs late', () => {
    const lateCleaning = [
      step('Ménage', 1, '11:30', '14:20'),
      step('Contrôle', 2, '14:10', '14:25'),
    ]
    const margin = preparationMargin(at('15:00'), lateCleaning)
    expect(margin).toMatchObject({ kind: 'known', minutes: -5 })
  })

  it('is unknown when a required step has no slot', () => {
    const margin = preparationMargin(at('15:00'), [...loftPrado, step('Accès', 3, null, null)])
    expect(margin.kind).toBe('unknown')
  })

  it('is complete when every required step is done', () => {
    const done = loftPrado.map((mission) => ({ ...mission, status: 'done' as const }))
    expect(preparationMargin(at('15:00'), done).kind).toBe('complete')
  })
})
