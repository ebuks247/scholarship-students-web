import { FIRST_ROLES, STAFF_ROLE, access, type Role, type RoleInput } from '../shared/access.ts'
import { newRef, type Account, type Activity, type Application, type Change, type Payment, type PublicStatus } from '../shared/applications.ts'
import { phoneKey, type Values } from '../shared/forms.ts'
import { DEFAULTS, type SectionName, type Settings } from '../shared/settings.ts'

type Value = string | number | null
type Row = Record<string, unknown>
/** The little of SQLite that the site uses, so the same code runs on Node.js and on Cloudflare. */
export type Db = {
  exec(sql: string): void
  prepare(sql: string): {
    get(...values: Value[]): Row | undefined
    all(...values: Value[]): Row[]
    run(...values: Value[]): { changes: number | bigint }
  }
}

export function createStore(db: Db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS applications (
      ref TEXT PRIMARY KEY,
      form TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      phone_key TEXT NOT NULL,
      data TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Received',
      message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS applications_created ON applications (created_at DESC);
    CREATE TABLE IF NOT EXISTS settings (section TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role_id INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, at TEXT NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS roles (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE, access TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, account_id INTEGER, until INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS payments (
      reference TEXT PRIMARY KEY,
      ref TEXT NOT NULL,
      amount INTEGER NOT NULL,
      started_at TEXT NOT NULL,
      paid_at TEXT,
      channel TEXT NOT NULL DEFAULT '',
      test INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS payments_ref ON payments (ref);
    CREATE TABLE IF NOT EXISTS tries (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
  `)
  if (!db.prepare(`SELECT 1 FROM sqlite_sequence WHERE name = 'roles'`).get()) {
    const first = db.prepare(`INSERT INTO roles (id, name, access) VALUES (?, ?, ?)`)
    for (const r of FIRST_ROLES) first.run(r.id, r.name, JSON.stringify(r.access))
  }
  // Accounts used to hold the word Admin or Staff.
  if (db.prepare('PRAGMA table_info(accounts)').all().some((c) => c.name === 'role')) {
    db.exec(`
      BEGIN;
      ALTER TABLE accounts ADD COLUMN role_id INTEGER NOT NULL DEFAULT ${STAFF_ROLE};
      UPDATE accounts SET role_id = 0 WHERE role = 'Admin';
      ALTER TABLE accounts DROP COLUMN role;
      COMMIT;
    `)
  }
  // Columns added after the first version, for databases that already exist.
  const has = new Set(db.prepare('PRAGMA table_info(applications)').all().map((c) => c.name))
  if (!has.has('note')) db.exec(`ALTER TABLE applications ADD COLUMN note TEXT NOT NULL DEFAULT ''`)
  if (!has.has('fee')) db.exec(`ALTER TABLE applications ADD COLUMN fee INTEGER NOT NULL DEFAULT 0`)
  if (!has.has('fee_state')) db.exec(`ALTER TABLE applications ADD COLUMN fee_state TEXT NOT NULL DEFAULT 'Not paid'`)

  const now = () => new Date().toISOString()
  const insert = db.prepare(
    `INSERT INTO applications (ref, form, name, phone, phone_key, data, fee, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  const columns = `ref, form, status, message, fee, fee_state AS feeState, created_at AS createdAt, updated_at AS updatedAt`
  const one = db.prepare(`SELECT ${columns} FROM applications WHERE ref = ? AND phone_key = ?`)
  const all = db.prepare(`SELECT ${columns}, name, phone, data, note FROM applications ORDER BY created_at DESC`)
  const formOf = db.prepare(`SELECT form FROM applications WHERE ref = ?`)
  const change = db.prepare(`UPDATE applications SET status = ?, message = ?, note = ?, fee_state = coalesce(?, fee_state), updated_at = ? WHERE ref = ?`)
  const remove = db.prepare(`DELETE FROM applications WHERE ref = ?`)

  const startPayment = db.prepare(`INSERT INTO payments (reference, ref, amount, started_at) VALUES (?, ?, ?, ?)`)
  const payment = db.prepare(`SELECT reference, ref, amount, paid_at AS paidAt, test FROM payments WHERE reference = ?`)
  const open = db.prepare(`SELECT reference FROM payments WHERE ref = ? AND paid_at IS NULL ORDER BY started_at DESC LIMIT 5`)
  const paid = db.prepare(`SELECT reference, ref, amount, channel, paid_at AS paidAt, test FROM payments WHERE paid_at IS NOT NULL ORDER BY paid_at`)
  const settle = db.prepare(`UPDATE payments SET paid_at = ?, channel = ?, test = ? WHERE reference = ? AND paid_at IS NULL`)
  // A test payment never replaces what is already settled.
  const feePaid = db.prepare(`UPDATE applications SET fee_state = 'Paid', updated_at = ? WHERE ref = ?`)
  const feeTested = db.prepare(`UPDATE applications SET fee_state = 'Test payment', updated_at = ? WHERE ref = ? AND fee_state = 'Not paid'`)
  const contactOf = db.prepare(`SELECT data FROM applications WHERE ref = ?`)

  const saved = db.prepare(`SELECT section, value FROM settings`)
  const save = db.prepare(`INSERT INTO settings (section, value) VALUES (?, ?) ON CONFLICT (section) DO UPDATE SET value = excluded.value`)
  const readSettings = () =>
    ({ ...DEFAULTS, ...Object.fromEntries(saved.all().map((r) => [r.section, JSON.parse(r.value as string)])) }) as Settings
  let settings = readSettings()

  const person = `a.id, a.name, a.username, a.role_id AS roleId, CASE a.role_id WHEN 0 THEN 'Admin' ELSE coalesce(r.name, 'No role') END AS role, a.active, a.created_at AS createdAt
    FROM accounts a LEFT JOIN roles r ON r.id = a.role_id`
  const tidy = (r: Record<string, unknown>) => ({ ...r, active: r.active === 1 }) as Account
  const accounts = db.prepare(`SELECT ${person} ORDER BY a.active DESC, a.name`)
  const account = db.prepare(`SELECT ${person} WHERE a.id = ?`)
  const secret = db.prepare(`SELECT id, password FROM accounts WHERE username = ? AND active = 1`)
  const passwordOf = db.prepare(`SELECT password FROM accounts WHERE id = ?`)
  const addAccount = db.prepare(`INSERT INTO accounts (name, username, password, role_id, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (username) DO NOTHING`)
  const setActive = db.prepare(`UPDATE accounts SET active = ? WHERE id = ?`)
  const setRole = db.prepare(`UPDATE accounts SET role_id = ? WHERE id = ?`)
  const setPassword = db.prepare(`UPDATE accounts SET password = ? WHERE id = ?`)

  const toRole = (r: Record<string, unknown>) => ({ id: r.id, name: r.name, access: access(JSON.parse(r.access as string)) }) as Role
  const roles = db.prepare(`SELECT id, name, access FROM roles ORDER BY name`)
  const role = db.prepare(`SELECT id, name, access FROM roles WHERE id = ?`)
  const addRole = db.prepare(`INSERT INTO roles (name, access) VALUES (?, ?)`)
  const saveRole = db.prepare(`UPDATE roles SET name = ?, access = ? WHERE id = ?`)
  // In one statement, so a role can't go while an account is being given it.
  const removeRole = db.prepare(`DELETE FROM roles WHERE id = ? AND NOT EXISTS (SELECT 1 FROM accounts WHERE role_id = roles.id)`)

  // A session without an account is the owner's.
  const session = db.prepare(`SELECT account_id AS id FROM sessions WHERE key = ? AND until > ?`)
  const addSession = db.prepare(`INSERT INTO sessions (key, account_id, until) VALUES (?, ?, ?)`)
  const oldSessions = db.prepare(`DELETE FROM sessions WHERE until <= ?`)
  const endSession = db.prepare(`DELETE FROM sessions WHERE key = ?`)
  const endSessions = db.prepare(`DELETE FROM sessions WHERE account_id = ? AND key <> ?`)

  const oldTries = db.prepare(`DELETE FROM tries WHERE until <= ?`)
  const countTry = db.prepare(`INSERT INTO tries (key, n, until) VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET n = n + 1`)
  const tries = db.prepare(`SELECT n FROM tries WHERE key = ?`)

  const note = db.prepare(`INSERT INTO activity (at, who, what) VALUES (?, ?, ?)`)
  const activity = db.prepare(`SELECT id, at, who, what FROM activity ORDER BY id DESC LIMIT 300`)

  return {
    add(form: string, name: string, data: Values, fee = 0) {
      const ref = newRef()
      const at = now()
      insert.run(ref, form, name, data.phone, phoneKey(data.phone), JSON.stringify(data), fee, at, at)
      return ref
    },
    find: (ref: string, phone: string) => one.get(ref, phoneKey(phone)) as PublicStatus | undefined,
    list() {
      const payments = Map.groupBy(paid.all(), (p) => p.ref)
      return all.all().map((row) => ({
        ...row, data: JSON.parse(row.data as string),
        payments: (payments.get(row.ref) ?? []).map(({ ref: _, ...p }) => ({ ...p, test: p.test === 1 })),
      })) as unknown as Application[]
    },
    /** The email address on a form, if the person gave one. */
    emailOf: (ref: string) => (JSON.parse((contactOf.get(ref)?.data as string) ?? '{}') as Values).email || undefined,
    formOf: (ref: string) => formOf.get(ref)?.form as string | undefined,
    update: (ref: string, c: Change) => change.run(c.status, c.message, c.note, c.feeState ?? null, now(), ref).changes === 1,
    remove: (ref: string) => remove.run(ref).changes === 1,

    startPayment: (reference: string, ref: string, amount: number) => void startPayment.run(reference, ref, amount, now()),
    payment(reference: string) {
      const p = payment.get(reference)
      return p && ({ ...p, test: p.test === 1 } as { reference: string; ref: string; amount: number; paidAt: string | null; test: boolean })
    },
    /** Payments that were started for an application and have not come in, newest first. */
    openPayments: (ref: string) => open.all(ref).map((p) => p.reference as string),
    /** Records money that Paystack says has come in. A second call for the same payment changes nothing, and gives false. */
    settlePayment(reference: string, ref: string, p: Omit<Payment, 'reference' | 'amount'>) {
      if (settle.run(p.paidAt || now(), p.channel, p.test ? 1 : 0, reference).changes !== 1) return false
      ;(p.test ? feeTested : feePaid).run(now(), ref)
      return true
    },

    settings: () => settings,
    saveSettings<K extends SectionName>(section: K, value: Settings[K]) {
      save.run(section, JSON.stringify(value))
      settings = readSettings()
    },

    accounts: () => accounts.all().map(tidy),
    account(id: number) {
      const row = account.get(id)
      return row && tidy(row)
    },
    secret: (username: string) => secret.get(username) as { id: number; password: string } | undefined,
    passwordOf: (id: number) => passwordOf.get(id)?.password as string | undefined,
    addAccount: (a: Pick<Account, 'name' | 'username' | 'roleId'>, password: string) => addAccount.run(a.name, a.username, password, a.roleId, now()).changes === 1,
    setActive: (id: number, active: boolean) => void setActive.run(active ? 1 : 0, id),
    setRole: (id: number, roleId: number) => void setRole.run(roleId, id),
    setPassword: (id: number, password: string) => void setPassword.run(password, id),

    roles: () => roles.all().map(toRole),
    role(id: number) {
      const row = role.get(id)
      return row && toRole(row)
    },
    addRole: (r: RoleInput) => void addRole.run(r.name, JSON.stringify(r.access)),
    saveRole: (id: number, r: RoleInput) => void saveRole.run(r.name, JSON.stringify(r.access), id),
    removeRole: (id: number) => removeRole.run(id).changes === 1,

    /** Who a session belongs to: an account's id, null for the owner, undefined when there is no such session. */
    session: (key: string) => session.get(key, Date.now())?.id as number | null | undefined,
    addSession(key: string, id: number | null, until: number) {
      oldSessions.run(Date.now())
      addSession.run(key, id, until)
    },
    endSession: (key: string) => void endSession.run(key),
    endSessions: (id: number, except = '') => void endSessions.run(id, except),

    /** Counts one more try under this key, and gives how many there have been in the present window. */
    countTry(key: string, minutes: number) {
      oldTries.run(Date.now())
      countTry.run(key, Date.now() + minutes * 60_000)
      return tries.get(key)?.n as number
    },

    log: (who: string, what: string) => void note.run(now(), who, what),
    activity: () => activity.all() as unknown as Activity[],
  }
}

export type Store = ReturnType<typeof createStore>
