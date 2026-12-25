// The schemas, and what they say about one file, in our words instead of a schema's.
// A schema holds the keys, the allowed words, the words of other tools for a key (`otherWords`) and for a value (`otherValues`),
// and the sentence for a wrong value (`say`).
import { readFileSync, readdirSync } from 'node:fs'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { didYouMean, meant, rightTime, shown, tell } from './hints.js'
import { has, under } from './maps.js'

/** What this needs of a file: its values, and somebody who takes the sentences. @typedef {{ data: any, say: (at: Place, message: string, more?: { about?: string }) => void }} Doc */
/** @typedef {import('./read.js').Place} Place */

const root = new URL('../contracts/', import.meta.url)
const ajv = new Ajv2020({ allErrors: true, verbose: true, strict: true, strictTypes: false, strictRequired: false, allowUnionTypes: true, inlineRefs: false })
ajv.addVocabulary(['otherWords', 'otherValues', 'say', 'sayOther', 'ifMissing', 'notHere', 'standsUnder', 'leaveOut', 'keyWord', 'sayUnknown', 'sayFor', 'form'])

/** Every schema by its short name: app, cell, team. @type {Record<string, any>} */
export const schemas = {}
/** @param {URL} at  only the folders */
const folders = at => readdirSync(at, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
for (const contract of folders(root)) for (const version of folders(new URL(`${contract}/`, root))) {
  for (const file of readdirSync(new URL(`${contract}/${version}/`, root)).filter(f => f.endsWith('.schema.json'))) {
    const schema = JSON.parse(readFileSync(new URL(`${contract}/${version}/${file}`, root), 'utf8'))
    schemas[file.replace('.schema.json', '')] = schema
    ajv.addSchema(schema)
  }
}

/** Words of other tools for one of our keys, wherever the schema has it. @param {any} schema @param {string} key @returns {string[]} */
const wordsFor = (schema, key) => {
  if (!schema || typeof schema !== 'object') return []
  if (Array.isArray(schema)) return schema.flatMap(part => wordsFor(part, key))
  const here = under(schema.properties, key) ?? under(schema.$defs, key)
  return here?.otherWords ?? Object.values(schema).flatMap(part => wordsFor(part, key))
}

/** The part of a schema that a `$ref` leads to. @param {any} schema @param {any} home @returns {any} */
function follow(schema, home) {
  if (!schema?.$ref) return schema
  const [file, path] = schema.$ref.split('#')
  const target = file ? schemas[file.split('/').pop().replace('.schema.json', '')] : home
  const part = path.split('/').slice(1).reduce((/** @type {any} */ s, /** @type {string} */ step) => s[step], target)
  return { ...follow(part, target), ...schema, $ref: undefined }
}

/** Known keys here, each with the words other tools have for it. @param {any} parent @param {any} home */
const known = (parent, home) => Object.fromEntries(Object.entries(parent.properties ?? {}).map(([key, part]) => [key, follow(part, home)?.otherWords ?? []]))

/** @param {string} text @param {Record<string, unknown>} values */
const fill = (text, values) => text.replace(/\{(key|value|name|word)\}/g, (_, word) => shown(values[word]))

/** What stands here may be a secret, so no answer repeats it. @param {Place} at */
const mayBeSecret = at => at.some(step => ['settings', 'secrets', 'sealed'].includes(String(step)))

/** Adds a schema that lies elsewhere, such as the form of an ask in Pave's API. @param {any} schema */
export function addSchema(schema) {
  ajv.addSchema(schema)
  return schema
}

/**
 * Checks one document against a schema, and puts what is wrong into the document.
 * @param {Doc} doc @param {string | Record<string, any>} name one of `schemas`, or a schema that was added
 */
export function checkSchema(doc, name) {
  const home = typeof name === 'string' ? schemas[name] : name
  const validate = ajv.getSchema(home.$id)
  if (!validate || validate(doc.data)) return
  /** @type {Set<string>} */
  const said = new Set()
  for (const error of validate.errors ?? []) {
    // One of several forms: the sentence about the choice says enough.
    if (error.keyword === 'if' || /\/(oneOf|anyOf)\/\d+\//.test(error.schemaPath)) continue
    /** @type {Place} */
    const at = error.instancePath.split('/').slice(1).map(step => step.replace(/~1/g, '/').replace(/~0/g, '~'))
    const words = messageOf(error, at, doc, home)
    if (!words) continue
    const [place, message, about] = words
    if (place.length === 1 && ['apiVersion', 'kind'].includes(String(place[0])) && home.properties?.kind) continue // checkBegin says it better
    // One sentence for one place: the first is the nearest to the cause.
    const once = JSON.stringify(place)
    if (said.has(once)) continue
    said.add(once)
    doc.say(place, message, about ? { about } : {})
  }
}

/** @param {any} error @param {Place} at @param {Doc} doc @param {any} home @returns {[Place, string, string?] | undefined} */
function messageOf(error, at, doc, home) {
  const { keyword, params, parentSchema: parent, data } = error
  if (keyword === 'propertyNames') return undefined
  const here = schemasAt(at, home, doc)
  /** What the schemas of this place say with one of our own words: the one nearest to the place wins. @param {string} word */
  const told = word => here.findLast(part => part[word] !== undefined)?.[word]
  const key = String(at.filter(step => !/^\d+$/.test(String(step))).at(-1) ?? 'this file')
  const name = String(at.at(-1) ?? 'this file')

  // The trouble is the name of a key, and not its value: then the text is not what stands at this place.
  if (typeof data === 'string' && typeof at.reduce((/** @type {any} */ part, step) => part?.[step], doc.data) === 'object') {
    const allowed = parent.enum ? wordsOf(parent) : undefined
    const hint = allowed ? didYouMean(data, allowed) || ` Use ${Object.keys(allowed).join(', ')}.` : ''
    return [[...at, data], fill(follow(told('propertyNames'), home)?.say ?? parent.say ?? '{value} is not a name we know.', { key, name, value: data }) + hint]
  }
  if (keyword === 'required') {
    const missing = params.missingProperty
    return [[...at, missing], fill(under(told('ifMissing'), missing) ?? (at.length ? '{key}: {word} is missing.' : '{word} is missing.'), { key, name, word: missing })]
  }
  if (keyword === 'additionalProperties') {
    const word = params.additionalProperty, place = [...at, word]
    if (under(parent.notHere, word)) return [place, parent.notHere[word]]
    const mine = known(parent, home)
    const elsewhere = Object.keys(parent.standsUnder ?? {}).find(other => other === word || (!has(mine, word) && wordsFor(home, other).includes(plainWord(word))))
    if (elsewhere) return [place, (word === elsewhere ? tell`${word} stands` : tell`${word} is called ${elsewhere} here, and stands`) + ` under ${parent.standsUnder[elsewhere]}.`]
    if (parent.sayUnknown) return [place, fill(parent.sayUnknown, { word, name })]
    if (word.includes(' ')) return [place, tell`A comma inside {...} starts a new key, here '${word}'. Put the sentence on a line of its own.`]
    const hint = didYouMean(word, mine, home.leaveOut), right = hint.includes('Did you mean') ? meant(word, mine) : undefined
    const about = right && follow(parent.properties[right], home)?.description
    return [place, tell`${word} is not ` + `${told('keyWord') ?? 'a key'}.${hint || ` Known: ${Object.keys(mine).sort().join(', ')}.`}`, about?.replace(/(?<=\.) .*$/, '')]
  }

  const hidden = mayBeSecret(at)
  const value = hidden ? 'this value' : typeof data === 'object' || data === '' ? undefined : shown(data)
  if (under(parent.sayFor, String(data))) return [at, parent.sayFor[String(data)]]
  if (keyword === 'enum' && !parent.say) {
    const allowed = wordsOf(parent)
    return [at, tell`${key}: ${value ?? 'this'} does not exist.` + `${didYouMean(String(data), allowed) || ` Use ${Object.keys(allowed).join(', ')}.`}`]
  }
  if (keyword === 'const') return [at, tell`${key}: write ` + `${params.allowedValue}.`]
  if (parent.form === 'time' && typeof data === 'string') return [at, rightTime(key, data)]
  const say = told('say') ?? parent.say
  if (say) return [at, value === undefined ? fill(say.replaceAll('{value}', told('sayOther') ?? ''), { key, name }) : fill(say, { key, name, value })]
  if (keyword === 'type') return [at, tell`${key} takes ` + `${params.type === 'array' ? 'a list' : params.type === 'object' ? 'keys' : 'one value'}.`]
  if (keyword === 'uniqueItems') return [at, tell`${key} names one thing twice.`]
  if (keyword === 'minItems' || keyword === 'minProperties') return [at, tell`${key} is empty.`]
  return [at, tell`${key}: ` + `${error.message}.`]
}

const plainWord = (/** @type {string} */ word) => word.toLowerCase().replace(/[-_]/g, '')

/** Allowed words, each with those of other tools. @param {any} schema @returns {Record<string, string[]>} */
const wordsOf = schema => Object.fromEntries(schema.enum.map((/** @type {any} */ word) => [String(word), schema.otherValues?.[word] ?? []]))

/** Walks the schema along a place in the file, with every branch that counts for this file. @param {Place} at @param {any} home @param {Doc} doc @returns {any[]} */
function schemasAt(at, home, doc) {
  let here = [home]
  /** @type {any} */
  let data = doc.data
  const spread = (/** @type {any[]} */ list) => {
    /** @type {any[]} */
    const out = []
    for (const one of list) {
      const part = follow(one, home)
      if (!part || typeof part !== 'object') continue
      out.push(part)
      for (const branch of part.allOf ?? []) {
        if (!branch.if) out.push(...spread([branch]))
        else if (fits(branch.if, data)) out.push(...spread([branch.then]))
      }
      if (part.if) out.push(...spread([fits(part.if, data) ? part.then : part.else]))
    }
    return out
  }
  here = spread(here)
  for (const step of at) {
    data = data?.[step]
    here = spread(here.flatMap(part => {
      const next = under(part.properties, String(step)) ?? (Array.isArray(part.items) ? undefined : /^\d+$/.test(String(step)) ? part.items : undefined) ?? (typeof part.additionalProperties === 'object' ? part.additionalProperties : undefined)
      return next && typeof next === 'object' ? [next] : []
    }))
  }
  return here
}
/** A branch in our schemas only ever asks whether this is a map, whether it has a key, for one key with one value, a few, or a pattern, or for one of several such things. A test looks that no schema asks for more. @param {any} condition @param {any} data @returns {boolean} */
const fits = (condition, data) => {
  if (condition.anyOf) return condition.anyOf.some((/** @type {any} */ one) => fits(one, data))
  const isMap = typeof data === 'object' && data !== null && !Array.isArray(data)
  if (condition.type === 'object') return isMap
  return isMap && (condition.required ?? []).every((/** @type {string} */ key) => has(data, key)) && Object.entries(condition.properties ?? {}).every(([key, part]) => {
    const { const: only, enum: some, pattern } = /** @type {any} */ (part)
    if (!has(data, key)) return false
    const value = String(data[key])
    return pattern ? new RegExp(pattern).test(value) : some ? some.map(String).includes(value) : String(only) === value
  })
}
