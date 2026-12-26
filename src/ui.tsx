import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { tel } from './contact.ts'
import { useSite } from './site.ts'
import { Wordmark } from './wordmark.tsx'
import { isDemo } from './lib/api.ts'

export function usePage(title: string) {
  useEffect(() => {
    document.title = `${title} | ACCF`
  }, [title])
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Moving pictures can be stopped by anyone, and start stopped for people whose device asks for less motion.
let still = false
const motionWatchers = new Set<() => void>()
function setStill(value: boolean) {
  still = value
  document.documentElement.classList.toggle('still', value)
  motionWatchers.forEach((tell) => tell())
}
if (calm()) setStill(true)

export function useStill() {
  return useSyncExternalStore((tell) => { motionWatchers.add(tell); return () => motionWatchers.delete(tell) }, () => still)
}

export function MotionButton() {
  const stopped = useStill()
  if (calm()) return null
  return (
    <button type="button" className="motion" onClick={() => setStill(!stopped)}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d={stopped ? 'M6 4l10 6-10 6V4Z' : 'M5 4h3.500v12H5V4Zm6.500 0H15v12h-3.500V4Z'} /></svg>
      {stopped ? 'Play motion' : 'Pause motion'}
    </button>
  )
}

/** Three bars that turn into a cross while the menu is open. */
export function MenuButton({ open, controls, className, onClick }: { open: boolean; controls: string; className: string; onClick: () => void }) {
  return (
    <button type="button" className={`menu-button ${className}`} aria-label="Menu" title="Menu" aria-expanded={open} aria-controls={controls} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16" /><path d="M4 12h16" /><path d="M4 17.5h16" /></svg>
    </button>
  )
}

export function Crest() {
  return (
    <svg className="crest" viewBox="0 0 48 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
        <path d="M6 21c0 13 8 20 18 20s18-7 18-20" />
        <path d="M24 33V21M16 17l8 6 8-6" />
      </g>
      <circle cx="24" cy="10" r="5.5" fill="currentColor" />
    </svg>
  )
}

/** The arrow at the end of a pill button. */
export const To = () => <svg className="to" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>

/** A carved zigzag that sits beside a heading. */
export const Zigzag = () => <i className="zigzag" aria-hidden="true" />

/** Moves a sideways row one card at a time and says when it has reached either end. */
export function useRow<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [ends, setEnds] = useState({ atStart: true, atEnd: false })
  const look = useCallback(() => {
    const r = ref.current!
    setEnds({ atStart: r.scrollLeft < 8, atEnd: r.scrollLeft + r.clientWidth > r.scrollWidth - 8 })
  }, [])
  useEffect(() => {
    look()
    window.addEventListener('resize', look)
    return () => window.removeEventListener('resize', look)
  }, [look])
  const step = (by: 1 | -1) => {
    const r = ref.current!
    const [a, b] = r.children as unknown as HTMLElement[]
    r.scrollBy({ left: by * (b.offsetLeft - a.offsetLeft), behavior: calm() ? 'instant' : 'smooth' })
  }
  return { ref, look, step, ...ends }
}

/** True once the element has come into view. */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); watch.disconnect() } }, { threshold: 0.4 })
    watch.observe(ref.current!)
    return () => watch.disconnect()
  }, [])
  return [ref, seen] as const
}

/** `art` is a picture file, or a moving scene. */
export function PageHead({ title, art, children }: { title: string; art?: string | ReactElement; children?: ReactNode }) {
  return (
    <header className={art ? 'page-head with-art' : 'page-head'}>
      <div className="wrap">
        <h1>{title}</h1>
        {children}
      </div>
      {typeof art === 'string' ? <img src={art} alt="" /> : art}
    </header>
  )
}

const NAV = [
  ['/', 'Home'],
  ['/about', 'About us'],
  ['/scholarships', 'Scholarships'],
  ['/edu-loan', 'Edu-Loan'],
  ['/skills', 'Skills'],
  ['/programmes', 'Programmes'],
  ['/get-involved', 'Get involved'],
  ['/contact', 'Contact us'],
]

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const shut = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', shut)
    return () => window.removeEventListener('keydown', shut)
  }, [open])
  return (
    <header className={open ? 'site-head open' : 'site-head'}>
      <Link to="/" className="brand" aria-label="ACCF, Afro-Child Caregivers Foundation, home"><Crest /><Wordmark /></Link>
      <nav aria-label="Main" id="menu">
        <div>
          {NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
          <NavLink className="in-menu" to="/status">Check application</NavLink>
        </div>
      </nav>
      <div className="head-actions">
        <Link className="check" to="/status">Check application</Link>
        <Link className="button blue" to="/apply">Apply</Link>
        <MenuButton className="burger" open={open} controls="menu" onClick={() => setOpen(!open)} />
      </div>
    </header>
  )
}

const FOOT: [string, [string, string][]][] = [
  ['Scholarships', [['/scholarships/bronze', 'Bronze package'], ['/scholarships/silver', 'Silver package'], ['/scholarships/gold', 'Gold package'], ['/scholarships/platinum', 'Platinum package'], ['/edu-loan', 'Edu-Loan']]],
  ['Skills', [['/skills', 'SME school'], ['/skills#exhibitions', 'Exhibitions'], ['/apply/sme-lifetime', 'Lifetime SME package']]],
  ['ACCF', [['/', 'Home'], ['/about', 'About us'], ['/programmes', 'Programmes'], ['/get-involved', 'Get involved'], ['/contact', 'Contact us']]],
  ['Applying', [['/apply', 'All forms'], ['/status', 'Check application'], ['/privacy', 'Your information'], ['/admin', 'Staff sign-in']]],
]

export function Layout() {
  const { pathname, hash } = useLocation()
  const { contact, notice } = useSite()
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <Header />
      {notice.text && <p className="site-notice">{notice.text}</p>}
      <main id="main" tabIndex={-1}><Outlet /></main>
      <footer className="site-foot">
        <div className="wrap">
          <div className="foot-brand">
            <p className="motto">Save that child, save the nation.</p>
            <p>Afro-Child Caregivers Foundation, Lagos, Nigeria. We care!</p>
            <p className="foot-contact">{contact.phones.map((p) => <a key={p} href={tel(p)}>{p}</a>)}<a href={`mailto:${contact.email}`}>{contact.email}</a></p>
          </div>
          <nav aria-label="Footer">
            {FOOT.map(([group, links]) => (
              <div key={group}>
                <h2>{group}</h2>
                <ul>{links.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        {isDemo && <p className="demo-note">Preview copy. What you send stays in this browser and does not reach ACCF.</p>}
      </footer>
    </>
  )
}
