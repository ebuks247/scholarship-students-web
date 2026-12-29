import { useEffect, useState, type FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { CHANGE, DELETE, ENTRY_AREAS, NOTHING, areaOf, type Access, type EntryArea } from '../../../shared/access.ts'
import { FEE_STATES, STATUSES, statusesFor, type Application, type Change, type FeeState, type Status } from '../../../shared/applications.ts'
import { FORMS, activeFields, findForm } from '../../../shared/forms.ts'
import { naira } from '../../../shared/settings.ts'
import { api, isDemo } from '../../lib/api.ts'
import { usePage } from '../../ui.tsx'
import { day } from '../StatusCheck.tsx'

const PAGE = 50
const formTitle = (a: Application) => findForm(a.form)?.title ?? a.form

export type Kind = { id: EntryArea; name: string; title: (a: Application) => string }
const TITLES: Record<EntryArea, Kind['title']> = {
  scholarships: formTitle,
  loans: (a) => a.data.category ?? formTitle(a),
  exhibitions: (a) => a.data.exhibition?.split(':')[0] ?? formTitle(a),
  people: formTitle,
  messages: (a) => a.data.message ?? '',
}
/** The groups in the menu of someone with this access. */
export const kindsFor = (access: Access): Kind[] => ENTRY_AREAS.filter((k) => access[k.id] > NOTHING).map((k) => ({ ...k, title: TITLES[k.id] }))
export const inKind = (k: Kind, a: Application) => areaOf(a.form) === k.id
export const isWaiting = (a: Application) => a.status === 'Received'

export function Entries({ access, ...props }: { items: Application[]; reload: () => Promise<void>; access: Access }) {
  const { kind: id } = useParams()
  const kind = kindsFor(access).find((k) => k.id === id)
  return kind ? <List key={kind.id} kind={kind} level={access[kind.id]} {...props} /> : <h1>You cannot see this list</h1>
}

function List({ kind, items: all, reload, level }: { kind: Kind; items: Application[]; reload: () => Promise<void>; level: number }) {
  usePage(kind.name)
  const [params] = useSearchParams()
  const [form, setForm] = useState('')
  const [status, setStatus] = useState('')
  const [fee, setFee] = useState('')
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(params.get('open') ?? '')
  useEffect(() => { if (open) document.getElementById(open)?.scrollIntoView({ block: 'center' }) }, []) // eslint-disable-line

  const forms = FORMS.filter((f) => areaOf(f.id) === kind.id)
  const items = all.filter((a) => inKind(kind, a))
  const hasFees = items.some((a) => a.fee > 0)
  const q = search.trim().toLowerCase()
  const rows = items.filter((a) =>
    (!form || a.form === form) && (!status || a.status === status) && (!fee || (a.fee > 0 && a.feeState === fee)) &&
    (!q || `${a.name} ${a.ref} ${a.phone}`.toLowerCase().includes(q)))

  return (
    <>
      <div className="title-row">
        <h1>{kind.name}</h1>
        {!isDemo && rows.length > 0 && <button type="button" className="button small" onClick={() => download(rows, kind.id)}>Download list</button>}
      </div>
      {!items.length ? <p className="sheet soft">Nothing here yet. Entries appear as soon as someone sends a form.</p> : (
        <div className="sheet">
          <div className="admin-filters">
            <div className="field"><label htmlFor="q">Search</label><input id="q" type="search" placeholder="Name, reference or phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {forms.length > 1 && <Filter id="by-form" label="Form" all="All forms" value={form} onChange={setForm} options={forms.map((f) => [f.id, f.title])} />}
            <Filter id="by-status" label="Status" all="All statuses" value={status} onChange={setStatus} options={statusesFor(forms[0].id).map((s) => [s, s])} />
            {hasFees && <Filter id="by-fee" label="Subscription fee" all="All" value={fee} onChange={setFee} options={FEE_STATES.map((s) => [s, s])} />}
          </div>
          <p role="status" className="soft">{rows.length === items.length ? `${items.length} in total` : `${rows.length} of ${items.length}`}</p>
          {!rows.length && <p>Nothing matches. <button className="link" onClick={() => { setForm(''); setStatus(''); setFee(''); setSearch('') }}>Clear the filters</button></p>}
          <ul className="applications">
            {rows.slice(0, shown).map((a) => (
              <li key={a.ref} id={a.ref}>
                <button className="row" aria-expanded={open === a.ref} onClick={() => setOpen(open === a.ref ? '' : a.ref)}>
                  <b>{a.name}</b><span className="cut">{kind.title(a)}</span><span>{day(a.createdAt)}</span>
                  <span className={`tag s${STATUSES.indexOf(a.status)}`}>{a.status}</span>
                </button>
                {open === a.ref && <Detail a={a} reload={reload} level={level} />}
              </li>
            ))}
          </ul>
          {rows.length > shown && <button className="button" onClick={() => setShown(shown + PAGE)}>Show more</button>}
        </div>
      )}
    </>
  )
}

function Filter({ id, label, all, value, onChange, options }: { id: string; label: string; all: string; value: string; onChange: (v: string) => void; options: string[][] }) {
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}><option value="">{all}</option>{options.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select></div>
  )
}

