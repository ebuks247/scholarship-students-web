import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { NEEDS, PACKAGES, type Cover } from '../content.ts'
import { Arrows, Crest, GoLink, Notch, usePage, useRow } from '../ui.tsx'
import amber from '../assets/amber.webp'
import bag from '../assets/bag.webp'
import exam from '../assets/exam.webp'
import gift from '../assets/gift.webp'
import globe from '../assets/globe.webp'
import health from '../assets/health.webp'
import hero from '../assets/hero.webp'
import heroSmall from '../assets/hero-m.webp'
import show from '../assets/show.webp'
import skills from '../assets/skills.webp'
import silver from '../assets/silver.webp'
import star from '../assets/star.webp'
import trophy from '../assets/trophy.webp'
import violet from '../assets/violet.webp'

export const ART: Record<Cover, string> = { bronze: exam, silver, gold: bag, platinum: trophy }

const PAYS = ['WAEC', 'NECO', 'JAMB', 'SSS 1 to 3', 'University', 'Polytechnic']

const MORE = [
  { art: skills, label: 'SME School', text: 'Learn a trade in farming, music, chemicals, e-commerce, computers or entertainment.', to: '/skills' },
  { art: health, label: 'Health outreach', text: 'Free medical care from volunteer doctors, nurses and counsellors.', to: '/programmes#health' },
  { art: show, label: 'Exhibitions', text: 'Show your technology, farming, art or talent.', to: '/skills#exhibitions' },
  { art: star, label: 'Adopt a Star', text: 'Support for talented children and young people in need.', to: '/programmes#adopt-a-star' },
]

