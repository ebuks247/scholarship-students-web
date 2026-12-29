/** What Paystack says about one payment. Amounts are in kobo. `test` is true for pretend money. */
export type Charge = { status: string; amount: number; currency: string; test: boolean; channel: string; paidAt: string }
export type Paystack = {
  /** True when the key is a test key, so no real money moves. */
  test: boolean
  /** Starts a payment and gives the address of Paystack's page for it. */
  start(p: { reference: string; email: string; amount: number; callback: string; cancel: string; about: string }): Promise<string>
  /** Asks Paystack about a payment. Gives undefined when Paystack does not know it. */
  check(reference: string): Promise<Charge | undefined>
}

/** Paystack for this secret key, or undefined when there is no key that can be used. The key decides whose account the money goes to. */
export function openPaystack(secret: string | undefined, at = 'https://api.paystack.co'): Paystack | undefined {
  const key = secret?.trim()
  if (!key) return undefined
  if (!/^[sr]k_(test|live)_\w+$/.test(key)) {
    console.error('PAYSTACK_SECRET_KEY must start with sk_test_ or sk_live_, so online payment is off.')
    return undefined
  }
  const ask = (path: string, body?: object) => fetch(at + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  })
  return {
    test: /^.k_test_/.test(key),
    async start({ reference, email, amount, callback, cancel, about }) {
      const res = await ask('/transaction/initialize', {
        reference, email, amount: String(amount), currency: 'NGN', callback_url: callback,
        metadata: JSON.stringify({ cancel_action: cancel, custom_fields: [{ display_name: 'ACCF application', variable_name: 'accf_application', value: about }] }),
      })
      const said = await res.json().catch(() => undefined) as { status?: boolean; message?: string; data?: { authorization_url?: string } } | undefined
      const url = said?.data?.authorization_url
      if (!res.ok || !said?.status || !url) throw new Error(`Paystack did not start a payment: ${res.status} ${said?.message ?? ''}`)
      return url
    },
    async check(reference) {
      const res = await ask(`/transaction/verify/${encodeURIComponent(reference)}`)
      const said = await res.json().catch(() => undefined) as { status?: boolean; message?: string; data?: Record<string, unknown> } | undefined
      // Paystack answers 400 or 404 for a reference it does not know, for example after the account was changed.
      if (res.status === 400 || res.status === 404) return undefined
      const d = said?.data
      if (!res.ok || !said?.status || !d || d.reference !== reference) throw new Error(`Paystack did not check a payment: ${res.status} ${said?.message ?? ''}`)
      return {
        status: String(d.status), amount: Number(d.amount), currency: String(d.currency), test: d.domain !== 'live',
        channel: String(d.channel ?? ''), paidAt: String(d.paid_at ?? ''),
      }
    },
  }
}
