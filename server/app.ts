import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import { STATUSES, tidyRef, type Status } from '../shared/applications.ts'
import { applicantName, checkForm, findForm } from '../shared/forms.ts'
import type { Store } from './store.ts'

const SESSION_HOURS = 8
const COOKIE = 'accf_staff'
const sha = (s: string) => createHash('sha256').update(s).digest()

/** Allows `max` requests per visitor in each window. Counts are kept in memory. */
function limit(max: number, minutes: number) {
  const hits = new Map<string, { n: number; until: number }>()
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now()
    if (hits.size > 5000) for (const [k, h] of hits) if (h.until < now) hits.delete(k)
    const key = req.ip ?? ''
    let h = hits.get(key)
    if (!h || h.until < now) hits.set(key, (h = { n: 0, until: now + minutes * 60_000 }))
    if (++h.n > max) {
      res.status(429).json({ error: `Too many tries. Wait ${minutes} minutes, then try again.` })
      return
    }
    next()
  }
}

type Options = { store: Store; staffPassword?: string; dist?: string; trustProxy?: boolean }

export function createApp({ store, staffPassword, dist, trustProxy = false }: Options) {
  const app = express()
  const sessions = new Map<string, number>()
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

  const api = express.Router()
  api.use(express.json({ limit: '64kb' }))
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  api.post('/applications', limit(20, 60), (req, res) => {
    const form = findForm(req.body?.form)
    if (!form) return void res.status(400).json({ error: 'That form does not exist.' })
    const { errors, clean } = checkForm(form, req.body.values ?? {})
    if (Object.keys(errors).length) return void res.status(422).json({ error: 'Some answers need fixing.', errors })
    res.status(201).json({ ref: store.add(form.id, applicantName(form, clean), clean) })
  })

  api.post('/status', limit(20, 15), (req, res) => {
    const { ref, phone } = req.body ?? {}
    const found = typeof ref === 'string' && typeof phone === 'string' ? store.find(tidyRef(ref), phone) : undefined
    if (!found) return void res.status(404).json({ error: 'No application matches that reference and phone number. Check both and try again.' })
    res.json(found)
  })

  const token = (req: Request) => req.headers.cookie?.match(new RegExp(`(?:^|; )${COOKIE}=([\\w-]+)`))?.[1] ?? ''
  const signedIn = (req: Request) => (sessions.get(token(req)) ?? 0) > Date.now()
  // Safari drops Secure cookies on http://localhost, so the flag follows the connection.
  const cookie = (req: Request) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api/staff' }) as const

  api.post('/staff/login', limit(10, 15), (req, res) => {
    if (!staffPassword) return void res.status(503).json({ error: 'Staff sign-in is off. Set ACCF_STAFF_PASSWORD on the server.' })
    const given = req.body?.password
    if (typeof given !== 'string' || !timingSafeEqual(sha(given), sha(staffPassword)))
      return void res.status(401).json({ error: 'That password is not right.' })
    const now = Date.now()
    for (const [k, until] of sessions) if (until < now) sessions.delete(k)
    const id = randomBytes(32).toString('base64url')
    const maxAge = SESSION_HOURS * 3600_000
    sessions.set(id, now + maxAge)
    res.cookie(COOKIE, id, { ...cookie(req), maxAge }).json({ ok: true })
  })
  api.post('/staff/logout', (req, res) => {
    sessions.delete(token(req))
    res.clearCookie(COOKIE, cookie(req)).json({ ok: true })
  })
  api.use('/staff', (req, res, next) => {
    if (signedIn(req)) next()
    else res.status(401).json({ error: 'Sign in to continue.' })
  })
  api.get('/staff/applications', (_req, res) => void res.json(store.list()))
  api.patch('/staff/applications/:ref', (req, res) => {
    const { status, message } = req.body ?? {}
    if (!STATUSES.includes(status) || typeof message !== 'string' || message.length > 1000)
      return void res.status(400).json({ error: 'Choose a status and keep the message under 1,000 characters.' })
    if (!store.update(req.params.ref, status as Status, message.trim()))
      return void res.status(404).json({ error: 'That application no longer exists.' })
    res.json({ ok: true })
  })
  api.use((_req, res) => void res.status(404).json({ error: 'Not found.' }))
  app.use('/api', api)

  if (dist && existsSync(dist)) {
    app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(dist))
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }))
  }

  app.use((err: { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status && err.status < 500 ? err.status : 500
    if (status === 500) console.error(err)
    res.status(status).json({ error: status === 500 ? 'Something went wrong on our side. Try again in a minute.' : 'That request could not be read.' })
  })
  return app
}
