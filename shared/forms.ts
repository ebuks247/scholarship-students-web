// Every form on the site, used by the pages to draw it and by the server to check it.

export type Values = Record<string, string>

export type Field = {
  name: string
  label: string
  type: 'text' | 'tel' | 'email' | 'date' | 'number' | 'select' | 'textarea' | 'checkbox'
  optional?: boolean
  hint?: string
  options?: string[]
  min?: number
  max?: number
  /** The field is asked, and checked, only when this is true. */
  when?: (v: Values) => boolean
}

export type Section = { title: string; intro?: string; fields: Field[] }

export type Form = {
  id: string
  title: string
  group: 'Scholarships' | 'Skills and exhibitions' | 'Join and help'
  summary: string
  /** The field that names the applicant in the staff list. */
  nameField: string
  sections: Section[]
}

export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River',
  'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano',
  'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo',
  'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'Outside Nigeria',
]

export const EXHIBITIONS = [
  { code: 'MOYAI', name: 'Mobilization of Youths for Agriculture and Industries' },
  { code: 'NUTEP', name: 'Nigeria Universities Technology Exhibition Programme' },
  { code: 'EUSTEP', name: 'ECOWAS Universities Science and Technology Exhibition Programme' },
  { code: 'NPTEP', name: 'Nigeria Polytechnic Technology Exhibitions Programme' },
  { code: 'AYAEP', name: 'Afro-Youth Agro Exhibition Programme' },
  { code: 'ACACE', name: 'Afro-Child Art and Craft Exhibitions' },
  { code: 'ANTSEP', name: 'All Nigerian Talent Show Exhibition Programme' },
  { code: 'ACTS', name: 'All Christian Talent Show' },
]

export const SME_DEPARTMENTS = [
  'Agricultural production', 'Artiste production', 'Chemical production', 'E-commerce', 'Computer', 'Entertainment',
]

export function ageOn(dob: string, today = new Date()): number {
  const [y, m, d] = dob.split('-').map(Number)
  const age = today.getFullYear() - y
  const hadBirthday = today.getMonth() + 1 > m || (today.getMonth() + 1 === m && today.getDate() >= d)
  return hadBirthday ? age : age - 1
}

const isMinor = (v: Values) => /^\d{4}-\d\d-\d\d$/.test(v.dob ?? '') && ageOn(v.dob) < 18

const contact: Field[] = [
  { name: 'phone', label: 'Phone number', type: 'tel', hint: 'You will need this number to check your application.' },
  { name: 'email', label: 'Email address', type: 'email', optional: true },
  { name: 'state', label: 'State where you live', type: 'select', options: STATES },
  { name: 'town', label: 'Town or village', type: 'text' },
]

const aboutYou: Section = {
  title: 'About you',
  fields: [
    { name: 'fullName', label: 'Full name', type: 'text', hint: 'As it appears on your school records.' },
    { name: 'dob', label: 'Date of birth', type: 'date' },
    ...contact,
    { name: 'guardianName', label: 'Parent or guardian’s full name', type: 'text', when: isMinor, hint: 'Needed because you are under 18.' },
    { name: 'guardianPhone', label: 'Parent or guardian’s phone number', type: 'tel', when: isMinor },
  ],
}

const aboutOrganisation = (what: string): Section => ({
  title: `About the ${what}`,
  fields: [
    { name: 'orgName', label: `Name of the ${what}`, type: 'text' },
    { name: 'contactName', label: 'Your full name', type: 'text' },
    { name: 'role', label: `Your role in the ${what}`, type: 'text' },
    ...contact.map((f) => (f.name === 'state' ? { ...f, label: `State where the ${what} is based` } : f)),
  ],
})

const agree: Section = {
  title: 'Before you send',
  fields: [
    { name: 'consent', label: 'The information I have given is true, and ACCF may use it to handle this form.', type: 'checkbox' },
    { name: 'guardianConsent', label: 'My parent or guardian knows about this form and agrees to it.', type: 'checkbox', when: isMinor },
  ],
}

