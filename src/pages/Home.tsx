import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { NEEDS, OFFICES, PACKAGES, type Cover } from '../content.ts'
import { CAMEROON, NEIGHBOURS, NIGERIA } from '../map.ts'
import { To, Zigzag, usePage, useRow, useSeen } from '../ui.tsx'
import bag from '../assets/bag.webp'
import coins from '../assets/coins.webp'
import cup from '../assets/cup.webp'
import cupWide from '../assets/cup-w.webp'
import exam from '../assets/exam.webp'
import hero from '../assets/hero.webp'
import heroSmall from '../assets/hero-m.webp'
import net from '../assets/net.webp'
import plant from '../assets/plant.webp'
import room from '../assets/room.webp'
import sand from '../assets/sand.webp'
import school from '../assets/school.webp'
import silver from '../assets/silver.webp'
import star from '../assets/star.webp'
import uni from '../assets/uni.webp'

export const ART: Record<Cover, string> = { bronze: exam, silver, gold: bag, platinum: cupWide }

/** One picture for each need, in the order of NEEDS. */
const NEED_ART = [exam, uni, silver, bag, room, cupWide, plant]

export function Home() {
  usePage('Scholarships for students')
  return (
    <>
      <section className="hero">
        <picture><source media="(max-width: 760px)" srcSet={heroSmall} /><img src={hero} alt="" fetchPriority="high" /></picture>
        <div className="hero-text">
          <h1>Get help paying for school</h1>
          <p>Scholarships from ACCF for exam fees, secondary school and university.</p>
        </div>
        <Link className="button blue" to="/scholarships">See the scholarships <To /></Link>
        <span className="scroll-hint" aria-hidden="true">Scroll to explore</span>
      </section>
      <div className="above-hero">
        <Numbers />
        <Gold />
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

const ICONS = {
  layers: 'M12 3 2.5 8 12 13l9.5-5L12 3ZM3 12.5l9 4.700 9-4.700M3 17l9 4.700L21 17',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 16V8l6 8V8M7 11h10M7 13.5h10',
  form: 'M6 2.5h8l5 5v14H6v-19ZM14 2.5v5h5M9 12h7M9 16h7',
  tool: 'M14 6.5a4.5 4.5 0 0 1 6-4l-3 3 1.5 1.5 3-3a4.5 4.5 0 0 1-6 5.5L7 18.200a2 2 0 1 1-2.800-2.800L14 6.5Z',
}

const NUMBERS: [keyof typeof ICONS, string, string][] = [
  ['layers', '4', 'Scholarship packages'],
  ['coin', '₦2,500,000', 'Largest award'],
  ['form', '9', 'Forms you can send online'],
  ['tool', '6', 'Trades at the SME school'],
]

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

function Numbers() {
  const [ref, seen] = useSeen<HTMLDListElement>()
  return (
    <section className="numbers" aria-label="ACCF scholarships in numbers">
      <dl className="wrap" ref={ref}>
        {NUMBERS.map(([icon, value, label]) => (
          <div key={label}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[icon]} /></svg>
            <dt>{label}</dt>
            <dd><Rolling value={value} on={seen} /></dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Gold() {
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
              <div><dt>Largest award</dt><dd>₦1,000,000</dd></div>
              <div><dt>School, WAEC and NECO fees</dt><dd>SSS 1 to 3</dd></div>
              <div><dt>You can apply from</dt><dd>Any level</dd></div>
              <div><dt>One ticket for each entry</dt><dd>No limit</dd></div>
            </dl>
            <Link className="button" to="/scholarships/gold">Explore Gold <To /></Link>
          </div>
        </div>
        <p className="fine">Gold awards start at ₦500,000. Take Me To School money goes straight to your school, never out in cash.</p>
      </div>
    </section>
  )
}

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`

/** Type of help from the size of the fee. The limits are the ones in the package rules. */
function Calculator() {
  const [fee, setFee] = useState(600000)
  const [levels, setLevels] = useState(3)
  const id = useId()
  const p = PACKAGES.find((x) => x.id === (fee <= 100000 ? 'bronze' : fee <= 500000 ? 'silver' : 'gold'))!
  const gold = p.id === 'gold'
  return (
    <section className="calculator">
      <div className="wrap">
        <div>
          <h2>Enter the fee,<br />find the package</h2>
          <p className="soft">Move the slider to the amount you need help with.</p>
          <Slider id={`${id}fee`} label="How much is the fee?" value={fee} show={naira(fee)} min={10000} max={1000000} step={10000} onChange={setFee} />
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
            <p className="gold-text">{gold ? `${naira(Math.round(fee / levels))} for each level` : p.id === 'silver' ? '₦100,000' : 'up to three times'}</p>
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

function Slider({ id, label, value, show, onChange, ...range }: { id: string; label: string; value: number; show: string; min: number; max: number; step: number; onChange: (n: number) => void }) {
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label><output htmlFor={id}>{show}</output>
      <input id={id} type="range" {...range} value={value} aria-valuetext={show} onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--at': `${((value - range.min) / (range.max - range.min)) * 100}%` } as CSSProperties} />
    </div>
  )
}

const TOWNS: [string, number, number, 'end' | 'start'][] = [
  ['Lagos', 326, 428, 'start'], ['Enugu', 536, 431, 'start'], ['Jos', 607, 254, 'start'], ['Bayelsa', 473, 510, 'end'],
  ['Kano', 588, 148, 'end'], ['Maiduguri', 825, 157, 'end'], ['Yaoundé', 741, 564, 'end'],
]

function Places() {
  return (
    <section className="places">
      <div className="wrap">
        <div className="beside"><h2>Offices planned<br />across Nigeria</h2><Zigzag /></div>
        <figure className="map">
          <svg viewBox="150 20 900 600" role="img" aria-label={`Map of Nigeria. Headquarters in Abuja. Zonal offices planned in ${OFFICES.join(', ')}, and an office in Yaoundé, Cameroon.`}>
            <path className="far" d={NEIGHBOURS} /><path className="near" d={CAMEROON} /><path className="home" d={NIGERIA} />
            {TOWNS.map(([, x, y]) => <path key={x} className="line" d={`M536 298Q${(536 + x) / 2 + (y - 298) * 0.16} ${(298 + y) / 2 - (x - 536) * 0.16} ${x} ${y}`} />)}
            {TOWNS.map(([name, x, y, side]) => <g key={name} className="town"><circle cx={x} cy={y} r="7" /><text x={x + (side === 'end' ? -20 : 20)} y={y + 6} textAnchor={side}>{name}</text></g>)}
            <g className="town hq"><circle className="halo" cx="536" cy="298" r="26" /><circle cx="536" cy="298" r="12" /><text x="516" y="272" textAnchor="end">Abuja</text></g>
          </svg>
        </figure>
        <dl className="tally">
          <div><dt>Headquarters in Abuja</dt><dd>1</dd></div>
          <div><dt>Zonal offices planned</dt><dd>{OFFICES.length}</dd></div>
          <div><dt>Office planned in Yaoundé, Cameroon</dt><dd>1</dd></div>
        </dl>
      </div>
      <img className="scene" src={school} alt="" loading="lazy" />
    </section>
  )
}

function Needs() {
  const row = useRow<HTMLUListElement>()
  return (
    <section className="needs">
      <div className="wrap centre">
        <h2>What do you need help with?</h2>
        <p className="soft">Find yours, and the package that pays for it.</p>
      </div>
      <ul className="cards" ref={row.ref} onScroll={row.look}>
        {NEEDS.map((n, i) => (
          <li key={n.need}>
            <Link to={`/scholarships/${n.cover}`}>
              <img src={NEED_ART[i]} alt="" loading="lazy" />
              <h3>{n.need}</h3>
              <p>{n.details[0]}.</p>
              <p className="which">{PACKAGES.find((p) => p.id === n.cover)!.name} package <To /></p>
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
  const p = PACKAGES[i]
  function keys(e: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const next = (i + by + PACKAGES.length) % PACKAGES.length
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
            {PACKAGES.map((x, n) => (
              <button key={x.id} type="button" role="tab" id={`${id}t${n}`} aria-selected={n === i} aria-controls={`${id}p`} tabIndex={n === i ? 0 : -1} onClick={() => setI(n)}>{x.name}</button>
            ))}
          </div>
          <div className="offer" role="tabpanel" id={`${id}p`} aria-labelledby={`${id}t${i}`}>
            <p className="soft">{p.award.before}</p>
            <p className="figure">{p.award.figure}</p>
            <p className="green-note">{p.use}</p>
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
        <ul><Tile art={cup} to="/skills#exhibitions">Enter an exhibition</Tile><Tile to="/programmes#health">Free medical care at health outreaches</Tile></ul>
      </div>
    </section>
  )
}
