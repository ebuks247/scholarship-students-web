// Stands in for the server in the demo build. Everything stays in this browser.
import { ADMIN, CHANGE, DELETE, FIRST_ROLES, SEE, STAFF_ROLE, access, areaOf, checkRole, fullAccess, type Area, type Role } from '../../shared/access.ts'
import { newRef, tidyRef, type Account, type Activity, type Application, type Me } from '../../shared/applications.ts'
import { applicantName, checkForm, phoneKey, type Values } from '../../shared/forms.ts'
import { DEFAULTS, checkSection, formFor, type Settings, type SiteData } from '../../shared/settings.ts'
import { ApiError, type Api } from './api.ts'

const KEY = 'accf-demo-2'
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400_000).toISOString()

const sample = (ref: string, form: string, name: string, days: number, status: Application['status'], data: Application['data']): Application => ({
  ref, form, name, phone: '0800 000 0000', status, message: '', note: '', fee: formFor(form, DEFAULTS)!.fee, feeState: 'Not paid', payments: [], createdAt: at(days), updatedAt: at(days),
  data: { fullName: name, phone: '0800 000 0000', ...data },
})

type Memory = { entries: Application[]; settings: Partial<Settings>; accounts: Account[]; roles: Role[]; activity: Activity[] }
let memory: Memory = {
  entries: [
    sample('ACCF-SAMP-LE22', 'bronze', 'Sample Student One', 1, 'Received', { grant: 'WAEC fee', level: 'SSS 3', amount: '27000' }),
    sample('ACCF-SAMP-LE55', 'edu-loan', 'Sample Parent', 1, 'Received', { category: 'Secondary school', amount: '80000', often: 'Every week', instalment: '4000' }),
    sample('ACCF-SAMP-LE66', 'message', 'Sample Visitor', 2, 'Received', { message: 'When does the next exhibition start?' }),
    sample('ACCF-SAMP-LE33', 'gold', 'Sample Student Two', 3, 'In review', { grant: 'Take Me To School university grant', course: 'Nursing', amount: '600000' }),
    sample('ACCF-SAMP-LE77', 'exhibition', 'Sample Artist', 4, 'Received', { exhibition: 'ACACE: Afro-Child Art and Craft Exhibitions', entryTitle: 'Clay pots' }),
    sample('ACCF-SAMP-LE44', 'volunteer', 'Sample Volunteer', 6, 'Approved', { profession: 'Nurse' }),
  ],
  settings: {}, roles: FIRST_ROLES, activity: [],
  accounts: [['Sample Scholarship Staff', 'scholarship', 2], ['Sample Loan Staff', 'loan', 3], ['Sample Exhibition Staff', 'exhibition', 4], ['Sample Message Staff', 'message', 5]].map(
    ([name, username, roleId], i) => ({ id: i + 1, name, username, roleId, role: '', active: true, createdAt: at(9) }) as Account),
}
try {
  const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Memory | null
  // A browser that opened the preview before there were roles keeps what it holds.
  if (kept) memory = { ...memory, ...kept, accounts: kept.roles ? kept.accounts : [...memory.accounts, ...kept.accounts.map((a) => ({ ...a, roleId: (a.role as string) === 'Admin' ? ADMIN : STAFF_ROLE }))] }
} catch { /* Storage is blocked: keep everything for this visit only. */ }

function save(change: Partial<Memory>, what?: string) {
  memory = { ...memory, ...change }
  if (what) memory.activity = [{ id: Date.now(), at: at(0), who: who().name, what }, ...memory.activity]
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch { /* as above */ }
}

const settings = (): SiteData => ({ ...DEFAULTS, ...memory.settings, payOnline: 'live' })
const refuse = (errors: Values) => new ApiError('Some answers need fixing.', 422, errors)
const refused = () => new ApiError('Your role does not allow this. Ask the owner or an admin.', 403)
const roleName = (id: number) => (id === ADMIN ? 'Admin' : memory.roles.find((r) => r.id === id)?.name ?? 'No role')

// 'owner' is the owner. A number is one of the accounts, so that people can try what each role sees.
let signedIn: 'owner' | number | undefined
function who(): Me {
  const a = memory.accounts.find((x) => x.id === signedIn && x.active)
  if (signedIn !== 'owner' && !a) throw new ApiError('Sign in to continue.', 401)
  if (!a) return { name: 'Owner', role: 'Owner', boss: true, access: fullAccess() }
  const boss = a.roleId === ADMIN
  return { name: a.name, role: roleName(a.roleId), boss, access: boss ? fullAccess() : memory.roles.find((r) => r.id === a.roleId)?.access ?? access() }
}
const may = (area: Area | undefined, level: number) => { const me = who(); return me.boss || (area !== undefined && me.access[area] >= level) }
function need(area: Area | undefined, level: number) { if (!may(area, level)) throw refused() }
const needBoss = () => { if (!who().boss) throw refused() }
const areaOfRef = (ref: string) => areaOf(memory.entries.find((a) => a.ref === ref)?.form ?? '')