function Detail({ a, reload, level }: { a: Application; reload: () => Promise<void>; level: number }) {
  const [draft, setDraft] = useState<Change>({ status: a.status, message: a.message, note: a.note, feeState: undefined })
  const [saved, setSaved] = useState<{ ok: boolean; text: string }>()
  const [sure, setSure] = useState(false)
  const form = findForm(a.form)
  const set = (part: Partial<Change>) => { setDraft((d) => ({ ...d, ...part })); setSaved(undefined) }

  async function save(e: FormEvent) {
    e.preventDefault()
    try {
      await api.update(a.ref, draft)
      await reload()
      setDraft((d) => ({ ...d, feeState: undefined }))
      setSaved({ ok: true, text: 'Saved.' })
    } catch (err) {
      setSaved({ ok: false, text: (err as Error).message })
    }
  }
  async function remove() {
    try {
      await api.remove(a.ref)
      await reload()
    } catch (err) {
      setSaved({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <div className="detail">
      <dl>
        <div><dt>Reference</dt><dd>{a.ref}</dd></div>
        <div><dt>Form</dt><dd>{formTitle(a)}</dd></div>
        {form && activeFields(form, a.data).filter((f) => f.type !== 'checkbox' && a.data[f.name]).map((f) => (
          <div key={f.name}><dt>{f.label}</dt><dd>{f.type === 'number' ? Number(a.data[f.name]).toLocaleString('en-NG') : a.data[f.name]}</dd></div>
        ))}
        {a.payments.map((p) => <div key={p.reference}><dt>{p.test ? 'Test payment, no real money' : 'Paid with Paystack'}</dt><dd>{naira(p.amount)} on {day(p.paidAt)}{p.channel && `, by ${p.channel.replaceAll('_', ' ')}`}. Paystack reference {p.reference}</dd></div>)}
        {level < CHANGE && <>
          {a.fee > 0 && <div><dt>Subscription fee</dt><dd>{naira(a.fee)}, {a.feeState.toLowerCase()}</dd></div>}
          {a.message && <div><dt>Message to this person</dt><dd>{a.message}</dd></div>}
          {a.note && <div><dt>Private note</dt><dd>{a.note}</dd></div>}
        </>}
      </dl>
      {level < CHANGE ? <p className="soft">You can read this entry, but not answer it.</p> : <form onSubmit={save}>
        <div className="field"><label htmlFor={`s-${a.ref}`}>Status</label>
          <select id={`s-${a.ref}`} value={draft.status} onChange={(e) => set({ status: e.target.value as Status })}>{statusesFor(a.form).map((s) => <option key={s}>{s}</option>)}</select></div>
        {a.fee > 0 && (
          <div className="field"><label htmlFor={`f-${a.ref}`}>Subscription fee of {naira(a.fee)}</label>
            <select id={`f-${a.ref}`} value={draft.feeState ?? a.feeState} onChange={(e) => set({ feeState: e.target.value as FeeState })}>{FEE_STATES.filter((s) => s !== 'Test payment' || a.feeState === s).map((s) => <option key={s}>{s}</option>)}</select></div>
        )}
        <div className="field"><label htmlFor={`m-${a.ref}`}>Message to this person</label>
          <p className="hint">They see it when they check their reference.</p>
          <textarea id={`m-${a.ref}`} rows={3} maxLength={1000} value={draft.message} onChange={(e) => set({ message: e.target.value })} /></div>
        <div className="field"><label htmlFor={`n-${a.ref}`}>Private note</label>
          <p className="hint">Only staff see this.</p>
          <textarea id={`n-${a.ref}`} rows={2} maxLength={1000} value={draft.note} onChange={(e) => set({ note: e.target.value })} /></div>
        <button className="button blue">Save</button>
        {saved && <p className={saved.ok ? 'saved' : 'error'} role="status">{saved.text}</p>}
        {level >= DELETE && (sure ? (
          <div className="sure" role="alert">
            <p>Delete everything {a.name} sent? This cannot be undone.</p>
            <button type="button" className="button small danger" onClick={() => void remove()}>Delete for good</button>
            <button type="button" className="button small pale" onClick={() => setSure(false)}>Keep it</button>
          </div>
        ) : <button type="button" className="link delete" onClick={() => setSure(true)}>Delete this entry</button>)}
      </form>}
    </div>
  )
}

function download(rows: Application[], name: string) {
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.data)))]
  // A leading = + - or @ would run as a formula in Excel, so it is made plain text.
  const cell = (v = '') => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`
  const lines = [
    ['Reference', 'Form', 'Status', 'Sent', 'Subscription fee', 'Fee paid', 'Paystack reference', 'Message', 'Private note', ...keys],
    ...rows.map((r) => [r.ref, formTitle(r), r.status, r.createdAt, r.fee ? String(r.fee) : '', r.fee ? r.feeState : '', r.payments.map((p) => p.reference).join(' '), r.message, r.note, ...keys.map((k) => r.data[k])]),
  ].map((l) => l.map(cell).join(','))
  const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `accf-${name}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
