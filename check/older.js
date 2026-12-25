// Compares our contracts with the ones before. More is a small change. Less, or a new must, is a new version, because somebody uses it today.
// It can't say which of two patterns takes more. For that, the program also gives the files and examples of before to the check of today.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'
import { wrongWith } from '../evidence/evidence.js'
import { checkCompany, checkFile } from './check.js'
import { readCompany } from './files.js'

/** @typedef {Record<string, any>} Files  each schema and each description by its path, such as contracts/app-file/v1/app.schema.json */

/** Every schema and the API below a folder. @param {string} root @returns {Files} */
export function contractsIn(root) {
  const all = ['contracts', 'api'].filter(name => existsSync(join(root, name))).flatMap(name => readdirSync(join(root, name), { recursive: true, encoding: 'utf8' }).map(file => join(name, file)))
  return Object.fromEntries(all.filter(file => /\.schema\.json$|^api\/[^/]+\.yaml$/.test(file)).map(file => [file, parse(readFileSync(join(root, file), 'utf8'))]))
}

/** What the change takes away, in sentences. Nothing: it is a small change. @param {Files} before @param {Files} after @returns {string[]} */
export function takenAway(before, after) {
  /** @type {string[]} */
  const said = []
  for (const [file, old] of Object.entries(before)) {
    // v1 goes when its last user has gone: then v2 stands beside it already.
    const next = file.replace(/\bv(\d+)\b/, (_, n) => `v${Number(n) + 1}`)
    if (!after[file]) { if (!after[next]) said.push(`${file} is gone.`); continue }
    const say = (/** @type {string} */ place, /** @type {string} */ what) => { said.push(`${file}: ${place ? `${place}: ` : ''}${what}`) }
    if (old.paths) calls({ doc: old, all: before, file }, { doc: after[file], all: after, file }, say)
    else form({ node: old, doc: old, all: before, file }, { node: after[file], doc: after[file], all: after, file }, '', say, new Map())
  }
  return [...new Set(said)]
}

/** @typedef {{ doc: any, all: Files, file: string }} Whole */
/** @typedef {Whole & { node: any }} Part */
/** @typedef {(place: string, what: string) => void} Say */

/** @param {Whole} before @param {Whole} after @param {Say} say */
function calls(before, after, say) {
  const open = (/** @type {Whole} */ whole, /** @type {any} */ node) => follow({ ...whole, node }).node
  const formOf = (/** @type {Whole} */ whole, /** @type {any} */ node) => ({ ...whole, node: open(whole, node)?.content?.['application/json']?.schema })
  for (const [path, item] of Object.entries(before.doc.paths)) for (const [method, old] of Object.entries(item)) {
    if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) continue
    const place = `${method.toUpperCase()} ${path}`, now = after.doc.paths[path]?.[method], seen = new Map()
    if (!now) { say(place, 'this call is gone.'); continue }
    for (const [status, answer] of Object.entries(/** @type {any} */ (old).responses)) {
      if (!now.responses[status]) say(place, `the answer ${status} is gone.`)
      else form(formOf(before, answer), formOf(after, now.responses[status]), `${place}, answer ${status}`, say, seen)
    }
    if (/** @type {any} */ (old).requestBody) form(formOf(before, /** @type {any} */ (old).requestBody), formOf(after, now.requestBody), `${place}, ask`, say, seen)
    const words = (/** @type {Whole} */ whole, /** @type {any} */ one) => (one.parameters ?? []).map((/** @type {any} */ node) => open(whole, node))
    const known = words(before, old), asked = words(after, now)
    for (const { name } of known) if (!asked.some((/** @type {any} */ one) => one.name === name)) say(place, `${name} is gone.`)
    for (const { name, required } of asked) if (required && !known.some((/** @type {any} */ one) => one.name === name && one.required)) say(place, `${name} is a must now.`)
  }
}

const allTypes = ['object', 'array', 'string', 'number', 'integer', 'boolean', 'null']
/** The types that fit, or nothing when no line says it. @param {any} node @returns {string[] | undefined} */
const typesOf = node => {
  const words = node.enum ?? ('const' in node ? [node.const] : undefined)
  return node.type !== undefined ? [node.type].flat() : words?.map((/** @type {any} */ word) => (word === null ? 'null' : Array.isArray(word) ? 'array' : Number.isInteger(word) ? 'integer' : typeof word))
}
const same = (/** @type {any} */ a, /** @type {any} */ b) => JSON.stringify(a) === JSON.stringify(b)

