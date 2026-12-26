import type { Access } from './access.ts'
import type { Values } from './forms.ts'

export const STATUSES = ['Received', 'In review', 'More information needed', 'Approved', 'Not approved', 'Answered'] as const
export type Status = (typeof STATUSES)[number]

/** A message is answered. Everything else is decided. */
export const statusesFor = (form: string): readonly Status[] =>
  form === 'message' ? ['Received', 'In review', 'Answered'] : STATUSES.filter((s) => s !== 'Answered')

/** Whether the subscription fee has come in. Staff record it by hand, because the site takes no payments. */
export const FEE_STATES = ['Not paid', 'Paid', 'Not needed'] as const
export type FeeState = (typeof FEE_STATES)[number]

export type Application = {
  ref: string
  form: string
  name: string
  phone: string
  data: Values
  status: Status
  /** Shown to the applicant when they check their application. */
  message: string
  /** Seen only by staff. */
  note: string
  /** The subscription fee on the day the form was sent, in naira. 0 when the form has none. */
  fee: number
  feeState: FeeState
  createdAt: string
  updatedAt: string
}

export type Change = Pick<Application, 'status' | 'message' | 'note' | 'feeState'>

/** `boss` is the owner or an admin: they can do everything, and only they manage roles and accounts. */
export type Me = { name: string; role: string; boss: boolean; access: Access }
/** `role` is the name of the role that `roleId` points to. */
export type Account = { id: number; name: string; username: string; roleId: number; role: string; active: boolean; createdAt: string }
export type Activity = { id: number; at: string; who: string; what: string }

/** What an applicant sees. It leaves out everything they typed in the form. */
export type PublicStatus = Pick<Application, 'ref' | 'form' | 'status' | 'message' | 'createdAt' | 'updatedAt'>

// No 0/O, 1/I/L, so a reference can be read out over the phone.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function newRef() {
  let s = ''
  while (s.length < 8) {
    const [n] = crypto.getRandomValues(new Uint8Array(1))
    if (n < 248) s += ALPHABET[n % 31]
  }
  return `ACCF-${s.slice(0, 4)}-${s.slice(4)}`
}

/** Accepts a reference typed in lower case, or without its dashes. */
export function tidyRef(input: string) {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ACCF/, '')
  return `ACCF-${s.slice(0, 4)}-${s.slice(4)}`
}
