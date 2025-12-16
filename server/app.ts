import { randomBytes } from 'node:crypto'
import cookie from '@fastify/cookie'
import Fastify from 'fastify'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import type { Person } from '../src/domain/types'
import { relaisReducer } from '../src/store/reducer'
import { parseAction } from './actions'
import { airbnbConfigured } from './config'
import type { Config } from './config'
import type { Database, Queryable } from './db'
import { hashPassword, verifyPassword } from './passwords'
import { canPerform, withActor } from './permissions'
import { getSetting, loadPerson, loadState, saveChanges } from './repository'
import { createThrottle } from './throttle'

const SESSION_COOKIE = 'rm_session'
const WRITE_LOCK = 4_242_001
const DAY_MS = 24 * 60 * 60 * 1000
const SIGN_IN_ATTEMPTS = 5
const SIGN_IN_WINDOW_MS = 15 * 60 * 1000

const credentials = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
})

interface AppOptions {
  config: Config
  db: Database
  now?: () => Date
}

export async function buildApp({ config, db, now = () => new Date() }: AppOptions) {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : { level: 'info' },
    trustProxy: true,
    bodyLimit: 64 * 1024,
  })
  await app.register(cookie, { secret: config.SESSION_SECRET })

  const demo = config.RENT_MANAGER_MODE === 'demo'
  const signInThrottle = createThrottle({ limit: SIGN_IN_ATTEMPTS, windowMs: SIGN_IN_WINDOW_MS })
  const unknownAccountHash = hashPassword(randomBytes(16).toString('hex'))

  async function clockOf(tx: Queryable) {
    if (demo) return (await getSetting(tx, 'clock')) ?? now().toISOString()
    return now().toISOString()
  }

  async function currentUser(request: FastifyRequest): Promise<Person | null> {
    const raw = request.cookies[SESSION_COOKIE]
    if (!raw) return null
    const unsigned = request.unsignCookie(raw)
    if (!unsigned.valid || !unsigned.value) return null
    const { rows } = await db.query<{ person_id: string }>(
      'select person_id from sessions where id = $1 and expires_at > $2',
      [unsigned.value, now()],
    )
    const personId = rows[0]?.person_id
    return personId ? loadPerson(db, personId) : null
  }

  async function requireUser(request: FastifyRequest, reply: FastifyReply) {
    const user = await currentUser(request)
    if (!user) {
      await reply.code(401).send({ message: 'Connectez-vous pour continuer.' })
      return null
    }
    return user
  }

  app.get('/api/health', async () => {
    await db.query('select 1')
    return { status: 'ok' }
  })

  app.get('/api/session', async (request) => {
    if (demo) return { mode: 'demo' }
    return { mode: 'accounts', user: await currentUser(request) }
  })

  app.post('/api/session', async (request, reply) => {
    if (demo) return reply.code(404).send({ message: 'La démo ne demande pas de connexion.' })
    const body = credentials.safeParse(request.body)
    if (!body.success) {
      return reply.code(400).send({ message: 'Saisissez votre email et votre mot de passe.' })
    }
    const attemptKey = `${request.ip}|${body.data.email.toLowerCase()}`
    const waitMs = signInThrottle.retryAfter(attemptKey, now().getTime())
    if (waitMs > 0) {
      const minutes = Math.ceil(waitMs / 60_000)
      return reply
        .code(429)
        .header('retry-after', Math.ceil(waitMs / 1000))
        .send({ message: `Trop de tentatives. Réessayez dans ${minutes} min.` })
    }
    const { rows } = await db.query<{ id: string; password_hash: string | null }>(
      'select id, password_hash from people where lower(email) = lower($1)',
      [body.data.email],
    )
    const account = rows[0]
    const storedHash = account?.password_hash ?? (await unknownAccountHash)
    const valid = await verifyPassword(body.data.password, storedHash)
    if (!account || !valid) {
      signInThrottle.fail(attemptKey, now().getTime())
      return reply.code(401).send({ message: 'Email ou mot de passe incorrect.' })
    }
    signInThrottle.clear(attemptKey)
    await db.query('delete from sessions where expires_at <= $1', [now()])
    const sessionId = randomBytes(32).toString('base64url')
    const expiresAt = new Date(now().getTime() + config.SESSION_TTL_DAYS * DAY_MS)
    await db.query('insert into sessions (id, person_id, expires_at) values ($1, $2, $3)', [
      sessionId,
      account.id,
      expiresAt,
    ])
    reply.setCookie(SESSION_COOKIE, sessionId, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: config.NODE_ENV === 'production',
      signed: true,
      expires: expiresAt,
    })
    return { mode: 'accounts', user: await loadPerson(db, account.id) }
  })

  app.delete('/api/session', async (request, reply) => {
    const raw = request.cookies[SESSION_COOKIE]
    const unsigned = raw ? request.unsignCookie(raw) : null
    if (unsigned?.valid && unsigned.value) {
      await db.query('delete from sessions where id = $1', [unsigned.value])
    }
    reply.clearCookie(SESSION_COOKIE, { path: '/' })
    return reply.code(204).send()
  })

  app.get('/api/state', async (request, reply) => {
    if (!demo && !(await requireUser(request, reply))) return reply
    return loadState(db, await clockOf(db))
  })

  app.post('/api/actions', async (request, reply) => {
    if (demo) {
      return reply.code(409).send({ message: 'La démo garde vos changements dans le navigateur.' })
    }
    const user = await requireUser(request, reply)
    if (!user) return reply
    const parsed = parseAction((request.body as { action?: unknown } | null)?.action)
    if (!parsed) return reply.code(400).send({ message: 'Action inconnue ou incomplète.' })
    const action = withActor(parsed, user.id)

    return db.transaction(async (tx) => {
      await tx.query('select pg_advisory_xact_lock($1)', [WRITE_LOCK])
      const before = await loadState(tx, await clockOf(tx))
      if (!canPerform(before, user, action)) {
        return reply.code(403).send({ message: 'Vous n’avez pas accès à cette action.' })
      }
      let after
      try {
        after = relaisReducer(before, action)
      } catch {
        return reply.code(404).send({ message: 'Cet élément n’existe plus, rechargez la page.' })
      }
      await saveChanges(tx, before, after)
      return { state: after }
    })
  })

  app.get('/api/airbnb/status', async (request, reply) => {
    if (!demo && !(await requireUser(request, reply))) return reply
    const lastSyncAt = await getSetting(db, 'airbnb_last_sync_at')
    return { configured: demo || airbnbConfigured(config), lastSyncAt }
  })

  return app
}
