import type { Role, RoleInput } from '../../shared/access.ts'
import type { Account, Activity, Application, Change, Me, PublicStatus, Receipt } from '../../shared/applications.ts'
import type { Values } from '../../shared/forms.ts'
import type { SectionName, Settings, SiteData } from '../../shared/settings.ts'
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
  /** The address of Paystack's page, or null when nothing is left to pay. */
  pay(ref: string, phone: string): Promise<string | null>
  paid(reference: string): Promise<Receipt>
  site(): Promise<SiteData>
  login(username: string, password: string): Promise<void>
  logout(): Promise<void>
  me(): Promise<Me>
  changePassword(current: string, next: string): Promise<void>
  list(): Promise<Application[]>
  update(ref: string, change: Change): Promise<void>
  remove(ref: string): Promise<void>
  saveSettings<K extends SectionName>(section: K, value: Settings[K]): Promise<SiteData>
  accounts(): Promise<Account[]>
  addAccount(account: { name: string; username: string; password: string; roleId: number }): Promise<void>
  changeAccount(id: number, change: { active: boolean } | { roleId: number } | { password: string }): Promise<void>
  roles(): Promise<Role[]>
  /** Adds a role, or changes the one with this id. */
  saveRole(role: RoleInput, id?: number): Promise<void>
  removeRole(id: number): Promise<void>
  activity(): Promise<Activity[]>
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
  pay: async (ref, phone) => (await call('/pay', 'POST', { ref, phone })).url,
  paid: (reference) => call('/paid', 'POST', { reference }),
  site: () => call('/site'),
  login: (username, password) => call('/staff/login', 'POST', { username, password }),
  logout: () => call('/staff/logout', 'POST', {}),
  me: () => call('/staff/me'),
  changePassword: (current, next) => call('/staff/password', 'POST', { current, next }),
  list: () => call('/staff/applications'),
  update: (ref, change) => call(`/staff/applications/${encodeURIComponent(ref)}`, 'PATCH', change),
  remove: (ref) => call(`/staff/applications/${encodeURIComponent(ref)}`, 'DELETE'),
  saveSettings: (section, value) => call(`/staff/settings/${section}`, 'PUT', value),
  accounts: () => call('/staff/accounts'),
  addAccount: (account) => call('/staff/accounts', 'POST', account),
  changeAccount: (id, change) => call(`/staff/accounts/${id}`, 'PATCH', change),
  roles: () => call('/staff/roles'),
  saveRole: (role, id) => (id === undefined ? call('/staff/roles', 'POST', role) : call(`/staff/roles/${id}`, 'PUT', role)),
  removeRole: (id) => call(`/staff/roles/${id}`, 'DELETE'),
  activity: () => call('/staff/activity'),
}

export const isDemo = import.meta.env.VITE_DEMO === '1'
export const api: Api = isDemo ? demoApi : server
