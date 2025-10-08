import type { PreparationMargin } from '../domain/schedule'
import { formatDuration } from '../lib/time'

export function marginLabel(margin: PreparationMargin) {
  switch (margin.kind) {
    case 'complete':
      return 'Préparation terminée'
    case 'unknown':
      return `Marge inconnue · ${margin.missing[0].label} sans créneau`
    case 'known':
      return margin.minutes >= 0
        ? `Marge de ${formatDuration(margin.minutes)}`
        : `Dépassement de ${formatDuration(margin.minutes)}`
  }
}