export function Home() {
  usePage('Scholarships for students')
  return (
    <>
      <section className="hero">
        <picture><source media="(max-width: 1100px)" srcSet={heroSmall} /><img src={hero} alt="" fetchPriority="high" /></picture>
        <div className="wrap">
          <h1>Get help paying for school.</h1>
          <p>ACCF scholarships cover exam fees, secondary school and university. Find the package that fits and apply online.</p>
          <Link className="button" to="/scholarships">See the scholarships</Link>
        </div>
        <Notch at="bottom" />
      </section>

      <section className="wrap pays" aria-label="What ACCF helps pay for">
        <p className="caps">Helps pay for</p>
        <ul>{PAYS.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>

      <section className="packages-home">
        <h2 className="wrap centre">One exam or a whole degree <span>There is a package for you</span></h2>
        <div className="wrap bento">
          <article className="card full bronze">
            <div>
              <p className="caps">Bronze Package</p>
              <h3>Pay for one exam or tuition fee</h3>
              <p>A one-time grant of ₦10,000 to ₦100,000 for a WAEC, NECO, JAMB or university tuition fee.</p>
              <GoLink to="/scholarships/bronze">See Bronze</GoLink>
            </div>
            <FormMock />
          </article>
          <figure className="photo"><img src={amber} alt="" loading="lazy" /></figure>
          <article className="card tall silver">
            <div>
              <p className="caps">Silver Package</p>
              <h3>When the school bill is bigger</h3>
              <p>From ₦100,000 to ₦500,000 for a larger school or tuition bill.</p>
              <GoLink to="/scholarships/silver">See Silver</GoLink>
            </div>
            <div className="notes" aria-hidden="true">
              <div><i><Crest /></i><p><b>Form sent</b>Keep your reference safe. You need it to check the answer.</p><small>Just now</small></div>
            </div>
          </article>
          <figure className="photo"><img src={violet} alt="" loading="lazy" /></figure>
          <article className="card tall gold">
            <div>
              <p className="caps">Gold Package</p>
              <h3>Go all the way through school</h3>
              <p>From ₦500,000 to ₦1,000,000 for senior secondary school, university, polytechnic or college.</p>
              <GoLink to="/scholarships/gold">See Gold</GoLink>
            </div>
            <img className="globe" src={globe} alt="" loading="lazy" />
          </article>
          <article className="card full platinum">
            <div>
              <p className="caps">Platinum Package</p>
              <h3>Win awards, learn a trade or start a business</h3>
              <p>From ₦1,000,000 to ₦2,500,000 for school awards, SME School training and small businesses.</p>
              <GoLink to="/scholarships/platinum">See Platinum</GoLink>
            </div>
            <div className="trophy" aria-hidden="true">
              <img src={trophy} alt="" loading="lazy" />
              {['Farming', 'Music', 'Science', 'Computers', 'Business'].map((s) => <span key={s}>{s}</span>)}
            </div>
          </article>
        </div>
      </section>

      <Track />

      <section className="wrap">
        <div className="care">
          <div>
            <h2>One day can change a life</h2>
            <p>One Day for the Needy asks traders, nurses, lawyers, pastors and civil servants to give a single day’s work, care or pay each month to someone who needs it.</p>
            <GoLink to="/apply/volunteer">Give your one day</GoLink>
          </div>
          <img src={gift} alt="" loading="lazy" />
        </div>
      </section>

      <More />
      <Motto />
      <Finder />

      <section className="closing">
        <h2>Your next step starts here</h2>
        <p>
          <Link className="button" to="/apply">Choose a form</Link>
          <Link className="button white" to="/status">Check an application</Link>
        </p>
      </section>
    </>
  )
}

/** A picture of the Bronze form, drawn in HTML so it stays sharp. */
function FormMock() {
  return (
    <div className="mock" aria-hidden="true">
      <div className="mock-back">
        <p className="brand"><Crest /><b>ACCF</b></p>
        <ul>{['Your details', 'What to pay', 'Before you send'].map((s, i) => <li key={s} className={i === 1 ? 'on' : undefined}>{s}</li>)}</ul>
      </div>
      <div className="mock-front">
        <p className="mock-tabs"><b>WAEC</b><b>NECO</b><b>JAMB</b></p>
        {[['Fee', 'Exam registration'], ['Amount', '₦100,000 at most'], ['Your school', ''], ['State', ''], ['Reference', 'You get this when you send']].map(([k, v]) => (
          <p key={k}><span>{k}</span>{v ? <b>{v}</b> : <i />}<em><svg viewBox="0 0 20 20"><path d="m5 10.5 3.5 3.5L15 7" /></svg></em></p>
        ))}
      </div>
    </div>
  )
}

const STEPS = [
  ['Choose a package', 'Pick the one that matches the fee you need paid.'],
  ['Fill in the form', 'If you are under 18, have a parent or guardian with you.'],
  ['Keep your reference', 'You get a number when you send the form. Write it down.'],
  ['Check your application', 'Use the reference and your phone number to see the answer.'],
]

function Track() {
  return (
    <section className="track">
      <Notch at="top" />
      <div className="wrap track-head">
        <div>
          <h2>Follow your application from your phone.</h2>
          <p>Your reference and phone number show you where your form is, and any message from ACCF.</p>
          <Link className="button" to="/status">Check an application</Link>
        </div>
        <div className="phone" aria-hidden="true">
          <div>
            <p className="brand"><Crest /><b>ACCF</b></p>
            <small>Gold Package</small>
            <strong>In review</strong>
            <ol><li>Received</li><li>In review</li><li>Answer</li></ol>
            <p className="phone-note">ACCF is reading your form now.</p>
          </div>
        </div>
      </div>
      <ol className="wrap steps">
        {STEPS.map(([title, text], i) => (
          <li key={title}>
            <div className={`glyph g${i + 1}`} aria-hidden="true">
              {i === 0 && PACKAGES.map((p) => <span key={p.id}>{p.name}</span>)}
              {i === 1 && <><i /><i /><i /></>}
              {i === 2 && 'ACCF-7K2M'}
              {i === 3 && <b>Approved</b>}
            </div>
            <span className="caps">0{i + 1} —</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function More() {
  const row = useRow<HTMLUListElement>()
  return (
    <section className="more">
      <div className="wrap more-head"><h2>More than scholarships</h2><Arrows {...row.arrows} back="Previous programme" next="Next programme" /></div>
      <ul className="slides" ref={row.ref} onScroll={row.onScroll}>
        {MORE.map((m) => (
          <li key={m.label}>
            <Link to={m.to}><img src={m.art} alt="" loading="lazy" /><span className="caps">{m.label}</span><b>{m.text}</b></Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The ACCF motto, very large. It slides sideways as the page scrolls past it. */
function Motto() {
  const line = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const move = () => {
      frame = 0
      const words = line.current
      if (!words) return
      const top = words.parentElement!.getBoundingClientRect().top
      words.style.transform = `translateX(${((top - innerHeight) * 0.55).toFixed(1)}px)`
    }
    const queue = () => { frame ||= requestAnimationFrame(move) }
    move()
    window.addEventListener('scroll', queue, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', queue) }
  }, [])
  const motto = 'Save That Child, Save The Nation.'
  return <div className="motto"><p ref={line}>{motto} <span aria-hidden="true">{motto} {motto}</span></p></div>
}

/** One question, six answers: the package that fits each need. */
function Finder() {
  const [i, setI] = useState(0)
  const n = NEEDS[i]
  const p = PACKAGES.find((x) => x.id === n.cover)!
  const move = (by: number) => setI((i + by + NEEDS.length) % NEEDS.length)
  return (
    <section className="wrap finder">
      <h2>What do you need help with?</h2>
      <div className="finder-card">
        <div className="finder-in" key={i}>
          <div className={`finder-art ${p.id}`}><img src={ART[p.id]} alt="" /></div>
          <div aria-live="polite">
            <h3>{n.need}</h3>
            <ul>{n.details.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="finder-who"><b>{p.name} Package</b>{p.limit}</p>
            <Link className="button" to={`/apply/${p.id}`}>Apply for {p.name}</Link>
          </div>
        </div>
        <Notch at="bottom" />
        <Arrows onBack={() => move(-1)} onNext={() => move(1)} back="Previous need" next="Next need" />
      </div>
    </section>
  )
}
