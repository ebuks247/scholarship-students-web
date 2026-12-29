// What ACCF staff can change from the admin console. The server stores it, checks it and sends it with every page.
// The values here are the starting point, taken from the ACCF Foundation Profile and Action Plan and from ACCF.

import { EXHIBITIONS, FORMS, findForm, type Form, type Values } from './forms.ts'

export type Cover = 'bronze' | 'silver' | 'gold' | 'platinum'
export type ExhibitionCode = (typeof EXHIBITIONS)[number]['code']

export type Package = {
  /** Subscription fee and award limits, in naira. */
  fee: number; min: number; max: number
  short: string; use: string; intro: string; covers: string[]; rules: string[]
}

export type Settings = {
  /** A message shown across the top of every page. Empty means none. */
  notice: { text: string }
  packages: Record<Cover, Package>
  contact: { phones: string[]; email: string; address: string; handle: string; facebook: string; instagram: string; x: string; tiktok: string }
  exhibitions: Record<ExhibitionCode, { date: string; place: string }>
  loan: { terms: string }
  /** Forms that are not taking entries now, by id. */
  forms: { closed: string[] }
}
/** What every page gets: the settings, and whether people can pay online now. 'test' takes only pretend money. */
export type PayOnline = 'live' | 'test' | 'off'
export type SiteData = Settings & { payOnline: PayOnline }
export type SectionName = keyof Settings

export const COVERS: { id: Cover; name: string }[] = [
  { id: 'bronze', name: 'Bronze' }, { id: 'silver', name: 'Silver' }, { id: 'gold', name: 'Gold' }, { id: 'platinum', name: 'Platinum' },
]

export const DEFAULTS: Settings = {
  notice: { text: '' },
  packages: {
    bronze: {
      fee: 1500, min: 10000, max: 100000, short: 'One exam or tuition fee',
      use: 'Up to three times with one ticket',
      intro: 'A flexible, one-time grant for a single fee that stands between you and your next step.',
      covers: ['WAEC, NECO or JAMB fee', 'University tuition fee'],
      rules: ['Each award is a one-time grant.', 'One entry ticket can be used three times.', 'The package runs for no more than four years.'],
    },
    // ACCF has given the amounts for Silver but not yet what it covers. The wording here is a placeholder.
    silver: {
      fee: 3000, min: 100000, max: 500000, short: 'A larger school or tuition bill',
      use: 'ACCF will tell you when you apply',
      intro: 'For a school or tuition bill that is more than the Bronze package can pay.',
      covers: ['School or tuition fees'],
      rules: ['ACCF decides on each application.'],
    },
    gold: {
      fee: 5000, min: 500000, max: 1000000, short: 'All of secondary school or university',
      use: 'As often as you like, one ticket per entry',
      intro: 'A broader grant that sees you through a whole stage of school, not just one bill.',
      covers: [
        'Senior Secondary Schools grant: school fees from SSS 1 to SSS 3, and WAEC and NECO fees',
        'Take Me To School grant: university, polytechnic or college of education',
      ],
      rules: [
        'You can apply from any academic level.',
        'You can apply as many times as you like. Each entry ticket works once.',
        'A Take Me To School grant is split across the levels you have left.',
        'Take Me To School money is never handed over in cash. ACCF pays your school and gives you the receipts.',
      ],
    },
    platinum: {
      fee: 10000, min: 1000000, max: 2500000, short: 'School awards, skills and small businesses',
      use: 'One form for each award, course or business',
      intro: 'For schools that compete for awards, and for people who want to learn a trade or start a small business.',
      covers: [
        'Inter-class and inter-school scholarship awards',
        'SME school: training in one of six trades',
        'Lifetime SME package: help to start a small business that you manage and own',
        'First state secondary schools awards',
        'Private school competitions at local, state and federal level',
        'Science secondary school competitions',
        'Language translation award in Igbo, Hausa, Yoruba and English',
        '“Who is Who” award for students in all levels and all subjects',
      ],
      rules: [
        'For a school award, the school applies, not the student.',
        'For SME school training or a small business, you apply for yourself.',
        'Once the starting capital for your business has been raised, you manage it and own it completely.',
      ],
    },
  },
  contact: {
    phones: ['+234 813 481 5204', '+234 803 655 4420'], email: 'accf.cares4you@gmail.com', address: '', handle: '@accf_cares',
    // Facebook page addresses cannot hold an underscore, so ACCF must give the real one.
    facebook: '', instagram: 'https://www.instagram.com/accf_cares/', x: 'https://x.com/accf_cares', tiktok: 'https://www.tiktok.com/@accf_cares',
  },
  exhibitions: Object.fromEntries(EXHIBITIONS.map((e) => [e.code, { date: '', place: '' }])) as Settings['exhibitions'],
  loan: { terms: '' },
  forms: { closed: [] },
}

