import { Link } from 'react-router'
import { AIMS, OFFICES, POSE, PROGRAMMES } from '../content.ts'
import { EXHIBITIONS, FORMS, SME_DEPARTMENTS } from '../../shared/forms.ts'
import { PageHead, usePage } from '../ui.tsx'

export function Programmes() {
  usePage('Programmes')
  return (
    <>
      <PageHead title="Programmes" tone="platinum">
        <p>ACCF works on health, education and personal development, for people who are too often left out.</p>
      </PageHead>
      <div className="wrap rows">
        {PROGRAMMES.map((p) => (
          <section key={p.id} id={p.id}>
            <h2>{p.name}</h2>
            <div>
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
  usePage('Skills and exhibitions')
  return (
    <>
      <PageHead title="Skills and exhibitions" tone="gold">
        <p>ACCF’s small and medium enterprise (SME) centres are planned for each zonal office, to teach skills and help young people start businesses.</p>
      </PageHead>
      <section className="band">
        <div className="wrap split">
          <div><h2>SME School</h2><p>Part of the <Link to="/scholarships/platinum">Platinum Package</Link>.</p><Link className="button" to="/apply/sme-school">Apply to the SME School</Link></div>
          <ul className="departments">{SME_DEPARTMENTS.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      </section>
      <section className="band tint" id="exhibitions">
        <div className="wrap split">
          <div><h2>Exhibitions</h2><p>Bring an invention, a harvest, a craft or a performance.</p><Link className="button" to="/apply/exhibition">Enter an exhibition</Link></div>
          <dl className="exhibitions">{EXHIBITIONS.map((e) => <div key={e.code}><dt>{e.code}</dt><dd>{e.name}</dd></div>)}</dl>
        </div>
      </section>
      <section className="band">
        <div className="wrap split">
          <h2>Lifetime SME Package</h2>
          <div className="prose">
            <p>ACCF helps you start a small business. Once the starting capital has been raised, you manage it and own it completely.</p>
            <p>Part of the <Link to="/scholarships/platinum">Platinum Package</Link>, from ₦1,000,000 to ₦2,500,000.</p>
            <Link className="button" to="/apply/sme-lifetime">Apply for the Lifetime Package</Link>
          </div>
        </div>
      </section>
    </>
  )
}

export function GetInvolved() {
  usePage('Get involved')
  return (
    <>
      <PageHead title="Get involved" tone="bronze">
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
  usePage('About ACCF')
  return (
    <>
      <PageHead title="About ACCF">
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
            <p>The headquarters is in Abuja. Zonal offices are planned in {OFFICES.slice(0, -1).join(', ')} and {OFFICES.at(-1)}, with an office in Yaoundé, Cameroon.</p>
            <p>ACCF aims to work with government, exam bodies, schools, traditional rulers, religious organisations, the media and other charities.</p>
            <Link className="button" to="/apply/message">Send a message</Link>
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
