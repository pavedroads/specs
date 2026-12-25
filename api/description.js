// Reads the description of Pave's API: every call, who may make it, and what is wrong with an ask.
// Pave can check what comes in with the same words that the stand-in uses.
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import { tooMuchIn } from '../check/private.js'
import { addSchema, checkSchema } from '../check/schema.js'

/** @typedef {{ method: string, path: string, form: RegExp, names: string[], operation: Record<string, any> }} Call */
/** @typedef {{ status: number, name: string, value: any, when?: 'never' | Record<string, string>, would: boolean }} Example */

const here = new URL('pave-v1.yaml', import.meta.url)
/** The whole file, as it is written. @type {Record<string, any>} */
export const description = parse(readFileSync(here, 'utf8'))

const id = 'https://pavedroads.dev/api/pave-v1'
/** The forms as one JSON Schema: `#/components/schemas/App` is `#/$defs/App` in it. */
const forms = JSON.parse(JSON.stringify(description.components.schemas).replaceAll('"#/components/schemas/', '"#/$defs/'))
/** @type {Map<string, any>} */
const ready = new Map()
/** One form by its name, such as NewApp, as a JSON Schema that stands alone. @param {string} name @returns {any} */
export function formOf(name) {
  if (!ready.has(name)) ready.set(name, addSchema({ $id: `${id}/${name}`, ...forms[name], $defs: forms }))
  return ready.get(name)
}

/** @param {any} part @returns {any} the part that a `$ref` inside the file leads to */
export const follow = part => (part?.$ref?.startsWith('#/') ? part.$ref.slice(2).split('/').reduce((/** @type {any} */ at, /** @type {string} */ step) => at[step], description) : part)
/** @param {any} schema @returns {string} the name of a form: App */
export const nameOfForm = schema => String(schema?.$ref ?? '').split('/').pop()?.replace('.schema.json', '') ?? ''

/** Every call, with a pattern for its address. @type {Call[]} */
export const calls = Object.entries(description.paths).flatMap(([path, item]) => Object.entries(item).filter(([method]) => ['get', 'post'].includes(method)).map(([method, operation]) => ({
  method: method.toUpperCase(), path, names: [...path.matchAll(/\{(\w+)\}/g)].map(hit => hit[1]), form: new RegExp(`^${path.replace(/\{\w+\}/g, '([^/]+)')}$`),
  operation: { ...operation, parameters: [...(item.parameters ?? []), ...(operation.parameters ?? [])].map(follow) }
})))

/** The call behind an address, and the words in it: { app: 'refunds' }. @param {string} method @param {string} path @returns {{ call: Call, words: Record<string, string> } | undefined} */
export function callFor(method, path) {
  for (const call of calls) {
    const hit = call.method === method ? call.form.exec(path) : undefined
    // An address such as /v1/apps/%ff names nothing.
    if (hit) try { return { call, words: Object.fromEntries(call.names.map((name, i) => [name, decodeURIComponent(hit[i + 1])])) } } catch { return undefined }
  }
}

/** Everything that is wrong with what somebody sent, as sentences for them. An empty list: it fits. A plan does without some words: nothing sealed has to travel for it. @param {Call} call @param {unknown} body @param {{ plan?: boolean }} [how] @returns {string[]} */
export function wrongWithAsk({ operation }, body, { plan = false } = {}) {
  const wanted = operation.requestBody
  if (!wanted) return []
  if (body === undefined) return wanted.required ? ['Say in JSON what you ask for.'] : []
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return ['An ask is JSON with keys and values.']
  /** @type {string[]} */
  const wrong = []
  checkSchema({ data: body, say: (_, message) => { if (!wrong.includes(message)) wrong.push(message) } }, formOf(nameOfForm(wanted.content['application/json'].schema)))
  if (!plan) for (const word of operation['x-not-for-a-plan'] ?? []) if (!Object.hasOwn(body, word)) wrong.push(`${word} is missing.`)
  for (const word of ['reason', 'purpose', 'protects']) {
    const value = /** @type {any} */ (body)[word], found = typeof value === 'string' ? tooMuchIn(value) : undefined
    if (found) wrong.push(found)
  }
  return wrong
}

/** Every example of a call, with its answer code. @param {Record<string, any>} operation @returns {Example[]} */
export const examplesOf = operation => Object.entries(operation.responses).flatMap(([status, answer]) => {
  const { schema, examples } = follow(answer).content['application/json'], would = nameOfForm(schema) === 'Would'
  return Object.entries(examples).map(([name, example]) => ({
    status: Number(status), name, would, when: example['x-when'], value: example.externalValue ? JSON.parse(readFileSync(new URL(example.externalValue, here), 'utf8')) : example.value
  }))
})
