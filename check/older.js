// Compares our contracts with the ones before. More is a small change. Less, or a new must, is a new version, because somebody uses it today.
// It does not see a pattern or a limit that got narrower: for that, run the check over all files of the company.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'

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
    else form({ node: old, doc: old, all: before, file }, { node: after[file], doc: after[file], all: after, file }, '', say, new Set())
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
    const place = `${method.toUpperCase()} ${path}`, now = after.doc.paths[path]?.[method], seen = new Set()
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

/** One form beside the one before, key by key. @param {Part} before @param {Part} after @param {string} place @param {Say} say @param {Set<any>} seen */
function form(before, after, place, say, seen) {
  before = follow(before)
  after = follow(after)
  const old = before.node, now = after.node
  // Open to everything: whatever fitted still fits.
  if (typeof old !== 'object' || old === null || typeof now !== 'object' || now === null || seen.has(old)) return
  seen.add(old)
  const at = (/** @type {string} */ key) => (place ? `${place}, ${key}` : key), go = (/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ where) => form({ ...before, node: a }, { ...after, node: b }, where, say, seen)
  for (const [key, part] of Object.entries(old.properties ?? {})) {
    if (now.properties?.[key] === undefined && (now.additionalProperties === false || now.properties)) say(place, `${key} is gone.`)
    else go(part, now.properties?.[key], at(key))
  }
  for (const key of now.required ?? []) if (!(old.required ?? []).includes(key)) say(place, `${key} is a must now.`)
  const words = old.enum ?? ('const' in old ? [old.const] : undefined), still = now.enum ?? ('const' in now ? [now.const] : undefined)
  if (words && still) for (const word of words) if (!still.includes(word)) say(place, `the word ${word} is gone.`)
  if (old.items) go(old.items, now.items, at('each'))
  if (typeof old.additionalProperties === 'object') go(old.additionalProperties, now.additionalProperties, at('each'))
  if (old.$defs && !place) for (const [name, part] of Object.entries(old.$defs)) if (now.$defs?.[name]) go(part, now.$defs[name], name)
}

/** The form behind a $ref, in this file or in another one. @param {Part} part @returns {Part} */
function follow(part) {
  let { node, doc, all, file } = part
  while (node?.$ref) {
    const [path, inside = ''] = node.$ref.split('#')
    if (path) { file = join(file, '..', path); doc = all[file] }
    node = inside.split('/').slice(1).reduce((/** @type {any} */ here, /** @type {string} */ step) => here?.[step.replaceAll('~1', '/')], doc)
  }
  return { node, doc, all, file }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [before] = process.argv.slice(2)
  if (!before || !existsSync(join(before, 'contracts'))) { console.error('Name the folder with the contracts before the change: node check/older.js ../before'); process.exit(3) }
  const said = takenAway(contractsIn(before), contractsIn(join(import.meta.dirname, '..')))
  for (const line of said) console.log(line)
  if (said.length) console.log('\nSomebody uses this today. Make a new version beside the old one, and let the old one work for 90 days at least.')
  else console.log('Nothing is taken away.')
  process.exit(said.length ? 3 : 0)
}
