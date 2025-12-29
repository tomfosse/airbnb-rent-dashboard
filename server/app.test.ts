import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { workspace } from '../src/test/fixtures'
import { buildApp } from './app'
import type { Database } from './db'
import { hashPassword } from './passwords'
import { importState, setSetting } from './repository'
import { memoryDatabase, testConfig } from './testing'

let db: Database

beforeEach(async () => {
  db = await memoryDatabase()
  await importState(db, workspace())
  for (const [id, email] of [
    ['claire', 'claire@example.com'],
    ['ines', 'ines@example.com'],
  ]) {
    await db.query('update people set email = $1, password_hash = $2 where id = $3', [
      email,
      await hashPassword('correct horse'),
      id,
    ])
  }
})

afterEach(async () => {
  await db.close()
})

async function signIn(app: Awaited<ReturnType<typeof buildApp>>, email: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/api/session',
    payload: { email, password: 'correct horse' },
  })
  expect(response.statusCode).toBe(200)
  const cookie = response.cookies.find((entry) => entry.name === 'rm_session')
  return { cookie: `rm_session=${cookie?.value}` }
}

describe('accounts mode', () => {
  it('asks for a session before giving the workspace', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const response = await app.inject({ method: 'GET', url: '/api/state' })
    expect(response.statusCode).toBe(401)
  })

  it('refuses a wrong password without saying which part is wrong', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const response = await app.inject({
      method: 'POST',
      url: '/api/session',
      payload: { email: 'claire@example.com', password: 'wrong' },
    })
    expect(response.statusCode).toBe(401)
    expect(response.json().message).toBe('Email ou mot de passe incorrect.')
  })

  it('pauses sign in after five wrong passwords for the same account', async () => {
    const clock = new Date('2025-12-15T09:00:00.000Z')
    const app = await buildApp({ config: testConfig(), db, now: () => clock })
    const attempt = (password: string) =>
      app.inject({
        method: 'POST',
        url: '/api/session',
        payload: { email: 'claire@example.com', password },
      })
    for (let count = 0; count < 5; count += 1) {
      expect((await attempt('wrong')).statusCode).toBe(401)
    }

    const blocked = await attempt('correct horse')
    expect(blocked.statusCode).toBe(429)
    expect(blocked.headers['retry-after']).toBe('900')
    expect(blocked.json().message).toBe('Trop de tentatives. Réessayez dans 15 min.')
  })

  it('removes expired sessions when someone signs in', async () => {
    await db.query(
      "insert into sessions (id, person_id, expires_at) values ('old', 'ines', '2020-01-01')",
    )
    const app = await buildApp({ config: testConfig(), db })
    await signIn(app, 'claire@example.com')

    const { rows } = await db.query<{ id: string }>('select id from sessions')
    expect(rows.map((row) => row.id)).not.toContain('old')
    expect(rows).toHaveLength(1)
  })

  it('records an action under the signed-in person whatever the client sends', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const headers = await signIn(app, 'claire@example.com')
    const response = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers,
      payload: { action: { type: 'incident/close', incidentId: 'inc-1', actorId: 'ines' } },
    })
    expect(response.statusCode).toBe(200)
    const { state } = response.json()
    expect(state.incidents[0].closedBy).toBe('claire')
  })

  it('lets a cleaner answer only the missions given to them', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const headers = await signIn(app, 'ines@example.com')
    const own = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers,
      payload: { action: { type: 'mission/complete', missionId: 'm-1', actorId: 'ines' } },
    })
    const other = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers,
      payload: { action: { type: 'mission/complete', missionId: 'm-2', actorId: 'ines' } },
    })
    expect(own.statusCode).toBe(200)
    expect(other.statusCode).toBe(403)
  })

  it('keeps a single incident when the phone sends the report again', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const headers = await signIn(app, 'ines@example.com')
    const report = {
      type: 'incident/report',
      incident: {
        id: 'inc-7f3a9c2e-41d0',
        rotationId: 'rot-canal',
        kind: 'access',
        note: 'La serrure bloque à mi-course.',
        blocking: true,
        ownerId: 'claire',
      },
      actorId: 'ines',
    }
    const send = () =>
      app.inject({ method: 'POST', url: '/api/actions', headers, payload: { action: report } })

    expect((await send()).statusCode).toBe(200)
    const retry = await send()
    expect(retry.statusCode).toBe(200)
    const incidents = retry
      .json()
      .state.incidents.filter((incident: { id: string }) => incident.id === 'inc-7f3a9c2e-41d0')
    expect(incidents).toHaveLength(1)
  })

  it('rejects an action the API does not know', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const headers = await signIn(app, 'claire@example.com')
    const response = await app.inject({
      method: 'POST',
      url: '/api/actions',
      headers,
      payload: { action: { type: 'state/replace', state: {} } },
    })
    expect(response.statusCode).toBe(400)
  })

  it('forgets the session on sign out', async () => {
    const app = await buildApp({ config: testConfig(), db })
    const headers = await signIn(app, 'claire@example.com')
    await app.inject({ method: 'DELETE', url: '/api/session', headers })
    const response = await app.inject({ method: 'GET', url: '/api/state', headers })
    expect(response.statusCode).toBe(401)
  })
})

describe('demo mode', () => {
  it('serves the saved workspace at its frozen time without a session', async () => {
    await setSetting(db, 'clock', '2025-03-14T08:00:00.000Z')
    const app = await buildApp({ config: testConfig({ RENT_MANAGER_MODE: 'demo' }), db })
    const session = await app.inject({ method: 'GET', url: '/api/session' })
    const state = await app.inject({ method: 'GET', url: '/api/state' })
    expect(session.json()).toEqual({ mode: 'demo' })
    expect(state.json().clock).toBe('2025-03-14T08:00:00.000Z')
  })

  it('never writes visitor changes to the database', async () => {
    const app = await buildApp({ config: testConfig({ RENT_MANAGER_MODE: 'demo' }), db })
    const response = await app.inject({
      method: 'POST',
      url: '/api/actions',
      payload: { action: { type: 'incident/close', incidentId: 'inc-1', actorId: 'claire' } },
    })
    expect(response.statusCode).toBe(409)
  })
})
