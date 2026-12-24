import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, before, test } from 'node:test'
import type { Server } from 'node:http'
import { createApp } from './app.ts'
import { openStore } from './store.ts'
import { FORMS, PLATINUM, applicantName, checkForm, findForm, type Values } from '../shared/forms.ts'

const PASSWORD = 'a-long-test-password'
let server: Server
let base: string
before(async () => {
  server = createApp({ store: openStore(':memory:'), staffPassword: PASSWORD }).listen(0)
  await new Promise((r) => server.once('listening', r))
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`
})
after(() => server.close())

const call = (path: string, method = 'GET', body?: unknown, cookie = '') =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined })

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

  const login = await call('/staff/login', 'POST', { password: PASSWORD })
  const cookie = login.headers.get('set-cookie')!.split(';')[0]
  const list = await (await call('/staff/applications', 'GET', undefined, cookie)).json()
  assert.equal(list[0].name, 'Ada Test')
  assert.equal(list[0].data.extra, undefined)
  assert.equal((await call(`/staff/applications/${ref}`, 'PATCH', { status: 'Approved', message: 'Well done' }, cookie)).status, 200)

  const status = await (await call('/status', 'POST', { ref: ref.toLowerCase().replaceAll('-', ''), phone: '+234 803 123 4567' })).json()
  assert.equal(status.status, 'Approved')
  assert.equal(status.message, 'Well done')
  assert.equal(status.data, undefined, 'the public answer must not carry the form')

  await call('/staff/logout', 'POST', {}, cookie)
  assert.equal((await call('/staff/applications', 'GET', undefined, cookie)).status, 401)
})

test('staff data is closed without a session', async () => {
  assert.equal((await call('/staff/applications')).status, 401)
  assert.equal((await call('/staff/applications/X', 'PATCH', { status: 'Approved', message: '' })).status, 401)
  assert.equal((await call('/staff/login', 'POST', { password: 'wrong' })).status, 401)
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
  for (let i = 0; i < 12; i++) last = (await call('/staff/login', 'POST', { password: 'wrong' })).status
  assert.equal(last, 429)
})

test('applicants under 18 must give a guardian', () => {
  const dob = `${new Date().getFullYear() - 10}-01-01`
  const { errors } = checkForm(findForm('bronze')!, { ...bronze, dob })
  assert.deepEqual(Object.keys(errors).sort(), ['guardianConsent', 'guardianName', 'guardianPhone'])
})

test('package limits are the ones ACCF set', () => {
  const amount = (id: string) => findForm(id)!.sections.flatMap((s) => s.fields).find((f) => f.name === 'amount')!
  const limits = (id: string) => [amount(id).min, amount(id).max]
  assert.deepEqual(limits('bronze'), [10000, 100000])
  assert.deepEqual(limits('silver'), [100000, 500000])
  assert.deepEqual(limits('gold'), [500000, 1000000])
  assert.deepEqual(limits('platinum'), [1000000, 2500000])
  assert.equal(findForm('star'), undefined)
})

test('the Platinum form asks only about the part chosen', () => {
  const form = findForm('platinum')!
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
