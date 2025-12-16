interface ThrottleOptions {
  limit: number
  windowMs: number
}

export function createThrottle({ limit, windowMs }: ThrottleOptions) {
  const failures = new Map<string, number[]>()

  function recent(key: string, at: number) {
    const attempts = (failures.get(key) ?? []).filter((time) => at - time < windowMs)
    if (attempts.length > 0) failures.set(key, attempts)
    else failures.delete(key)
    return attempts
  }

  function sweep(at: number) {
    for (const key of failures.keys()) recent(key, at)
  }

  return {
    retryAfter(key: string, at: number) {
      const attempts = recent(key, at)
      if (attempts.length < limit) return 0
      return attempts[0] + windowMs - at
    },
    fail(key: string, at: number) {
      if (failures.size > 10_000) sweep(at)
      failures.set(key, [...recent(key, at), at])
    },
    clear(key: string) {
      failures.delete(key)
    },
  }
}
