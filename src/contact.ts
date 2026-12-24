/** ACCF's public contact details. Anything left empty is not shown on the site. */
export const CONTACT = {
  address: '',
  phones: ['+234 813 481 5204', '+234 803 655 4420'],
  email: 'accf.cares@gmail.com',
  handle: '@accf_cares',
}

export const tel = (phone: string) => `tel:${phone.replaceAll(' ', '')}`

/** Facebook has no link yet: its page addresses cannot hold an underscore, so ACCF must send the real one. */
export const SOCIAL: { name: string; url: string; icon: string }[] = [
  { name: 'Facebook', url: '', icon: 'M13.500 21v-7.500h2.600l.4-3.100h-3V8.500c0-.9.300-1.500 1.600-1.500h1.600V4.200C16.400 4.100 15.500 4 14.400 4c-2.400 0-4 1.400-4 4.100v2.300H7.800v3.100h2.600V21h3.100Z' },
  { name: 'Instagram', url: 'https://www.instagram.com/accf_cares/', icon: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8Zm4 2.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Zm0 2a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Zm4.700-3.300a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200Z' },
  { name: 'X', url: 'https://x.com/accf_cares', icon: 'M3.500 4h5.100l4 5.400L17.400 4h2.300l-6 6.900L20.700 20h-5.100l-4.300-5.900L6.100 20H3.800l6.400-7.400L3.500 4Zm3.300 1.700 9.600 12.600h1.300L8.100 5.700H6.800Z' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@accf_cares', icon: 'M16.300 3c.300 2.300 1.600 3.700 3.900 3.900v2.800c-1.400.1-2.700-.3-3.900-1.100v5.900c0 7.400-8.100 7.900-10.500 4.200-2.200-3.500-.2-8.600 5.300-8.500v3c-3.400-.4-4.300 2.300-3.300 3.800 1.400 1.900 5.500 1.200 5.500-2.900V3h3Z' },
]