/** One form beside the one before, key by key. @param {Part} before @param {Part} after @param {string} place @param {Say} say @param {Map<any, Set<any>>} seen */
function form(before, after, place, say, seen) {
  before = follow(before)
  after = follow(after)
  const old = before.node ?? {}, now = after.node
  if (now === false && old !== false) return say(place, 'it does not fit any more.')
  // Open to everything: whatever fitted still fits.
  if (typeof old !== 'object' || typeof now !== 'object' || now === null || seen.get(old)?.has(now)) return
  seen.set(old, (seen.get(old) ?? new Set()).add(now))
  const at = (/** @type {string} */ key) => (place ? `${place}, ${key}` : key), go = (/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ where, tell = say) => form({ ...before, node: a }, { ...after, node: b }, where, tell, tell === say ? seen : new Map([...seen].map(([key, value]) => [key, new Set(value)])))
  for (const [key, part] of Object.entries(old.properties ?? {})) {
    if (now.properties?.[key] === undefined && (now.additionalProperties === false || now.properties)) say(place, `${key} is gone.`)
    else go(part, now.properties?.[key], at(key))
  }
  // A key that is new may have its own form. Before, it was no key of ours, and whoever wrote it knew that.
  for (const key of now.required ?? []) if (!(old.required ?? []).includes(key)) say(place, `${key} is a must now.`)
  if (now.additionalProperties === false && old.additionalProperties !== false && (typesOf(old) ?? ['object']).includes('object')) say(place, 'other keys are refused now.')

  const words = old.enum ?? ('const' in old ? [old.const] : undefined), still = now.enum ?? ('const' in now ? [now.const] : undefined)
  if (words && still) for (const word of words) if (!still.includes(word)) say(place, `the word ${word} is gone.`)
  if (!words && still) say(place, 'only some words fit now.')
  const forms = old.anyOf ?? old.oneOf, choice = now.anyOf ?? now.oneOf, fits = typesOf(now)
  if (fits && (old.type !== undefined || !forms)) for (const type of typesOf(old) ?? allTypes) if (!fits.includes(type) && !(type === 'integer' && fits.includes('number'))) say(place, `${type === 'integer' ? 'a whole number' : /^[aio]/.test(type) ? `an ${type}` : type === 'null' ? 'nothing' : `a ${type}`} does not fit any more.`)

  // Each form of before needs one that takes at least as much.
  if (choice || (forms && fits)) for (const [i, one] of (forms ?? [old]).entries()) {
    const wider = (/** @type {any} */ other) => { let less = false; go(one, other, place, () => { less = true }); return !less }
    if (!(choice ?? [now]).some(wider)) say(place, forms ? `its form ${i + 1} is gone, or takes less.` : 'it takes only some forms now.')
  }
  for (const [least, most] of [['minLength', 'maxLength'], ['minItems', 'maxItems'], ['minimum', 'maximum'], ['exclusiveMinimum', 'exclusiveMaximum'], ['minProperties', 'maxProperties']]) {
    if (now[least] > (old[least] ?? (least.endsWith('imum') ? -Infinity : 0))) say(place, `${least} is ${now[least]} now.`)
    if (now[most] < (old[most] ?? Infinity)) say(place, `${most} is ${now[most]} now.`)
  }
  // Which of two patterns takes more, no program can say. The files of the company show it.
  if (now.pattern !== undefined && old.pattern === undefined && !words) say(place, 'it has to fit a pattern now.')
  if (now.uniqueItems && !old.uniqueItems) say(place, 'one thing twice is refused now.')
  for (const word of ['not', 'format', 'multipleOf', 'contains', 'prefixItems', 'patternProperties', 'dependentRequired', 'dependentSchemas', 'unevaluatedProperties']) if (now[word] !== undefined && !same(now[word], old[word])) say(place, `${word} is new, or another one.`)

  // A condition counts as the same one when its `if` is the same.
  const conditions = (/** @type {any} */ node) => [node, ...(node.allOf ?? [])].filter(one => one.if !== undefined), plain = (/** @type {any} */ node) => (node.allOf ?? []).filter((/** @type {any} */ one) => one.if === undefined)
  for (const now_ of conditions(now)) {
    const was = conditions(old).find(one => same(one.if, now_.if))
    if (!was) { say(place, 'there is a new condition.'); continue }
    for (const branch of ['then', 'else']) if (now_[branch] !== undefined) go(was[branch], now_[branch], at(`${branch === 'then' ? 'when' : 'unless'} ${meaning(now_.if)}`))
  }
  for (const [i, part] of plain(now).entries()) if (!plain(old).some((/** @type {any} */ one) => same(one, part))) go(plain(old)[i] ?? old, part, place)

  if (now.items !== undefined) go(old.items, now.items, at('each'))
  if (now.propertyNames !== undefined) go(old.propertyNames ?? { type: 'string' }, now.propertyNames, at('each key'))
  if (typeof now.additionalProperties === 'object') go(old.additionalProperties, now.additionalProperties, at('each'))
  if (old.$defs && !place) for (const [name, part] of Object.entries(old.$defs)) if (now.$defs?.[name]) go(part, now.$defs[name], name)
}

