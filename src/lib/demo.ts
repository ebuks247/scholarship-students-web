// Stands in for the server in the demo build. Everything stays in this browser.
import { newRef, tidyRef, type Account, type Activity, type Application } from '../../shared/applications.ts'
import { applicantName, checkForm, phoneKey, type Values } from '../../shared/forms.ts'
import { DEFAULTS, checkSection, formFor, type Settings } from '../../shared/settings.ts'
import { ApiError, type Api } from './api.ts'

const KEY = 'accf-demo-2'
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400_000).toISOString()

const sample = (ref: string, form: string, name: string, days: number, status: Application['status'], data: Application['data']): Application => ({
  ref, form, name, phone: '0800 000 0000', status, message: '', note: '', fee: formFor(form, DEFAULTS)!.fee, feeState: 'Not paid', createdAt: at(days), updatedAt: at(days),
  data: { fullName: name, phone: '0800 000 0000', ...data },
})

type Memory = { entries: Application[]; settings: Partial<Settings>; accounts: Account[]; activity: Activity[] }
let memory: Memory = {
  entries: [
    sample('ACCF-SAMP-LE22', 'bronze', 'Sample Student One', 1, 'Received', { grant: 'WAEC fee', level: 'SSS 3', amount: '27000' }),
    sample('ACCF-SAMP-LE55', 'edu-loan', 'Sample Parent', 1, 'Received', { category: 'Secondary school', amount: '80000', often: 'Every week', instalment: '4000' }),
    sample('ACCF-SAMP-LE66', 'message', 'Sample Visitor', 2, 'Received', { message: 'When does the next exhibition start?' }),
    sample('ACCF-SAMP-LE33', 'gold', 'Sample Student Two', 3, 'In review', { grant: 'Take Me To School university grant', course: 'Nursing', amount: '600000' }),
    sample('ACCF-SAMP-LE77', 'exhibition', 'Sample Artist', 4, 'Received', { exhibition: 'ACACE: Afro-Child Art and Craft Exhibitions', entryTitle: 'Clay pots' }),
    sample('ACCF-SAMP-LE44', 'volunteer', 'Sample Volunteer', 6, 'Approved', { profession: 'Nurse' }),
  ],
  settings: {}, accounts: [], activity: [],
}
try {
  memory = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? memory
} catch { /* Storage is blocked: keep everything for this visit only. */ }

function save(change: Partial<Memory>, what?: string) {
  memory = { ...memory, ...change }
  if (what) memory.activity = [{ id: Date.now(), at: at(0), who: 'Owner', what }, ...memory.activity]
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch { /* as above */ }
}

const settings = (): Settings => ({ ...DEFAULTS, ...memory.settings })
const refuse = (errors: Values) => new ApiError('Some answers need fixing.', 422, errors)
let signedIn = false

export const demoApi: Api = {
  async submit(formId, values) {
    const form = formFor(formId, settings())!
    const { errors, clean } = checkForm(form, values)
    if (Object.keys(errors).length) throw refuse(errors)
    const ref = newRef()
    save({ entries: [{ ref, form: formId, name: applicantName(form, clean), phone: clean.phone, data: clean, status: 'Received', message: '', note: '', fee: form.fee, feeState: 'Not paid', createdAt: at(0), updatedAt: at(0) }, ...memory.entries] })
    return ref
  },
  async check(ref, phone) {
    const found = memory.entries.find((a) => a.ref === tidyRef(ref) && phoneKey(a.phone) === phoneKey(phone))
    if (!found) throw new ApiError('No application matches that reference and phone number. Check both and try again.', 404)
    return found
  },
  site: async () => settings(),
  async login() { signedIn = true },
  async logout() { signedIn = false },
  async me() {
    if (!signedIn) throw new ApiError('Sign in to continue.', 401)
    return { name: 'Owner', role: 'Owner' }
  },
  async changePassword() { throw new ApiError('Passwords cannot be changed in this preview.', 400) },
  list: async () => memory.entries,
  async update(ref, change) {
    save({ entries: memory.entries.map((a) => (a.ref === ref ? { ...a, ...change, updatedAt: at(0) } : a)) }, `Updated ${ref}: ${change.status}`)
  },
  async remove(ref) { save({ entries: memory.entries.filter((a) => a.ref !== ref) }, `Deleted ${ref}`) },
  async saveSettings(section, value) {
    const { errors, clean } = checkSection(section, value)
    if (Object.keys(errors).length) throw refuse(errors)
    save({ settings: { ...memory.settings, [section]: clean } }, `Changed the website: ${section}`)
    return settings()
  },
  accounts: async () => memory.accounts,
  async addAccount({ name, username, role }) {
    save({ accounts: [...memory.accounts, { id: Date.now(), name, username, role: role as Account['role'], active: true, createdAt: at(0) }] }, `Added ${name} as ${role}`)
  },
  async changeAccount(id, change) {
    if ('password' in change) return
    save({ accounts: memory.accounts.map((a) => (a.id === id ? { ...a, ...change } : a)) }, 'Changed a staff account')
  },
  activity: async () => memory.activity,
}
