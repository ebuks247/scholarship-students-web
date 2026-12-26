import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Account, Activity as Entry } from '../../../shared/applications.ts'
import type { Values } from '../../../shared/forms.ts'
import { ApiError, api } from '../../lib/api.ts'
import { usePage } from '../../ui.tsx'
import { Field } from './parts.tsx'

type Note = { ok: boolean; text: string }
const Says = ({ note }: { note?: Note }) => <p role="status" className={note?.ok ? 'saved' : 'error'}>{note?.text}</p>
const EMPTY = { name: '', username: '', password: '', role: 'Staff' }

export function Accounts() {
  usePage('Staff accounts')
  const [list, setList] = useState<Account[]>([])
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Values>({})
  const [note, setNote] = useState<Note>()
  const load = useCallback(() => api.accounts().then(setList, (err: Error) => setNote({ ok: false, text: err.message })), [])
  useEffect(() => void load(), [load])
  const set = (key: string) => (v: string) => setValues((x) => ({ ...x, [key]: v }))

  async function add(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setNote(undefined)
    try {
      await api.addAccount(values)
      setNote({ ok: true, text: `${values.name} can sign in now.` })
      setValues(EMPTY)
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.fields) setErrors(err.fields)
      setNote({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <>
      <h1>Staff accounts</h1>
      <p className="soft admin-intro">Give each person their own account. Staff can read and answer entries. Admins can also change the website, delete entries and manage accounts.</p>
      <section className="sheet">
        <h2>People</h2>
        {!list.length && <p className="soft">Only the owner can sign in so far.</p>}
        <ul className="people">{list.map((a) => <Person key={a.id} a={a} reload={load} />)}</ul>
      </section>
      <form className="sheet" onSubmit={add} noValidate>
        <h2>Add someone</h2>
        <div className="two-up">
          <Field id="new-name" label="Full name" value={values.name} error={errors.name} onChange={set('name')} />
          <Field id="new-username" label="Username" autoCapitalize="none" value={values.username} error={errors.username} onChange={set('username')} />
          <Field id="new-password" label="First password" hint="At least 12 characters. They can change it after signing in." type="password" autoComplete="new-password" value={values.password} error={errors.password} onChange={set('password')} />
          <div className="field"><label htmlFor="new-role">What they can do</label><p className="hint">You can change this later.</p>
            <select id="new-role" value={values.role} onChange={(e) => set('role')(e.target.value)}><option value="Staff">Staff: entries only</option><option value="Admin">Admin: everything</option></select></div>
        </div>
        <button className="button blue">Add account</button>
        <Says note={note} />
      </form>
    </>
  )
}

function Person({ a, reload }: { a: Account; reload: () => Promise<void> }) {
  const [password, setPassword] = useState<string>()
  const [note, setNote] = useState<Note>()
  async function change(what: Parameters<typeof api.changeAccount>[1], text: string) {
    try {
      await api.changeAccount(a.id, what)
      setPassword(undefined)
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
        <button className="link" onClick={() => void change({ role: a.role === 'Admin' ? 'Staff' : 'Admin' }, 'Changed.')}>Make {a.role === 'Admin' ? 'staff' : 'admin'}</button>
        <button className="link" onClick={() => setPassword(password === undefined ? '' : undefined)}>Set new password</button>
        <button className="link" onClick={() => void change({ active: !a.active }, a.active ? 'They are signed out and cannot sign in.' : 'They can sign in again.')}>{a.active ? 'Turn off' : 'Turn on'}</button>
      </div>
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
