import { buildApp } from './app'
import { loadConfig } from './config'
import { connect } from './db'
import { migrate } from './migrate'

const config = loadConfig(process.env)
const db = connect(config.DATABASE_URL)
const applied = await migrate(db)
const app = await buildApp({ config, db })

if (applied.length > 0) app.log.info({ applied }, 'migrations appliquées')

const shutdown = async () => {
  await app.close()
  await db.close()
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

await app.listen({ host: config.HOST, port: config.PORT })
