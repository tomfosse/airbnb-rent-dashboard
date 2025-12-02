import { PGlite } from '@electric-sql/pglite'
import type { Config } from './config'
import type { Database, Queryable } from './db'
import { migrate } from './migrate'

function queryable(target: Pick<PGlite, 'query' | 'exec'>): Queryable {
  return {
    async query<Row>(sql: string, params?: unknown[]) {
      if (params && params.length > 0) {
        const result = await target.query<Row>(sql, params)
        return { rows: result.rows }
      }
      const results = await target.exec(sql)
      return { rows: (results.at(-1)?.rows ?? []) as Row[] }
    },
  }
}

export async function memoryDatabase(): Promise<Database> {
  const pg = new PGlite()
  const db: Database = {
    ...queryable(pg),
    transaction: (work) => pg.transaction((tx) => work(queryable(tx))),
    close: () => pg.close(),
  }
  await migrate(db)
  return db
}

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: 0,
    APP_URL: 'http://localhost:5173',
    DATABASE_URL: 'postgres://unused',
    SESSION_SECRET: 'a-test-secret-that-is-long-enough-for-cookies',
    SESSION_TTL_DAYS: 30,
    RENT_MANAGER_MODE: 'accounts',
    AIRBNB_API_BASE_URL: 'https://api.airbnb.com',
    ...overrides,
  }
}
