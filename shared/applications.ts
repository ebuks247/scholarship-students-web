import type { Values } from './forms.ts'

export const STATUSES = ['Received', 'In review', 'More information needed', 'Approved', 'Not approved'] as const
export type Status = (typeof STATUSES)[number]

export type Application = {
  ref: string
  form: string
  name: string
  phone: string
  data: Values
  status: Status
  /** Shown to the applicant when they check their application. */
  message: string
  createdAt: string
  updatedAt: string
}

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
