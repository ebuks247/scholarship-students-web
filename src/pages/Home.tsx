import { Link } from 'react-router'
import { usePage } from '../ui.tsx'
import { Needs } from './Needs.tsx'
import { PackageTable } from './Scholarships.tsx'

export function Home() {
  usePage('Scholarships for students')
  return (
    <>
      <Needs />

      <section className="band">
        <div className="wrap">
          <h2>Four packages, side by side</h2>
          <PackageTable />
        </div>
      </section>

      <section className="band tint">
        <div className="wrap">
          <h2>How applying works</h2>
          <ol className="steps">
            <li><h3>Choose a package</h3><p>Pick the one that matches the fee you need paid.</p></li>
            <li><h3>Fill in the form</h3><p>If you are under 18, have a parent or guardian with you.</p></li>
            <li><h3>Keep your reference</h3><p>You get a number when you send the form. Write it down.</p></li>
            <li><h3>Check your application</h3><p>Use the reference and your phone number to see the answer.</p></li>
          </ol>
          <p><Link className="button" to="/status">Check an application</Link></p>
        </div>
      </section>

      <section className="band">
        <div className="wrap split">
          <h2>More than scholarships</h2>
          <ul className="big-links">
            <li><Link to="/skills">Learn a trade at the SME School</Link><p>Farming, music, chemicals, e-commerce, computers and entertainment.</p></li>
            <li><Link to="/skills#exhibitions">Show your work at an exhibition</Link><p>Technology, agriculture, art and craft, and talent shows.</p></li>
            <li><Link to="/programmes#adopt-a-star">Be found by Adopt a Star</Link><p>Support for talented children and young people in need.</p></li>
            <li><Link to="/programmes#health">Free health outreaches</Link><p>Medical care from volunteer doctors, nurses and counsellors.</p></li>
          </ul>
        </div>
      </section>

      <section className="give">
        <div className="wrap">
          <h2>Can you give one day a month?</h2>
          <p>One Day for the Needy asks traders, nurses, lawyers, pastors and civil servants to give a single day’s work, care or pay to someone who needs it.</p>
          <Link className="button" to="/apply/volunteer">Give your one day</Link>
        </div>
      </section>
    </>
  )
}
