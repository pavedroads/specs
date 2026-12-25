// The description of Pave's API: it is whole, and each of its examples fits its form.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { calls, description, examplesOf, follow, nameOfForm, wrongWithAsk } from '../api/description.js'
import { exitCodes, handbook, noWords, schemas } from '../index.js'

/** A field that the description does not name is a typing mistake in our own example, so here nothing else may stand there. @param {any} part @returns {any} */
const strict = part => {
  if (Array.isArray(part)) return part.map(strict)
  if (typeof part !== 'object' || part === null) return part
  const out = Object.fromEntries(Object.entries(part).map(([key, value]) => [key, strict(value)]))
  return part.properties && !part.anyOf && part.additionalProperties === undefined && part.type === 'object' ? { ...out, additionalProperties: false } : out
}
const forms = JSON.parse(JSON.stringify(strict(description.components.schemas)).replaceAll('"#/components/schemas/', '"#/$defs/'))
const ajv = new Ajv2020({ allErrors: true, strict: false })
for (const schema of Object.values(schemas)) ajv.addSchema(schema)
/** @param {any} schema @param {any} value */
const wrong = (schema, value) => {
  const form = nameOfForm(schema)
  const check = form === 'record' ? ajv.getSchema(schemas.record.$id) : ajv.getSchema(`https://example.org/${form}`) ?? ajv.compile(schema.$ref ? { $id: `https://example.org/${form}`, ...forms[form], $defs: forms } : schema)
  // A record without its entries is a record all the same, so its own form says more.
  if (form === 'RecordsSince') return value.every((/** @type {any} */ one) => /^R-/.test(one.record) && /^sha256:/.test(one.last)) ? [] : ['no list of records']
  return check?.(value) ? [] : check?.errors?.map(error => `${error.instancePath} ${error.message} ${JSON.stringify(error.params)}`)
}

for (const call of calls) describe(`${call.method} ${call.path}`, () => {
  const { operation } = call, asks = operation.requestBody?.content['application/json']
  for (const [name, example] of Object.entries(asks?.examples ?? {})) test(`a good ask: ${name}`, () => {
    assert.deepEqual(wrong(asks.schema, example.value), [])
    assert.deepEqual(wrongWithAsk(call, example.value), [])
  })
  for (const [status, answer] of Object.entries(operation.responses)) {
    const { schema } = follow(answer).content['application/json']
    for (const { name, value } of examplesOf({ responses: { [status]: answer } })) test(`${status}: ${name}`, () => {
      assert.deepEqual(wrong(schema, value), [])
      if (Number(status) >= 400) assert.match(value.message, /^[A-Za-z].*[.?]$/, 'a whole sentence')
    })
  }
})

