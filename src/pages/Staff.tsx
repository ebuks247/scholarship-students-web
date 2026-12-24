import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { STATUSES, type Application, type Status } from '../../shared/applications.ts'
import { FORMS, activeFields, findForm } from '../../shared/forms.ts'
import { ApiError, api, isDemo } from '../lib/api.ts'
import { PageHead, usePage } from '../ui.tsx'
import { day } from './StatusCheck.tsx'

const PAGE = 50

export function Staff() {
  usePage('Staff')
  const [items, setItems] = useState<Application[]>()
  const [needsLogin, setNeedsLogin] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      setItems(await api.list())
      setNeedsLogin(false)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setItems(undefined)
        setNeedsLogin(true)
      } else setError((err as Error).message)
    }
  }, [])
  useEffect(() => void load(), [load])

  if (needsLogin) return <Login onDone={load} />
  return (
    <>
      <PageHead title="Applications">
        <button className="quiet" onClick={() => void api.logout().then(load, load)}>Sign out</button>
      </PageHead>
      <div className="wrap staff">
        {error && <p className="error" role="alert">{error} <button className="link" onClick={() => void load()}>Try again</button></p>}
        {items ? <List items={items} reload={load} /> : !error && <p>Loading applications…</p>}
      </div>
    </>
  )
}

function Login({ onDone }: { onDone: () => Promise<void> }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  async function go(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await api.login(password)
      await onDone()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <>
      <PageHead title="Staff sign-in">{isDemo && <p>In this preview, any password works. Do not use a real one.</p>}</PageHead>
      <form className="wrap paper" onSubmit={go}>
        <div className="field">
          <label htmlFor="password">Staff password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="error" role="alert">{error}</p>}
        </div>
        <button className="button">Sign in</button>
      </form>
    </>
  )
}

function List({ items, reload }: { items: Application[]; reload: () => Promise<void> }) {
  const [form, setForm] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState('')

  const q = search.trim().toLowerCase()
  const rows = items.filter((a) =>
    (!form || a.form === form) && (!status || a.status === status) &&
    (!q || `${a.name} ${a.ref} ${a.phone}`.toLowerCase().includes(q)))

  if (!items.length) return <p>No applications yet. They appear here as soon as someone sends a form.</p>
  return (
    <>
      <div className="filters">
        <div className="field"><label htmlFor="q">Search</label><input id="q" type="search" placeholder="Name, reference or phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="field"><label htmlFor="by-form">Form</label>
          <select id="by-form" value={form} onChange={(e) => setForm(e.target.value)}>
            <option value="">All forms</option>{FORMS.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
          </select></div>
        <div className="field"><label htmlFor="by-status">Status</label>
          <select id="by-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select></div>
        {!isDemo && <button className="button small" onClick={() => download(rows)}>Download list</button>}
      </div>
      <p role="status">{rows.length === items.length ? `${items.length} in total` : `${rows.length} of ${items.length}`}</p>
      {!rows.length && <p>Nothing matches. <button className="link" onClick={() => { setForm(''); setStatus(''); setSearch('') }}>Clear the filters</button></p>}
      <ul className="applications">
        {rows.slice(0, shown).map((a) => (
          <li key={a.ref}>
            <button className="row" aria-expanded={open === a.ref} onClick={() => setOpen(open === a.ref ? '' : a.ref)}>
              <b>{a.name}</b><span>{findForm(a.form)?.title ?? a.form}</span><span>{day(a.createdAt)}</span>
              <span className={`tag s${STATUSES.indexOf(a.status)}`}>{a.status}</span>
            </button>
            {open === a.ref && <Detail a={a} reload={reload} />}
          </li>
        ))}
      </ul>
      {rows.length > shown && <button className="button" onClick={() => setShown(shown + PAGE)}>Show more</button>}
    </>
  )
}

function Detail({ a, reload }: { a: Application; reload: () => Promise<void> }) {
  const [status, setStatus] = useState<Status>(a.status)
  const [message, setMessage] = useState(a.message)
  const [note, setNote] = useState<{ ok: boolean; text: string }>()
  const form = findForm(a.form)

  async function save(e: FormEvent) {
    e.preventDefault()
    setNote(undefined)
    try {
      await api.update(a.ref, status, message)
      await reload()
      setNote({ ok: true, text: 'Saved. The applicant can see this now.' })
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <div className="detail">
      <dl>
        <div><dt>Reference</dt><dd>{a.ref}</dd></div>
        {form && activeFields(form, a.data).filter((f) => f.type !== 'checkbox' && a.data[f.name]).map((f) => (
          <div key={f.name}>
            <dt>{/^referee\d/.test(f.name) ? `Referee ${f.name[7]}: ${f.label.toLowerCase()}` : f.label}</dt>
            <dd>{f.type === 'number' ? Number(a.data[f.name]).toLocaleString('en-NG') : a.data[f.name]}</dd>
          </div>
        ))}
      </dl>
      <form onSubmit={save}>
        <div className="field"><label htmlFor={`s-${a.ref}`}>Status</label>
          <select id={`s-${a.ref}`} value={status} onChange={(e) => setStatus(e.target.value as Status)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="field"><label htmlFor={`m-${a.ref}`}>Message to the applicant <span className="optional">(optional)</span></label>
          <textarea id={`m-${a.ref}`} rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
        <button className="button">Save</button>
        {note && <p className={note.ok ? 'saved' : 'error'} role="status">{note.text}</p>}
      </form>
    </div>
  )
}

function download(rows: Application[]) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.data)))]
  // A leading = + - or @ would run as a formula in Excel, so it is made plain text.
  const cell = (v = '') => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`
  const lines = [
    ['Reference', 'Form', 'Status', 'Sent', 'Message', ...keys],
    ...rows.map((r) => [r.ref, findForm(r.form)?.title, r.status, r.createdAt, r.message, ...keys.map((k) => r.data[k])]),
  ].map((l) => l.map(cell).join(','))
  const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: 'accf-applications.csv' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
