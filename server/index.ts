import { resolve } from 'node:path'
import { createApp } from './app.ts'
import { openPaystack } from './paystack.ts'
import { openStore } from './sqlite.ts'

const staffPassword = process.env.ACCF_STAFF_PASSWORD
if (staffPassword && staffPassword.length < 12) {
  console.error('ACCF_STAFF_PASSWORD must be at least 12 characters.')
  process.exit(1)
}
if (!staffPassword) console.warn('ACCF_STAFF_PASSWORD is not set, so staff sign-in is off.')

const port = Number(process.env.PORT) || 3000
createApp({
  store: openStore(process.env.DATABASE_PATH || './data/accf.db'),
  staffPassword,
  dist: resolve(import.meta.dirname, '../dist'),
  paystack: openPaystack(process.env.PAYSTACK_SECRET_KEY),
  trustProxy: process.env.TRUST_PROXY === '1',
}).listen(port, () => console.log(`ACCF site running on http://localhost:${port}`))
