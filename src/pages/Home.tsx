import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { OFFICES, needs } from '../content.ts'
import { FORMS } from '../../shared/forms.ts'
import { COVERS, naira, type Cover } from '../../shared/settings.ts'
import { usePackages, useSite } from '../site.ts'
import { CAMEROON, NEIGHBOURS, NIGERIA } from '../map.ts'
import { MotionButton, To, Zigzag, usePage, useRow, useSeen, useStill } from '../ui.tsx'
import assembly from '../assets/assembly.webp'
import award from '../assets/award.webp'
import bag from '../assets/bag.webp'
import coins from '../assets/coins.webp'
import cup from '../assets/cup.webp'
import cupWide from '../assets/cup-w.webp'
import exam from '../assets/exam.webp'
import floatBook from '../assets/f-book.webp'
import floatCap from '../assets/f-cap.webp'
import floatGlobe from '../assets/f-globe.webp'
import floatNote from '../assets/f-note.webp'
import floatPencil from '../assets/f-pencil.webp'
import floatStar from '../assets/f-star.webp'
import hero from '../assets/hero.webp'
import heroSmall from '../assets/hero-m.webp'
import iconCoin from '../assets/icons/coin.webp'
import iconForm from '../assets/icons/form.webp'
import iconLayers from '../assets/icons/layers.webp'
import iconTool from '../assets/icons/tool.webp'
import lesson from '../assets/lesson.webp'
import net from '../assets/net.webp'
import plant from '../assets/plant.webp'
import room from '../assets/room.webp'
import sand from '../assets/sand.webp'
import school from '../assets/school.webp'
import silver from '../assets/silver.webp'
import star from '../assets/star.webp'
import uni from '../assets/uni.webp'

export const ART: Record<Cover, string> = { bronze: exam, silver, gold: bag, platinum: cupWide }

/** One picture for each need, in the order of needs(). */
const NEED_ART = [exam, uni, silver, bag, room, cupWide, plant]

const FLOATS = [floatPencil, floatBook, floatGlobe, floatStar, floatNote, floatCap]

export function Home() {
  usePage('Scholarships for students')
  return (
    <>
      <section className="hero">
        <picture><source media="(max-width: 760px)" srcSet={heroSmall} /><img src={hero} alt="" fetchPriority="high" /></picture>
        <div className="floats" aria-hidden="true">{FLOATS.map((src) => <span key={src}><img src={src} alt="" /></span>)}</div>
        <div className="hero-text">
          <h1>{'Get help paying for school'.split(' ').map((w, i) => <span key={w} style={{ animationDelay: `${i * 90}ms` }}>{w} </span>)}</h1>
          <p>Scholarships from ACCF for exam fees, secondary school and university.</p>
        </div>
        <Link className="button blue" to="/scholarships">See the scholarships <To /></Link>
        <MotionButton />
        <span className="scroll-hint" aria-hidden="true">Scroll to explore</span>
      </section>
      <div className="above-hero">
        <Ticker />
        <Numbers />
        <Gold />
        <SchoolLife />
        <Calculator />
        <Places />
        <Needs />
        <Packages />
        <Steps />
        <Words />
        <Network />
        <More />
      </div>
    </>
  )
}

const ICONS = { layers: iconLayers, coin: iconCoin, form: iconForm, tool: iconTool }

/** Digits that roll into place like a counter. Screen readers get the plain figure. */
function Rolling({ value, on }: { value: string; on: boolean }) {
  return (
    <>
      <span className="sr">{value}</span>
      <span className="rolling" aria-hidden="true">
        {[...value].map((c, i) => /\d/.test(c)
          ? <span key={i} className="digit"><span style={{ transform: on ? `translateY(${-Number(c) * 10}%)` : undefined, transitionDelay: `${i * 70}ms` }}>{[...'0123456789'].map((d) => <i key={d}>{d}</i>)}</span></span>
          : <span key={i}>{c}</span>)}
      </span>
    </>
  )
}

