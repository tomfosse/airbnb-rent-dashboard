import { parseArgs } from 'node:util'
import { loadConfig } from '../config'
import { connect } from '../db'
import { migrate } from '../migrate'
import { generatePassword, hashPassword } from '../passwords'

const roles = ['host', 'cohost', 'cleaner'] as const

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string' },
    role: { type: 'string', default: 'host' },
    phone: { type: 'string', default: '' },
    listings: { type: 'string', default: '' },
  },
})

const role = roles.find((candidate) => candidate === values.role)
if (!values.email || !values.name || !role) {
  console.error(
    'Usage : npm run user:create -- --email nom@domaine.fr --name "Prénom Nom" [--role host|cohost|cleaner] [--phone "06 …"] [--listings id1,id2]',
  )
  process.exit(1)
}

const config = loadConfig(process.env)
const db = connect(config.DATABASE_URL)
await migrate(db)

const password = generatePassword()
const slug = values.name
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
const personId = `${slug}-${Date.now().toString(36)}`

await db.transaction(async (tx) => {
  await tx.query(
    `insert into people (id, name, role, phone, email, password_hash)
     values ($1, $2, $3, $4, lower($5), $6)`,
    [personId, values.name, role, values.phone, values.email, await hashPassword(password)],
  )
  const listingIds = values.listings
    .split(',')
    .map((listing) => listing.trim())
    .filter(Boolean)
  for (const listingId of listingIds) {
    await tx.query('insert into person_properties (person_id, property_id) values ($1, $2)', [
      personId,
      listingId,
    ])
  }
})

console.log(`Compte créé pour ${values.name} (${values.email}).`)
console.log(`Mot de passe provisoire : ${password}`)
await db.close()
