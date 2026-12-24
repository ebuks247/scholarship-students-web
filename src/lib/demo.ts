// Stands in for the server in the demo build. Everything stays in this browser.
import { newRef, tidyRef, type Application } from '../../shared/applications.ts'
import { applicantName, checkForm, findForm, phoneKey } from '../../shared/forms.ts'
import { ApiError, type Api } from './api.ts'

const KEY = 'accf-demo-applications'
const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86400_000).toISOString()

const sample = (ref: string, form: string, name: string, days: number, status: Application['status'], data: Application['data']): Application => ({
  ref, form, name, phone: '0800 000 0000', status, message: '', createdAt: at(days), updatedAt: at(days),
  data: { fullName: name, phone: '0800 000 0000', ...data },
})

let memory: Application[] = [
  sample('ACCF-SAMP-LE22', 'bronze', 'Sample Student One', 1, 'Received', { grant: 'WAEC fee', level: 'SSS 3', amount: '27000' }),
  sample('ACCF-SAMP-LE33', 'gold', 'Sample Student Two', 3, 'In review', { grant: 'Take Me To School university grant', course: 'Nursing', amount: '600000' }),
  sample('ACCF-SAMP-LE44', 'volunteer', 'Sample Volunteer', 6, 'Approved', { profession: 'Nurse' }),
]
try {
  memory = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? memory
} catch { /* Storage is blocked: keep the list for this visit only. */ }

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory))
  } catch { /* as above */ }
}

let signedIn = false

export const demoApi: Api = {
  async submit(formId, values) {
    const form = findForm(formId)!
    const { errors, clean } = checkForm(form, values)
    if (Object.keys(errors).length) throw new ApiError('Some answers need fixing.', 422, errors)
    const ref = newRef()
    memory = [{ ref, form: formId, name: applicantName(form, clean), phone: clean.phone, data: clean, status: 'Received', message: '', createdAt: at(0), updatedAt: at(0) }, ...memory]
    save()
    return ref
  },
  async check(ref, phone) {
    const found = memory.find((a) => a.ref === tidyRef(ref) && phoneKey(a.phone) === phoneKey(phone))
    if (!found) throw new ApiError('No application matches that reference and phone number. Check both and try again.', 404)
    return found
  },
  async login() { signedIn = true },
  async logout() { signedIn = false },
  async list() {
    if (!signedIn) throw new ApiError('Sign in to continue.', 401)
    return memory
  },
  async update(ref, status, message) {
    memory = memory.map((a) => (a.ref === ref ? { ...a, status, message, updatedAt: at(0) } : a))
    save()
  },
}
