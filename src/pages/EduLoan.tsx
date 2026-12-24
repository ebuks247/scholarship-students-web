import { useId, useState } from 'react'
import { Link } from 'react-router'
import { MotionButton, PageHead, To, usePage } from '../ui.tsx'
import { Scene } from '../Scene.tsx'
import { naira } from '../../shared/settings.ts'
import { useSite } from '../site.ts'
import { Slider } from './Home.tsx'
import exam from '../assets/exam.webp'
import lesson from '../assets/lesson.webp'
import uni from '../assets/uni.webp'

export function EduLoan() {
  const { terms } = useSite().loan
  usePage('Edu-Loan')
  return (
    <>
      <PageHead title="Edu-Loan" art={<Scene name="edu-loan" alt="A girl drops coins into a wooden savings box beside her father. Next to them, piles of coins grow up to a graduation cap." />}>
        <p>Borrow for school, training or a small business, then pay it back small small.</p>
        <p className="pair"><Link className="button blue" to="/apply/edu-loan">Ask for an Edu-Loan <To /></Link><MotionButton /></p>
      </PageHead>
      <section className="band">
        <div className="wrap">
          <div className="trades-head"><h2>Open to every category</h2><p>Whatever you came to ACCF for, you can ask for a loan.</p></div>
          <ul className="trades">
            <li><img src={exam} alt="" loading="lazy" /><h3>Exam candidates</h3><p>WAEC, NECO and JAMB fees.</p></li>
            <li><img src={lesson} alt="" loading="lazy" /><h3>Secondary school pupils</h3><p>School fees, asked for by a parent or guardian.</p></li>
            <li><img src={uni} alt="" loading="lazy" /><h3>Higher education students</h3><p>University, polytechnic or college of education.</p></li>
            <li><Scene name="computer" alt="" /><h3>Skills learners</h3><p>Training in a trade.</p></li>
            <li><Scene name="business" alt="" /><h3>Small business owners</h3><p>Money to start or run a business.</p></li>
            <li><Scene name="education" alt="" /><h3>Schools</h3><p>What a school needs for its pupils.</p></li>
          </ul>
        </div>
      </section>
      <SmallSmall />
      <section className="band loan-steps">
        <div className="wrap">
          <h2>How it works</h2>
          <ol className="steps">
            <li><h3>Send a request</h3><p>Say how much you need and how you want to pay it back.</p></li>
            <li><h3>Check the answer</h3><p>Use your reference and phone number to see what ACCF decides.</p></li>
            <li><h3>Agree the terms</h3><p>Read the amount, any charges and the payment dates before you sign.</p></li>
            <li><h3>Pay small small</h3><p>Pay a little at a time until the loan is finished.</p></li>
          </ol>
          {terms ? <p className="notice"><b>Loan terms.</b> {terms}</p> : <p className="notice"><b>Loan terms are not ready yet.</b> ACCF has still to set how much it lends, any charges and how long you have to pay. You can send a request now, and it does not commit you to anything.</p>}
        </div>
      </section>
      <section className="band tint">
        <div className="wrap two-ways">
          <div><h2>Scholarship</h2><p>A grant for your fees. You do not pay it back.</p><Link className="button white" to="/scholarships">See the scholarships</Link></div>
          <div><h2>Edu-Loan</h2><p>Borrowed money. You pay all of it back, a little at a time.</p><Link className="button" to="/apply/edu-loan">Ask for an Edu-Loan</Link></div>
        </div>
      </section>
    </>
  )
}

const TIMES = [['Every day', 'days', 10, 180, 60], ['Every week', 'weeks', 4, 52, 20], ['Every month', 'months', 2, 24, 6]] as const

/** Splits an amount into equal payments. It leaves out charges. */
function SmallSmall() {
  const { terms } = useSite().loan
  const [amount, setAmount] = useState(100000)
  const [i, setI] = useState(1)
  const [count, setCount] = useState<number>(TIMES[1][4])
  const id = useId()
  const [often, unit, min, max] = TIMES[i]
  return (
    <section className="calculator loan">
      <div className="wrap">
        <div>
          <h2>See what small<br />small looks like</h2>
          <p className="soft">Pick an amount and how you would like to pay.</p>
          <Slider id={`${id}a`} label="How much do you want to borrow?" value={amount} show={naira(amount)} min={10000} max={1000000} step={10000} onChange={setAmount} />
          <fieldset className="choice">
            <legend>How often will you pay?</legend>
            <div className="tabs">{TIMES.map((t, n) => <button key={t[0]} type="button" aria-pressed={n === i} onClick={() => { setI(n); setCount(t[4]) }}>{t[0]}</button>)}</div>
          </fieldset>
          <Slider id={`${id}n`} label="For how long?" value={count} show={`${count} ${unit}`} min={min} max={max} step={1} onChange={setCount} />
        </div>
        <div className="result-card">
          <div aria-live="polite">
            <p>To pay back {naira(amount)}, you pay about</p>
            <p className="amount">{naira(Math.ceil(amount / count))}</p>
            <p className="hand">{often.toLowerCase()}</p>
            <p className="gold-text">for {count} {unit}</p>
          </div>
          <p className="pair"><Link className="button white" to={`/apply/edu-loan?amount=${amount}&often=${often.replace(' ', '+')}&instalment=${Math.ceil(amount / count)}`}>Ask for this loan <To /></Link></p>
        </div>
        <p className="fine">An example, not an offer. It leaves out any charges{terms ? '. Read the loan terms below.' : ', because ACCF has not set its loan terms yet.'}</p>
      </div>
    </section>
  )
}
