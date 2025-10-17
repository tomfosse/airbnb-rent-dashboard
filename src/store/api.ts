const LATENCY_MS = 600

export class SaveError extends Error {}

export function simulateSave({ offline }: { offline: boolean }) {
  return new Promise<void>((resolve, reject) => {
    window.setTimeout(() => {
      if (offline) reject(new SaveError('La connexion a été perdue pendant l’enregistrement.'))
      else resolve()
    }, LATENCY_MS)
  })
}
