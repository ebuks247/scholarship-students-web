import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { NEEDS, PACKAGES } from '../content.ts'
import { Crest, Letterhead } from '../ui.tsx'

const LAST = NEEDS.length - 1
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n))

/** Holds each letter still for a moment, then moves to the next, so scrolling rarely stops between two. */
function rest(p: number) {
  const i = Math.floor(p)
  const t = clamp((p - i - 0.25) / 0.5, 1)
  return i + t * t * (3 - 2 * t)
}

function useMedia(query: string) {
  const [on, setOn] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const change = () => setOn(m.matches)
    change()
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [query])
  return on
}

/**
 * A row of folded letters, one for each need. The one in the middle is open.
 * On a large screen the section stays put while the page scrolls, and scrolling moves the row.
 * On a phone, or with reduced motion, the row is an ordinary sideways scroller.
 */
export function Needs() {
  const [picked, setPicked] = useState(0)
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const roomy = useMedia('(min-width: 861px) and (min-height: 600px)')
  const pinned = roomy && !still
  const pin = useRef<HTMLElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const options = useRef<HTMLDivElement>(null)
  // The option just chosen. It stays selected while the row travels to it.
  const heading = useRef<number | null>(null)

  const gap = () => {
    const [a, b] = track.current!.children as unknown as HTMLElement[]
    return b.offsetLeft - a.offsetLeft
  }

  const draw = useCallback((pos: number) => {
    const letters = track.current!.children as unknown as HTMLElement[]
    for (let i = 0; i <= LAST; i++) {
      const away = Math.abs(pos - i)
      const open = still ? Number(away < 0.5) : clamp(1 - away * 1.6, 1)
      letters[i].style.setProperty('--open', open.toFixed(3))
    }
    pin.current!.style.setProperty('--pos', pos.toFixed(3))
    const near = Math.round(pos)
    if (heading.current === null) setPicked(near)
    else if (Math.abs(pos - heading.current) < 0.02) heading.current = null
  }, [still])

  useEffect(() => {
    const row = track.current!
    let frame = 0
    const update = () => {
      frame = 0
      if (!pin.current) return
      if (pinned) {
        const box = pin.current.getBoundingClientRect()
        const pos = rest(clamp(-box.top / ((box.height - innerHeight) / LAST), LAST))
        row.scrollLeft = pos * gap()
        draw(pos)
      } else draw(clamp(row.scrollLeft / gap(), LAST))
    }
    const queue = () => { frame ||= requestAnimationFrame(update) }
    // A person who takes over mid-journey is no longer heading for the option they chose.
    const release = () => { heading.current = null }
    const sideways = (e: WheelEvent) => {
      if (!pinned || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      window.scrollBy({ top: e.deltaX, behavior: 'instant' })
    }
    const source = pinned ? window : row
    source.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    window.addEventListener('wheel', release, { passive: true })
    window.addEventListener('touchstart', release, { passive: true })
    row.addEventListener('wheel', sideways, { passive: false })
    update()
    return () => {
      cancelAnimationFrame(frame)
      source.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      window.removeEventListener('wheel', release)
      window.removeEventListener('touchstart', release)
      row.removeEventListener('wheel', sideways)
    }
  }, [pinned, draw])

  // Keeps the chosen option in view where the options are themselves a scrolling row.
  useEffect(() => {
    const row = options.current!
    const option = row.children[picked] as HTMLElement
    row.scrollTo({ left: option.offsetLeft - (row.clientWidth - option.offsetWidth) / 2, behavior: still ? 'instant' : 'smooth' })
  }, [picked, still])

  // The page behind the paper, and the site header, take the tone of the open package.
  useEffect(() => {
    document.documentElement.dataset.tone = NEEDS[picked].cover
    return () => { delete document.documentElement.dataset.tone }
  }, [picked])

  function go(i: number) {
    setPicked(i)
    heading.current = i
    const behavior = still ? 'instant' : 'smooth'
    if (pinned) {
      const box = pin.current!.getBoundingClientRect()
      window.scrollTo({ top: scrollY + box.top + (i * (box.height - innerHeight)) / LAST, behavior })
    } else track.current!.scrollTo({ left: i * gap(), behavior })
  }

  return (
    <section className={pinned ? 'hero pinned' : 'hero'} ref={pin}>
      <div className="hero-stage">
        <div className="wrap hero-text">
          <h1>Get help paying for school</h1>
          <p className="lead">ACCF scholarships cover exam fees, secondary school and university. Pick what you need and read the package that fits.</p>
        </div>
        <fieldset className="needs wrap">
          <legend>What do you need help with?</legend>
          <div className="options" ref={options}>
            {NEEDS.map((n, i) => (
              <label key={n.need}>
                <input type="radio" name="need" checked={i === picked} onChange={() => go(i)} />
                <span>{n.need}</span>
              </label>
            ))}
            <i className="marker" aria-hidden="true" />
          </div>
        </fieldset>
        <ul className="letters" ref={track}>
          {NEEDS.map((n, i) => {
            const p = PACKAGES.find((x) => x.id === n.cover)!
            return (
              <li key={n.need} className={i === picked ? 'current' : undefined} onClick={i === picked ? undefined : () => go(i)}>
                <div className={`letter ${n.cover}`} inert={i !== picked}>
                  <div className="panel terms">
                    <ul>{n.details.map((d) => <li key={d}>{d}</li>)}</ul>
                    <div className="panel-actions">
                      <Link className="button" to={`/apply/${p.id}`}>Apply for {p.name}</Link>
                      <Link to={`/scholarships/${p.id}`}>Read the rules</Link>
                    </div>
                  </div>
                  <div className="flap">
                    <div className="outside" aria-hidden="true"><Crest /><p>{p.name}<span>{n.pays}</span></p></div>
                    <div className="panel offer">
                      <Letterhead />
                      <h2>{p.name} Package<span>{n.pays}</span></h2>
                      <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
