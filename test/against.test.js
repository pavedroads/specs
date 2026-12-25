// The program that holds a running Pave against its description finds what is wrong, and only that.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { against, notNamed } from '../api/against.js'
import { calls, description } from '../api/description.js'
import { standIn } from '../stand-in/pave.js'

/** Somebody who stands between, and changes what the stand-in says. @param {import('node:test').TestContext} t @param {(path: string, status: number, said: any) => [number, any]} change */
async function between(t, change) {
  const pave = await standIn(), /** @type {Set<string>} */ seen = new Set()
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    seen.add(`${request.method} ${request.url}`)
    const headers = Object.fromEntries(['authorization', 'content-type', 'idempotency-key'].flatMap(name => (request.headers[name] ? [[name, String(request.headers[name])]] : [])))
    const answer = await fetch(pave.address + request.url, { method: request.method, headers, body: request.method === 'POST' ? Buffer.concat(chunks) : undefined })
    const [status, said] = change(String(request.url), answer.status, await answer.json())
    response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(said))
  })
  await new Promise(done => server.listen(0, '127.0.0.1', () => done(undefined)))
  t.after(() => { server.close(); return pave.close() })
  return { seen, address: `http://127.0.0.1:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}` }
}

test('a Pave that keeps its description passes, and every call was asked', async t => {
  const { address, seen } = await between(t, (_, status, said) => [status, said]), { asked, wrong } = await against(address, 'leila-haddad')
  assert.deepEqual(wrong, [])
  assert.ok(asked > calls.length)
  for (const call of calls) assert.ok([...seen].some(line => line.startsWith(`${call.method} `) && call.form.test(line.split(' ')[1].split('?')[0])), `nobody asked ${call.method} ${call.path}`)
})
test('what acts is only asked as a plan, or about something that is not there', async t => {
  const { address, seen } = await between(t, (_, status, said) => [status, said])
  await against(address, 'leila-haddad')
  for (const line of seen) if (line.startsWith('POST ')) assert.match(line, /\?plan=yes$|nowhere|99999|\/v1\/approval\//)
})
test('another answer, another word and a word too many are found', async t => {
  const { address } = await between(t, (path, status, said) => {
    if (path === '/v1/apps/refunds') return [status, { ...said, asOf: 'yesterday', weather: 'rain' }]
    return path === '/v1/images' ? [418, {}] : [status, said]
  })
  const { wrong } = await against(address, 'leila-haddad'), says = wrong.map(one => `${one.call}: ${one.says}`)
  assert.ok(says.includes('GET /v1/images: 418 is no answer of this call'), says.join('\n'))
  assert.ok(says.includes('GET /v1/apps/{app}: 200: nobody described weather'))
  assert.ok(says.some(line => line.startsWith('GET /v1/apps/{app}: 200: ') && line.includes('asOf')), says.join('\n'))
  assert.equal(says.length, 3)
})
test('a word too many is found also deep inside a list', () => {
  const form = { $defs: { Card: { properties: { waitsFor: {} } } }, properties: { list: { items: { anyOf: [{ properties: { name: {} } }, { $ref: '#/$defs/Card' }] } } } }
  assert.deepEqual(notNamed(form, { list: [{ name: 'a' }, { waitsFor: 'b' }, { name: 'c', sun: 1 }] }), ['list[].sun'])
})
test('no sentence of the description fell apart at a comma', () => {
  // A comma outside quotes ends the sentence, and the rest becomes a key without a value. An example may say null.
  /** @type {string[]} */
  const odd = [], walk = (/** @type {any} */ part, /** @type {string} */ at) => { for (const [key, one] of Object.entries(part ?? {})) if (one === null) odd.push(`${at}/${key}`); else if (typeof one === 'object' && !/^examples?$/.test(key)) walk(one, `${at}/${key}`) }
  walk(description, '')
  assert.deepEqual(odd, [])
})
