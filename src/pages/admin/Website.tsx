import { EXHIBITIONS, FORMS } from '../../../shared/forms.ts'
import { COVERS, type Package, type Settings } from '../../../shared/settings.ts'
import { Field, Money, SettingsPage } from './parts.tsx'

const lines = (list: string[]) => list.join('\n')
const split = (text: string) => text.split('\n')

export const Packages = () => (
  <SettingsPage section="packages" title="Packages and fees" intro="A new fee or amount changes on every page and in the form at once. People who have already applied keep the fee they saw.">
    {(value, change, errors) => COVERS.map(({ id, name }) => {
      const p = value[id]
      const set = (part: Partial<Package>) => change({ [id]: { ...p, ...part } })
      const at = (key: keyof Package) => ({ id: `${id}-${key}`, error: errors[`${id}.${key}`] })
      return (
        <fieldset className="sheet" key={id}>
          <legend>{name}</legend>
          <div className="three-up">
            <Money {...at('fee')} label="Subscription fee (₦)" value={p.fee} onChange={(fee) => set({ fee })} />
            <Money {...at('min')} label="Smallest award (₦)" value={p.min} onChange={(min) => set({ min })} />
            <Money {...at('max')} label="Largest award (₦)" value={p.max} onChange={(max) => set({ max })} />
          </div>
          <div className="two-up">
            <Field {...at('short')} label="What it is for, in a few words" value={p.short} onChange={(short) => set({ short })} />
            <Field {...at('use')} label="How often people can use it" value={p.use} onChange={(use) => set({ use })} />
          </div>
          <Field {...at('intro')} label="Introduction" rows={2} value={p.intro} onChange={(intro) => set({ intro })} />
          <div className="two-up">
            <Field {...at('covers')} label="What it covers" hint="One on each line." rows={6} value={lines(p.covers)} onChange={(v) => set({ covers: split(v) })} />
            <Field {...at('rules')} label="The rules" hint="One on each line. The award amounts are added for you." rows={6} value={lines(p.rules)} onChange={(v) => set({ rules: split(v) })} />
          </div>
        </fieldset>
      )
    })}
  </SettingsPage>
)

export const ExhibitionDates = () => (
  <SettingsPage section="exhibitions" title="Exhibition dates" intro="Leave a box empty until it is settled. What you write shows on the card of that exhibition.">
    {(value, change, errors) => (
      <div className="sheet">
        {EXHIBITIONS.map(({ code, name }) => {
          const set = (part: Partial<Settings['exhibitions']['ACTS']>) => change({ [code]: { ...value[code], ...part } })
          return (
            <fieldset key={code}>
              <legend>{code}</legend>
              <p className="soft">{name}</p>
              <div className="two-up">
                <Field id={`${code}-date`} label="Date" placeholder="For example 14 March 2027" value={value[code].date} error={errors[`${code}.date`]} onChange={(date) => set({ date })} />
                <Field id={`${code}-place`} label="Place" value={value[code].place} error={errors[`${code}.place`]} onChange={(place) => set({ place })} />
              </div>
            </fieldset>
          )
        })}
      </div>
    )}
  </SettingsPage>
)

export const LoanTerms = () => (
  <SettingsPage section="loan" title="Edu-Loan terms" intro="Say how much ACCF lends, any charges, how long people have to pay and who the lender is. While this is empty, the page says the terms are not ready.">
    {(value, change, errors) => (
      <div className="sheet"><Field id="terms" label="Loan terms" rows={10} value={value.terms} error={errors.terms} onChange={(terms) => change({ terms })} /></div>
    )}
  </SettingsPage>
)

export const ContactDetails = () => (
  <SettingsPage section="contact" title="Contact details" intro="These show on the Contact us page and at the foot of every page.">
    {(value, change, errors) => {
      const at = (key: keyof Settings['contact']) => ({ id: key, error: errors[key] })
      return (
        <div className="sheet">
          <div className="two-up">
            <Field {...at('phones')} label="Phone numbers" hint="One on each line." rows={3} value={lines(value.phones)} onChange={(v) => change({ phones: split(v) })} />
            <Field {...at('address')} label="Office address" hint="Not shown while it is empty." rows={3} value={value.address} onChange={(address) => change({ address })} />
          </div>
          <div className="two-up">
            <Field {...at('email')} label="Email address" type="email" value={value.email} onChange={(email) => change({ email })} />
            <Field {...at('handle')} label="Social media name" value={value.handle} onChange={(handle) => change({ handle })} />
            <Field {...at('facebook')} label="Facebook link" type="url" value={value.facebook} onChange={(facebook) => change({ facebook })} />
            <Field {...at('instagram')} label="Instagram link" type="url" value={value.instagram} onChange={(instagram) => change({ instagram })} />
            <Field {...at('x')} label="X link" type="url" value={value.x} onChange={(x) => change({ x })} />
            <Field {...at('tiktok')} label="TikTok link" type="url" value={value.tiktok} onChange={(tiktok) => change({ tiktok })} />
          </div>
        </div>
      )
    }}
  </SettingsPage>
)

export const Announcement = () => (
  <SettingsPage section="notice" title="Announcement" intro="One short message at the top of every page. Clear the box to take it down.">
    {(value, change, errors) => (
      <div className="sheet"><Field id="notice" label="Announcement" rows={3} maxLength={200} value={value.text} error={errors.text} onChange={(text) => change({ text })} /></div>
    )}
  </SettingsPage>
)

export const FormsOpen = () => (
  <SettingsPage section="forms" title="Open and close forms" intro="A closed form cannot be sent. Entries that came in earlier are kept.">
    {({ closed }, change) => (
      <div className="sheet">
        <ul className="switches">
          {FORMS.map((f) => {
            const open = !closed.includes(f.id)
            return (
              <li key={f.id}>
                <label className="check">
                  <input type="checkbox" checked={open} onChange={() => change({ closed: open ? [...closed, f.id] : closed.filter((id) => id !== f.id) })} />
                  <span>{f.title}</span>
                </label>
                <span className={open ? 'tag s3' : 'tag s4'}>{open ? 'Open' : 'Closed'}</span>
              </li>
            )
          })}
        </ul>
      </div>
    )}
  </SettingsPage>
)
