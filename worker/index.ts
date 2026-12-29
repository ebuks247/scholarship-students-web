import type { AddressInfo } from 'node:net'
import { handleAsNodeRequest } from 'cloudflare:node'
import { DurableObject } from 'cloudflare:workers'
import { createApp } from '../server/app.ts'
import { openPaystack } from '../server/paystack.ts'
import { createStore, type Db } from '../server/store.ts'

type Env = { SITE: DurableObjectNamespace<Site>; ASSETS: Fetcher; ACCF_STAFF_PASSWORD?: string; PAYSTACK_SECRET_KEY?: string }

/** Cloudflare's database, in the shape the site's store expects. */
const database = (sql: SqlStorage): Db => ({
  exec: (text) => void sql.exec(text),
  prepare: (text) => ({
    get: (...values) => sql.exec(text, ...values).toArray()[0],
    all: (...values) => sql.exec(text, ...values).toArray(),
    run(...values) {
      sql.exec(text, ...values)
      return { changes: sql.exec('SELECT changes() AS n').one().n as number }
    },
  }),
})

/** The site's server and its data. There is only one, so everybody sees the same entries. */
export class Site extends DurableObject<Env> {
  port = 0

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    void ctx.blockConcurrencyWhile(async () => {
      const page = await (await env.ASSETS.fetch('https://site/index.html')).text()
      const password = env.ACCF_STAFF_PASSWORD
      if (password && password.length < 12) console.error('ACCF_STAFF_PASSWORD must be at least 12 characters, so owner sign-in is off.')
      const app = createApp({
        store: createStore(database(ctx.storage.sql)),
        staffPassword: password && password.length >= 12 ? password : undefined,
        page,
        trustProxy: true,
        paystack: openPaystack(env.PAYSTACK_SECRET_KEY),
      })
      this.port = (app.listen(0).address() as AddressInfo).port
    })
  }

  fetch(request: Request) {
    return handleAsNodeRequest(this.port, request)
  }
}

/** Sends a video, or the part of it that was asked for. Safari plays only videos it can ask for in parts, and Cloudflare sends its files whole. */
async function video(request: Request, env: Env) {
  const whole = await env.ASSETS.fetch(request)
  const [, from, to] = request.headers.get('Range')?.match(/^bytes=(\d*)-(\d*)$/) ?? []
  if (whole.status !== 200 || (!from && !to)) return whole
  const bytes = await whole.arrayBuffer()
  const size = bytes.byteLength
  const start = from ? Number(from) : Math.max(0, size - Number(to))
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  const headers = new Headers(whole.headers)
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
  headers.set('Content-Length', String(end - start + 1))
  return new Response(bytes.slice(start, end + 1), { status: 206, headers })
}

export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4)
      return Response.redirect(url.href, 301)
    }
    if (url.pathname.endsWith('.mp4')) return video(request, env)
    // Written here every time, so a visitor cannot pretend to have another address.
    const headers = new Headers(request.headers)
    headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') ?? '')
    headers.set('X-Forwarded-Proto', url.protocol.slice(0, -1))
    const site = env.SITE.get(env.SITE.idFromName('accf'), { locationHint: 'afr' })
    return site.fetch(new Request(request, { headers }))
  },
} satisfies ExportedHandler<Env>
