import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import type { Database } from './db'

const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations/', import.meta.url))

export async function migrate(db: Database, directory = MIGRATIONS_DIR) {
  await db.query(
    `create table if not exists schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    )`,
  )
  const { rows } = await db.query<{ id: string }>('select id from schema_migrations')
  const applied = new Set(rows.map((row) => row.id))
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort()
  const pending = files.filter((file) => !applied.has(file))

  for (const file of pending) {
    const sql = await readFile(`${directory}${file}`, 'utf8')
    await db.transaction(async (tx) => {
      await tx.query(sql)
      await tx.query('insert into schema_migrations (id) values ($1)', [file])
    })
  }
  return pending
}