const referee = (n: number, title: string): Section => ({
  title,
  fields: [
    { name: `referee${n}Name`, label: 'Full name', type: 'text' },
    { name: `referee${n}Position`, label: 'Title or position', type: 'text' },
    { name: `referee${n}Phone`, label: 'Phone number', type: 'tel' },
  ],
})

const need: Field = { name: 'reason', label: 'Why do you need this grant?', type: 'textarea', hint: 'A few honest sentences are enough.' }

const SECONDARY = 'Senior Secondary Schools grant'
const TAKE_ME = 'Take Me To School university grant'

export const FORMS: Form[] = [
  {
    id: 'silver', title: 'Silver Package', group: 'Scholarships', nameField: 'fullName',
    summary: 'For one exam fee or university tuition payment, up to ₦35,000.',
    sections: [
      aboutYou,
      {
        title: 'What you need paid',
        fields: [
          { name: 'grant', label: 'Fee to be paid', type: 'select', options: ['WAEC fee', 'NECO fee', 'JAMB fee', 'University tuition fee'] },
          { name: 'school', label: 'Name of your school or university', type: 'text' },
          { name: 'level', label: 'Your class or level', type: 'text', hint: 'For example SSS 3 or 200 level.' },
          { name: 'amount', label: 'Amount needed in naira', type: 'number', min: 1, max: 35000, hint: 'Up to ₦35,000.' },
          need,
        ],
      },
      agree,
    ],
  },
  {
    id: 'gold', title: 'Gold Package', group: 'Scholarships', nameField: 'fullName',
    summary: 'For all of senior secondary school, or university, polytechnic or college of education, from ₦36,000 to ₦250,000.',
    sections: [
      aboutYou,
      {
        title: 'Your education',
        fields: [
          { name: 'grant', label: 'Grant you are applying for', type: 'select', options: [SECONDARY, TAKE_ME] },
          { name: 'school', label: 'Name of your school or institution', type: 'text' },
          { name: 'class', label: 'Your class', type: 'select', options: ['Entering SSS 1', 'SSS 1', 'SSS 2', 'SSS 3'], when: (v) => v.grant === SECONDARY },
          { name: 'institutionType', label: 'Type of institution', type: 'select', options: ['University', 'Polytechnic', 'College of Education'], when: (v) => v.grant === TAKE_ME },
          { name: 'course', label: 'Course of study', type: 'text', when: (v) => v.grant === TAKE_ME },
          { name: 'level', label: 'Your current level', type: 'text', hint: 'For example 100 level or ND 1. You can apply from any level.', when: (v) => v.grant === TAKE_ME },
          { name: 'amount', label: 'Amount needed in naira', type: 'number', min: 36000, max: 250000, hint: 'From ₦36,000 to ₦250,000.' },
          need,
        ],
      },
      agree,
    ],
  },
  {
    id: 'platinum', title: 'Platinum Package', group: 'Scholarships', nameField: 'orgName',
    summary: 'For classes and schools that want to enter an award or competition, with awards up to ₦500,000.',
    sections: [
      aboutOrganisation('school'),
      {
        title: 'Your entry',
        fields: [
          {
            name: 'award', label: 'Award you are entering', type: 'select', options: [
              'Inter-class scholarship award', 'Inter-school scholarship award', 'First state secondary schools award',
              'Private schools competition', 'Science secondary schools competition',
              'Language translation scholarship award', '“Who is Who” scholarship award',
            ],
          },
          { name: 'languages', label: 'Language', type: 'select', options: ['Igbo', 'Hausa', 'Yoruba', 'English'], when: (v) => (v.award ?? '').startsWith('Language') },
          { name: 'students', label: 'How many students will take part?', type: 'number', min: 1, max: 5000 },
          { name: 'classes', label: 'Classes taking part', type: 'text', hint: 'For example JSS 3 and SSS 1.' },
          { name: 'reason', label: 'Anything else we should know', type: 'textarea', optional: true },
        ],
      },
      agree,
    ],
  },
  {
    id: 'star', title: 'Star Package', group: 'Scholarships', nameField: 'fullName',
    summary: 'A charity grant for talented people who cannot pay. You will need three referees.',
    sections: [
      aboutYou,
      {
        title: 'Your star',
        fields: [
          { name: 'area', label: 'Area you want support in', type: 'select', options: ['Education', 'Skill acquisition', 'Personal development'] },
          { name: 'talent', label: 'What are you good at?', type: 'textarea' },
          { name: 'means', label: 'Why can’t you or your family pay?', type: 'textarea' },
          { name: 'evidence', label: 'What evidence can you show?', type: 'textarea', hint: 'For example a letter from your school or community. ACCF will ask to see it.' },
        ],
      },
      referee(1, 'First referee: a traditional ruler'),
      referee(2, 'Second referee: a religious leader'),
      referee(3, 'Third referee: anyone who knows you well'),
      agree,
    ],
  },
  {
    id: 'sme-school', title: 'SME School', group: 'Skills and exhibitions', nameField: 'fullName',
    summary: 'Learn a trade or business skill in one of six departments.',
    sections: [
      aboutYou,
      {
        title: 'Your training',
        fields: [
          { name: 'department', label: 'Department', type: 'select', options: SME_DEPARTMENTS },
          { name: 'experience', label: 'What experience do you have already?', type: 'textarea', optional: true, hint: 'It is fine to have none.' },
          { name: 'reason', label: 'What do you want to do with the skill?', type: 'textarea' },
        ],
      },
      agree,
    ],
  },
  {
    id: 'exhibition', title: 'Exhibition entry', group: 'Skills and exhibitions', nameField: 'fullName',
    summary: 'Show your technology, farming, art or talent at an ACCF exhibition.',
    sections: [
      aboutYou,
      {
        title: 'What you will show',
        fields: [
          { name: 'exhibition', label: 'Exhibition', type: 'select', options: EXHIBITIONS.map((e) => `${e.code}: ${e.name}`) },
          { name: 'school', label: 'School, institution or group', type: 'text', optional: true },
          { name: 'entryTitle', label: 'Name of your entry', type: 'text' },
          { name: 'description', label: 'Describe your entry', type: 'textarea' },
        ],
      },
      agree,
    ],
  },
  {
    id: 'sme-lifetime', title: 'Lifetime SME Package', group: 'Skills and exhibitions', nameField: 'fullName',
    summary: 'Ask ACCF to help start a small business that you will manage and own.',
    sections: [
      aboutYou,
      {
        title: 'Your business',
        fields: [
          { name: 'business', label: 'What business do you want to start?', type: 'text' },
          { name: 'description', label: 'How will it make money?', type: 'textarea' },
          { name: 'amount', label: 'Starting capital needed in naira', type: 'number', min: 1 },
        ],
      },
      agree,
    ],
  },
  {
    id: 'member', title: 'Individual membership', group: 'Join and help', nameField: 'fullName',
    summary: 'Join ACCF or a Caregivers Club at your school, NYSC camp, market or village.',
    sections: [
      aboutYou,
      {
        title: 'Your membership',
        fields: [
          { name: 'club', label: 'Where would you like to join?', type: 'select', options: ['School', 'NYSC', 'Civil organisation', 'Market', 'Village', 'Online'] },
          { name: 'reason', label: 'Why do you want to join?', type: 'textarea', optional: true },
        ],
      },
      agree,
    ],
  },
  {
    id: 'member-organisation', title: 'Organisation membership', group: 'Join and help', nameField: 'orgName',
    summary: 'Bring your school, religious house, company or group into ACCF.',
    sections: [
      aboutOrganisation('organisation'),
      {
        title: 'Working with ACCF',
        fields: [
          { name: 'interest', label: 'How would you like to help?', type: 'select', options: ['Sponsor scholarships', 'Adopt a Star', 'Offer health care', 'Host a programme or exhibition', 'Start a Caregivers Club', 'Something else'] },
          { name: 'reason', label: 'Tell us more', type: 'textarea' },
        ],
      },
      agree,
    ],
  },
  {
    id: 'volunteer', title: 'Volunteer', group: 'Join and help', nameField: 'fullName',
    summary: 'Give one day a month, or your professional skills, to people in need.',
    sections: [
      aboutYou,
      {
        title: 'What you can give',
        fields: [
          { name: 'profession', label: 'What do you do?', type: 'select', options: ['Doctor', 'Nurse', 'Laboratory scientist', 'Care group', 'Psychologist or counsellor', 'Pastor or religious leader', 'Lawyer', 'Civil servant', 'Market trader', 'Student', 'Something else'] },
          { name: 'offer', label: 'How would you like to help?', type: 'textarea' },
        ],
      },
      agree,
    ],
  },
  {
    id: 'message', title: 'Send a message', group: 'Join and help', nameField: 'fullName',
    summary: 'Ask a question or tell ACCF about a child or community that needs help.',
    sections: [
      {
        title: 'Your message',
        fields: [
          { name: 'fullName', label: 'Full name', type: 'text' },
          { name: 'phone', label: 'Phone number', type: 'tel' },
          { name: 'email', label: 'Email address', type: 'email', optional: true },
          { name: 'message', label: 'Message', type: 'textarea' },
          { name: 'consent', label: 'ACCF may use these details to reply to me.', type: 'checkbox' },
        ],
      },
    ],
  },
]

