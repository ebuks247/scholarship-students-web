import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { isDemo } from './lib/api.ts'

export function usePage(title: string) {
  useEffect(() => {
    document.title = `${title} | ACCF`
  }, [title])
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

/** The slanted cut-out that joins one section to the next. It takes its colour from --notch. */
export function Notch({ at }: { at: 'top' | 'bottom' }) {
  return (
    <span className={`notch ${at}`} aria-hidden="true">
      <svg viewBox="0 0 130 112" preserveAspectRatio="none"><path d="M0 112C28 112 38 104 50 88L84 26C96 8 106 0 131 0V113H0Z" /></svg>
    </span>
  )
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d={back ? 'M16 10H4m5-5-5 5 5 5' : 'M4 10h12m-5-5 5 5-5 5'} /></svg>
)

/** A text link that ends in a circled arrow. */
export function GoLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="go" to={to}>{children}<i><Arrow /></i></Link>
}

export function Arrows({ onBack, onNext, back = 'Previous', next = 'Next', atStart, atEnd }: {
  onBack: () => void; onNext: () => void; back?: string; next?: string; atStart?: boolean; atEnd?: boolean
}) {
  return (
    <div className="arrows">
      <button type="button" aria-label={back} aria-disabled={atStart} onClick={onBack}><Arrow back /></button>
      <button type="button" aria-label={next} aria-disabled={atEnd} onClick={onNext}><Arrow /></button>
    </div>
  )
}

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
    r.scrollBy({ left: by * (b.offsetLeft - a.offsetLeft), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return { ref, onScroll: look, arrows: { ...ends, onBack: () => step(-1), onNext: () => step(1) } }
}

export function PageHead({ title, tone = 'silver', art, children }: { title: string; tone?: string; art?: string; children?: ReactNode }) {
  return (
    <header className={`page-head ${tone}`}>
      <div className="wrap">
        <div>
          <h1>{title}</h1>
          {children}
        </div>
        {art && <img src={art} alt="" />}
      </div>
      <Notch at="bottom" />
    </header>
  )
}

const NAV = [
  ['/scholarships', 'Scholarships'],
  ['/skills', 'Skills'],
  ['/programmes', 'Programmes'],
  ['/get-involved', 'Get involved'],
  ['/about', 'About'],
]

function Header({ over }: { over: boolean }) {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const look = () => setScrolled(scrollY > 40)
    look()
    window.addEventListener('scroll', look, { passive: true })
    return () => window.removeEventListener('scroll', look)
  }, [])
  useEffect(() => {
    if (!open) return
    const shut = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', shut)
    return () => window.removeEventListener('keydown', shut)
  }, [open])

  return (
    <header className={['site-head', over && !scrolled && !open && 'over', scrolled && 'scrolled', open && 'open'].filter(Boolean).join(' ')}>
      <div className="wrap">
        <Link to="/" className="brand" aria-label="ACCF, Afro-Child Caregivers Foundation, home"><Crest /><b>ACCF</b></Link>
        <nav aria-label="Main" id="menu">
          {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="head-actions">
          <Link className="button white check" to="/status">Check application</Link>
          <Link className="button" to="/apply">Apply<span className="wide">&nbsp;for help</span></Link>
          <button type="button" className="button white burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
        </div>
      </div>
    </header>
  )
}

const FOOT: [string, [string, string][]][] = [
  ['Scholarships', [['/scholarships/bronze', 'Bronze Package'], ['/scholarships/silver', 'Silver Package'], ['/scholarships/gold', 'Gold Package'], ['/scholarships/platinum', 'Platinum Package']]],
  ['Skills', [['/skills', 'SME School'], ['/skills#exhibitions', 'Exhibitions'], ['/apply/sme-lifetime', 'Lifetime SME Package']]],
  ['ACCF', [['/about', 'About'], ['/programmes', 'Programmes'], ['/get-involved', 'Get involved'], ['/apply/message', 'Send a message']]],
  ['Applying', [['/apply', 'All forms'], ['/status', 'Check application'], ['/privacy', 'Your information'], ['/staff', 'Staff sign-in']]],
]

export function Layout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
      <Header over={pathname === '/'} />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <footer className="site-foot">
        <div className="wrap">
          <div className="foot-brand">
            <p className="brand"><Crest /><b>ACCF</b></p>
            <p>Afro-Child Caregivers Foundation, Abuja, Nigeria. We care!</p>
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
      </footer>
      {isDemo && <p className="demo-note">Preview copy. What you send stays in this browser and does not reach ACCF.</p>}
    </>
  )
}
