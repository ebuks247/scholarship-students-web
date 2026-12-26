import { Link } from 'react-router'
import { SOCIAL, tel } from '../contact.ts'
import { useSite } from '../site.ts'
import { PageHead, To, usePage } from '../ui.tsx'
import art from '../assets/contact.webp'

export function Contact() {
  usePage('Contact us')
  const { contact } = useSite()
  return (
    <div className="contact-page">
      <PageHead title="Contact us" art={art}>
        <p>Ask about a scholarship, a programme or how you can help. Call, email or send a message here.</p>
        <Link className="button blue" to="/apply/message">Send a message <To /></Link>
      </PageHead>
      <section className="band">
        <div className="wrap contacts">
          <div>
            <h2>Call us</h2>
            {contact.phones.map((p) => <a key={p} href={tel(p)}>{p}</a>)}
          </div>
          <div>
            <h2>Email us</h2>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
          {contact.address && <div><h2>Visit our office</h2><p className="address">{contact.address}</p></div>}
        </div>
      </section>
      <section className="band tint">
        <div className="wrap split">
          <div><h2>Follow ACCF</h2>{contact.handle && <p>We are {contact.handle} on social media.</p>}</div>
          <ul className="social">
            {SOCIAL.map((s) => {
              const tile = <><svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={s.icon} /></svg><span><b>{s.name}</b>{contact.handle}</span></>
              return <li key={s.name}>{contact[s.key] ? <a href={contact[s.key]} target="_blank" rel="noopener noreferrer">{tile}</a> : <div>{tile}</div>}</li>
            })}
          </ul>
        </div>
      </section>
      <section className="band">
        <div className="wrap split">
          <h2>Already applied?</h2>
          <div className="prose">
            <p>You do not need to call to find out what happened. Your reference and phone number show the answer.</p>
            <Link className="button" to="/status">Check your application</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
