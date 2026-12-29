import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import type { Server } from 'node:http'
import { createApp } from './app.ts'
import { openStore } from './sqlite.ts'
import { ADMIN, CHANGE, DELETE, FIRST_ROLES, NOTHING, SEE, STAFF_ROLE, access, areaOf } from '../shared/access.ts'
import { COVERS, DEFAULTS, checkSection, formFor } from '../shared/settings.ts'
import { FORMS, PLATINUM, applicantName, checkForm, findForm, type Values } from '../shared/forms.ts'

const PASSWORD = 'a-long-test-password'
const DIST = mkdtempSync(join(tmpdir(), 'accf-'))
writeFileSync(join(DIST, 'index.html'), '<html><head></head><body></body></html>')
let server: Server
let base: string
let store: ReturnType<typeof openStore>
before(async () => {
  server = createApp({ store: (store = openStore(':memory:')), staffPassword: PASSWORD, dist: DIST }).listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`
})
after(() => { server.close(); rmSync(DIST, { recursive: true }) })

const call = (path: string, method = 'GET', body?: unknown, cookie = '') =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined })

// Signing in is limited, so the owner's session is shared by the tests.
let ownerCookie = ''
async function signIn(username: string, password: string) {
  const res = await call('/staff/login', 'POST', { username, password })
  return res.ok ? res.headers.get('set-cookie')!.split(';')[0] : ''
}
const owner = async () => (ownerCookie ||= await signIn('owner', PASSWORD))

const bronze: Values = {
  fullName: 'Ada Test', dob: '2000-05-01', phone: '0803 123 4567', state: 'Enugu', town: 'Nsukka',
  grant: 'WAEC fee', school: 'Test School', level: 'SSS 3', amount: '20000', reason: 'Fees', consent: 'yes',
}

test('an application can be sent, checked by its owner, and updated by staff', async () => {
  const sent = await call('/applications', 'POST', { form: 'bronze', values: { ...bronze, extra: 'ignored' } })
  assert.equal(sent.status, 201)
  const { ref } = await sent.json()

  const wrongPhone = await call('/status', 'POST', { ref, phone: '08099999999' })
  assert.equal(wrongPhone.status, 404)

  const cookie = await signIn('Owner', PASSWORD)
  const list = await (await call('/staff/applications', 'GET', undefined, cookie)).json()
  assert.equal(list[0].name, 'Ada Test')
  assert.equal(list[0].data.extra, undefined)
  assert.deepEqual([list[0].fee, list[0].feeState], [1500, 'Not paid'])
  const change = { message: 'Well done', note: 'Private words', feeState: 'Paid' }
  assert.equal((await call(`/staff/applications/${ref}`, 'PATCH', { ...change, status: 'Answered' }, cookie)).status, 400)
  assert.equal((await call(`/staff/applications/${ref}`, 'PATCH', { ...change, status: 'Approved' }, cookie)).status, 200)

  const status = await (await call('/status', 'POST', { ref: ref.toLowerCase().replaceAll('-', ''), phone: '+234 803 123 4567' })).json()
  assert.equal(status.status, 'Approved')
  assert.equal(status.message, 'Well done')
  assert.deepEqual(Object.keys(status).sort(), ['createdAt', 'form', 'message', 'ref', 'status', 'updatedAt'], 'the public answer must not carry the form or the private note')

  await call('/staff/logout', 'POST', {}, cookie)
  assert.equal((await call('/staff/applications', 'GET', undefined, cookie)).status, 401)
})

test('the console is closed without a session', async () => {
  for (const [path, method] of [['applications', 'GET'], ['applications/X', 'PATCH'], ['applications/X', 'DELETE'], ['settings/packages', 'PUT'],
    ['accounts', 'GET'], ['accounts', 'POST'], ['accounts/1', 'PATCH'], ['roles', 'GET'], ['roles', 'POST'], ['roles/1', 'PUT'], ['roles/1', 'DELETE'], ['activity', 'GET'], ['me', 'GET'], ['password', 'POST']])
    assert.equal((await call(`/staff/${path}`, method, method === 'GET' ? undefined : {})).status, 401, `${method} ${path}`)
  assert.equal((await call('/staff/login', 'POST', { username: 'owner', password: 'wrong' })).status, 401)
  assert.equal((await call('/staff/login', 'POST', { username: 'nobody', password: PASSWORD })).status, 401)
})

test('a changed fee, amount or closed form reaches the site and its forms', async () => {
  const cookie = await owner()
  const packages = structuredClone(DEFAULTS.packages)
  packages.bronze = { ...packages.bronze, fee: 2000, max: 90000, intro: 'Now </script><b>new</b>' }
  assert.equal((await call('/staff/settings/packages', 'PUT', packages, cookie)).status, 200)
  assert.equal((await (await call('/site')).json()).packages.bronze.fee, 2000)
  const page = await (await fetch(base.replace('/api', '/scholarships'))).text()
  assert.equal(page.match(/<\/script>/g)!.length, 1, 'the settings must not close their own script')
  assert.equal(JSON.parse(page.match(/id="site">(.*?)<\/script>/)![1]).packages.bronze.fee, 2000)

  assert.equal((await call('/applications', 'POST', { form: 'bronze', values: { ...bronze, amount: '95000' } })).status, 422)
  const { ref } = await (await call('/applications', 'POST', { form: 'bronze', values: bronze })).json()
  assert.equal(store.list().find((a) => a.ref === ref)!.fee, 2000)

  await call('/staff/settings/forms', 'PUT', { closed: ['bronze', 'nope'] }, cookie)
  assert.deepEqual(store.settings().forms.closed, ['bronze'])
  assert.equal((await call('/applications', 'POST', { form: 'bronze', values: bronze })).status, 409)

  const bad = await call('/staff/settings/packages', 'PUT', { ...packages, gold: { ...packages.gold, fee: -1, min: 5e6 } }, cookie)
  assert.equal(bad.status, 422)
  assert.deepEqual(Object.keys((await bad.json()).errors).sort(), ['gold.fee', 'gold.max'])
  assert.equal((await call('/staff/settings/__proto__', 'PUT', {}, cookie)).status, 404)
  await call('/staff/settings/forms', 'PUT', { closed: [] }, cookie)
  await call('/staff/settings/packages', 'PUT', DEFAULTS.packages, cookie)
})

test('staff handle entries, and only admins change the site, delete or manage accounts', async () => {
  const boss = await owner()
  const add = (username: string, roleId: unknown, password = 'first-password-1') => call('/staff/accounts', 'POST', { name: `Test ${username}`, username, password, roleId }, boss)
  assert.equal((await add('ada', STAFF_ROLE)).status, 201)
  assert.equal((await add('ADA', STAFF_ROLE)).status, 422, 'a username is used once')
  assert.equal((await add('owner', ADMIN)).status, 422)
  assert.equal((await add('eve', 999)).status, 422)
  assert.equal((await add('bob', ADMIN, 'short')).status, 422)
  const { id, ...ada } = store.accounts().find((a) => a.username === 'ada')!
  assert.equal(ada.role, 'General staff')
  assert.ok(!(await (await call('/staff/accounts', 'GET', undefined, boss)).text()).includes('password'))

  const cookie = await signIn('ada', 'first-password-1')
  const ref = store.add('message', 'A Visitor', { fullName: 'A Visitor', phone: '08031112222', message: 'Hello' })
  assert.equal((await call(`/staff/applications/${ref}`, 'PATCH', { status: 'Answered', message: 'Hi', note: '', feeState: 'Not paid' }, cookie)).status, 200)
  for (const [path, method] of [[`applications/${ref}`, 'DELETE'], ['settings/notice', 'PUT'], ['accounts', 'GET'], ['accounts', 'POST'], [`accounts/${id}`, 'PATCH'], ['roles', 'GET'], ['roles', 'POST'], ['roles/1', 'PUT'], ['roles/1', 'DELETE'], ['activity', 'GET']])
    assert.equal((await call(`/staff/${path}`, method, method === 'GET' ? undefined : { roleId: ADMIN }, cookie)).status, 403, `${method} ${path}`)

  assert.equal((await call('/staff/password', 'POST', { current: 'wrong', next: 'second-password-2' }, cookie)).status, 422)
  assert.equal((await call('/staff/password', 'POST', { current: 'first-password-1', next: 'second-password-2' }, cookie)).status, 200)
  assert.equal((await call('/staff/me', 'GET', undefined, cookie)).status, 200, 'the session that changed it stays')
  await call(`/staff/accounts/${id}`, 'PATCH', { active: false }, boss)
  assert.equal((await call('/staff/me', 'GET', undefined, cookie)).status, 401, 'turning an account off signs it out')
  assert.equal(await signIn('ada', 'second-password-2'), '')

  assert.equal((await call(`/staff/applications/${ref}`, 'DELETE', undefined, boss)).status, 200)
  assert.equal(store.formOf(ref), undefined)
  const said = (await (await call('/staff/activity', 'GET', undefined, boss)).json()).map((x: { what: string }) => x.what)
  assert.ok(said.includes(`Updated ${ref}: Answered`) && said.includes(`Deleted ${ref}`))
  assert.ok(!said.join().includes('A Visitor'), 'the activity list must not name applicants')
})

test('a role decides what its people see and do, and a change to it works at once', async () => {
  const boss = await owner()
  const role = { name: ' Loan  readers ', access: { loans: SEE, 'site.loan': CHANGE, messages: 9, everything: DELETE } }
  assert.equal((await call('/staff/roles', 'POST', role, boss)).status, 201)
  const { id, ...saved } = store.roles().find((r) => r.name === 'Loan readers')!
  assert.deepEqual(saved.access, access({ loans: SEE, 'site.loan': CHANGE }), 'unknown areas and levels give nothing')
  assert.deepEqual(Object.keys((await (await call('/staff/roles', 'POST', { name: 'LOAN readers', access: {} }, boss)).json()).errors), ['name', 'access'])
  assert.equal((await call('/staff/roles', 'POST', { name: 'Admin', access: { loans: SEE } }, boss)).status, 422)

  await call('/staff/accounts', 'POST', { name: 'Lola', username: 'lola', password: 'first-password-1', roleId: id }, boss)
  const cookie = await signIn('lola', 'first-password-1')
  const loan = store.add('edu-loan', 'A Borrower', { fullName: 'A Borrower', phone: '08031112222' })
  const gold = store.add('gold', 'A Student', { fullName: 'A Student', phone: '08031112222' })
  store.add('star', 'An Old Entry', { fullName: 'An Old Entry', phone: '08031112222' })
  const seen = async () => (await (await call('/staff/applications', 'GET', undefined, cookie)).json()).map((a: { form: string }) => a.form)
  const answer = async (ref: string) => (await call(`/staff/applications/${ref}`, 'PATCH', { status: 'Approved', message: '', note: '', feeState: 'Not paid' }, cookie)).status
  const remove = async (ref: string) => (await call(`/staff/applications/${ref}`, 'DELETE', undefined, cookie)).status
  const me = await (await call('/staff/me', 'GET', undefined, cookie)).json()
  assert.deepEqual([me.role, me.boss, me.access.loans, me.access.scholarships, me.id], ['Loan readers', false, SEE, NOTHING, undefined])
  assert.deepEqual(await seen(), ['edu-loan'])
  assert.deepEqual([await answer(loan), await answer(gold), await remove(loan), await remove(gold)], [403, 404, 403, 404])
  assert.equal((await call('/staff/settings/loan', 'PUT', { terms: 'Test' }, cookie)).status, 200)
  assert.equal((await call('/staff/settings/packages', 'PUT', DEFAULTS.packages, cookie)).status, 403)
  await call('/staff/settings/loan', 'PUT', DEFAULTS.loan, boss)

  assert.equal((await call(`/staff/roles/${id}`, 'PUT', { name: 'Loan readers', access: { scholarships: DELETE, loans: CHANGE, activity: SEE } }, boss)).status, 200)
  assert.deepEqual((await seen()).filter((f: string) => f === 'edu-loan' || f === 'gold').sort(), ['edu-loan', 'gold'])
  assert.deepEqual([await answer(loan), await answer(gold), await remove(loan), await remove(gold)], [200, 200, 403, 200])
  assert.equal((await call('/staff/activity', 'GET', undefined, cookie)).status, 200)
  assert.equal((await call('/staff/settings/loan', 'PUT', { terms: 'Test' }, cookie)).status, 403)
  assert.equal((await call('/staff/accounts', 'GET', undefined, cookie)).status, 403)

  assert.equal((await call(`/staff/roles/${id}`, 'DELETE', undefined, boss)).status, 409, 'a role that someone has stays')
  const lola = store.accounts().find((a) => a.username === 'lola')!.id
  assert.equal((await call(`/staff/accounts/${lola}`, 'PATCH', { roleId: 999 }, boss)).status, 422)
  assert.equal((await call(`/staff/accounts/${lola}`, 'PATCH', { roleId: 5 }, boss)).status, 200)
  assert.ok(!(await seen()).includes('edu-loan'), 'message staff read only messages')
  assert.equal((await call(`/staff/roles/${id}`, 'DELETE', undefined, boss)).status, 200)
})

test('every form belongs to an area, and each first role for entries has one of its own', () => {
  for (const f of FORMS) assert.ok(areaOf(f.id), f.id)
  const areas = FIRST_ROLES.slice(1, 5).map((r) => Object.entries(r.access).filter(([, n]) => n > NOTHING).map(([area]) => area).join())
  assert.deepEqual(areas, ['scholarships', 'loans', 'exhibitions', 'messages'])
})

test('links in the contact details lead to the right site', () => {
  const check = (part: object) => Object.keys(checkSection('contact', { ...DEFAULTS.contact, ...part }).errors)
  assert.deepEqual(check({ facebook: 'https://www.facebook.com/accf' }), [])
  assert.deepEqual(check({ facebook: 'javascript:alert(1)' }), ['facebook'])
  assert.deepEqual(check({ x: 'https://x.com.example.org/accf' }), ['x'])
  for (const name of Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]) {
    const { errors, clean } = checkSection(name, DEFAULTS[name])
    assert.deepEqual(errors, {}, name)
    assert.deepEqual(clean, DEFAULTS[name])
  }
})

test('a database from before the console keeps its entries', () => {
  const path = join(DIST, 'old.db')
  const old = new DatabaseSync(path)
  old.exec(`CREATE TABLE applications (ref TEXT PRIMARY KEY, form TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, phone_key TEXT NOT NULL, data TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Received', message TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    INSERT INTO applications VALUES ('ACCF-OLD', 'gold', 'Old Entry', '1', '1', '{}', 'Approved', 'Yes', '2026', '2026');
    CREATE TABLE accounts (id INTEGER PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, password TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
    INSERT INTO accounts VALUES (1, 'A', 'a', 'x', 'Admin', 1, '2026'), (2, 'B', 'b', 'x', 'Staff', 0, '2026')`)
  old.close()
  openStore(path).removeRole(6)
  const again = openStore(path)
  assert.deepEqual(again.accounts().map((a) => [a.name, a.role, a.active]), [['A', 'Admin', true], ['B', 'General staff', false]])
  assert.equal(again.role(6), undefined, 'a deleted first role does not come back')
  const [entry] = again.list()
  assert.deepEqual([entry.name, entry.status, entry.fee, entry.feeState, entry.note], ['Old Entry', 'Approved', 0, 'Not paid', ''])
})

test('an Edu-Loan is asked for by an adult, and names the child when it is for one', () => {
  const form = findForm('edu-loan')!
  const values: Values = {
    fullName: 'Ada Test', dob: '1990-05-01', phone: '0803 123 4567', state: 'Enugu', town: 'Nsukka', category: 'Exam fees',
    borrower: 'Myself', amount: '20000', reason: 'WAEC', often: 'Every week', instalment: '1000', income: 'Trade', consent: 'yes',
  }
  assert.deepEqual(checkForm(form, values).errors, {})
  assert.ok(checkForm(form, { ...values, dob: `${new Date().getFullYear() - 10}-01-01` }).errors.dob)
  assert.ok(checkForm(form, { ...values, borrower: 'My child or ward' }).errors.beneficiary)
})

test('bad submissions are refused', async () => {
  assert.equal((await call('/applications', 'POST', { form: 'nope', values: {} })).status, 400)
  const res = await call('/applications', 'POST', { form: 'bronze', values: { ...bronze, amount: '100001', grant: 'Car' } })
  assert.equal(res.status, 422)
  assert.deepEqual(Object.keys((await res.json()).errors).sort(), ['amount', 'grant'])
})

test('sign-in is limited after repeated tries', async () => {
  let last = 0
  for (let i = 0; i < 12; i++) last = (await call('/staff/login', 'POST', { username: 'owner', password: 'wrong' })).status
  assert.equal(last, 429)
})

test('applicants under 18 must give a guardian', () => {
  const dob = `${new Date().getFullYear() - 10}-01-01`
  const { errors } = checkForm(findForm('bronze')!, { ...bronze, dob })
  assert.deepEqual(Object.keys(errors).sort(), ['guardianConsent', 'guardianName', 'guardianPhone'])
})

test('package limits are the ones ACCF set', () => {
  const amount = (id: string) => formFor(id, DEFAULTS)!.sections.flatMap((s) => s.fields).find((f) => f.name === 'amount')!
  const limits = (id: string) => [amount(id).min, amount(id).max]
  assert.deepEqual(limits('bronze'), [10000, 100000])
  assert.deepEqual(limits('silver'), [100000, 500000])
  assert.deepEqual(limits('gold'), [500000, 1000000])
  assert.deepEqual(limits('platinum'), [1000000, 2500000])
  assert.deepEqual(COVERS.map((c) => formFor(c.id, DEFAULTS)!.fee), [1500, 3000, 5000, 10000])
  assert.equal(findForm('star'), undefined)
})

test('the Platinum form asks only about the part chosen', () => {
  const form = formFor('platinum', DEFAULTS)!
  const person = { fullName: 'Ada Test', dob: '2000-05-01', phone: '08031234567', state: 'Enugu', town: 'Nsukka', consent: 'yes' }
  const check = (v: Values) => checkForm(form, { ...person, ...v })
  assert.deepEqual(check({ support: PLATINUM.training, department: 'Computer', goal: 'Work' }).errors, {})
  assert.deepEqual(Object.keys(check({ support: PLATINUM.business, business: 'Bakery', description: 'Bread', amount: '999999' }).errors), ['amount'])
  assert.deepEqual(Object.keys(check({ support: PLATINUM.school }).errors).sort(), ['award', 'classes', 'orgName', 'role', 'students'])
  const school = check({ support: PLATINUM.school, dob: '2020-01-01', orgName: 'Test School', role: 'Head', award: 'Inter-class scholarship award', students: '30', classes: 'JSS 3', business: 'Left over' })
  assert.deepEqual(school.errors, {})
  assert.equal(school.clean.business, undefined)
  assert.equal(applicantName(form, school.clean), 'Test School')
})

test('every form has a name field, a phone and unique field names', () => {
  for (const form of FORMS) {
    const names = form.sections.flatMap((s) => s.fields).map((f) => f.name)
    assert.ok(names.includes(form.nameField) && names.includes('phone'), form.id)
    assert.equal(new Set(names).size, names.length, form.id)
  }
})

test('a restart keeps people signed in, and a new owner password signs everyone out', async () => {
  const kept = openStore(':memory:')
  const ask = async (staffPassword: string, work: (url: string) => Promise<Response>) => {
    const s = createApp({ store: kept, staffPassword }).listen(0)
    await new Promise((r) => s.once('listening', r))
    try { return await work(`http://localhost:${(s.address() as AddressInfo).port}/api/staff`) } finally { s.close() }
  }
  const body = JSON.stringify({ username: 'owner', password: PASSWORD })
  const res = await ask(PASSWORD, (url) => fetch(`${url}/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }))
  const headers = { cookie: res.headers.get('set-cookie')!.split(';')[0] }
  assert.equal((await ask(PASSWORD, (url) => fetch(`${url}/me`, { headers }))).status, 200)
  assert.equal((await ask('another-long-password', (url) => fetch(`${url}/me`, { headers }))).status, 401)
})
