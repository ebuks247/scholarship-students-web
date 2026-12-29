import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { FORMS, PLATINUM_PARTS, activeFields, checkForm, type Field, type Values } from '../../shared/forms.ts'
import { formFor, naira } from '../../shared/settings.ts'
import { useSite } from '../site.ts'
import { ApiError, api, isDemo } from '../lib/api.ts'
import { PageHead, usePage } from '../ui.tsx'
import { NotFound } from './Info.tsx'
import { PayBox } from './Paid.tsx'

type Form = NonNullable<ReturnType<typeof formFor>>

export function ApplyIndex() {
  const site = useSite()
  usePage('All forms')
  return (
    <>
      <PageHead title="All forms"><p>Choose the form you need. Each one takes a few minutes.</p></PageHead>
      <div className="wrap rows">
        {[...new Set(FORMS.map((f) => f.group))].map((group) => (
          <section key={group}>
            <h2>{group}</h2>
            <ul className="big-links">
              {FORMS.filter((f) => f.group === group).map((f) => formFor(f.id, site)!).map((f) => (
                <li key={f.id}><Link to={`/apply/${f.id}`}>{f.title}</Link><p>{f.summary}{f.fee > 0 && <> Subscription fee: {naira(f.fee)}.</>}{f.closed && <b> Closed for now.</b>}</p></li>
              ))}
              {group === 'Skills and exhibitions' && PLATINUM_PARTS.map((x) => <li key={x.id}><Link to={`/apply/${x.id}`}>{x.title}</Link><p>{x.summary}</p></li>)}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

export function FieldInput({ field, value, error, onChange }: { field: Field; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `f-${field.name}`
  const described = [field.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const common = { id, name: field.name, 'aria-describedby': described, 'aria-invalid': error ? true : undefined }
  const message = error && <p className="error" id={`${id}-error`}>{error}</p>

  if (field.type === 'checkbox')
    return (
      <div className="field">
        <label className="check">
          <input type="checkbox" {...common} checked={value === 'yes'} onChange={(e) => onChange(e.target.checked ? 'yes' : '')} />
          <span>{field.label}</span>
        </label>
        {message}
      </div>
    )

  return (
    <div className="field">
      <label htmlFor={id}>{field.label}{field.optional && <span className="optional"> (optional)</span>}</label>
      {field.hint && <p className="hint" id={`${id}-hint`}>{field.hint}</p>}
      {field.type === 'select' ? (
        <select {...common} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose one</option>
          {field.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : field.type === 'textarea' ? (
        <textarea {...common} rows={4} maxLength={3000} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...common}
          type={field.type === 'number' ? 'text' : field.type}
          inputMode={field.type === 'number' ? 'numeric' : undefined}
          autoComplete={({ fullName: 'name', phone: 'tel', email: 'email', dob: 'bday' } as Values)[field.name] ?? 'off'}
          value={value}
          onChange={(e) => onChange(field.type === 'number' ? e.target.value.replace(/[,\s₦]/g, '') : e.target.value)}
        />
      )}
      {message}
    </div>
  )
}

export function Apply() {
  const { id } = useParams()
  const site = useSite()
  const part = PLATINUM_PARTS.find((x) => x.id === id)
  if (part) return <Navigate replace to={`/apply/platinum?support=${encodeURIComponent(part.support)}`} />
  const form = formFor(id, site)
  if (form?.closed) return <Closed title={form.title} />
  return form ? <FormPage key={form.id} form={form} /> : <NotFound />
}

function Closed({ title }: { title: string }) {
  usePage(title)
  return (
    <PageHead title={title}>
      <p>This form is closed for now. <Link to="/apply">See the other forms</Link>, or <Link to="/contact">ask ACCF</Link> when it will open again.</p>
    </PageHead>
  )
}

function FormPage({ form }: { form: Form }) {
  usePage(form.title)
  const { payOnline } = useSite()
  const [params] = useSearchParams()
  const [values, setValues] = useState<Values>(() => Object.fromEntries(params))
  const [errors, setErrors] = useState<Values>({})
  const [failure, setFailure] = useState('')
  const [sending, setSending] = useState(false)
  const [ref, setRef] = useState('')
  const summary = useRef<HTMLDivElement>(null)

  const wrong = activeFields(form, values).filter((f) => errors[f.name])

  function set(name: string, value: string) {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors(({ [name]: _, ...rest }) => rest)
  }

  function showErrors(next: Values) {
    setErrors(next)
    // The list is drawn after this update, so move to it once it exists.
    setTimeout(() => summary.current?.focus())
  }

  async function send(e: FormEvent) {
    e.preventDefault()
    if (sending) return
    setFailure('')
    const { errors: found, clean } = checkForm(form, values)
    if (Object.keys(found).length) return showErrors(found)
    setSending(true)
    try {
      setRef(await api.submit(form.id, clean))
    } catch (err) {
      if (err instanceof ApiError && err.fields) showErrors(err.fields)
      else setFailure((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  if (ref) return <Sent form={form} reference={ref} phone={values.phone} />

  return (
    <>
      <PageHead title={form.title}><p>{form.summary}</p></PageHead>
      <form className="wrap paper" onSubmit={send} noValidate>
        {wrong.length > 0 && (
          <div className="summary" ref={summary} tabIndex={-1} role="alert">
            <h2>{wrong.length === 1 ? 'One answer needs fixing' : `${wrong.length} answers need fixing`}</h2>
            <ul>
              {wrong.map((f) => (
                <li key={f.name}>
                  <a href={`#f-${f.name}`} onClick={(e) => { e.preventDefault(); document.getElementById(`f-${f.name}`)?.focus() }}>{f.label}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {form.fee > 0 && <p className="notice"><b>Subscription fee: {naira(form.fee)}.</b> {payOnline === 'off' ? 'ACCF will tell you how to pay after you send this form.' : 'You pay it online with Paystack after you send this form.'}</p>}
        {form.sections.filter((s) => s.fields.some((f) => !f.when || f.when(values))).map((s) => (
          <fieldset key={s.title}>
            <legend>{s.title}</legend>
            {s.intro && <p className="notice">{s.intro}</p>}
            {s.fields.filter((f) => !f.when || f.when(values)).map((f) => (
              <FieldInput key={f.name} field={f} value={values[f.name] ?? ''} error={errors[f.name]} onChange={(v) => set(f.name, v)} />
            ))}
          </fieldset>
        ))}
        {failure && <p className="error" role="alert">{failure}</p>}
        <button className="button" aria-disabled={sending}>{sending ? 'Sending…' : 'Send form'}</button>
        {isDemo && <p className="hint">This is a preview, so your form will not reach ACCF.</p>}
        <p className="hint">Read how ACCF uses <Link to="/privacy">your information</Link>.</p>
      </form>
    </>
  )
}

function Sent({ form, reference, phone }: { form: Form; reference: string; phone: string }) {
  usePage('Form sent')
  const head = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
    head.current?.focus()
  }, [])
  return (
    <div className="wrap sent">
      <h1 ref={head} tabIndex={-1}>Form sent</h1>
      {isDemo && <p className="error">This is only a preview. Nothing was sent to ACCF.</p>}
      <p>Your {form.title} form has been received. Write this reference down. You need it, with your phone number, to check the answer.</p>
      <p className="reference">{reference}</p>
      <p>
        <button className="button" type="button" onClick={() => navigator.clipboard?.writeText(reference).then(() => setCopied(true), () => {})}>
          {copied ? 'Reference copied' : 'Copy reference'}
        </button>
      </p>
      {form.fee > 0 && <PayBox fee={form.fee} reference={reference} phone={phone} />}
      <p><Link to="/status">Check your application</Link></p>
    </div>
  )
}
