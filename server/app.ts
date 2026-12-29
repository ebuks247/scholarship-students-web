import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import { ADMIN, CHANGE, DELETE, SEE, access, areaOf, checkRole, fullAccess, type Area } from '../shared/access.ts'
import { FEE_STATES, owes, statusesFor, tidyRef, type Me, type Receipt } from '../shared/applications.ts'
import { applicantName, checkForm } from '../shared/forms.ts'
import { checkSection, formFor, isSection, type SiteData } from '../shared/settings.ts'
import type { Paystack } from './paystack.ts'
import type { Store } from './store.ts'

const SESSION_HOURS = 8
const COOKIE = 'accf_staff'
const OWNER = 'owner'
const MIN_PASSWORD = 12
const sha = (s: string) => createHash('sha256').update(s).digest()

const stretch = (password: string, salt: string) =>
  new Promise<Buffer>((done, fail) => scrypt(password, salt, 32, (err, key) => (err ? fail(err) : done(key))))
async function hash(password: string) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${(await stretch(password, salt)).toString('hex')}`
}
async function matches(password: string, stored: string) {
  const [salt, key] = stored.split(':')
  return timingSafeEqual(await stretch(password, salt), Buffer.from(key, 'hex'))
}
// Checked when a username does not exist, so that a wrong name takes as long as a wrong password.
const NOBODY = `${'0'.repeat(32)}:${'0'.repeat(64)}`

/** `dist` is the folder of the built site. Cloudflare serves those files itself, so there it gets only the text of `page`. */
type Options = { store: Store; staffPassword?: string; dist?: string; page?: string; trustProxy?: boolean; paystack?: Paystack }

export function createApp({ store, staffPassword, dist, page, trustProxy = false, paystack }: Options) {
  const app = express()
  /** Allows `max` requests per visitor in each window. */
  const limit = (what: string, max: number, minutes: number) => (req: Request, res: Response, next: NextFunction) => {
    if (store.countTry(`${what} ${req.ip ?? ''}`, minutes) > max)
      res.status(429).json({ error: `Too many tries. Wait ${minutes} minutes, then try again.` })
    else next()
  }
  app.disable('x-powered-by')
  if (trustProxy) app.set('trust proxy', 1)

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy':
        "default-src 'self'; img-src 'self' data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      ...(req.secure && { 'Strict-Transport-Security': 'max-age=31536000' }),
    })
    next()
  })

  /** Everything a page needs to know about the site. */
  const site = (): SiteData => ({ ...store.settings(), payOnline: !paystack ? 'off' : paystack.test ? 'test' : 'live' })

  /** Asks Paystack about a payment, records it when the money has come in, and says how it stands.
   *  Only Paystack's own answer counts: never the visitor's browser, and never what a webhook says. */
  async function settle(reference: string): Promise<Receipt | undefined> {
    const p = store.payment(reference)
    if (!p) return undefined
    const receipt = { reference, ref: p.ref, amount: p.amount }
    if (p.paidAt) return { ...receipt, paid: true, test: p.test }
    const charge = await paystack?.check(reference)
    if (charge?.status !== 'success') return { ...receipt, paid: false, test: false }
    if (charge.currency !== 'NGN' || charge.amount !== p.amount * 100) {
      console.error(`Payment ${reference} has the wrong amount: ${charge.currency} ${charge.amount}`)
      return { ...receipt, paid: false, test: false }
    }
    if (store.settlePayment(reference, p.ref, charge))
      store.log('Paystack', `${charge.test ? 'Test payment' : 'Payment'} of ₦${p.amount.toLocaleString('en-NG')} for ${p.ref}`)
    return { ...receipt, paid: true, test: charge.test }
  }
  /** Looks for money that came in while the person was away from the site. */
  async function settleAll(ref: string) {
    await Promise.all(store.openPayments(ref).map(settle))
  }

  const api = express.Router()
  api.use(express.json({ limit: '64kb' }))
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  api.post('/applications', limit('send', 20, 60), (req, res) => {
    const form = formFor(req.body?.form, store.settings())
    if (!form) return void res.status(400).json({ error: 'That form does not exist.' })
    if (form.closed) return void res.status(409).json({ error: 'This form is closed for now.' })
    const { errors, clean } = checkForm(form, req.body.values ?? {})
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    res.status(201).json({ ref: store.add(form.id, applicantName(form, clean), clean, form.fee) })
  })

  api.get('/site', (_req, res) => void res.json(site()))

  /** The entry that this reference and phone number belong to. */
  const theirs = (req: Request) => {
    const { ref, phone } = req.body ?? {}
    return typeof ref === 'string' && typeof phone === 'string' ? store.find(tidyRef(ref), phone) : undefined
  }
  const noMatch = (res: Response) => void res.status(404).json({ error: 'No application matches that reference and phone number. Check both and try again.' })

  api.post('/status', limit('status', 20, 15), async (req, res) => {
    const found = theirs(req)
    if (!found) return noMatch(res)
    // When Paystack can't be reached, the answer is what the site knows already.
    if (owes(found)) await settleAll(found.ref).catch((err) => console.error(err))
    res.json(theirs(req))
  })

  const payDown = (res: Response, err: unknown) => {
    console.error(err)
    res.status(502).json({ error: 'Paystack could not be reached. Wait a minute, then try again.' })
  }
  /** Gives the address of Paystack's page for the fee of one application. The amount is the server's, never the visitor's. */
  api.post('/pay', limit('pay', 30, 15), async (req, res) => {
    if (!paystack) return void res.status(503).json({ error: 'Online payment is not open yet. ACCF will tell you how to pay.' })
    if (!theirs(req)) return noMatch(res)
    try {
      await settleAll(theirs(req)!.ref)
      const due = theirs(req)!
      // Someone who has paid in test mode may pay again only once real payment is on.
      if (!owes(due) || (paystack.test && due.feeState === 'Test payment')) return void res.json({ url: null })
      const reference = `${due.ref}-${randomBytes(8).toString('hex')}`
      store.startPayment(reference, due.ref, due.fee)
      const home = `${req.protocol}://${req.get('host')}`
      const url = await paystack.start({
        // Paystack needs an email address and sends the receipt there. ACCF gets it when the form has none.
        reference, email: store.emailOf(due.ref) ?? store.settings().contact.email, amount: due.fee * 100,
        callback: `${home}/paid`, cancel: `${home}/paid?reference=${reference}`, about: due.ref,
      })
      res.json({ url })
    } catch (err) {
      payDown(res, err)
    }
  })
  /** For the page people come back to from Paystack. */
  api.post('/paid', limit('paid', 60, 15), async (req, res) => {
    const { reference } = req.body ?? {}
    try {
      const receipt = typeof reference === 'string' ? await settle(reference) : undefined
      if (receipt) res.json(receipt)
      else res.status(404).json({ error: 'That payment was not found.' })
    } catch (err) {
      payDown(res, err)
    }
  })
  /** Paystack calls this when money comes in, also when the person has closed the page. It is only a hint to go and ask
   *  Paystack, so a false call changes nothing and no signing secret is needed. After an error Paystack calls again. */
  api.post('/paystack/webhook', async (req, res) => {
    const { event, data } = req.body ?? {}
    try {
      if (event === 'charge.success' && typeof data?.reference === 'string') await settle(data.reference)
      res.json({ ok: true })
    } catch (err) {
      payDown(res, err)
    }
  })

  /** The key a session is stored under. It is a hash, so the stored data alone can't be used to sign in.
   *  The owner's password is part of it, so changing that password signs everyone out. */
  const sessionKey = (token: string) => sha(`${token} ${staffPassword ?? ''}`).toString('hex')
  const token = (req: Request) => sessionKey(req.headers.cookie?.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1] ?? '')
  /** Who is asking. Accounts and roles are read again each time, so a change to one works at once. */
  function whoIs(req: Request): (Me & { id: number | typeof OWNER }) | undefined {
    const id = store.session(token(req))
    if (id === undefined) return undefined
    if (id === null) return { id: OWNER, name: 'Owner', role: 'Owner', boss: true, access: fullAccess() }
    const a = store.account(id)
    if (!a?.active) return undefined
    const boss = a.roleId === ADMIN
    return { id: a.id, name: a.name, role: a.role, boss, access: boss ? fullAccess() : (store.role(a.roleId)?.access ?? access()) }
  }
  // Safari drops Secure cookies on http://localhost, so the flag follows the connection.
  const cookie = (req: Request) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api/staff' }) as const

  api.post('/staff/login', limit('login', 10, 15), async (req, res) => {
    const { username, password } = req.body ?? {}
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > 200)
      return void res.status(400).json({ error: 'Enter your username and password.' })
    const name = username.trim().toLowerCase()
    let id: number | typeof OWNER | undefined
    if (name === OWNER) {
      if (!staffPassword) return void res.status(503).json({ error: 'Owner sign-in is off. Set ACCF_STAFF_PASSWORD on the server.' })
      if (timingSafeEqual(sha(password), sha(staffPassword))) id = OWNER
    } else {
      const found = store.secret(name)
      if (await matches(password, found?.password ?? NOBODY)) id = found?.id
    }
    if (id === undefined) return void res.status(401).json({ error: 'That username or password is not right.' })
    const key = randomBytes(32).toString('base64url')
    const maxAge = SESSION_HOURS * 3600_000
    store.addSession(sessionKey(key), id === OWNER ? null : id, Date.now() + maxAge)
    res.cookie(COOKIE, key, { ...cookie(req), maxAge }).json({ ok: true })
  })
  api.post('/staff/logout', (req, res) => {
    store.endSession(token(req))
    res.clearCookie(COOKIE, cookie(req)).json({ ok: true })
  })

  // Everything below needs a signed-in member of staff.
  api.use('/staff', (req, res, next) => {
    const me = whoIs(req)
    if (!me) return void res.status(401).json({ error: 'Sign in to continue.' })
    res.locals.me = me
    next()
  })
  const me = (res: Response) => res.locals.me as NonNullable<ReturnType<typeof whoIs>>
  const log = (res: Response, what: string) => store.log(me(res).name, what)
  const bosses = (_req: Request, res: Response, next: NextFunction) => {
    if (!me(res).boss) res.status(403).json({ error: 'Only an owner or admin can do this.' })
    else next()
  }
  /** Whether this person may do this much in an area. Entries from forms that no longer exist are for the owner and admins. */
  const may = (res: Response, area: Area | undefined, level: number) => me(res).boss || (area !== undefined && me(res).access[area] >= level)
  const refuse = (res: Response) => void res.status(403).json({ error: 'Your role does not allow this. Ask the owner or an admin.' })

  api.get('/staff/me', (_req, res) => {
    const { id: _, ...rest } = me(res)
    res.json(rest)
  })
  api.post('/staff/password', limit('password', 10, 15), async (req, res) => {
    const { id, name } = me(res)
    if (id === OWNER) return void res.status(400).json({ error: 'The owner password is changed on the server, in ACCF_STAFF_PASSWORD.' })
    const { current, next } = req.body ?? {}
    const found = store.passwordOf(id)
    if (typeof current !== 'string' || current.length > 200 || !found || !(await matches(current, found)))
      return void res.status(422).json({ error: 'Some answers need fixing.', errors: { current: 'That is not your password now.' } })
    if (typeof next !== 'string' || next.length < MIN_PASSWORD || next.length > 200)
      return void res.status(422).json({ error: 'Some answers need fixing.', errors: { next: `Use at least ${MIN_PASSWORD} characters.` } })
    store.setPassword(id, await hash(next))
    store.endSessions(id, token(req))
    store.log(name, 'Changed their own password')
    res.json({ ok: true })
  })
  api.get('/staff/applications', (_req, res) => void res.json(store.list().filter((a) => may(res, areaOf(a.form), SEE))))
  api.patch('/staff/applications/:ref', (req, res) => {
    const { status, message, note, feeState } = req.body ?? {}
    const { ref } = req.params
    const form = store.formOf(ref)
    if (!form || !may(res, areaOf(form), SEE)) return void res.status(404).json({ error: 'That entry no longer exists.' })
    if (!may(res, areaOf(form), CHANGE)) return refuse(res)
    const short = (v: unknown) => typeof v === 'string' && v.length <= 1000
    if (!statusesFor(form).includes(status) || (feeState !== undefined && !FEE_STATES.includes(feeState)) || !short(message) || !short(note))
      return void res.status(400).json({ error: 'Choose a status, and keep the message and note under 1,000 characters.' })
    store.update(ref, { status, message: message.trim(), note: note.trim(), feeState })
    log(res, `Updated ${ref}: ${status}`)
    res.json({ ok: true })
  })
  api.delete('/staff/applications/:ref', (req, res) => {
    const { ref } = req.params
    const form = store.formOf(ref)
    if (form && may(res, areaOf(form), SEE) && !may(res, areaOf(form), DELETE)) return refuse(res)
    if (!form || !may(res, areaOf(form), DELETE) || !store.remove(ref)) return void res.status(404).json({ error: 'That entry no longer exists.' })
    log(res, `Deleted ${ref}`)
    res.json({ ok: true })
  })

  api.put('/staff/settings/:section', (req, res) => {
    const { section } = req.params
    if (!isSection(section)) return void res.status(404).json({ error: 'Not found.' })
    if (!may(res, `site.${section}`, CHANGE)) return refuse(res)
    const { errors, clean } = checkSection(section, req.body)
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    store.saveSettings(section, clean)
    log(res, `Changed the website: ${section}`)
    res.json(site())
  })

  // Only the owner and admins reach roles and accounts, so nobody can give out more than they have.
  api.get('/staff/roles', bosses, (_req, res) => void res.json(store.roles()))
  api.post('/staff/roles', bosses, (req, res) => {
    const { errors, clean } = checkRole(req.body, store.roles())
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    store.addRole(clean)
    log(res, `Added the role ${clean.name}`)
    res.status(201).json({ ok: true })
  })
  api.put('/staff/roles/:id', bosses, (req, res) => {
    const id = Number(req.params.id)
    const found = store.role(id)
    if (!found) return void res.status(404).json({ error: 'That role no longer exists.' })
    const { errors, clean } = checkRole(req.body, store.roles().filter((r) => r.id !== id))
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    store.saveRole(id, clean)
    log(res, found.name === clean.name ? `Changed the role ${clean.name}` : `Changed the role ${found.name}, now ${clean.name}`)
    res.json({ ok: true })
  })
  api.delete('/staff/roles/:id', bosses, (req, res) => {
    const id = Number(req.params.id)
    const found = store.role(id)
    if (!found) return void res.status(404).json({ error: 'That role no longer exists.' })
    if (!store.removeRole(id)) return void res.status(409).json({ error: 'Someone still has this role. Give them another one first.' })
    log(res, `Deleted the role ${found.name}`)
    res.json({ ok: true })
  })
  const roleName = (id: unknown) => (id === ADMIN ? 'Admin' : Number.isInteger(id) ? store.role(id as number)?.name : undefined)

  api.get('/staff/accounts', bosses, (_req, res) => void res.json(store.accounts()))
  api.post('/staff/accounts', bosses, async (req, res) => {
    const { name, username, password, roleId } = req.body ?? {}
    const errors: Record<string, string> = {}
    if (typeof name !== 'string' || !name.trim() || name.length > 100) errors.name = 'Enter a name.'
    const login = typeof username === 'string' ? username.trim().toLowerCase() : ''
    if (!/^[a-z0-9.-]{3,30}$/.test(login) || login === OWNER) errors.username = 'Use 3 to 30 letters, numbers, dots or dashes. “owner” is taken.'
    if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) errors.password = `Use at least ${MIN_PASSWORD} characters.`
    if (!roleName(roleId)) errors.roleId = 'Choose a role.'
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    if (!store.addAccount({ name: name.trim(), username: login, roleId }, await hash(password)))
      return void res.status(422).json({ error: 'Some answers need fixing.', errors: { username: 'Someone already has this username.' } })
    log(res, `Added ${name.trim()} as ${roleName(roleId)}`)
    res.status(201).json({ ok: true })
  })
  api.patch('/staff/accounts/:id', bosses, async (req, res) => {
    const id = Number(req.params.id)
    const { active, roleId, password } = req.body ?? {}
    const found = store.account(id)
    if (!found) return void res.status(404).json({ error: 'That account no longer exists.' })
    if (id === me(res).id) return void res.status(400).json({ error: 'Another admin must change your account.' })
    if (typeof active === 'boolean') {
      store.setActive(id, active)
      if (!active) store.endSessions(id)
      log(res, `${active ? 'Turned on' : 'Turned off'} the account of ${found.name}`)
    } else if (roleId !== undefined) {
      if (!roleName(roleId)) return void res.status(422).json({ error: 'That role no longer exists.' })
      store.setRole(id, roleId)
      log(res, `Gave ${found.name} the role ${roleName(roleId)}`)
    } else if (typeof password === 'string') {
      if (password.length < MIN_PASSWORD || password.length > 200) return void res.status(422).json({ error: `Use at least ${MIN_PASSWORD} characters.` })
      store.setPassword(id, await hash(password))
      store.endSessions(id)
      log(res, `Set a new password for ${found.name}`)
    } else return void res.status(400).json({ error: 'Nothing to change.' })
    res.json({ ok: true })
  })
  api.get('/staff/activity', (_req, res) => (may(res, 'activity', SEE) ? void res.json(store.activity()) : refuse(res)))
  api.use((_req, res) => void res.status(404).json({ error: 'Not found.' }))
  app.use('/api', api)

  if (dist && existsSync(dist)) {
    app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(dist, { index: false }))
    page ??= readFileSync(join(dist, 'index.html'), 'utf8')
  }
  if (page) {
    const html = page
    app.get('/{*path}', (req, res) => {
      // The settings travel inside the page, so visitors never see an old fee change to a new one.
      const data = JSON.stringify(site()).replaceAll('<', '\\u003c')
      if (/^\/(admin|staff)(\/|$)/.test(req.path)) res.set('X-Robots-Tag', 'noindex')
      res.set('Cache-Control', 'no-cache').type('html').send(html.replace('</head>', () => `<script type="application/json" id="site">${data}</script></head>`))
    })
  }

  app.use((err: { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status && err.status < 500 ? err.status : 500
    if (status === 500) console.error(err)
    res.status(status).json({ error: status === 500 ? 'Something went wrong on our side. Try again in a minute.' : 'That request could not be read.' })
  })
  return app
}
