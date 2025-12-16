import { describe, expect, it } from 'vitest'
import { createThrottle } from './throttle'

const MINUTE = 60_000

describe('createThrottle', () => {
  it('lets attempts through until the limit is reached', () => {
    const throttle = createThrottle({ limit: 3, windowMs: 15 * MINUTE })
    throttle.fail('ip|claire', 0)
    throttle.fail('ip|claire', MINUTE)
    expect(throttle.retryAfter('ip|claire', 2 * MINUTE)).toBe(0)

    throttle.fail('ip|claire', 2 * MINUTE)
    expect(throttle.retryAfter('ip|claire', 3 * MINUTE)).toBe(12 * MINUTE)
  })

  it('forgets failures older than the window', () => {
    const throttle = createThrottle({ limit: 2, windowMs: 10 * MINUTE })
    throttle.fail('ip|claire', 0)
    throttle.fail('ip|claire', MINUTE)
    expect(throttle.retryAfter('ip|claire', 11 * MINUTE)).toBe(0)
  })

  it('keeps each key apart and starts over after a success', () => {
    const throttle = createThrottle({ limit: 1, windowMs: 10 * MINUTE })
    throttle.fail('ip|claire', 0)
    expect(throttle.retryAfter('ip|hugo', 0)).toBe(0)

    throttle.clear('ip|claire')
    expect(throttle.retryAfter('ip|claire', 0)).toBe(0)
  })
})
