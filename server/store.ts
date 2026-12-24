import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { newRef, type Account, type Activity, type Application, type Change, type PublicStatus } from '../shared/applications.ts'
import { phoneKey, type Values } from '../shared/forms.ts'
import { DEFAULTS, type SectionName, type Settings } from '../shared/settings.ts'

export function openStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode = WAL;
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
      role TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, at TEXT NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL);
  `)
  // Columns added after the first version, for databases that already exist.
  const has = new Set(db.prepare('PRAGMA table_info(applications)').all().map((c) => c.name))
  if (!has.has('note')) db.exec(`ALTER TABLE applications ADD COLUMN note TEXT NOT NULL DEFAULT ''`)
  if (!has.has('fee')) db.exec(`ALTER TABLE applications ADD COLUMN fee INTEGER NOT NULL DEFAULT 0`)
  if (!has.has('fee_state')) db.exec(`ALTER TABLE applications ADD COLUMN fee_state TEXT NOT NULL DEFAULT 'Not paid'`)

  const now = () => new Date().toISOString()
  const insert = db.prepare(
    `INSERT INTO applications (ref, form, name, phone, phone_key, data, fee, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
  const columns = `ref, form, status, message, created_at AS createdAt, updated_at AS updatedAt`
  const one = db.prepare(`SELECT ${columns} FROM applications WHERE ref = ? AND phone_key = ?`)
  const all = db.prepare(`SELECT ${columns}, name, phone, data, note, fee, fee_state AS feeState FROM applications ORDER BY created_at DESC`)
  const formOf = db.prepare(`SELECT form FROM applications WHERE ref = ?`)
  const change = db.prepare(`UPDATE applications SET status = ?, message = ?, note = ?, fee_state = ?, updated_at = ? WHERE ref = ?`)
  const remove = db.prepare(`DELETE FROM applications WHERE ref = ?`)

  const saved = db.prepare(`SELECT section, value FROM settings`)
  const save = db.prepare(`INSERT INTO settings (section, value) VALUES (?, ?) ON CONFLICT (section) DO UPDATE SET value = excluded.value`)
  const readSettings = () =>
    ({ ...DEFAULTS, ...Object.fromEntries(saved.all().map((r) => [r.section, JSON.parse(r.value as string)])) }) as Settings
  let settings = readSettings()

  const person = `id, name, username, role, active, created_at AS createdAt`
  const tidy = (r: Record<string, unknown>) => ({ ...r, active: r.active === 1 }) as Account
  const accounts = db.prepare(`SELECT ${person} FROM accounts ORDER BY active DESC, name`)
  const account = db.prepare(`SELECT ${person} FROM accounts WHERE id = ?`)
  const secret = db.prepare(`SELECT id, password FROM accounts WHERE username = ? AND active = 1`)
  const passwordOf = db.prepare(`SELECT password FROM accounts WHERE id = ?`)
  const addAccount = db.prepare(`INSERT INTO accounts (name, username, password, role, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (username) DO NOTHING`)
  const setActive = db.prepare(`UPDATE accounts SET active = ? WHERE id = ?`)
  const setRole = db.prepare(`UPDATE accounts SET role = ? WHERE id = ?`)
  const setPassword = db.prepare(`UPDATE accounts SET password = ? WHERE id = ?`)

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
    list: () =>
      all.all().map((row) => ({ ...row, data: JSON.parse(row.data as string) })) as unknown as Application[],
    formOf: (ref: string) => formOf.get(ref)?.form as string | undefined,
    update: (ref: string, c: Change) => change.run(c.status, c.message, c.note, c.feeState, now(), ref).changes === 1,
    remove: (ref: string) => remove.run(ref).changes === 1,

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
    addAccount: (a: Pick<Account, 'name' | 'username' | 'role'>, password: string) => addAccount.run(a.name, a.username, password, a.role, now()).changes === 1,
    setActive: (id: number, active: boolean) => void setActive.run(active ? 1 : 0, id),
    setRole: (id: number, role: string) => void setRole.run(role, id),
    setPassword: (id: number, password: string) => void setPassword.run(password, id),

    log: (who: string, what: string) => void note.run(now(), who, what),
    activity: () => activity.all() as unknown as Activity[],
  }
}

export type Store = ReturnType<typeof openStore>
