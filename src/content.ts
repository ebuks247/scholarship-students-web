// The words and figures on the site, taken from the ACCF Foundation Profile and Action Plan.

import type { EXHIBITIONS } from '../shared/forms.ts'

export type Cover = 'bronze' | 'silver' | 'gold' | 'platinum'

export const PACKAGES: {
  id: Cover; name: string; limit: string; award: { before: string; figure: string }; short: string; use: string; intro: string; covers: string[]; rules: string[]
}[] = [
  {
    id: 'bronze', name: 'Bronze', limit: '₦10,000 to ₦100,000', award: { before: 'From ₦10,000 up to', figure: '₦100,000' }, short: 'One exam or tuition fee',
    use: 'Up to three times with one ticket',
    intro: 'A flexible, one-time grant for a single fee that stands between you and your next step.',
    covers: ['WAEC, NECO or JAMB fee', 'University tuition fee'],
    rules: ['Each award is a one-time grant.', 'Awards go from ₦10,000 to ₦100,000.', 'One entry ticket can be used three times.', 'The package runs for no more than four years.'],
  },
  // ACCF has given the amounts for Silver but not yet what it covers. The wording here is a placeholder.
  {
    id: 'silver', name: 'Silver', limit: '₦100,000 to ₦500,000', award: { before: 'From ₦100,000 up to', figure: '₦500,000' }, short: 'A larger school or tuition bill',
    use: 'ACCF will tell you when you apply',
    intro: 'For a school or tuition bill that is more than the Bronze package can pay.',
    covers: ['School or tuition fees from ₦100,000 to ₦500,000'],
    rules: ['Awards go from ₦100,000 to ₦500,000.', 'ACCF decides on each application.'],
  },
  {
    id: 'gold', name: 'Gold', limit: '₦500,000 to ₦1,000,000', award: { before: 'From ₦500,000 up to', figure: '₦1,000,000' }, short: 'All of secondary school or university',
    use: 'As often as you like, one ticket per entry',
    intro: 'A broader grant that sees you through a whole stage of school, not just one bill.',
    covers: [
      'Senior Secondary Schools grant: school fees from SSS 1 to SSS 3, and WAEC and NECO fees',
      'Take Me To School grant: university, polytechnic or college of education',
    ],
    rules: [
      'You can apply from any academic level.',
      'You can apply as many times as you like. Each entry ticket works once.',
      'A Take Me To School grant is split across the levels you have left.',
      'Take Me To School money is never handed over in cash. ACCF pays your school and gives you the receipts.',
    ],
  },
  {
    id: 'platinum', name: 'Platinum', limit: '₦1,000,000 to ₦2,500,000', award: { before: 'From ₦1,000,000 up to', figure: '₦2,500,000' }, short: 'School awards, skills and small businesses',
    use: 'One form for each award, course or business',
    intro: 'For schools that compete for awards, and for people who want to learn a trade or start a small business.',
    covers: [
      'Inter-class and inter-school scholarship awards',
      'SME school: training in one of six trades',
      'Lifetime SME package: help to start a small business that you manage and own',
      'First state secondary schools awards',
      'Private school competitions at local, state and federal level',
      'Science secondary school competitions',
      'Language translation award in Igbo, Hausa, Yoruba and English',
      '“Who is Who” award for students in all levels and all subjects',
    ],
    rules: [
      'For a school award, the school applies, not the student.',
      'For SME school training or a small business, you apply for yourself.',
      'Awards go from ₦1,000,000 to ₦2,500,000.',
      'Once the starting capital for your business has been raised, you manage it and own it completely.',
    ],
  },
]

