import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import type { PACKAGES } from './content.ts'
import { isDemo } from './lib/api.ts'

export function usePage(title: string) {
  useEffect(() => {
    document.title = `${title} | ACCF`
  }, [title])
}

export function Crest() {
  return (
    <svg className="crest" viewBox="0 0 48 48" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <path d="M6 21c0 13 8 20 18 20s18-7 18-20" />
        <path d="M24 33V21M16 17l8 6 8-6" />
      </g>
      <circle cx="24" cy="10" r="5" fill="currentColor" />
    </svg>
  )
}

export function Letterhead() {
  return <p className="letterhead"><Crest /><span>Afro-Child Caregivers Foundation</span></p>
}

/** A sheet of ACCF paper that sums up one package. */
export function Sheet({ pack }: { pack: (typeof PACKAGES)[number] }) {
  return (
    <div className="sheet">
      <Letterhead />
      <p className="sheet-name">{pack.name}</p>
      <p>{pack.short}</p>
      <p className="figure"><span>{pack.award.before}</span>{pack.award.figure}</p>
    </div>
  )
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="wrap">
        <h1>{title}</h1>
        {children}
      </div>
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
      {isDemo && <p className="demo-note">Preview copy. What you send stays in this browser and does not reach ACCF.</p>}
      <header className="site-head">
        <div className="wrap">
          <Link to="/" className="brand"><Crest /><span><b>ACCF</b> <span>Afro-Child Caregivers Foundation</span></span></Link>
          <Link to="/status" className="check-link">Check application</Link>
          <nav aria-label="Main">
            {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}><Outlet /></main>
      <footer className="site-foot">
        <div className="wrap">
          <div>
            <p className="foot-motto">Save That Child, Save The Nation.</p>
            <p>Afro-Child Caregivers Foundation, Abuja, Nigeria. We care!</p>
          </div>
          <nav aria-label="Footer">
            <Link to="/apply">All forms</Link>
            <Link to="/status">Check application</Link>
            <Link to="/apply/message">Send a message</Link>
            <Link to="/privacy">Your information</Link>
            <Link to="/staff">Staff sign-in</Link>
          </nav>
        </div>
      </footer>
    </>
  )
}
