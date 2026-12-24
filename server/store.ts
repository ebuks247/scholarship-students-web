import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { newRef, type Application, type PublicStatus, type Status } from '../shared/applications.ts'
import { phoneKey, type Values } from '../shared/forms.ts'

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
  `)

  const insert = db.prepare(
    `INSERT INTO applications (ref, form, name, phone, phone_key, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  const columns = `ref, form, status, message, created_at AS createdAt, updated_at AS updatedAt`
  const one = db.prepare(`SELECT ${columns} FROM applications WHERE ref = ? AND phone_key = ?`)
  const all = db.prepare(`SELECT ${columns}, name, phone, data FROM applications ORDER BY created_at DESC`)
  const change = db.prepare(`UPDATE applications SET status = ?, message = ?, updated_at = ? WHERE ref = ?`)

  return {
    add(form: string, name: string, data: Values) {
      const ref = newRef()
      const now = new Date().toISOString()
      insert.run(ref, form, name, data.phone, phoneKey(data.phone), JSON.stringify(data), now, now)
      return ref
    },
    find: (ref: string, phone: string) => one.get(ref, phoneKey(phone)) as PublicStatus | undefined,
    list: () =>
      all.all().map((row) => ({ ...row, data: JSON.parse(row.data as string) })) as unknown as Application[],
    update: (ref: string, status: Status, message: string) =>
      change.run(status, message, new Date().toISOString(), ref).changes === 1,
  }
}

export type Store = ReturnType<typeof openStore>