/** The questions on the home page, the package that answers each one, and what its sheet of paper says. */
export const NEEDS: { need: string; cover: Cover; pays: string; details: string[] }[] = [
  {
    need: 'My WAEC, NECO or JAMB fee', cover: 'bronze', pays: 'For an exam fee',
    details: ['Pays your WAEC, NECO or JAMB fee', 'A one-time grant', 'One ticket can be used three times'],
  },
  {
    need: 'One university tuition fee', cover: 'bronze', pays: 'For a tuition fee',
    details: ['Pays towards your university tuition', 'A one-time grant', 'One ticket can be used three times'],
  },
  {
    need: 'A bill of more than ₦100,000', cover: 'silver', pays: 'For a larger bill',
    details: ['For school or tuition fees', 'From ₦100,000 to ₦500,000', 'ACCF decides on each application'],
  },
  {
    need: 'All of senior secondary school', cover: 'gold', pays: 'For SSS 1 to SSS 3',
    details: ['School fees from SSS 1 to SSS 3', 'WAEC and NECO fees too', 'Apply as often as you like, one ticket each time'],
  },
  {
    need: 'University, polytechnic or college', cover: 'gold', pays: 'Take Me To School',
    details: ['Apply from any level', 'Shared across the levels you have left', 'Paid to your school, and you get the receipts'],
  },
  {
    need: 'An award for my class or school', cover: 'platinum', pays: 'For classes and schools',
    details: ['Your school applies for the group', 'Inter-class and inter-school awards', 'Science and language competitions'],
  },
  {
    need: 'To learn a trade or start a business', cover: 'platinum', pays: 'For skills and SMEs',
    details: ['Training in one of six trades', 'Or help to start a small business', 'You manage the business and own it'],
  },
]

/** Each programme has a moving picture in src/assets/scenes, named after its id. */
export const PROGRAMMES: { id: string; name: string; alt: string; text: string; points?: string[]; link: { to: string; label: string } }[] = [
  {
    id: 'health', name: 'Health outreach',
    alt: 'A nurse holds a boy’s hand beside a table with a first aid box.',
    text: 'Volunteers take free medical care to rural and urban areas, working through government and private hospitals, laboratories and counselling centres. The programme is for people with physical disabilities, street children, and poor women and widows.',
    points: ['Outreaches in rural and urban areas', 'Seasonal medical-care programmes', 'Counselling online, by phone and in person'],
    link: { to: '/apply/volunteer', label: 'Volunteer your skills' },
  },
  {
    id: 'one-day', name: 'One day for the needy',
    alt: 'A trader at a fruit stall gives a basket of fruit to a schoolgirl.',
    text: 'Once a month, people give one day to someone in need. A trader gives a day at the market, a nurse gives a day of care, a civil servant gives a day’s salary. Its motto is “I care 4 U”.',
    link: { to: '/apply/volunteer', label: 'Give your one day' },
  },
  {
    id: 'caregiving-day', name: 'International caregiving day',
    alt: 'Four children hold hands in front of a turning globe.',
    text: 'Once a year, ACCF members and friends around the world hold One Day for the Needy together.',
    link: { to: '/apply/member', label: 'Become a member' },
  },
  {
    id: 'adopt-a-star', name: 'Adopt a star',
    alt: 'A girl sings and a boy in a wheelchair waves on a stage under a gold star.',
    text: 'ACCF looks for children and young people with special talent, especially those living with a disability or on the street, and finds citizens and organisations who will support them.',
    points: ['Education', 'Skill acquisition', 'Personal development'],
    link: { to: '/apply/message', label: 'Suggest a talented child' },
  },
  {
    id: 'community', name: 'Community development',
    alt: 'Three villagers fetch water from a hand pump beside round houses.',
    text: 'Work with rural communities on health, education, the environment and empowerment, from community health care outreach to enlightenment campaigns.',
    link: { to: '/apply/message', label: 'Tell us about a community' },
  },
  {
    id: 'education', name: 'Support for schools',
    alt: 'Three pupils cheer with a trophy in front of a chalkboard that says School competition.',
    text: 'Scholarships are one part of ACCF’s education work. The rest goes to the schools themselves.',
    points: ['School competitions that come with rewards and scholarships', 'Cross-cultural and bilingual competitions', 'Study aids for rural education centres', 'Retraining for rural school teachers'],
    link: { to: '/apply/platinum?support=School+award+or+competition', label: 'Enter your school' },
  },
  {
    id: 'family-house', name: 'Family house',
    alt: 'A caregiver and two children wave in front of a house with lit windows.',
    text: 'A home where homeless children are cared for and trained until they turn 18, planned in partnership with orphanage homes.',
    link: { to: '/apply/member-organisation', label: 'Partner with ACCF' },
  },
  {
    id: 'club', name: 'Caregivers club',
    alt: 'Four members raise their hands under coloured bunting.',
    text: 'A place to meet people who share the ACCF vision, in schools, NYSC, civil organisations, markets, villages and online.',
    link: { to: '/apply/member', label: 'Join a club' },
  },
]

