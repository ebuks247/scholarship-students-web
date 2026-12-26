import { findForm } from './forms.ts'
import type { SectionName } from './settings.ts'

/** What someone may do in one area of the console. Each step includes the ones before it. */
export const NOTHING = 0, SEE = 1, CHANGE = 2, DELETE = 3

const ENTRY_LEVELS = ['Nothing', 'See only', 'See and answer', 'Answer and delete']
const SITE_LEVELS = ['Nothing', 'See only', 'Change']

export const ENTRY_AREAS = [
  { id: 'scholarships', name: 'Scholarships' },
  { id: 'loans', name: 'Edu-Loans' },
  { id: 'exhibitions', name: 'Exhibitions' },
  { id: 'people', name: 'Members and volunteers' },
  { id: 'messages', name: 'Messages' },
] as const
export type EntryArea = (typeof ENTRY_AREAS)[number]['id']

export const SITE_AREAS = [
  { id: 'site.packages', section: 'packages', name: 'Packages and fees' },
  { id: 'site.exhibitions', section: 'exhibitions', name: 'Exhibition dates' },
  { id: 'site.loan', section: 'loan', name: 'Edu-Loan terms' },
  { id: 'site.contact', section: 'contact', name: 'Contact details' },
  { id: 'site.notice', section: 'notice', name: 'Announcement' },
  { id: 'site.forms', section: 'forms', name: 'Open and close forms' },
] as const satisfies readonly { id: `site.${SectionName}`; section: SectionName; name: string }[]

export type Area = EntryArea | `site.${SectionName}` | 'activity'
export type Access = Record<Area, number>

/** The areas as the role editor lists them. */
export const AREA_GROUPS: { name: string; hint: string; levels: string[]; areas: readonly { id: Area; name: string }[] }[] = [
  { name: 'Entries', hint: 'What people send through the forms, with their private details.', levels: ENTRY_LEVELS, areas: ENTRY_AREAS },
  { name: 'Website', hint: 'What visitors read on the website.', levels: SITE_LEVELS, areas: SITE_AREAS },
  { name: 'Team', hint: 'Activity is the record of who changed what.', levels: ['Nothing', 'See'], areas: [{ id: 'activity', name: 'Activity' }] },
]
const EVERY = AREA_GROUPS.flatMap((g) => g.areas.map((a) => ({ id: a.id, max: g.levels.length - 1 })))

export const fullAccess = () => Object.fromEntries(EVERY.map((a) => [a.id, a.max])) as Access
/** Fills in every area. Anything missing or unknown counts as nothing. */
export function access(part: Partial<Record<Area, unknown>> = {}) {
  return Object.fromEntries(EVERY.map(({ id, max }) => {
    const n = part[id]
    return [id, Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max ? n : NOTHING]
  })) as Access
}

export type Role = { id: number; name: string; access: Access }
export type RoleInput = Pick<Role, 'name' | 'access'>
/** Admins can do everything. This role is built in, so nobody can change or delete it. */
export const ADMIN = 0
export const STAFF_ROLE = 1

/** The roles a new console starts with. Owners and admins can change all of them. */
export const FIRST_ROLES: Role[] = [
  { id: STAFF_ROLE, name: 'General staff', access: access({ scholarships: CHANGE, loans: CHANGE, exhibitions: CHANGE, people: CHANGE, messages: CHANGE }) },
  { id: 2, name: 'Scholarship staff', access: access({ scholarships: CHANGE }) },
  { id: 3, name: 'Edu-Loan staff', access: access({ loans: CHANGE }) },
  { id: 4, name: 'Exhibition staff', access: access({ exhibitions: CHANGE }) },
  { id: 5, name: 'Message staff', access: access({ messages: CHANGE }) },
  { id: 6, name: 'Website editor', access: access(Object.fromEntries(SITE_AREAS.map((a) => [a.id, CHANGE]))) },
]

/** Which area a form's entries belong to. An entry from a form that no longer exists has none. */
export function areaOf(formId: string): EntryArea | undefined {
  const form = findForm(formId)
  if (!form) return undefined
  if (form.id === 'message') return 'messages'
  return ({ Scholarships: 'scholarships', 'Edu-Loan': 'loans', 'Skills and exhibitions': 'exhibitions', 'Join and help': 'people' } as const)[form.group]
}

export function checkRole(input: unknown, others: Role[]): { errors: Record<string, string>; clean: RoleInput } {
  const { name, access: given } = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const clean = { name: typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '', access: access(typeof given === 'object' && given !== null ? given : {}) }
  const errors: Record<string, string> = {}
  const same = clean.name.toLowerCase()
  if (!clean.name || clean.name.length > 40) errors.name = 'Enter a name of up to 40 characters.'
  else if (['owner', 'admin'].includes(same) || others.some((r) => r.name.toLowerCase() === same)) errors.name = 'There is already a role with this name.'
  if (Object.values(clean.access).every((n) => n === NOTHING)) errors.access = 'Choose at least one thing this role can see.'
  return { errors, clean }
}

/** One line for each kind of access, for example "See and answer: Edu-Loans, Messages". */
export const summary = (a: Access) =>
  AREA_GROUPS.flatMap((g) => g.levels.map((level, n) => ({ level, names: n ? g.areas.filter((x) => a[x.id] === n).map((x) => x.name) : [] })).reverse())
    .filter((x) => x.names.length).map((x) => `${x.level}: ${x.names.join(', ')}`)
