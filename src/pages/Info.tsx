import { Link } from 'react-router'
import { AIMS, EXHIBITION_GUIDE, OFFICES, POSE, PROGRAMMES, TRADE_SCENES } from '../content.ts'
import { EXHIBITIONS, FORMS, SME_DEPARTMENTS } from '../../shared/forms.ts'
import { describe, type Settings } from '../../shared/settings.ts'
import { useSite } from '../site.ts'
import { Scene } from '../Scene.tsx'
import { MotionButton, PageHead, usePage } from '../ui.tsx'
import lesson from '../assets/lesson.webp'

export function Programmes() {
  usePage('Programmes')
  return (
    <>
      <PageHead title="Programmes">
        <p>ACCF works on health, education and personal development, for people who are too often left out.</p>
        <MotionButton />
      </PageHead>
      <div className="wrap rows pictured">
        {PROGRAMMES.map((p) => (
          <section key={p.id} id={p.id}>
            <Scene name={p.id} alt={p.alt} />
            <div>
              <h2>{p.name}</h2>
              <p>{p.text}</p>
              {p.points && <ul className="ticks">{p.points.map((x) => <li key={x}>{x}</li>)}</ul>}
              {p.id === 'adopt-a-star' && (
                <p className="notice"><b>Keeping children safe.</b> To adopt a star means to support their training, never to take a child home. A child may not live with a sponsor unless the arrangement is legally sealed and approved by the relevant government agencies.</p>
              )}
              <Link className="button" to={p.link.to}>{p.link.label}</Link>
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

export function Skills() {
  const site = useSite()
  usePage('Skills and exhibitions')
  return (
    <>
      <PageHead title="Skills and exhibitions">
        <p>ACCF’s small and medium enterprise (SME) centres are planned for each zonal office, to teach skills and help young people start businesses.</p>
        <MotionButton />
      </PageHead>
      <section className="band">
        <div className="wrap">
          <div className="trades-head"><h2>SME school</h2><p>Six trades. Part of the <Link to="/scholarships/platinum">Platinum package</Link>.</p><Link className="button" to="/apply/sme-school">Apply to the SME school</Link></div>
          <ul className="trades">{SME_DEPARTMENTS.map((d, i) => <li key={d}><Scene name={TRADE_SCENES[i].scene} alt={TRADE_SCENES[i].alt} /><h3>{d}</h3></li>)}</ul>
        </div>
      </section>
      <section className="band tint" id="exhibitions">
        <div className="wrap split">
          <div><h2>Exhibitions</h2><p>Bring an invention, a harvest, a craft or a performance. Open any one to read what it is, in simple English and in Pidgin.</p>{EXHIBITIONS.every((e) => !site.exhibitions[e.code].date) && <p>ACCF has not announced dates or places yet.</p>}<Link className="button" to="/apply/exhibition">Enter an exhibition</Link><Scene name="exhibition" alt="Two pupils show a small wind turbine that lights a bulb at an exhibition stand." /></div>
          {/* Two separate columns, so that opening a card moves only the cards under it. */}
          <div className="exhibition-columns">
            {[0, 1].map((side) => <ul key={side}>{EXHIBITIONS.filter((_, i) => i % 2 === side).map((e) => <Exhibition key={e.code} {...e} {...site.exhibitions[e.code]} />)}</ul>)}
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap split half">
          <Scene name="business" alt="A shop owner waves in front of a small shop with full shelves and an open sign." />
          <div className="prose">
            <h2>Lifetime SME package</h2>
            <p>ACCF helps you start a small business. Once the starting capital has been raised, you manage it and own it completely.</p>
            <p>Part of the <Link to="/scholarships/platinum">Platinum package</Link>, from {describe('platinum', site).limit}.</p>
            <Link className="button" to="/apply/sme-lifetime">Apply for the Lifetime package</Link>
          </div>
        </div>
      </section>
    </>
  )
}

/** One exhibition card. Its explanation drops down inside the card. */
function Exhibition({ code, name, date, place }: (typeof EXHIBITIONS)[number] & Settings['exhibitions']['ACTS']) {
  const g = EXHIBITION_GUIDE[code]
  return (
    <li>
      <h3>{code}</h3>
      <p>{name}</p>
      {(date || place) && <p className="when">{[date, place].filter(Boolean).join(', ')}</p>}
      <details>
        <summary>What is {code}?</summary>
        <div className="explained">
          <p>{g.text}</p>
          <div className="pidgin" lang="pcm"><h4>For Pidgin</h4><p>{g.pidgin}</p></div>
          <div><h4>Who it is for</h4><ul className="ticks">{g.who.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>What you can show</h4><ul className="ticks">{g.bring.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <Link className="button small" to={`/apply/exhibition?exhibition=${encodeURIComponent(`${code}: ${name}`)}`}>Enter {code}</Link>
        </div>
      </details>
    </li>
  )
}

export function GetInvolved() {
  usePage('Get involved')
  return (
    <>
      <PageHead title="Get involved">
        <p>Everyone who works on ACCF’s health programmes is a volunteer. You can give time, skills or sponsorship.</p>
      </PageHead>
      <div className="wrap rows">
        {FORMS.filter((f) => f.group === 'Join and help').map((f) => (
          <section key={f.id}>
            <h2>{f.title}</h2>
            <div><p>{f.summary}</p><Link className="button" to={`/apply/${f.id}`}>Open the form</Link></div>
          </section>
        ))}
      </div>
      <section className="band tint">
        <div className="wrap prose">
          <h2>Where the money comes from</h2>
          <p><b>Education programmes</b> are funded by entry forms, sponsors, the public and partner organisations.</p>
          <p><b>Charity programmes</b> are funded by public campaigns and by donors, agencies and organisations.</p>
          <p>This website does not take donations yet. To sponsor a programme, <Link to="/apply/message">send ACCF a message</Link>.</p>
        </div>
      </section>
    </>
  )
}

export function About() {
  usePage('About us')
  return (
    <>
      <PageHead title="About us" art={lesson}>
        <p>Afro-Child Caregivers Foundation was founded to extend a caring hand to disadvantaged African children, and to give every child an equal chance at health, education and personal development.</p>
      </PageHead>
      <section className="band">
        <div className="wrap split">
          <h2>What we want to do</h2>
          <ul className="ticks">{AIMS.map((a) => <li key={a}>{a}</li>)}</ul>
        </div>
      </section>
      <section className="band tint">
        <div className="wrap split">
          <div><h2>How we do it</h2><p>Every programme follows the same action plan, called POSE.</p></div>
          <dl className="exhibitions pose">{POSE.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </section>
      <section className="band">
        <div className="wrap split">
          <h2>What we stand by</h2>
          <ul className="ticks">
            <li>ACCF takes no part in politics and may not be used for political ends.</li>
            <li>Everyone has equal opportunity, and ACCF aims to reflect that diversity at every level.</li>
            <li>No one is unjustly treated differently because of age, religion or belief, ethnicity, disability, gender, sexual orientation or any other irrelevant ground.</li>
          </ul>
        </div>
      </section>
      <section className="band tint">
        <div className="wrap split">
          <h2>Where we will be</h2>
          <div className="prose">
            <p>The main office is in Lagos. Zonal offices are planned in {OFFICES.slice(0, -1).join(', ')} and {OFFICES.at(-1)}, with an office in Yaoundé, Cameroon.</p>
            <p>ACCF aims to work with government, exam bodies, schools, traditional rulers, religious organisations, the media and other charities.</p>
            <Link className="button" to="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  )
}

export function Privacy() {
  usePage('Your information')
  return (
    <>
      <PageHead title="Your information"><p>What happens to the details you type into this website.</p></PageHead>
      <section className="band">
        <div className="wrap prose">
          <h2>What we keep</h2>
          <p>Only what you type into a form: your name, contact details, date of birth and your answers. If you are under 18 we also keep your parent or guardian’s name and phone number.</p>
          <h2>Who can see it</h2>
          <p>ACCF staff who handle applications. Anyone who has both your reference and your phone number can see the status of your application and any message from ACCF, but not the form itself.</p>
          <h2>Paying the subscription fee</h2>
          <p>You pay on a page that belongs to Paystack, a payment company. ACCF never sees your card or bank details. We give Paystack your reference, the amount and your email address if you gave one, and we keep a record that you paid.</p>
          <h2>Changing or removing it</h2>
          <p><Link to="/apply/message">Send ACCF a message</Link> with your reference to correct your details or ask for them to be deleted.</p>
          <h2>Cookies</h2>
          <p>The site sets no cookies for visitors. Staff get one cookie that keeps them signed in.</p>
        </div>
      </section>
    </>
  )
}

export function NotFound() {
  usePage('Page not found')
  return (
    <PageHead title="This page does not exist">
      <p>The address may be mistyped, or the page may have moved. <Link to="/">Go to the home page</Link> or <Link to="/apply">see all the forms</Link>.</p>
    </PageHead>
  )
}