/** Moving pictures for the SME school, in the order of SME_DEPARTMENTS. */
export const TRADE_SCENES = [
  { scene: 'agriculture', alt: 'A farmer in a straw hat waters a row of maize.' },
  { scene: 'artiste', alt: 'A painter works on a picture of a house at an easel, between two clay pots.' },
  { scene: 'chemical', alt: 'Two students in white mix coloured liquids at a bench with bars of soap.' },
  { scene: 'e-commerce', alt: 'A seller holds a parcel beside a large phone that shows an online shop.' },
  { scene: 'computer', alt: 'Two students type on laptops in front of a screen of code.' },
  { scene: 'entertainment', alt: 'A singer and a drummer perform on a stage between two speakers.' },
]

export const AIMS = [
  'Educate and empower the next generation of Nigerians.',
  'Tackle unemployment at the grass roots by empowering young people.',
  'Give less privileged people an equal chance at health, education and personal development.',
  'Take this vision to rural areas through outreach and community development.',
  'Organise social and cultural integration programmes around the country.',
]

export const POSE = [
  ['Promotion', 'of events'],
  ['Organisation', 'of events'],
  ['Sensitisation', 'programmes that inform communities'],
  ['Empowerment', 'of the people'],
]

export const OFFICES = ['Lagos', 'Enugu', 'Jos', 'Bayelsa', 'Kano', 'Maiduguri']

/**
 * What each exhibition is, in plain English and in Nigerian Pidgin, keyed by its code in EXHIBITIONS.
 * ACCF's action plan gives only the names, and one line on MOYAI. The rest explains the name, so ACCF should confirm it.
 * It gives no dates, places, prizes or fees, so none are written here.
 */
