import type { Application, PublicStatus, Status } from '../../shared/applications.ts'
import type { Values } from '../../shared/forms.ts'
import { demoApi } from './demo.ts'

export class ApiError extends Error {
  status: number
  fields?: Values
  constructor(message: string, status: number, fields?: Values) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

export type Api = {
  submit(form: string, values: Values): Promise<string>
  check(ref: string, phone: string): Promise<PublicStatus>
  login(password: string): Promise<void>
  logout(): Promise<void>
  list(): Promise<Application[]>
  update(ref: string, status: Status, message: string): Promise<void>
}

async function call(path: string, method = 'GET', body?: unknown) {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('The site could not be reached. Check your internet connection and try again.', 0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong. Try again in a minute.', res.status, data.errors)
  return data
}

const server: Api = {
  submit: async (form, values) => (await call('/applications', 'POST', { form, values })).ref,
  check: (ref, phone) => call('/status', 'POST', { ref, phone }),
  login: (password) => call('/staff/login', 'POST', { password }),
  logout: () => call('/staff/logout', 'POST', {}),
  list: () => call('/staff/applications'),
  update: (ref, status, message) => call(`/staff/applications/${encodeURIComponent(ref)}`, 'PATCH', { status, message }),
}

export const isDemo = import.meta.env.VITE_DEMO === '1'
export const api: Api = isDemo ? demoApi : server
