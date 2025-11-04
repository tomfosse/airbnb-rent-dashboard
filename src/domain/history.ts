import type { RotationOutcome } from './types'

export interface CauseSummary {
  cause: string
  count: number
  totalDelay: number
}

export function summarizeCauses(outcomes: RotationOutcome[]) {
  const byCause = new Map<string, CauseSummary>()
  for (const { cause, delayMinutes } of outcomes) {
    if (!cause || delayMinutes <= 0) continue
    const summary = byCause.get(cause) ?? { cause, count: 0, totalDelay: 0 }
    summary.count += 1
    summary.totalDelay += delayMinutes
    byCause.set(cause, summary)
  }
  return [...byCause.values()].sort((a, b) => b.count - a.count || b.totalDelay - a.totalDelay)
}
