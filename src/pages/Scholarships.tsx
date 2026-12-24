import { Link, useParams } from 'react-router'
import { PACKAGES } from '../content.ts'
import { GoLink, PageHead, usePage } from '../ui.tsx'
import { ART } from './Home.tsx'
import { NotFound } from './Info.tsx'

export function PackageTable() {
  return (
    <table className="packages">
      <thead><tr><th>Package</th><th>What it is for</th><th>Award</th><th>How often</th><th><span className="sr">Apply</span></th></tr></thead>
      <tbody>
        {PACKAGES.map((p) => (
          <tr key={p.id}>
            <th scope="row"><Link to={`/scholarships/${p.id}`}>{p.name}</Link></th>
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
      <section className="wrap shelf">
        {PACKAGES.map((p) => (
          <article key={p.id} className={`card ${p.id}`}>
            <div>
              <h2>{p.name} Package</h2>
              <p>{p.short}</p>
              <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
              <GoLink to={`/scholarships/${p.id}`}>See {p.name}</GoLink>
            </div>
            <img src={ART[p.id]} alt="" />
          </article>
        ))}
      </section>
      <section className="band">
        <div className="wrap">
          <h2>Side by side</h2>
          <PackageTable />
        </div>
      </section>
      <section className="wrap">
        <div className="care plain">
          <div>
            <h2>Entry forms and tickets</h2>
            <p>ACCF raises part of the scholarship money from the entry forms it sells, and the rest from sponsors, partners and the public. This website does not take any payment. If your package needs a paid entry ticket, ACCF will tell you after you apply.</p>
          </div>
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
      <PageHead title={`${p.name} Package`} tone={p.id} art={ART[p.id]}>
        <p>{p.intro}</p>
        <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
        <Link className="button" to={`/apply/${p.id}`}>Apply for {p.name}</Link>
      </PageHead>
      <section className="band">
        <div className="wrap two">
          <div><h2>What it covers</h2><ul className="ticks">{p.covers.map((c) => <li key={c}>{c}</li>)}</ul></div>
          <div><h2>The rules</h2><ul className="ticks">{p.rules.map((c) => <li key={c}>{c}</li>)}</ul></div>
        </div>
      </section>
      <section className="wrap others">
        <h2>Other packages</h2>
        <ul>
          {PACKAGES.filter((x) => x !== p).map((x) => (
            <li key={x.id} className={`card ${x.id}`}><h3>{x.name}</h3><p>{x.short}</p><GoLink to={`/scholarships/${x.id}`}>See {x.name}</GoLink></li>
          ))}
        </ul>
      </section>
    </>
  )
}