export const findForm = (id: string | undefined) => FORMS.find((f) => f.id === id)

export const activeFields = (form: Form, v: Values) =>
  form.sections.flatMap((s) => s.fields).filter((f) => !f.when || f.when(v))

/** The last ten digits, so 0803…, +234 803… and 234803… all match. */
export const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-10)

const naira = (n: number) => n.toLocaleString('en-NG')

function problem(f: Field, value: string): string | undefined {
  if (f.type === 'checkbox') return value === 'yes' || f.optional ? undefined : 'Tick this box to continue.'
  if (!value) {
    if (f.optional) return undefined
    return f.type === 'select' ? 'Choose one of the options.' : f.type === 'date' ? 'Enter the date.' : 'Fill this in.'
  }
  if (value.length > (f.type === 'textarea' ? 3000 : 200)) return 'This is too long. Please shorten it.'
  if (f.type === 'select' && !f.options!.includes(value)) return 'Choose one of the options.'
  if (f.type === 'tel') {
    const digits = value.replace(/\D/g, '').length
    if (digits < 10 || digits > 15 || /[^\d\s()+-]/.test(value)) return 'Enter a full phone number, for example 0803 123 4567.'
  }
  if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Enter a full email address, for example ada@example.com.'
  if (f.type === 'date') {
    const real = /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value)
    if (!real || ageOn(value) < 0 || ageOn(value) > 120) return 'Enter a real date of birth.'
  }
  if (f.type === 'number') {
    if (!/^\d{1,12}$/.test(value)) return 'Enter a whole number, using digits only.'
    if (f.min !== undefined && Number(value) < f.min) return `Enter ${naira(f.min)} or more.`
    if (f.max !== undefined && Number(value) > f.max) return `Enter ${naira(f.max)} or less.`
  }
}

/** Checks a filled-in form. `clean` holds only the fields the form asks for. */
export function checkForm(form: Form, input: Record<string, unknown>) {
  const all: Values = {}
  for (const f of form.sections.flatMap((s) => s.fields)) {
    const raw = input[f.name]
    all[f.name] = typeof raw === 'string' ? raw.trim() : ''
  }
  const errors: Values = {}
  const clean: Values = {}
  for (const f of activeFields(form, all)) {
    const p = problem(f, all[f.name])
    if (p) errors[f.name] = p
    else if (all[f.name]) clean[f.name] = all[f.name]
  }
  return { errors, clean }
}