const FEES = ['WAEC fees', 'NECO fees', 'JAMB fees', 'SSS 1 to 3', 'University', 'Polytechnic', 'College of education', 'School competitions', 'SME school', 'Small businesses']

/** A band of what the packages pay for, passing by without end. Screen readers get one plain list. */
function Ticker() {
  const list = (copy: number) => <ul key={copy} aria-hidden={copy > 0 || undefined}>{FEES.map((f) => <li key={f}>{f}</li>)}</ul>
  return <section className="ticker" aria-label="What ACCF scholarships help with"><div>{[0, 1, 2].map(list)}</div></section>
}

function Numbers() {
  const [ref, seen] = useSeen<HTMLDListElement>()
  const packages = usePackages()
  const numbers: [keyof typeof ICONS, string, string][] = [
    ['layers', String(packages.length), 'Scholarship packages'],
    ['coin', naira(Math.max(...packages.map((p) => p.max))), 'Largest award'],
    ['form', String(FORMS.length), 'Forms you can send online'],
    ['tool', '6', 'Trades at the SME school'],
  ]
  return (
    <section className="numbers" aria-label="ACCF scholarships in numbers">
      <dl className="wrap" ref={ref}>
        {numbers.map(([icon, value, label], n) => (
          <div key={label}>
            <span className="icon-3d" style={{ '--icon': `url("${ICONS[icon]}")`, '--n': n } as CSSProperties}><img src={ICONS[icon]} alt="" width="96" height="96" /></span>
            <dt>{label}</dt>
            <dd><Rolling value={value} on={seen} /></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Gold() {
  const gold = useSite().packages.gold
  return (
    <section className="gold-section">
      <div className="wrap">
        <h2 className="centre">The scholarship that sees you through</h2>
        <div className="feature">
          <img src={sand} alt="" />
          <div>
            <h3 className="big-name">Gold<br />package</h3>
            <p>All of senior secondary school, or your place at university, polytechnic or college.</p>
            <dl className="specs">
              <div><dt>Largest award</dt><dd>{naira(gold.max)}</dd></div>
              <div><dt>School, WAEC and NECO fees</dt><dd>SSS 1 to 3</dd></div>
              <div><dt>You can apply from</dt><dd>Any level</dd></div>
              <div><dt>One ticket for each entry</dt><dd>No limit</dd></div>
            </dl>
            <Link className="button" to="/scholarships/gold">Explore Gold <To /></Link>
          </div>
        </div>
        <p className="fine">Gold awards start at {naira(gold.min)}. Take Me To School money goes straight to your school, never out in cash.</p>
      </div>
    </section>
  )
}

const SCENES = [
  { tab: 'Assembly', art: assembly, alt: 'Illustration of five pupils in blue and white uniforms at morning assembly, beside the Nigerian flag.', title: 'Every child on the assembly ground', text: 'ACCF works to give every child an equal chance at health, education and personal development.', to: '/about', link: 'About us' },
  { tab: 'Classroom', art: lesson, alt: 'Illustration of a teacher at a chalkboard while pupils raise their hands during a mathematics lesson.', title: 'Fees paid, so lessons go on', text: 'Get help with WAEC, NECO and JAMB fees, or with the whole of senior secondary school.', to: '/scholarships', link: 'See the scholarships' },
  { tab: 'The big day', art: award, alt: 'Illustration of a graduate in a gown holding a letter, with two cheering pupils and confetti.', title: 'All the way to graduation', text: 'The Gold package can help you take up your place at university, polytechnic or college.', to: '/scholarships/gold', link: 'Explore Gold' },
]

/** Three school scenes that change by themselves until someone points at them, tabs in or stops the motion. */
function SchoolLife() {
  const [i, setI] = useState(0)
  const [last, setLast] = useState(-1)
  const [held, setHeld] = useState(false)
  const [ref, seen] = useSeen<HTMLDivElement>()
  const run = !useStill() && !held && seen
  const go = (n: number) => { if (n !== i) { setLast(i); setI(n) } }
  useEffect(() => {
    if (!run) return
    const t = setTimeout(() => go((i + 1) % SCENES.length), 6500)
    return () => clearTimeout(t)
  })
  const s = SCENES[i]
  return (
    <section className="life">
      <h2 className="wrap centre">School life, from assembly<br />to graduation</h2>
      <div className={run ? 'stage run' : 'stage'} ref={ref} onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={(e) => setHeld(e.target.matches(':focus-visible'))} onBlur={() => setHeld(false)}>
        <div className="screen">
          {SCENES.map((x, n) => <img key={x.tab} src={x.art} alt={n === i ? x.alt : ''} className={n === i ? 'now' : n === last ? 'before' : ''} loading="lazy" />)}
        </div>
        <div className="caption" key={i}>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
          <Link className="button white" to={s.to}>{s.link} <To /></Link>
        </div>
        <div className="scenes" role="group" aria-label="Choose a scene">
          {SCENES.map((x, n) => <button key={x.tab} type="button" aria-pressed={n === i} onClick={() => go(n)}>{x.tab}<i key={n === i ? 'on' : 'off'} /></button>)}
        </div>
      </div>
    </section>
  )
}

/** Type of help from the size of the fee. The limits are the ones in the package rules. */
function Calculator() {
  const packages = usePackages()
  const [bronze, , top] = packages
  const [wanted, setFee] = useState(600000)
  const fee = Math.min(Math.max(wanted, bronze.min), top.max)
  const [levels, setLevels] = useState(3)
  const id = useId()
  const p = packages.find((x) => x.id !== 'platinum' && fee <= x.max) ?? top
  const gold = p.id === 'gold'
  return (
    <section className="calculator">
      <div className="wrap">
        <div>
          <h2>Enter the fee,<br />find the package</h2>
          <p className="soft">Move the slider to the amount you need help with.</p>
          <Slider id={`${id}fee`} label="How much is the fee?" value={fee} show={naira(fee)} min={bronze.min} max={top.max} step={10000} onChange={setFee} />
          <div className="second" inert={!gold}>
            <Slider id={`${id}levels`} label="How many levels do you have left?" value={levels} show={String(levels)} min={1} max={6} step={1} onChange={setLevels} />
          </div>
        </div>
        <div className="result-card">
          <img src={coins} alt="" />
          <div aria-live="polite">
            <p className="amount">{naira(fee)}</p>
            <p>fits the {p.name} package, which goes from {p.limit}.</p>
            <p className="hand">{gold ? 'For university or college, that is about' : p.id === 'silver' ? 'Made for a bill of more than' : 'One entry ticket works'}</p>
            <p className="gold-text">{gold ? `${naira(Math.round(fee / levels))} for each level` : p.id === 'silver' ? naira(p.min) : 'up to three times'}</p>
          </div>
          <p className="pair">
            <Link className="button glass" to={`/scholarships/${p.id}`}>Read the rules <To /></Link>
            <Link className="button white" to={`/apply/${p.id}?amount=${fee}`}>Apply for {p.name} <To /></Link>
          </p>
        </div>
        <p className="fine">This is a guide, not an offer. ACCF decides on each application.</p>
      </div>
    </section>
  )
}

export function Slider({ id, label, value, show, onChange, ...range }: { id: string; label: string; value: number; show: string; min: number; max: number; step: number; onChange: (n: number) => void }) {
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output>
      <input id={id} type="range" {...range} value={value} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--at': `${((value - range.min) / (range.max - range.min)) * 100}%` } as CSSProperties} />
    </div>
  )
}

/** The main office, where every line on the map starts. */
const HUB = { name: 'Lagos', x: 326, y: 428 }
/** Name, place, the side its name goes on, and how far its line bends, so that no line runs through another town. Nearest first. */
const TOWNS: [string, number, number, 'end' | 'start', number][] = [
  ['Bayelsa', 473, 510, 'end', 0.16], ['Enugu', 536, 431, 'start', 0.1], ['Abuja', 536, 298, 'end', 0.04], ['Jos', 607, 254, 'start', -0.12],
  ['Kano', 588, 148, 'end', 0.16], ['Yaoundé', 741, 564, 'end', 0.03], ['Maiduguri', 825, 157, 'end', -0.14],
]

function Places() {
  const [map, seen] = useSeen<HTMLElement>()
  return (
    <section className="places">
      <div className="wrap">
        <div className="beside"><h2>Offices planned<br />across Nigeria</h2><Zigzag /></div>
        <figure className={seen ? 'map seen' : 'map'} ref={map}>
          <svg viewBox="150 20 900 600" role="img" aria-label={`Map of Nigeria. Main office in Lagos. Zonal offices planned in ${OFFICES.join(', ')}, and an office in Yaoundé, Cameroon.`}>
            <path className="far" d={NEIGHBOURS} /><path className="near" d={CAMEROON} /><path className="home" d={NIGERIA} />
            {TOWNS.map(([name, x, y, , bend]) => <path key={name} className={name === 'Yaoundé' ? 'line abroad' : 'line'} d={`M${HUB.x} ${HUB.y}Q${(HUB.x + x) / 2 + (y - HUB.y) * bend} ${(HUB.y + y) / 2 - (x - HUB.x) * bend} ${x} ${y}`} />)}
            {TOWNS.map(([name, x, y, side], n) => <g key={name} className={name === 'Yaoundé' ? 'town abroad' : 'town'} style={{ transitionDelay: `${n * 130}ms`, transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r="7" /><text x={x + (side === 'end' ? -20 : 20)} y={y + 6} textAnchor={side}>{name}</text></g>)}
            <g className="town hq"><circle className="halo" cx={HUB.x} cy={HUB.y} r="26" /><circle cx={HUB.x} cy={HUB.y} r="12" /><text x={HUB.x + 6} y={HUB.y + 50} textAnchor="middle">{HUB.name}</text></g>
          </svg>
        </figure>
        <dl className="tally">
          <div><dt>Main office in Lagos</dt><dd>1</dd></div>
          <div><dt>Zonal offices planned</dt><dd>{OFFICES.length}</dd></div>
          <div><dt>Office planned in Yaoundé, Cameroon</dt><dd>1</dd></div>
        </dl>
      </div>
      <img className="scene" src={school} alt="" loading="lazy" />
    </section>
  )
}

function Needs() {
  const { packages } = useSite()
  const row = useRow<HTMLUListElement>()
  return (
    <section className="needs">
      <div className="wrap centre">
        <h2>What do you need help with?</h2>
        <p className="soft">Find yours, and the package that pays for it.</p>
      </div>
      <ul className="cards" ref={row.ref} onScroll={row.look}>
        {needs(packages).map((n, i) => (
          <li key={n.need}>
            <Link to={`/scholarships/${n.cover}`}>
              <img src={NEED_ART[i]} alt="" loading="lazy" />
              <h3>{n.need}</h3>
              <p>{n.detail}.</p>
              <p className="which">{COVERS.find((c) => c.id === n.cover)!.name} package <To /></p>
            </Link>
          </li>
        ))}
      </ul>
      <div className="arrows">
        <button type="button" aria-label="Previous need" aria-disabled={row.atStart} onClick={() => row.step(-1)}><To /></button>
        <button type="button" aria-label="Next need" aria-disabled={row.atEnd} onClick={() => row.step(1)}><To /></button>
      </div>
    </section>
  )
}

/** Four tabs and one white card. Left and right arrow keys move between tabs. */
function Packages() {
  const [i, setI] = useState(0)
  const tabs = useRef<HTMLDivElement>(null)
  const id = useId()
  const packages = usePackages()
  const p = packages[i]
  function keys(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const next = (i + by + packages.length) % packages.length
    setI(next)
    ;(tabs.current!.children[next] as HTMLElement).focus()
  }
  return (
    <section className="packages-section">
      <div className="wrap">
        <div>
          <h2>Four packages,<br />one for you</h2>
          <p>Each one says who it is for, how much it pays and what it covers.</p>
          <Link className="button white" to="/scholarships">Compare all four <To /></Link>
        </div>
        <div>
          <div className="tabs" role="tablist" aria-label="Packages" ref={tabs} onKeyDown={keys}>
            {packages.map((x, n) => (
              <button key={x.id} type="button" role="tab" id={`${id}t${n}`} aria-selected={n === i} aria-controls={`${id}p`} tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}>{x.name}</button>
            ))}
          </div>
          <div className="offer" role="tabpanel" id={`${id}p`} aria-labelledby={`${id}t${i}`}>
            <p className="soft">{p.award.before}</p>
            <p className="figure">{p.award.figure}</p>
            <p className="green-note">{p.use}</p>
            {p.fee > 0 && <p className="fee">Subscription fee <b>{naira(p.fee)}</b></p>}
            <ul>{p.covers.slice(0, 3).map((c) => <li key={c}>{c}</li>)}</ul>
            <Link className="button" to={`/apply/${p.id}`}>Apply for {p.name} <To /></Link>
            <Link className="rules" to={`/scholarships/${p.id}`}>Read the rules</Link>
          </div>
        </div>
      </div>
      <img className="scene" src={room} alt="" loading="lazy" />
    </section>
  )
}

function Steps() {
  return (
    <section className="steps-section">
      <div className="wrap">
        <h2>Applying takes<br />four steps</h2>
        <ol className="steps">
          <li><h3>Choose a package</h3><p>Pick the one that matches the fee you need paid.</p></li>
          <li><h3>Fill in the form</h3><p>If you are under 18, have a parent or guardian with you.</p></li>
          <li><h3>Keep your reference</h3><p>You get a number when you send the form. Write it down.</p></li>
          <li><h3>Check your application</h3><p>Use the reference and your phone number to see the answer.</p></li>
        </ol>
        <p className="pair"><Link className="button" to="/apply">Choose a form <To /></Link><Link className="button white" to="/status">Check an application</Link></p>
      </div>
    </section>
  )
}

function Words() {
  return (
    <section className="words">
      <div className="beside both"><Zigzag /><h2>What we live by</h2><Zigzag /></div>
      <ul className="wrap">
        <li><p>Save that child, save the nation.</p><b>The ACCF motto</b></li>
        <li><p>I care 4 U</p><b>One day for the needy</b></li>
        <li><p>A trader gives a day at the market. A nurse gives a day of care.</p><b>How one day helps</b></li>
      </ul>
    </section>
  )
}

function Network() {
  return (
    <section className="network">
      <div className="panel">
        <img src={net} alt="" loading="lazy" />
        <div>
          <h2>One foundation behind<br />every kind of help</h2>
          <p>School fees are one part of it. ACCF also teaches trades, brings free medical care to communities and looks after children in need.</p>
          <ul className="chips"><li>SME school</li><li>Health outreach</li><li>Adopt a star</li><li>Family house</li></ul>
          <Link className="button white" to="/programmes">Explore the programmes <To /></Link>
        </div>
      </div>
    </section>
  )
}

function Tile({ art, to, children }: { art?: string; to: string; children: ReactNode }) {
  return <li className={art ? 'tile picture' : 'tile'}>{art && <img src={art} alt="" loading="lazy" />}<Link to={to}>{children}</Link></li>
}

function More() {
  return (
    <section className="more">
      <h2 className="wrap centre">There is more here<br />than scholarships</h2>
      <div className="wrap masonry">
        <ul><Tile art={plant} to="/skills">Learn a trade at the SME school</Tile><Tile to="/apply/sme-lifetime">Get help to start a small business of your own</Tile></ul>
        <ul><Tile to="/apply/volunteer">Give one day a month to someone in need</Tile><Tile art={star} to="/programmes#adopt-a-star">Get support for your talent</Tile></ul>
        <ul><Tile art={cup} to="/skills#exhibitions">Enter an exhibition</Tile><Tile to="/edu-loan">Borrow with an Edu-Loan and pay small small</Tile><Tile to="/programmes#health">Free medical care at health outreaches</Tile></ul>
      </div>
    </section>
  )
}
