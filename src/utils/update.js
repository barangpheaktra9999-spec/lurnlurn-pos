// In-app update check. The app downloads a tiny "version.json" that YOU publish, e.g.
//   { "version": "2.1.0", "apkUrl": "https://example.com/LurnLurn-POS-2.1.0.apk",
//     "notes": { "en": "What is new", "km": "អ្វីថ្មី" }, "mandatory": false, "released": "2026-12-12" }
// If its version is higher than this app's version, the user sees an "Update available" banner.

// Replaced at build time from package.json (see vite.config.js).
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0'

// "2.10.1" -> [2, 10, 1]. Returns null when it is not a plain x.y.z version.
export function parseVersion(v) {
  const m = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(String(v).trim())
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

// -1 if a < b, 0 if equal, 1 if a > b. Throws on a bad version.
export function compareVersions(a, b) {
  const pa = parseVersion(a), pb = parseVersion(b)
  if (!pa || !pb) throw new Error('bad version')
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1
  return 0
}

// Checks the downloaded JSON and returns a clean object, or throws.
// Only https links are accepted, so nobody can slip in a plain-http or javascript: link.
export function validateManifest(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('bad manifest')
  if (!parseVersion(raw.version)) throw new Error('bad version')
  const url = new URL(raw.apkUrl)
  if (url.protocol !== 'https:') throw new Error('apkUrl must be https')
  const note = (v) => (typeof v === 'string' ? v.slice(0, 600) : '')
  return {
    version: raw.version.trim(),
    apkUrl: url.href,
    notes: { en: note(raw.notes?.en), km: note(raw.notes?.km) },
    mandatory: raw.mandatory === true,
    released: typeof raw.released === 'string' ? raw.released.slice(0, 32) : '',
  }
}

export const isNewer = (latest, current = APP_VERSION) => compareVersions(latest, current) > 0

// Downloads and checks version.json. Never throws for being offline: returns { ok:false, reason }.
export async function checkForUpdate(manifestUrl, current = APP_VERSION, fetchFn = fetch) {
  let url
  try {
    url = new URL(manifestUrl)
    if (url.protocol !== 'https:') return { ok: false, reason: 'url' }
  } catch {
    return { ok: false, reason: 'url' }
  }
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 8000)
    // cache-busting so a CDN/browser never shows an old version file
    url.searchParams.set('t', String(Date.now()))
    const res = await fetchFn(url.href, { signal: ctrl.signal, cache: 'no-store' })
    clearTimeout(timer)
    if (!res.ok) return { ok: false, reason: 'http' }
    const latest = validateManifest(await res.json())
    return { ok: true, latest, available: isNewer(latest.version, current) }
  } catch (e) {
    return { ok: false, reason: e?.name === 'AbortError' || e instanceof TypeError ? 'offline' : 'format' }
  }
}
