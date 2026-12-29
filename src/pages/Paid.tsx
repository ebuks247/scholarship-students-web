import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Receipt } from '../../shared/applications.ts'
import { naira } from '../../shared/settings.ts'
import { api } from '../lib/api.ts'
import { useSite } from '../site.ts'
import { usePage } from '../ui.tsx'

/** The subscription fee of one application, with the button that opens Paystack's page. */
export function PayBox({ fee, reference, phone }: { fee: number; reference: string; phone: string }) {
  const { payOnline } = useSite()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [failure, setFailure] = useState('')

  async function pay() {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      const url = await api.pay(reference, phone)
      // The button stays busy while the browser opens Paystack.
      if (url) return window.location.assign(url)
      setDone(true)
    } catch (err) {
      setFailure((err as Error).message)
    }
    setBusy(false)
  }

  // A browser that goes back from Paystack can show this page as it was, with the button still busy.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false) }
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])

  if (payOnline === 'off') return <p>The subscription fee is {naira(fee)}. ACCF will tell you how to pay.</p>
  if (done) return <p role="status"><b>This fee is already paid.</b> You do not need to pay again.</p>
  return (
    <div className="pay">
      <p>The subscription fee is <b>{naira(fee)}</b>. Pay it safely on Paystack with a card, a bank transfer or USSD.</p>
      {payOnline === 'test' && <p className="error">Payment is being tested. No real money is taken.</p>}
      <p><button type="button" className="button blue" aria-disabled={busy} onClick={() => void pay()}>{busy ? 'Opening Paystack…' : `Pay ${naira(fee)} now`}</button></p>
      {failure && <p className="error" role="alert">{failure}</p>}
    </div>
  )
}

/** Where Paystack sends people back to, whether they paid or not. */
export function Paid() {
  const [params] = useSearchParams()
  const reference = params.get('reference') ?? ''
  const [receipt, setReceipt] = useState<Receipt>()
  const [failure, setFailure] = useState('')
  const [tries, setTries] = useState(0)
  const head = useRef<HTMLHeadingElement>(null)
  const title = receipt ? (receipt.paid ? 'Payment received' : 'Not paid yet') : failure ? 'We could not check your payment' : 'Checking your payment'
  usePage(title)

  useEffect(() => {
    let left = false
    setFailure('')
    api.paid(reference).then((r) => { if (!left) setReceipt(r) }, (err: Error) => { if (!left) setFailure(err.message) })
    return () => { left = true }
  }, [reference, tries])
  useEffect(() => { if (receipt || failure) head.current?.focus() }, [receipt, failure])

  const again = <button className="button" type="button" onClick={() => { setReceipt(undefined); setTries((n) => n + 1) }}>Check again</button>
  return (
    <div className="wrap sent">
      <h1 ref={head} tabIndex={-1}>{title}</h1>
      {!receipt && !failure && <p role="status">This takes a few seconds.</p>}
      {failure && <><p>{failure} If money left your account, do not pay again. Keep your reference and check once more in a few minutes.</p><p>{again}</p></>}
      {receipt?.paid && <>
        {receipt.test && <p className="error">This was a test. No real money was taken.</p>}
        <p>ACCF has received your subscription fee of {naira(receipt.amount)}. Keep your reference. You need it, with your phone number, to check the answer.</p>
        <p className="reference">{receipt.ref}</p>
      </>}
      {receipt && !receipt.paid && <>
        <p>Paystack has not received {naira(receipt.amount)} for application {receipt.ref}. If you have just sent a bank transfer, it can take a few minutes, so do not pay again yet.</p>
        <p>{again}</p>
        <p>To try the payment again, open your application with your reference and phone number.</p>
      </>}
      <p><Link to="/status">Check your application</Link></p>
    </div>
  )
}
