import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import type { Application, Me } from '../../../shared/applications.ts'
import { ApiError, api, isDemo } from '../../lib/api.ts'
import { Crest, usePage } from '../../ui.tsx'
import { Wordmark } from '../../wordmark.tsx'
import { Entries, KINDS, inKind, isWaiting } from './Entries.tsx'
import { Field } from './parts.tsx'
import { Accounts, Activity, Password } from './Team.tsx'
import { Announcement, ContactDetails, ExhibitionDates, FormsOpen, LoanTerms, Packages } from './Website.tsx'
import { naira } from '../../../shared/settings.ts'
import { day } from '../StatusCheck.tsx'
import './admin.css'

const WEBSITE: [string, string, () => ReactNode][] = [
  ['packages', 'Packages and fees', Packages],
  ['exhibitions', 'Exhibition dates', ExhibitionDates],
  ['loan', 'Edu-Loan terms', LoanTerms],
  ['contact', 'Contact details', ContactDetails],
  ['announcement', 'Announcement', Announcement],
  ['forms', 'Open and close forms', FormsOpen],
]

export default function Admin() {
  const [me, setMe] = useState<Me | null>()
  const [items, setItems] = useState<Application[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const who = await api.me()
      setItems(await api.list())
      setMe(who)
      setError('')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setItems([])
        setMe(null)
      } else setError((err as Error).message)
    }
  }, [])
  useEffect(() => {
    void load()
    // Someone coming back to this tab sees entries that arrived while they were away.
    const back = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [load])

  if (me === null) return <Login onDone={load} />
  if (!me) return <p className="admin-wait" role="status">{error || 'Opening the console…'} {error && <button className="link" onClick={() => void load()}>Try again</button>}</p>
  return <Console me={me} items={items} error={error} reload={load} />
}

function Login({ onDone }: { onDone: () => Promise<void> }) {
  usePage('Staff sign-in')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function go(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await api.login(username, password)
      await onDone()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="admin-login">
      <form onSubmit={go}>
        <div className="brand" role="img" aria-label="ACCF, Afro-Child Caregivers Foundation"><Crest /><Wordmark /></div>
        <h1>Staff sign-in</h1>
        {isDemo && <p className="soft">In this preview, any username and password work. Do not use real ones.</p>}
        <Field label="Username" id="username" autoComplete="username" autoCapitalize="none" required value={username} onChange={setUsername} />
        <Field label="Password" id="password" type="password" autoComplete="current-password" required value={password} onChange={setPassword} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button blue" aria-disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link to="/">Back to the website</Link>
      </form>
    </main>
  )
}

function Console({ me, items, error, reload }: { me: Me; items: Application[]; error: string; reload: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const boss = me.role !== 'Staff'
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="admin">
      <header>
        <Link to="/admin" className="brand" aria-label="ACCF, Afro-Child Caregivers Foundation, admin"><Crest /><Wordmark /><span>Admin</span></Link>
        <button type="button" className="admin-menu" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        <nav id="admin-nav" className={open ? 'open' : undefined} aria-label="Admin">
          <ul><li><NavLink to="/admin" end>Overview</NavLink></li></ul>
          <h2>Entries</h2>
          <ul>
            {KINDS.map((k) => {
              const n = items.filter((a) => inKind(k, a) && isWaiting(a)).length
              return <li key={k.id}><NavLink to={`/admin/entries/${k.id}`}>{k.name}{n > 0 && <span className="count">{n}<span className="sr"> new</span></span>}</NavLink></li>
            })}
          </ul>
          {boss && <><h2>Website</h2><ul>{WEBSITE.map(([id, name]) => <li key={id}><NavLink to={`/admin/website/${id}`}>{name}</NavLink></li>)}</ul></>}
          <h2>Team</h2>
          <ul>
            {boss && <li><NavLink to="/admin/staff">Staff accounts</NavLink></li>}
            {boss && <li><NavLink to="/admin/activity">Activity</NavLink></li>}
            {me.role !== 'Owner' && <li><NavLink to="/admin/password">Your password</NavLink></li>}
          </ul>
          <div className="admin-me">
            <p><b>{me.name}</b>{me.name !== me.role && me.role}</p>
            <Link to="/">View the website</Link>
            <button type="button" onClick={() => void api.logout().then(reload, reload)}>Sign out</button>
          </div>
        </nav>
      </header>
      <main id="main">
        {isDemo && <p className="admin-demo">Preview copy. Everything here is a sample and stays in this browser.</p>}
        {error && <p className="error" role="alert">{error} <button className="link" onClick={() => void reload()}>Try again</button></p>}
        <Routes>
          <Route index element={<Overview items={items} />} />
          <Route path="entries/:kind" element={<Entries items={items} reload={reload} boss={boss} />} />
          <Route path="password" element={<Password />} />
          {boss && WEBSITE.map(([id, , Page]) => <Route key={id} path={`website/${id}`} element={<Page />} />)}
          {boss && <Route path="staff" element={<Accounts />} />}
          {boss && <Route path="activity" element={<Activity />} />}
          <Route path="*" element={<Navigate replace to="/admin" />} />
        </Routes>
      </main>
    </div>
  )
}

function Overview({ items }: { items: Application[] }) {
  usePage('Admin overview')
  const waiting = items.filter(isWaiting)
  const sum = (state: string) => items.filter((a) => a.feeState === state).reduce((n, a) => n + a.fee, 0)
  return (
    <>
      <h1>Overview</h1>
      <ul className="tiles">
        {KINDS.map((k) => {
          const all = items.filter((a) => inKind(k, a))
          return (
            <li key={k.id}>
              <Link to={`/admin/entries/${k.id}`}>{k.name}</Link>
              <b>{all.filter(isWaiting).length}</b>
              <span>new, {all.length} in total</span>
            </li>
          )
        })}
        <li><p>Subscription fees</p><b>{naira(sum('Paid'))}</b><span>marked as paid, {naira(sum('Not paid'))} not paid</span></li>
      </ul>
      <section className="sheet">
        <h2>Waiting to be read</h2>
        {!waiting.length && <p className="soft">Nothing is waiting. New forms and messages appear here.</p>}
        <ul className="applications">
          {waiting.slice(0, 8).map((a) => {
            const kind = KINDS.find((k) => inKind(k, a))!
            return (
              <li key={a.ref}>
                <Link className="row" to={`/admin/entries/${kind.id}?open=${a.ref}`}><b>{a.name}</b><span className="cut">{kind.title(a)}</span><span>{day(a.createdAt)}</span></Link>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
