import { createContext, useContext, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import type { Values } from '../../../shared/forms.ts'
import type { SectionName, Settings } from '../../../shared/settings.ts'
import { ApiError, api } from '../../lib/api.ts'
import { setSite, useSite } from '../../site.ts'
import { usePage } from '../../ui.tsx'

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & {
  id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; error?: string; rows?: number
}

/** A label, a box and its error. `rows` makes it a larger box. */
export function Field({ id, label, value, onChange, hint, error, rows, ...rest }: FieldProps) {
  const common = {
    id, value, 'aria-invalid': error ? true : undefined,
    'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {rows ? <textarea rows={rows} {...common} /> : <input type="text" autoComplete="off" {...rest} {...common} />}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

/** Digits only in the box, a number in the settings. */
export function Money({ value, onChange, ...rest }: Omit<FieldProps, 'value' | 'onChange'> & { value: number; onChange: (n: number) => void }) {
  return (
    <div className="money">
      <Field {...rest} inputMode="numeric" value={Number.isFinite(value) ? value.toLocaleString('en-NG') : ''} onChange={(v) => { const d = v.replace(/\D/g, ''); onChange(d ? Number(d) : NaN) }} />
    </div>
  )
}

/** True on a page that this person may read but not change. */
export const Locked = createContext(false)

/** One page that changes one part of the website. */
export function SettingsPage<K extends SectionName>({ section, title, intro, children }: {
  section: K; title: string; intro: string
  children: (value: Settings[K], change: (part: Partial<Settings[K]>) => void, errors: Values) => ReactNode
}) {
  usePage(title)
  const saved = useSite()[section]
  const locked = useContext(Locked)
  const [draft, setDraft] = useState(saved)
  const [errors, setErrors] = useState<Values>({})
  const [note, setNote] = useState<{ ok: boolean; text: string }>()
  const [busy, setBusy] = useState(false)
  const changed = JSON.stringify(draft) !== JSON.stringify(saved)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (busy || locked) return
    setBusy(true)
    setNote(undefined)
    setErrors({})
    try {
      const next = await api.saveSettings(section, draft)
      setSite(next)
      setDraft(next[section])
      setNote({ ok: true, text: 'Saved. The website shows it now.' })
    } catch (err) {
      const fields = err instanceof ApiError ? err.fields : undefined
      setErrors(fields ?? {})
      setNote({ ok: false, text: (err as Error).message })
      if (fields) setTimeout(() => document.querySelector<HTMLElement>('.admin [aria-invalid]')?.focus())
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <h1>{title}</h1>
      <p className="soft admin-intro">{intro}</p>
      {locked && <p className="admin-demo">You can read this page, but not change it.</p>}
      <fieldset className="plain" disabled={locked}>{children(draft, (part) => { setDraft((d) => ({ ...d, ...part })); setNote(undefined) }, errors)}</fieldset>
      {!locked && <div className="save-bar">
        <button className="button blue" aria-disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        <p role="status" className={note ? (note.ok ? 'saved' : 'error') : 'soft'}>{note?.text ?? (changed ? 'You have changes that are not saved.' : '')}</p>
      </div>}
    </form>
  )
}
