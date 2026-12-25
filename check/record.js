// A run record is a chain: each entry carries the digest of the one before it, so every change shows.
import { createHash } from 'node:crypto'
import { recordStates } from '../words.js'
import { tell } from './hints.js'
import { mapOf } from './maps.js'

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

/** The top of a record says in short what its entries say. Only the entries are a chain, so the top counts as far as they agree. @param {Known} doc @param {any} record */
function checkTop(doc, record) {
  const entries = record.entries.map(mapOf), [first] = entries, { asked, agreed, state, reason } = record
  if (![mapOf(asked).person, mapOf(asked).agent].includes(first.who)) doc.say(['asked'], tell`asked: the first entry names ${first.who}, and this names somebody else.`)

  const yes = new Set(entries.filter((/** @type {any} */ entry) => entry.what === 'agreed').map((/** @type {any} */ entry) => entry.who)), named = peopleIn(agreed)
  for (const person of named) if (!yes.has(person)) doc.say(['agreed'], tell`agreed: ${person} said yes in none of the entries.`)
  for (const person of yes) if (!named.has(person)) doc.say(['agreed'], tell`agreed: ${person} said yes in an entry, and is missing here.`)

  const end = entries.map((/** @type {any} */ entry) => entry.what).findLast((/** @type {any} */ what) => what !== 'open' && recordStates.includes(what)) ?? 'open'
  if (state !== end) doc.say(['state'], tell`state: the entries say ${end}.`)

  // Older records say these three only at the top, and they are never written again. So that is a note.
  for (const key of ['wrote', 'read']) {
    const here = peopleIn(record[key]), held = peopleIn(entries.flatMap((/** @type {any} */ entry) => mapOf(entry.data)[key] ?? []))
    if (held.size && (here.size !== held.size || [...here].some(person => !held.has(person)))) doc.say([key], `${key}: the entries name other people.`)
    else if (here.size && !held.size) doc.note([key], `${key}: no entry says it, so nobody would see a change.`)
  }
  const held = mapOf(first.data).reason
  if (held !== undefined && held !== reason) doc.say(['reason'], 'reason: the first entry says something else.')
  else if (reason !== undefined && held === undefined) doc.note(['reason'], 'reason: no entry says it, so nobody would see a change.')
}
/** The names in a list of people, written as names or with more about each. @param {any} list @returns {Set<string>} */
const peopleIn = list => new Set((Array.isArray(list) ? list : []).map(one => (typeof one === 'string' ? one : mapOf(one).person)))

/** @param {Known} doc */
export function checkRecord(doc) {
  /** @type {any} */
  let record
  // Numbers count here, so the record is read as JSON and not as text.
  try { record = JSON.parse(doc.text) } catch { return doc.say([], 'A run record is JSON, and this is not.') }
  // The form says what is wrong with a record that has no entries at all.
  if (!Array.isArray(record?.entries) || !record.entries.length) return
  const wrong = brokenAt(record.entries.map(mapOf))
  if (wrong) doc.say(['entries', wrong - 1], `Entry ${wrong} does not fit any more. Somebody changed it, or one before it is gone.`)
  else checkTop(doc, record)
  const writers = peopleIn(record.wrote), readers = Array.isArray(record.read) ? record.read.map(mapOf) : []
  for (const [i, who] of readers.entries()) if (writers.has(who.person) && who.note !== 'no second person') doc.say(['read', i], tell`${who.person} wrote it, so they can't be the one who read it.`)
}
