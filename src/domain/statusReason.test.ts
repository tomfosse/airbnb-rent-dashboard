import { describe, expect, it } from 'vitest'
import { evaluateReadiness } from './readiness'
import { statusReason } from './statusReason'
import type { Mission } from './types'

const checkIn = '2025-10-17T16:00:00.000Z'
const now = '2025-10-17T07:40:00.000Z'
const timeZone = 'Europe/Paris'

function step(id: string, overrides: Partial<Mission>): Mission {
  return {
    id,
    rotationId: 'rot',
    kind: 'cleaning',
    label: 'Ménage',
    required: true,
    order: 1,
    assigneeId: 'lucie',
    start: '2025-10-17T12:00:00.000Z',
    end: '2025-10-17T13:30:00.000Z',
    due: null,
    status: 'accepted',
    instructions: '',
    ...overrides,
  }
}

function reasonFor(missions: Mission[]) {
  const readiness = evaluateReadiness({ checkIn, missions, incidents: [], now })
  return { status: readiness.status, reason: statusReason(readiness, missions, now, timeZone) }
}

describe('statusReason', () => {
  it('says when the last step was finished the day before', () => {
    const missions = [
      step('cleaning', { status: 'done', doneAt: '2025-10-16T13:34:00.000Z' }),
      step('access', {
        label: 'Accès voyageur vérifié',
        order: 2,
        status: 'done',
        doneAt: '2025-10-16T14:27:00.000Z',
      }),
    ]

    expect(reasonFor(missions)).toEqual({
      status: 'ready',
      reason:
        'Les 2 étapes obligatoires sont terminées, la dernière le jeu. 16 oct. à 16 h 27, et aucun incident bloquant n’est ouvert.',
    })
  })

  it('gives the planned end when steps are still to come this afternoon', () => {
    expect(reasonFor([step('cleaning', {})])).toEqual({
      status: 'planned',
      reason:
        'Chaque étape restante a un responsable qui l’a confirmée. Fin prévue à 15 h 30, 2 h avant l’heure limite.',
    })
  })
})
