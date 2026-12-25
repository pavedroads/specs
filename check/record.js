// A run record is a chain: each entry carries the digest of the one before it, so every change shows.
import { createHash } from 'node:crypto'

/** @typedef {import('./company.js').Known} Known */

/** The same content gives the same text, whatever the order of its keys. @param {any} value @returns {string} */
export function sorted(value) {
  if (Array.isArray(value)) return `[${value.map(sorted).join(',')}]`
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${sorted(value[key])}`).join(',')}}`
}

/** SHA-256 over an entry as JSON with sorted keys, without its own digest. @param {Record<string, any>} entry */
export function digestOf(entry) {
  const { digest, ...rest } = entry
  return `sha256:${createHash('sha256').update(sorted(rest)).digest('hex')}`
}

/** The next entry of a record, with its number, the digest of the one before, and its own. @param {Record<string, any>[]} entries @param {{ at: string, who: string, what: string, data: Record<string, any> }} said */
export function nextEntry(entries, said) {
  const last = entries.at(-1), entry = { n: (last?.n ?? 0) + 1, ...said, before: last?.digest ?? null }
  return { ...entry, digest: digestOf(entry) }
}

/** Does the chain hold? Gives the number of the first entry that does not fit any more. @param {Record<string, any>[]} entries @returns {number | undefined} */
export function brokenAt(entries) {
  let before = null
  for (const [i, entry] of entries.entries()) {
    if (entry.n !== i + 1 || (entry.before ?? null) !== before || entry.digest !== digestOf(entry)) return i + 1
    before = entry.digest
  }
}

/** @param {Known} doc */
export function checkRecord(doc) {
  /** @type {any} */
  let record
  // Numbers count here, so the record is read as JSON and not as text.
  try { record = JSON.parse(doc.text) } catch { return doc.say([], 'A run record is JSON, and this is not.') }
  if (!Array.isArray(record.entries)) return
  const wrong = brokenAt(record.entries)
  if (wrong) doc.say(['entries', wrong - 1], `Entry ${wrong} does not fit any more. Somebody changed it, or one before it is gone.`)
  const writers = new Set((record.wrote ?? []).map((/** @type {any} */ who) => who.person))
  for (const [i, who] of (record.read ?? []).entries()) if (writers.has(who.person) && who.note !== 'no second person') doc.say(['read', i], `${who.person} wrote it, so they can't be the one who read it.`)
}
