// Signed statements about an image: what stands in them, and why one does not count.
// Whoever reads one has checked the signature and the signer first. This looks at the text that was signed.
import { schemas, checkSchema } from '../check/schema.js'
import { statements } from '../words.js'

/** @typedef {{ _type: string, subject: { name: string, digest: { sha256: string } }[], predicateType: string, predicate: Record<string, any> }} Statement */
/**
 * @typedef {object} Expected
 * @property {'copy' | 'ready' | 'permit'} statement
 * @property {string} digest what it has to be about: sha256: and 64 characters
 * @property {Date} [now]
 * @property {boolean} [deciding] somebody asks for production or says yes right now. Only then the date of `ready` is read, never when a program starts.
 * @property {Record<string, unknown>} [same] what has to stand in it, such as { app: 'refunds', environment: 'production' }
 */

const inToto = 'https://in-toto.io/Statement/v1'
/** The longest time between signing and the end. */
const longest = { ready: 48 * 60, look: 60, secret: 10 }
/** What is said about an image, by its name at GitHub: product-api-refunds is ghcr.io/pavedroads/product-api-refunds, and images/java-25 is ghcr.io/pavedroads/images/java-25. @param {{ name: string, digest: string, statement: 'copy' | 'ready' | 'permit', predicate: Record<string, any> }} what @returns {Statement} */
export function statementOf({ name, digest, statement, predicate }) {
  const said = { _type: inToto, subject: [{ name: `ghcr.io/pavedroads/${name}`, digest: { sha256: digest.replace(/^sha256:/, '') } }], predicateType: statements[statement], predicate }
  const wrong = wrongWith(said, { statement, digest, now: new Date(predicate.timestamp) })
  if (wrong.length) throw new Error(`We do not sign this. ${wrong.join(' ')}`)
  return said
}

/** Which of the four permits this is. @param {Record<string, any>} predicate */
export const kindOfPermit = predicate => ('cluster' in predicate ? 'package' : 'secret' in predicate ? 'secret' : 'person' in predicate ? 'look' : 'app')

/** Every reason why this statement does not count. An empty list: it does. @param {unknown} said @param {Expected} expected @returns {string[]} */
export function wrongWith(said, { statement, digest, now = new Date(), deciding = false, same = {} }) {
  const { _type, subject, predicateType, predicate } = /** @type {Statement} */ (said ?? {})
  if (_type !== inToto || typeof predicate !== 'object' || predicate === null) return ['This is no statement.']
  if (predicateType !== statements[statement]) return [`This is no ${statement}: its type is another one.`]
  if (!Array.isArray(subject) || !subject.some(one => one?.digest?.sha256 && `sha256:${one.digest.sha256}` === digest)) return ['This statement is about something else.']
  /** @type {string[]} */
  const wrong = []
  checkSchema({ data: predicate, say: (_, message) => { wrong.push(message) } }, statement)
  if (wrong.length) return wrong

  const about = predicate.sealed ?? predicate.image
  if (about && about !== digest) wrong.push('It names another digest than the one it is attached to.')
  for (const [key, value] of Object.entries(same)) if (predicate[key] !== value) wrong.push(`${key}: it was given for ${predicate[key] ?? 'something else'}, and not for ${value}.`)
  return [...wrong, ...times(statement, predicate, now, deciding)]
}

/** @param {string} statement @param {Record<string, any>} predicate @param {Date} now @param {boolean} deciding */
function times(statement, predicate, now, deciding) {
  const kind = statement === 'permit' ? kindOfPermit(predicate) : statement
  if (!(kind in longest)) return []
  const most = longest[/** @type {keyof typeof longest} */ (kind)], end = predicate.end ?? predicate.until, from = Date.parse(predicate.looked ?? predicate.timestamp)
  // `!(a <= b)` also refuses a time that does not exist.
  if (!(Date.parse(end) - from <= most * 60_000)) return [`It counts for ${most >= 120 ? `${most / 60} hours` : `${most} minutes`} at most, and this one says more.`]
  if (kind === 'ready' && !deciding) return []
  // Clocks differ a little. More than that is a statement for later, and it would count longer than anybody agreed to.
  if (from > now.getTime() + 60_000) return [`It was signed for ${predicate.looked ?? predicate.timestamp}, and that is still to come.`]
  return now.getTime() < Date.parse(end) ? [] : [`It ended at ${end}.`]
}

/** The forms of the three, for whoever makes a page from them. */
export const forms = { copy: schemas.copy, ready: schemas.ready, permit: schemas.permit }
