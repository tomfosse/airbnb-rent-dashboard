import { formatDuration } from '../../lib/time'
import type { RotationOutcome } from '../../domain/types'

interface CauseSummary {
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

export function DelayCauses({ outcomes }: { outcomes: RotationOutcome[] }) {
  const late = outcomes.filter((outcome) => outcome.delayMinutes > 0)
  const causes = summarizeCauses(outcomes)
  const averageDelay = late.length
    ? Math.round(late.reduce((sum, outcome) => sum + outcome.delayMinutes, 0) / late.length)
    : 0

  return (
    <section className="history__summary" aria-label="Synthèse des retards">
      <dl className="history__stats">
        <div>
          <dt>Rotations</dt>
          <dd>{outcomes.length}</dd>
        </div>
        <div>
          <dt>Prêtes en retard</dt>
          <dd>{late.length}</dd>
        </div>
        <div>
          <dt>Retard moyen</dt>
          <dd>{late.length ? formatDuration(averageDelay) : '—'}</dd>
        </div>
      </dl>
      {causes.length > 0 && (
        <div className="history__causes">
          <h2>Causes récurrentes</h2>
          <ul>
            {causes.map(({ cause, count, totalDelay }) => (
              <li key={cause}>
                <span>{cause}</span>
                <span className="history__cause-count">
                  {count} fois · {formatDuration(totalDelay)} cumulées
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
