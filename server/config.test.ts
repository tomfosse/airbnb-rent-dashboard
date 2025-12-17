import { describe, expect, it } from 'vitest'
import { airbnbConfigured, loadConfig } from './config'

const base = {
  APP_URL: 'https://rent-manager.example.com',
  DATABASE_URL: 'postgres://rent_manager:secret@db:5432/rent_manager',
  SESSION_SECRET: 'x'.repeat(32),
}

describe('loadConfig', () => {
  it('fills in the defaults', () => {
    expect(loadConfig(base)).toMatchObject({
      PORT: 3001,
      SESSION_TTL_DAYS: 30,
      RENT_MANAGER_MODE: 'accounts',
      AIRBNB_API_BASE_URL: 'https://api.airbnb.com',
    })
  })

  it('names every missing or invalid setting', () => {
    expect(() =>
      loadConfig({ ...base, SESSION_SECRET: 'short', DATABASE_URL: 'mysql://db' }),
    ).toThrow(/DATABASE_URL: .*postgres[\s\S]*SESSION_SECRET: au moins 32 caractères/)
  })

  it('treats empty Airbnb settings as not configured', () => {
    const config = loadConfig({ ...base, AIRBNB_CLIENT_ID: '', AIRBNB_REDIRECT_URI: '' })
    expect(config.AIRBNB_CLIENT_ID).toBeUndefined()
    expect(airbnbConfigured(config)).toBe(false)
  })

  it('sees Airbnb as configured once every credential is set', () => {
    const config = loadConfig({
      ...base,
      AIRBNB_CLIENT_ID: 'client',
      AIRBNB_CLIENT_SECRET: 'secret',
      AIRBNB_REDIRECT_URI: 'https://rent-manager.example.com/api/airbnb/callback',
      AIRBNB_WEBHOOK_SECRET: 'webhook',
    })
    expect(airbnbConfigured(config)).toBe(true)
  })
})