export const demoApi: Api = {
  async submit(formId, values) {
    const form = formFor(formId, settings())!
    const { errors, clean } = checkForm(form, values)
    if (Object.keys(errors).length) throw refuse(errors)
    const ref = newRef()
    save({ entries: [{ ref, form: formId, name: applicantName(form, clean), phone: clean.phone, data: clean, status: 'Received', message: '', note: '', fee: form.fee, feeState: 'Not paid', payments: [], createdAt: at(0), updatedAt: at(0) }, ...memory.entries] })
    return ref
  },
  async check(ref, phone) {
    const found = memory.entries.find((a) => a.ref === tidyRef(ref) && phoneKey(a.phone) === phoneKey(phone))
    if (!found) throw new ApiError('No application matches that reference and phone number. Check both and try again.', 404)
    return found
  },
  async pay() { throw new ApiError('This is a preview, so nobody can pay here.', 400) },
  async paid() { throw new ApiError('That payment was not found.', 404) },
  site: async () => settings(),
  async login(username) {
    const name = username.trim().toLowerCase()
    const a = memory.accounts.find((x) => x.username.toLowerCase() === name)
    if (a && !a.active) throw new ApiError('That username or password is not right.', 401)
    signedIn = a?.id ?? 'owner'
  },
  async logout() { signedIn = undefined },
  me: async () => who(),
  async changePassword() { throw new ApiError('Passwords cannot be changed in this preview.', 400) },
  list: async () => memory.entries.filter((a) => may(areaOf(a.form), SEE)),
  async update(ref, change) {
    need(areaOfRef(ref), CHANGE)
    save({ entries: memory.entries.map((a) => (a.ref === ref ? { ...a, ...change, feeState: change.feeState ?? a.feeState, updatedAt: at(0) } : a)) }, `Updated ${ref}: ${change.status}`)
  },
  async remove(ref) { need(areaOfRef(ref), DELETE); save({ entries: memory.entries.filter((a) => a.ref !== ref) }, `Deleted ${ref}`) },
  async saveSettings(section, value) {
    need(`site.${section}`, CHANGE)
    const { errors, clean } = checkSection(section, value)
    if (Object.keys(errors).length) throw refuse(errors)
    save({ settings: { ...memory.settings, [section]: clean } }, `Changed the website: ${section}`)
    return settings()
  },
  async accounts() { needBoss(); return memory.accounts.map((a) => ({ ...a, role: roleName(a.roleId) })) },
  async addAccount({ name, username, roleId }) {
    needBoss()
    const login = username.trim().toLowerCase()
    const errors: Values = {}
    if (!name.trim()) errors.name = 'Enter a name.'
    if (!/^[a-z0-9.-]{3,30}$/.test(login) || login === 'owner') errors.username = 'Use 3 to 30 letters, numbers, dots or dashes. “owner” is taken.'
    else if (memory.accounts.some((a) => a.username.toLowerCase() === login)) errors.username = 'Someone already has this username.'
    if (roleId !== ADMIN && !memory.roles.some((r) => r.id === roleId)) errors.roleId = 'Choose a role.'
    if (Object.keys(errors).length) throw refuse(errors)
    save({ accounts: [...memory.accounts, { id: Date.now(), name: name.trim(), username: login, roleId, role: '', active: true, createdAt: at(0) }] }, `Added ${name.trim()} as ${roleName(roleId)}`)
  },
  async changeAccount(id, change) {
    needBoss()
    if ('password' in change) return
    const { name } = memory.accounts.find((a) => a.id === id)!
    save({ accounts: memory.accounts.map((a) => (a.id === id ? { ...a, ...change } : a)) }, 'roleId' in change ? `Gave ${name} the role ${roleName(change.roleId)}` : `${change.active ? 'Turned on' : 'Turned off'} the account of ${name}`)
  },
  async roles() { needBoss(); return memory.roles.toSorted((a, b) => a.name.localeCompare(b.name)) },
  async saveRole(role, id) {
    needBoss()
    const { errors, clean } = checkRole(role, memory.roles.filter((r) => r.id !== id))
    if (Object.keys(errors).length) throw refuse(errors)
    if (id === undefined) save({ roles: [...memory.roles, { ...clean, id: Date.now() }] }, `Added the role ${clean.name}`)
    else save({ roles: memory.roles.map((r) => (r.id === id ? { ...clean, id } : r)) }, `Changed the role ${clean.name}`)
  },
  async removeRole(id) {
    needBoss()
    if (memory.accounts.some((a) => a.roleId === id)) throw new ApiError('Someone still has this role. Give them another one first.', 409)
    save({ roles: memory.roles.filter((r) => r.id !== id) }, `Deleted the role ${roleName(id)}`)
  },
  async activity() { need('activity', SEE); return memory.activity },
}