/** A condition in words: ask is version. @param {any} condition */
const meaning = condition => Object.entries(condition.properties ?? {}).filter(([, part]) => 'const' in /** @type {any} */ (part)).map(([key, part]) => `${key} is ${/** @type {any} */ (part).const}`).join(' and ') || `${(condition.required ?? ['it']).join(' and ')} fits`

/** The example company tells a story, and its permissions end. This is a day in it, the same as in `npm run check`. */
const storyDay = '2027-03-10'
/** What fitted before, and is refused by the check of today: the example company, the records and the signed statements of before. @param {string} root @returns {string[]} */
export function refusedNow(root) {
  const examples = (/** @type {string} */ contract) => { const folder = join('contracts', contract, 'v1/examples'); return existsSync(join(root, folder)) ? readdirSync(join(root, folder)).map(file => ({ file: join(folder, file), text: readFileSync(join(root, folder, file), 'utf8') })) : [] }
  const problems = [
    ...(existsSync(join(root, 'company')) ? checkCompany(readCompany(join(root, 'company')), { today: storyDay }).problems.map(problem => ({ ...problem, file: join('company', problem.file) })) : []),
    ...examples('run-record').flatMap(({ file, text }) => checkFile(file, text).problems),
    ...examples('evidence').flatMap(({ file, text }) => {
      const said = JSON.parse(text)
      return wrongWith(said, { statement: said.predicateType.split('/').at(-2), digest: `sha256:${said.subject[0].digest.sha256}`, now: new Date(said.predicate.timestamp) }).map(message => ({ file, line: 1, message }))
    })
  ]
  return problems.map(({ file, line, message }) => `${file} line ${line} was fine before: ${message}`)
}

const demands = ['type', 'enum', 'const', 'properties', 'required', 'additionalProperties', 'propertyNames', 'pattern', 'minLength', 'maxLength', 'minItems', 'maxItems', 'uniqueItems', 'items', 'minimum', 'maximum', 'minProperties', 'maxProperties', 'not', 'if', 'then', 'else', 'allOf', 'anyOf', 'oneOf']
/** A form and what stands beside its $ref, once for each. @type {WeakMap<any, any>} */
const together = new WeakMap()

/** The form behind a $ref, in this file or in another one, with whatever else is asked beside it. @param {Part} part @returns {Part} */
function follow(part) {
  let { node, doc, all, file } = part
  /** @type {Record<string, any>} */
  const beside = {}
  while (node?.$ref) {
    for (const key of demands) if (key in node) beside[key] ??= node[key]
    const [path, inside = ''] = node.$ref.split('#')
    if (path) { file = join(file, '..', path); doc = all[file] }
    node = inside.split('/').slice(1).reduce((/** @type {any} */ here, /** @type {string} */ step) => here?.[step.replaceAll('~1', '/')], doc)
  }
  if (!Object.keys(beside).length || typeof node !== 'object') return { node, doc, all, file }
  if (!together.has(part.node)) together.set(part.node, { ...node, ...beside, properties: { ...node.properties, ...beside.properties }, required: [...(node.required ?? []), ...(beside.required ?? [])] })
  return { node: together.get(part.node), doc, all, file }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [before] = process.argv.slice(2)
  if (!before || !existsSync(join(before, 'contracts'))) { console.error('Name the folder with the contracts before the change: node check/older.js ../before'); process.exit(3) }
  const said = [...takenAway(contractsIn(before), contractsIn(join(import.meta.dirname, '..'))), ...refusedNow(before)]
  for (const line of said) console.log(line)
  if (said.length) console.log('\nSomebody uses this today. Make a new version beside the old one, and let the old one work for 90 days at least. Was an example itself wrong? Mend it first, with a pull request of its own.')
  else console.log('Nothing is taken away.')
  process.exit(said.length ? 3 : 0)
}
