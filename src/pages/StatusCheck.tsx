import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { owes, type PublicStatus } from '../../shared/applications.ts'
import { findForm, type Field } from '../../shared/forms.ts'
import { naira } from '../../shared/settings.ts'
import { api } from '../lib/api.ts'
import { PageHead, usePage } from '../ui.tsx'
import { FieldInput } from './Apply.tsx'
import { PayBox } from './Paid.tsx'

const REF: Field = { name: 'ref', label: 'Reference', type: 'text', hint: 'It looks like ACCF-7K2M-9QXR.' }
const PHONE: Field = { name: 'phone', label: 'Phone number', type: 'tel', hint: 'The one you put on the form.' }

const MEANING: Record<PublicStatus['status'], string> = {
  Received: 'ACCF has your form and has not started reading it yet.',
  'In review': 'ACCF is reading your form now.',
  'More information needed': 'ACCF needs something else from you before it can decide.',
  Approved: 'ACCF has said yes. Someone will contact you about what happens next.',
  'Not approved': 'ACCF could not say yes this time.',
  Answered: 'ACCF has answered your message.',
}

export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export function StatusCheck() {
  usePage('Check your application')
  const [ref, setRef] = useState('')
  const [phone, setPhone] = useState('')
  const [found, setFound] = useState<PublicStatus>()
  const [errors, setErrors] = useState<{ ref?: string; phone?: string; all?: string }>({})
  const [busy, setBusy] = useState(false)

  async function look(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setFound(undefined)
    const missing = {
      ...(!ref.trim() && { ref: 'Enter your reference.' }),
      ...(!phone.trim() && { phone: 'Enter your phone number.' }),
    }
    setErrors(missing)
    if (Object.keys(missing).length) return
    setBusy(true)
    try {
      setFound(await api.check(ref, phone))
    } catch (err) {
      setErrors({ all: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead title="Check your application"><p>Use the reference you were given when you sent your form.</p></PageHead>
      <div className="wrap status-page">
        <form className="paper" onSubmit={look} noValidate>
          <FieldInput field={REF} value={ref} error={errors.ref} onChange={setRef} />
          <FieldInput field={PHONE} value={phone} error={errors.phone} onChange={setPhone} />
          <button className="button" aria-disabled={busy}>{busy ? 'Checking…' : 'Check application'}</button>
          {errors.all && <p className="error" role="alert">{errors.all}</p>}
          <p className="hint">Lost your reference? <Link to="/apply/message">Send ACCF a message</Link>.</p>
        </form>
        <div role="status">
          {found && (
            <div className="result">
              <h2>{found.status}</h2>
              <p>{MEANING[found.status]}</p>
              {found.message && <p className="notice"><b>Message from ACCF:</b> {found.message}</p>}
              <dl>
                <div><dt>Form</dt><dd>{findForm(found.form)?.title}</dd></div>
                {found.fee > 0 && <div><dt>Subscription fee</dt><dd>{naira(found.fee)}, {found.feeState.toLowerCase()}</dd></div>}
                <div><dt>Sent</dt><dd>{day(found.createdAt)}</dd></div>
                <div><dt>Last updated</dt><dd>{day(found.updatedAt)}</dd></div>
              </dl>
              {owes(found) && found.status !== 'Not approved' && <PayBox fee={found.fee} reference={found.ref} phone={phone} />}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