describe('the description is whole', () => {
  test('every call has a name, a sentence, who may ask, and every no that can come', () => {
    const names = calls.map(call => call.operation.operationId)
    assert.equal(new Set(names).size, names.length)
    for (const { method, path, operation } of calls) {
      const codes = Object.keys(operation.responses), open = operation['x-who'].includes('everybody')
      assert.match(operation.summary, /[.?]$/, `${method} ${path}`)
      assert.ok(operation['x-who'].length && operation.tags.length === 1, `${method} ${path}`)
      if (!open) assert.ok(examplesOf(operation).some(({ status, when }) => status === 403 && when === undefined), `${method} ${path} has no 403 for whoever may not`)
      if (!open) for (const code of ['401', '403', '503']) assert.ok(codes.includes(code), `${method} ${path} says nothing about ${code}`)
      if (operation.requestBody) assert.ok(codes.includes('400'), `${method} ${path} says nothing about 400`)
      if (/\{/.test(path)) assert.ok(codes.includes('404') || operation['x-who'].includes('letterbox'), `${method} ${path} says nothing about 404`)
      if (method === 'POST' && !operation['x-who'].some((/** @type {string} */ who) => ['pave-approval', 'letterbox', 'model-door', 'look-door'].includes(who))) assert.ok(operation.parameters.some((/** @type {any} */ one) => one.name === 'Idempotency-Key'), `${method} ${path} has no key`)
      for (const code of codes) assert.ok(code in exitCodes, `${method} ${path}: the command does not know ${code}`)
    }
  })
  test('every word has a sentence, because the handbook makes its page from them', () => {
    /** @param {any} part @param {string} at */
    const look = (part, at) => {
      if (typeof part !== 'object' || part === null) return
      for (const [name, one] of Object.entries(part.properties ?? {})) if (!part.properties || part.if === undefined || one.const === undefined) assert.ok(/** @type {any} */ (one).description || /** @type {any} */ (one).$ref, `${at}.${name} says nothing`)
      for (const [name, one] of Object.entries(part)) if (name !== 'if') look(one, `${at}.${name}`)
    }
    look(description.components.schemas, 'schemas')
    for (const { name, description: says } of Object.values(description.components.parameters)) assert.ok(says, name)
  })
  test('every no names a page that the handbook makes', () => {
    for (const { operation } of calls) for (const { status, value } of examplesOf(operation)) if (status >= 400) {
      const [, folder, word] = new RegExp(`^${handbook}/(no|rules|schemas)/([a-z0-9-]+)/`).exec(value.page) ?? []
      assert.ok(folder, value.page)
      if (folder === 'no') assert.ok(/** @type {readonly string[]} */ (noWords).includes(word), `${word} is no page`)
      if (folder === 'rules') assert.equal(word, value.rule.toLowerCase())
    }
  })
  test('every form is used', () => {
    const text = JSON.stringify(description)
    for (const kind of ['schemas', 'responses', 'parameters']) for (const name of Object.keys(description.components[kind])) assert.ok(text.includes(`#/components/${kind}/${name}"`), `nobody uses ${name}`)
  })
})

describe('an ask that does not fit gets a sentence', () => {
  const create = /** @type {any} */ (calls.find(call => call.operation.operationId === 'create')), people = /** @type {any} */ (calls.find(call => call.operation.operationId === 'people'))
  const good = create.operation.requestBody.content['application/json'].examples.refunds.value
  for (const [what, body, says] of /** @type {[string, any, string[]][]} */ ([
    ['a tier from elsewhere', { ...good, tier: 'high' }, ['tier: high does not exist. Did you mean critical?']],
    ['a type from elsewhere', { ...good, type: 'service' }, ['type: service does not exist. Did you mean api?']],
    ['no purpose', { ...good, purpose: undefined }, ['purpose is missing. Say in one sentence why the app exists.']],
    ['a name that is too long', { ...good, name: 'a-name-that-is-far-too-long' }, ['name: use lower case, digits and hyphens, at most 20.']],
    ['a key that nobody knows', { ...good, owner: 'checkout' }, ["owner is not a key. Known: data, language, name, purpose, reason, team, tier, type."]],
    ['a card number', { ...good, reason: 'Customer with card 4242 4242 4242 4242 waits' }, ['This looks like a card number, and a run record is kept for years. Nothing was written. Name the incident instead, such as INC-209.']],
    ['nothing at all', undefined, ['Say in JSON what you ask for.']], ['a list', [], ['An ask is JSON with keys and values.']]
  ])) test(what, () => assert.deepEqual(wrongWithAsk(create, body && !Array.isArray(body) ? JSON.parse(JSON.stringify(body)) : body), says))
  test('a word that the tool does not know, and a line that moves a cursor', () => {
    const [word, door] = ['word', 'answerLook'].map(id => /** @type {any} */ (calls.find(call => call.operation.operationId === id)))
    assert.deepEqual(wrongWithAsk(word, { word: 'setings' }), ['word: setings does not exist. Did you mean settings?'])
    assert.equal(wrongWithAsk(word, { word: 'cat /etc/passwd' }).length, 1)
    assert.deepEqual(wrongWithAsk(door, { number: 1, lines: ['PORT = 8080', ''] }), [])
    for (const line of ['\x1b[2J', '\x1b]0;title\x07', 'a\u202Eb', 'a\rb', 'a\nb', 'x'.repeat(401)]) assert.equal(wrongWithAsk(door, { number: 1, lines: [line] }).length, 1, JSON.stringify(line))
    for (const body of [{}, { open: true }, { over: 'because' }, { over: 'time', refused: 'both at once' }]) assert.notDeepEqual(wrongWithAsk(door, body), [])
  })
  test('two things about a person at once', () => assert.deepEqual(wrongWithAsk(people, { person: 'owen-price', role: 'engineer', leaves: true }), ['Say one thing about them: role, to, away or leaves.']))
  test('a plan needs no sealed value, so nothing sealed travels for it', () => {
    const secret = /** @type {any} */ (calls.find(call => call.operation.operationId === 'setSecret')), { sealed, ...ask } = secret.operation.requestBody.content['application/json'].examples.staging.value
    assert.deepEqual(wrongWithAsk(secret, ask, { plan: true }), [])
    assert.deepEqual(wrongWithAsk(secret, ask), ['sealed is missing.'])
    assert.deepEqual(wrongWithAsk(secret, { ...ask, sealed }), [])
    assert.equal(wrongWithAsk(secret, { ...ask, sealed: 'hunter2' }, { plan: true })[0], 'sealed: this is no sealed value. Update the command, then try again: pave secret set.')
  })
  test('nothing about a person', () => assert.deepEqual(wrongWithAsk(people, { person: 'owen-price' }), ['Say one thing about them: role, to, away or leaves.']))
})
