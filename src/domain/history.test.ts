import { describe, expect, it } from 'vitest'
import { summarizeCauses } from './history'

const outcome = (delayMinutes: number, cause: string | null) => ({
  readyAt: '2025-10-07T14:30:00+02:00',
  delayMinutes,
  cause,
})

describe('summarizeCauses', () => {
  it('counts recurring causes and ignores rotations ready on time', () => {
    const summary = summarizeCauses([
      outcome(20, 'Serrure bloquée'),
      outcome(0, null),
      outcome(35, 'Serrure bloquée'),
      outcome(15, 'Linge non livré'),
      outcome(0, 'Linge non livré'),
    ])

    expect(summary).toEqual([
      { cause: 'Serrure bloquée', count: 2, totalDelay: 55 },
      { cause: 'Linge non livré', count: 1, totalDelay: 15 },
    ])
  })
})
