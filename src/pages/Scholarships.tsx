import { Link, useParams } from 'react-router'
import { PACKAGES } from '../content.ts'
import { PageHead, Sheet, usePage } from '../ui.tsx'
import { NotFound } from './Info.tsx'

export function PackageTable() {
  return (
    <table className="packages">
      <thead><tr><th>Package</th><th>What it is for</th><th>Award</th><th>How often</th><th><span className="sr">Apply</span></th></tr></thead>
      <tbody>
        {PACKAGES.map((p) => (
          <tr key={p.id}>
            <th scope="row"><Link to={`/scholarships/${p.id}`}><i className={`swatch ${p.id}`} />{p.name}</Link></th>
            <td data-l="For">{p.short}</td>
            <td data-l="Award"><b>{p.limit}</b></td>
            <td data-l="How often">{p.use}</td>
            <td><Link className="button small" to={`/apply/${p.id}`}>Apply<span className="sr"> for {p.name}</span></Link></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Scholarships() {
  usePage('Scholarships')
  return (
    <>
      <PageHead title="Scholarships">
        <p>The Afro-Child Caregivers Scholarship Scheme, called ACCESS, has four packages. Open one to see what it covers and the rules.</p>
      </PageHead>
      <section className="band">
        <div className="wrap shelf">
          {PACKAGES.map((p) => (
            <Link key={p.id} className={p.id} to={`/scholarships/${p.id}`} aria-label={`${p.name} Package: ${p.short}. ${p.limit}`}>
              <Sheet pack={p} />
            </Link>
          ))}
        </div>
      </section>
      <section className="band tint">
        <div className="wrap prose">
          <h2>Entry forms and tickets</h2>
          <p>ACCF raises part of the scholarship money from the entry forms it sells, and the rest from sponsors, partners and the public. This website does not take any payment. If your package needs a paid entry ticket, ACCF will tell you after you apply.</p>
        </div>
      </section>
    </>
  )
}

export function Package() {
  const { id } = useParams()
  const p = PACKAGES.find((x) => x.id === id)
  usePage(p ? `${p.name} Package` : 'Page not found')
  if (!p) return <NotFound />
  return (
    <>
      <section className={`package-head ${p.id}`}>
        <div className="wrap">
          <div>
            <h1>{p.name} Package</h1>
            <p className="lead">{p.intro}</p>
            <Link className="button" to={`/apply/${p.id}`}>Apply for {p.name}</Link>
          </div>
          <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap two">
          <div><h2>What it covers</h2><ul className="ticks">{p.covers.map((c) => <li key={c}>{c}</li>)}</ul></div>
          <div><h2>The rules</h2><ul className="ticks">{p.rules.map((c) => <li key={c}>{c}</li>)}</ul></div>
        </div>
      </section>
      <section className="band tint">
        <div className="wrap">
          <h2>Other packages</h2>
          <ul className="inline-links">
            {PACKAGES.filter((x) => x !== p).map((x) => (
              <li key={x.id}><Link to={`/scholarships/${x.id}`}><i className={`swatch ${x.id}`} />{x.name}</Link> {x.short}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
