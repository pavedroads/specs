#!/usr/bin/env node
// Does the real Pave answer as its description says? Asks every call, right and wrong, and names each answer that is not as described.
// It changes nothing: what acts is asked as a plan, or about something that is not there.
//   PAVE_PASS=<your pass> node api/against.js http://api.pavedroads.localhost:7080
import { randomUUID } from 'node:crypto'
import { checkSchema } from '../check/schema.js'
import { calls, follow, formOf, nameOfForm } from './description.js'

/** @typedef {{ call: string, says: string, at: string[] }} Wrong */
const NOWHERE = /** @type {Record<string, string>} */ ({ record: 'R-99999', task: 'r-99999', message: 'nowhere-1' })

/** Fields that a form does not name. A form is open, so nothing else would find them. @param {any} form @param {any} value @param {any} [home] @param {string} [at] @returns {string[]} */
export function notNamed(form, value, home = form, at = '') {
  const real = (/** @type {any} */ part) => (part?.$ref?.startsWith('#/$defs/') ? home.$defs[part.$ref.slice('#/$defs/'.length)] : part), here = real(form)
  if (!here || value === null || typeof value !== 'object') return []
  if (Array.isArray(value)) return [...new Set(value.flatMap(one => notNamed(here.items, one, home, `${at}[]`)))]
  const parts = [here, ...(here.anyOf ?? []), ...(here.oneOf ?? []), ...(here.allOf ?? [])].map(real)
  const known = Object.assign({}, ...parts.map(part => part?.properties ?? {}))
  if (Object.keys(known).length === 0 || parts.some(part => part?.additionalProperties)) return []
  return Object.entries(value).flatMap(([key, one]) => (Object.hasOwn(known, key) ? notNamed(known[key], one, home, `${at}.${key}`) : [`${at}.${key}`.slice(1)]))
}

/** Asks one Pave everything. @param {string} address @param {string} pass the pass of one person @returns {Promise<{ asked: number, wrong: Wrong[] }>} */
export async function against(address, pass) {
  /** @type {Map<string, Wrong>} */
  const wrong = new Map()
  let asked = 0
  /** @param {import('./description.js').Call} call @param {string} path @param {{ body?: object, nobody?: boolean }} [more] */
  const ask = async (call, path, { body, nobody = false } = {}) => {
    /** @type {Record<string, string>} */
    const headers = { ...(!nobody && { authorization: `Bearer ${pass}` }), ...(body && { 'content-type': 'application/json', 'idempotency-key': randomUUID() }) }
    const answer = await fetch(address + path, { method: call.method, headers, body: body && JSON.stringify(body) }), text = await answer.text(), name = `${call.method} ${call.path}`
    asked++
    const say = (/** @type {string} */ says) => { const key = `${name} ${says}`, one = wrong.get(key) ?? { call: name, says, at: [] }; one.at.push(path); wrong.set(key, one) }
    const described = follow(call.operation.responses[answer.status])
    if (!described) return say(`${answer.status} is no answer of this call`)
    /** @type {any} */
    let said
    try { said = JSON.parse(text) } catch { return say(`${answer.status} is no JSON`) }
    const form = formOf(nameOfForm(described.content['application/json'].schema))
    checkSchema({ data: said, say: (_, message) => say(`${answer.status}: ${message}`) }, form)
    for (const field of notNamed(form, said)) say(`${answer.status}: nobody described ${field}`)
    return said
  }
  const callOf = (/** @type {string} */ path) => /** @type {import('./description.js').Call} */ (calls.find(one => one.method === 'GET' && one.path === path))

  // What there is to ask about, Pave says itself.
  const all = await ask(callOf('/v1/apps'), '/v1/apps'), agents = await ask(callOf('/v1/agents'), '/v1/agents')
  const names = (/** @type {any[]} */ list) => (list ?? []).map(one => String(one.name)), apps = names(all?.apps), records = new Set(['R-99999'])
  for (const app of apps) for (const { record } of (await ask(callOf('/v1/records'), `/v1/records?about=${app}`))?.records?.slice(0, 5) ?? []) records.add(record)
  const there = /** @type {Record<string, string[]>} */ ({ app: [...apps, 'nowhere'], team: [...names(all?.teams), 'nowhere'], agent: [...names(agents?.agents), 'nowhere'], record: [...records] })
  const queries = /** @type {Record<string, string[]>} */ ({
    '/v1/apps/{app}/logs': ['', '?environment=staging&since=15m', '?environment=mars', '?since=yesterday'], '/v1/records': ['?about=nowhere', ''], '/v1/secrets': [...apps.map(app => `?app=${app}`), '?app=nowhere', '']
  })

  for (const call of calls) {
    const [name] = call.names, at = (/** @type {string} */ word) => call.path.replace(`{${name}}`, word), nothing = at(NOWHERE[name ?? ''] ?? 'nowhere')
    if (call.method === 'GET') {
      for (const word of name ? there[name] ?? [NOWHERE[name] ?? 'nowhere'] : ['']) for (const query of queries[call.path] ?? ['']) await ask(call, at(word) + query)
      await ask(call, nothing + (queries[call.path]?.[0] ?? ''), { nobody: true })
      continue
    }
    const plan = call.operation.parameters.some((/** @type {any} */ one) => one.name === 'plan'), end = plan ? '?plan=yes' : ''
    const examples = Object.values(follow(call.operation.requestBody)?.content['application/json'].examples ?? {})
    if (plan && !name) for (const { value } of examples) await ask(call, call.path + end, { body: value })
    await ask(call, nothing + end, { body: {} })
    await ask(call, nothing + end, { body: {}, nobody: true })
  }
  return { asked, wrong: [...wrong.values()] }
}

if (import.meta.main) {
  const [address] = process.argv.slice(2), pass = process.env.PAVE_PASS
  if (!address || !pass) { console.error('PAVE_PASS=<your pass> node api/against.js <address of the API>'); process.exit(3) }
  const { asked, wrong } = await against(address.replace(/\/+$/, ''), pass)
  for (const { call, says, at } of wrong) console.log(`${call}\n    ${says}\n    seen at ${at.slice(0, 3).join(', ')}${at.length > 3 ? ` and ${at.length - 3} more` : ''}`)
  console.log(`${asked} asks, ${wrong.length === 0 ? 'and every answer is as described' : `${wrong.length} ${wrong.length === 1 ? 'thing is' : 'things are'} not as described`}`)
  process.exit(wrong.length === 0 ? 0 : 6)
}
