import { Link, useParams } from 'react-router'
import { naira } from '../../shared/settings.ts'
import { usePackages, useSite } from '../site.ts'
import { PageHead, To, usePage } from '../ui.tsx'
import { ART } from './Home.tsx'
import { NotFound } from './Info.tsx'

const fee = (n: number) => (n ? naira(n) : 'None')

export function PackageTable() {
  const packages = usePackages()
  return (
    <table className="packages">
      <thead><tr><th>Package</th><th>What it is for</th><th>Award</th><th>Subscription fee</th><th>How often</th><th><span className="sr">Apply</span></th></tr></thead>
      <tbody>
        {packages.map((p) => (
          <tr key={p.id}>
            <th scope="row"><Link to={`/scholarships/${p.id}`}>{p.name}</Link></th>
            <td data-l="For">{p.short}</td>
            <td data-l="Award"><b>{p.limit}</b></td>
            <td data-l="Fee"><b>{fee(p.fee)}</b></td>
            <td data-l="How often">{p.use}</td>
            <td><Link className="button small" to={`/apply/${p.id}`}>Apply<span className="sr"> for {p.name}</span></Link></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Scholarships() {
  const packages = usePackages()
  const { payOnline } = useSite()
  usePage('Scholarships')
  return (
    <>
      <PageHead title="Scholarships">
        <p>The Afro-Child Caregivers Scholarship Scheme, called ACCESS, has four packages. Open one to see what it covers and the rules.</p>
      </PageHead>
        <section className="wrap shelf">
          {packages.map((p) => (
            <Link key={p.id} to={`/scholarships/${p.id}`} className={p.id}>
              <img src={ART[p.id]} alt="" />
              <h2>{p.name} package</h2>
              <p>{p.short}</p>
              <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
              <p className="fee">Subscription fee <b>{fee(p.fee)}</b></p>
            </Link>
          ))}
        </section>
        <section className="band">
          <div className="wrap">
            <h2>Side by side</h2>
            <PackageTable />
          </div>
        </section>
        <section className="band tint">
          <div className="wrap prose">
            <h2>Fees and entry tickets</h2>
            <p>Each package has a subscription fee, shown above. {payOnline === 'off' ? 'ACCF will tell you how to pay after you apply.' : 'You pay it online with Paystack after you send your form.'}</p>
            <p>ACCF raises part of the scholarship money from the entry forms it sells, and the rest from sponsors, partners and the public.</p>
          </div>
        </section>
    </>
  )
}

export function Package() {
  const { id } = useParams()
  const packages = usePackages()
  const p = packages.find((x) => x.id === id)
  usePage(p ? `${p.name} package` : 'Page not found')
  if (!p) return <NotFound />
  return (
    <>
      <PageHead title={`${p.name} package`} art={ART[p.id]}>
        <p>{p.intro}</p>
        <p className="figure"><span>{p.award.before}</span>{p.award.figure}</p>
        <p className="fee">Subscription fee <b>{fee(p.fee)}</b></p>
        <Link className="button blue" to={`/apply/${p.id}`}>Apply for {p.name} <To /></Link>
      </PageHead>
        <section className="band">
          <div className="wrap two">
            <div><h2>What it covers</h2><ul className="ticks">{p.covers.map((c) => <li key={c}>{c}</li>)}</ul></div>
            <div><h2>The rules</h2><ul className="ticks">{p.rules.map((c) => <li key={c}>{c}</li>)}</ul></div>
          </div>
        </section>
        <section className="band tint">
          <div className="wrap">
            <h2>Other packages</h2>
            <ul className="others">
              {packages.filter((x) => x !== p).map((x) => (
                <li key={x.id}><Link to={`/scholarships/${x.id}`}><img src={ART[x.id]} alt="" /><b>{x.name}</b><span>{x.short}</span></Link></li>
              ))}
            </ul>
          </div>
        </section>
    </>
  )
}
