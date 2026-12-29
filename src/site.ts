import { useSyncExternalStore } from 'react'
import { COVERS, DEFAULTS, describe, type SiteData } from '../shared/settings.ts'
import { api } from './lib/api.ts'

// What ACCF has set in the admin console. The server writes it into the page.
let site: SiteData = { ...DEFAULTS, payOnline: 'off' }
const watchers = new Set<() => void>()

export function setSite(next: SiteData) {
  site = next
  watchers.forEach((tell) => tell())
}

export async function loadSite() {
  const inPage = document.getElementById('site')?.textContent
  try {
    setSite(inPage ? JSON.parse(inPage) : await api.site())
  } catch { /* The site still works with the values it was built with, and the server checks every form. */ }
}

export const useSite = () => useSyncExternalStore((tell) => { watchers.add(tell); return () => watchers.delete(tell) }, () => site)

export function usePackages() {
  const settings = useSite()
  return COVERS.map((c) => describe(c.id, settings))
}