export const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`

/** One package with the wording that follows from its amounts. */
export function describe(id: Cover, settings: Settings) {
  const p = settings.packages[id]
  return {
    ...p, id, name: COVERS.find((c) => c.id === id)!.name,
    limit: `${naira(p.min)} to ${naira(p.max)}`,
    award: { before: `From ${naira(p.min)} up to`, figure: naira(p.max) },
    rules: [...p.rules, `Awards go from ${naira(p.min)} to ${naira(p.max)}.`],
  }
}

const isCover = (id: string): id is Cover => COVERS.some((c) => c.id === id)

/** A form with the amounts and fee that ACCF has set, or undefined when there is no such form. */
export function formFor(id: string | undefined, settings: Settings): (Form & { fee: number; closed: boolean }) | undefined {
  const form = findForm(id)
  if (!form) return undefined
  const closed = settings.forms.closed.includes(form.id)
  if (!isCover(form.id)) return { ...form, fee: 0, closed }
  const { fee, min, max } = settings.packages[form.id]
  const range = `rom ${naira(min)} to ${naira(max)}.`
  return {
    ...form, fee, closed,
    summary: `${form.summary.replace(/\.$/, '')}, f${range}`,
    sections: form.sections.map((s) => ({
      ...s, fields: s.fields.map((f) => (f.name === 'amount' ? { ...f, min, max, hint: `F${range}` } : f)),
    })),
  }
}

const SITES = { facebook: ['facebook.com', 'fb.com'], instagram: ['instagram.com'], x: ['x.com', 'twitter.com'], tiktok: ['tiktok.com'] } as const
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Checks one section sent by the console. `errors` is keyed by the field, for example "bronze.fee". */
export function checkSection<K extends SectionName>(name: K, input: unknown): { errors: Values; clean: Settings[K] } {
  const errors: Values = {}
  const from = isObject(input) ? input : {}
  const text = (v: unknown, key: string, max: number, needed = false) => {
    const s = typeof v === 'string' ? v.trim() : ''
    if (needed && !s) errors[key] = 'Fill this in.'
    if (s.length > max) errors[key] = `Keep this under ${max.toLocaleString('en-NG')} characters.`
    return s
  }
  const lines = (v: unknown, key: string, most: number, needed: boolean) => {
    const list = (Array.isArray(v) ? v : []).filter((x) => typeof x === 'string').map((x) => x.trim()).filter(Boolean)
    if (needed && !list.length) errors[key] = 'Write at least one line.'
    if (list.length > most) errors[key] = `Use ${most} lines or fewer.`
    if (list.some((x) => x.length > 250)) errors[key] = 'Keep each line under 250 characters.'
    return list
  }
  const money = (v: unknown, key: string, least: number, most: number) => {
    const n = typeof v === 'number' ? v : NaN
    if (!Number.isInteger(n) || n < least || n > most) errors[key] = `Enter a whole amount from ${naira(least)} to ${naira(most)}.`
    return n
  }

  const sections: { [S in SectionName]: () => Settings[S] } = {
    notice: () => ({ text: text(from.text, 'text', 200) }),
    packages: () => Object.fromEntries(COVERS.map(({ id }) => {
      const p = isObject(from[id]) ? from[id] : {}
      const min = money(p.min, `${id}.min`, 1000, 100_000_000)
      const max = money(p.max, `${id}.max`, 1000, 100_000_000)
      if (min >= max) errors[`${id}.max`] = 'The largest award must be more than the smallest.'
      return [id, {
        fee: money(p.fee, `${id}.fee`, 0, 1_000_000), min, max,
        short: text(p.short, `${id}.short`, 80, true), use: text(p.use, `${id}.use`, 80, true), intro: text(p.intro, `${id}.intro`, 300, true),
        covers: lines(p.covers, `${id}.covers`, 12, true), rules: lines(p.rules, `${id}.rules`, 12, false),
      }]
    })) as Settings['packages'],
    contact: () => {
      const phones = lines(from.phones, 'phones', 4, true)
      if (phones.some((p) => /[^\d\s()+-]/.test(p) || p.replace(/\D/g, '').length < 10)) errors.phones = 'Write one full phone number on each line, for example +234 803 123 4567.'
      const email = text(from.email, 'email', 200, true)
      if (email && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email)) errors.email = 'Enter a full email address.'
      const link = (key: keyof typeof SITES) => {
        const s = text(from[key], key, 300)
        if (!s) return ''
        const url = URL.canParse(s) ? new URL(s) : undefined
        const host = url?.hostname.replace(/^(www|m)\./, '')
        if (url?.protocol !== 'https:' || !SITES[key].some((h) => h === host)) errors[key] = `Paste the full address, starting with https://${SITES[key][0]}/`
        return s
      }
      return {
        phones, email, address: text(from.address, 'address', 300), handle: text(from.handle, 'handle', 60),
        facebook: link('facebook'), instagram: link('instagram'), x: link('x'), tiktok: link('tiktok'),
      }
    },
    exhibitions: () => Object.fromEntries(EXHIBITIONS.map(({ code }) => {
      const e = isObject(from[code]) ? from[code] : {}
      return [code, { date: text(e.date, `${code}.date`, 80), place: text(e.place, `${code}.place`, 150) }]
    })) as Settings['exhibitions'],
    loan: () => ({ terms: text(from.terms, 'terms', 1500) }),
    forms: () => ({ closed: FORMS.map((f) => f.id).filter((id) => Array.isArray(from.closed) && from.closed.includes(id)) }),
  }
  return { errors, clean: sections[name]() }
}

export const isSection = (name: string): name is SectionName => Object.hasOwn(DEFAULTS, name)