export const EXHIBITION_GUIDE: Record<(typeof EXHIBITIONS)[number]['code'], { text: string; who: string[]; bring: string[]; pidgin: string }> = {
  MOYAI: {
    text: 'MOYAI brings young people together to show what they grow and what they make. The aim is to help trade and industry grow, so that more young people can earn a living from their own hands. ACCF plans to hold it every year.',
    who: ['Young farmers', 'Young people who make goods, such as soap, shoes, clothes or furniture', 'Young people who run a small business, or want to start one'],
    bring: ['Crops, or food made from them, such as garri, palm oil or plantain chips', 'Goods you make by hand or with a machine', 'A tool or machine that makes farm or factory work easier'],
    pidgin: 'MOYAI na show for young people wey dey farm or dey make things to sell. Bring wetin you plant or wetin you make, make people see am and buy am. ACCF wan dey do am every year.',
  },
  NUTEP: {
    text: 'NUTEP is where students from Nigerian universities show the machines, apps and other useful things they have built. People can see how each one works and ask questions about it.',
    who: ['Students of any university in Nigeria', 'A group of students who worked on one project', 'A department or a student club'],
    bring: ['A machine or gadget that you built', 'A phone app, website or computer program', 'A final year project that solves a real problem, such as light, water or transport'],
    pidgin: 'NUTEP na show for university students for Nigeria. If you don build machine, app or anything wey dey solve problem, bring am come make people see as e dey work.',
  },
  EUSTEP: {
    text: 'ECOWAS is a group of West African countries that work together. Nigeria, Ghana and Senegal are members. EUSTEP brings university students from these countries to one place to show their work in science and technology, and to learn from each other.',
    who: ['University students in Nigeria', 'University students in other ECOWAS countries', 'A group of students who worked on one project'],
    bring: ['A science experiment that people can watch', 'Something you found out in your research, explained in a simple way', 'A machine, app or product that you built'],
    pidgin: 'EUSTEP be like NUTEP, but e no be for Nigeria alone. University students from other West African countries, like Ghana, go join too. Bring your science work or wetin you build, make all of una learn from each other.',
  },
  NPTEP: {
    text: 'NPTEP is where polytechnic students show what they can do with their hands and their training. It is like NUTEP, but for polytechnics instead of universities.',
    who: ['Students of any polytechnic in Nigeria, at ND or HND level', 'A group of students who worked on one project', 'A department or a workshop'],
    bring: ['Something you built in the workshop, such as a generator, an oven or a solar lamp', 'Electrical, building or welding work', 'A phone app, website or computer program'],
    pidgin: 'NPTEP na show for polytechnic students, whether you dey do ND or HND. Bring wetin you build for workshop, make people see say your hand sabi work.',
  },
  AYAEP: {
    text: '“Agro” is short for agriculture, which means farming. AYAEP is only about farming, from the seed in the ground to the food in the pot. Young farmers show what they produce and share how they do it.',
    who: ['Young crop farmers', 'Young people who keep fish, poultry, goats or bees', 'Students of agriculture and school farm clubs'],
    bring: ['Your harvest, such as yam, maize, tomatoes or rice', 'Fish, eggs, honey or other animal products', 'Packaged food, or a better way to plant, store or dry crops'],
    pidgin: 'AYAEP na show for young people wey dey farm. Whether na yam, maize, fish or fowl, bring wetin you produce and show people as you take do am.',
  },
  ACACE: {
    text: 'ACACE is a show of art and craft made by children. Art is work such as drawing and painting. Craft is work you make by hand, such as beads, baskets and pots.',
    who: ['Children who love to draw, paint or make things', 'Schools and art clubs', 'Parents and guardians who want to enter a child’s work'],
    bring: ['Drawings and paintings', 'Beads, baskets, pots or carvings', 'Tie and dye, adire, sewing or knitting'],
    pidgin: 'ACACE na show for pikin wey sabi draw, paint or use hand make things like bead, basket and clay pot. Mama, papa or teacher fit help the pikin enter.',
  },
  ANTSEP: {
    text: 'ANTSEP is a talent show for the whole country. You do not need to build or sell anything. You come on stage and show what you can do.',
    who: ['Nigerians from every state and every tribe', 'One person performing alone', 'A group, such as a band, a dance crew or a drama club'],
    bring: ['Singing, rap or playing an instrument', 'Dance, including the dance of your people', 'Comedy, drama, poetry or another talent'],
    pidgin: 'ANTSEP na talent show for all Nigerians. No matter your state or your tribe, if you sabi sing, dance, act or make people laugh, come show yourself.',
  },
  ACTS: {
    text: 'ACTS is a talent show for Christians of every church. People come together to share their gifts through gospel music, dance, drama and more.',
    who: ['Christians from any church', 'Choirs, drama groups and dance groups', 'Children and youth groups from a church'],
    bring: ['Gospel songs, by one person or a choir', 'Drama from a Bible story', 'Praise dance, spoken word or playing an instrument'],
    pidgin: 'ACTS na talent show for Christians, no matter the church wey you dey go. Bring your gospel song, dance or drama, make we praise God together.',
  },
}
