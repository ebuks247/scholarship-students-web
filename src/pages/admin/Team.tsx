import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ADMIN, summary, type Role } from '../../../shared/access.ts'
import type { Account, Activity as Entry } from '../../../shared/applications.ts'
import type { Values } from '../../../shared/forms.ts'
import { ApiError, api } from '../../lib/api.ts'
import { usePage } from '../../ui.tsx'
import { Field } from './parts.tsx'

type Note = { ok: boolean; text: string }
const Says = ({ note }: { note?: Note }) => <p role="status" className={note?.ok ? 'saved' : 'error'}>{note?.text}</p>
/** Stands for no choice yet. The server refuses it. */
const NO_ROLE = -1
const EMPTY = { name: '', username: '', password: '' }

export function Accounts() {
  usePage('Staff accounts')
  const [list, setList] = useState<Account[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [roleId, setRoleId] = useState<number>()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Values>({})
  const [note, setNote] = useState<Note>()
  const load = useCallback(() => Promise.all([api.accounts(), api.roles()]).then(([a, r]) => { setList(a); setRoles(r) }, (err: Error) => setNote({ ok: false, text: err.message })), [])
  useEffect(() => void load(), [load])
  const set = (key: string) => (v: string) => setValues((x) => ({ ...x, [key]: v }))

  async function add(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setNote(undefined)
    try {
      await api.addAccount({ ...values, roleId: roleId ?? NO_ROLE })
      setNote({ ok: true, text: `${values.name} can sign in now.` })
      setValues(EMPTY)
      setRoleId(undefined)
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      setNote({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <>
      <h1>Staff accounts</h1>
      <p className="soft admin-intro">Give each person their own account and a role. The role decides what they can see and do. <Link to="/admin/roles">Change the roles or add a new one</Link>.</p>
      <section className="sheet">
        <h2>People</h2>
        {!list.length && <p className="soft">Only the owner can sign in so far.</p>}
        <ul className="people">{list.map((a) => <Person key={a.id} a={a} roles={roles} reload={load} />)}</ul>
      </section>
      <form className="sheet" onSubmit={add} noValidate>
        <h2>Add someone</h2>
        <div className="two-up">
          <Field id="new-name" label="Full name" value={values.name} error={errors.name} onChange={set('name')} />
          <Field id="new-username" label="Username" autoCapitalize="none" value={values.username} error={errors.username} onChange={set('username')} />
          <Field id="new-password" label="First password" hint="At least 12 characters. They can change it after signing in." type="password" autoComplete="new-password" value={values.password} error={errors.password} onChange={set('password')} />
          <RolePick id="new-role" label="Role" roles={roles} value={roleId ?? NO_ROLE} error={errors.roleId} onChange={setRoleId} />
        </div>
        <button className="button blue">Add account</button>
        <Says note={note} />
      </form>
    </>
  )
}

function RolePick({ id, label, roles, value, error, onChange }: { id: string; label: string; roles: Role[]; value: number; error?: string; onChange: (id: number) => void }) {
  const role = roles.find((r) => r.id === value)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} aria-describedby={`${id}-can`} onChange={(e) => onChange(Number(e.target.value))}>
        {!role && value !== ADMIN && <option value={value}>Choose a role</option>}
        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        <option value={ADMIN}>Admin</option>
      </select>
      {(role || value === ADMIN) && <Can id={`${id}-can`} role={role} />}
      {error && <p className="error">{error}</p>}
    </div>
  )
}

/** What a role allows, in words. No role means an admin. */
export function Can({ id, role }: { id?: string; role?: Role }) {
  return <ul className="can" id={id}>{(role ? summary(role.access) : ['Everything, including roles and staff accounts']).map((x) => <li key={x}>{x}</li>)}</ul>
}

function Person({ a, roles, reload }: { a: Account; roles: Role[]; reload: () => Promise<void> }) {
  const [password, setPassword] = useState<string>()
  const [roleId, setRoleId] = useState<number>()
  const [note, setNote] = useState<Note>()
  async function change(what: Parameters<typeof api.changeAccount>[1], text: string) {
    try {
      await api.changeAccount(a.id, what)
      setPassword(undefined)
      setRoleId(undefined)
      setNote({ ok: true, text })
      await reload()
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message })
    }
  }
  return (
    <li>
      <p><b>{a.name}</b><span className="soft">{a.username}, {a.role}</span></p>
      <span className={a.active ? 'tag s3' : 'tag s4'}>{a.active ? 'On' : 'Off'}</span>
      <div className="person-actions">
        <button className="link" aria-expanded={roleId !== undefined} onClick={() => setRoleId(roleId === undefined ? a.roleId : undefined)}>Change role</button>
        <button className="link" onClick={() => setPassword(password === undefined ? '' : undefined)}>Set new password</button>
        <button className="link" onClick={() => void change({ active: !a.active }, a.active ? 'They are signed out and cannot sign in.' : 'They can sign in again.')}>{a.active ? 'Turn off' : 'Turn on'}</button>
      </div>
      {roleId !== undefined && (
        <form onSubmit={(e) => { e.preventDefault(); void change({ roleId }, 'Role changed. It works at once.') }}>
          <RolePick id={`r-${a.id}`} label={`Role of ${a.name}`} roles={roles} value={roleId} onChange={setRoleId} />
          <button className="button small">Save role</button>
        </form>
      )}
      {password !== undefined && (
        <form onSubmit={(e) => { e.preventDefault(); void change({ password }, 'New password set.') }}>
          <Field id={`p-${a.id}`} label={`New password for ${a.name}`} type="password" autoComplete="new-password" value={password} onChange={setPassword} />
          <button className="button small">Save password</button>
        </form>
      )}
      <Says note={note} />
    </li>
  )
}

export function Activity() {
  usePage('Activity')
  const [list, setList] = useState<Entry[]>()
  const [error, setError] = useState('')
  useEffect(() => { api.activity().then(setList, (err: Error) => setError(err.message)) }, [])
  return (
    <>
      <h1>Activity</h1>
      <p className="soft admin-intro">What staff have changed, newest first. It shows the last 300.</p>
      <div className="sheet">
        {error && <p className="error" role="alert">{error}</p>}
        {list && !list.length && <p className="soft">Nothing has been changed yet.</p>}
        <ul className="activity">
          {list?.map((x) => <li key={x.id}><b>{x.who}</b><span>{x.what}</span><time dateTime={x.at}>{new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></li>)}
        </ul>
      </div>
    </>
  )
}

export function Password() {
  usePage('Your password')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [errors, setErrors] = useState<Values>({})
  const [note, setNote] = useState<Note>()
  async function save(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setNote(undefined)
    try {
      await api.changePassword(current, next)
      setCurrent('')
      setNext('')
      setNote({ ok: true, text: 'Password changed. Other devices are signed out.' })
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      setNote({ ok: false, text: (err as Error).message })
    }
  }
  return (
    <form onSubmit={save} noValidate>
      <h1>Your password</h1>
      <div className="sheet">
        <Field id="current" label="Password now" type="password" autoComplete="current-password" value={current} error={errors.current} onChange={setCurrent} />
        <Field id="next" label="New password" hint="At least 12 characters." type="password" autoComplete="new-password" value={next} error={errors.next} onChange={setNext} />
        <button className="button blue">Change password</button>
        <Says note={note} />
      </div>
    </form>
  )
}
