// The signed statements: what stands in them, and when one does not count.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, test } from 'node:test'
import { kindOfPermit, statementOf, wrongWith } from '../index.js'

const folder = new URL('../contracts/evidence/v1/examples/', import.meta.url)
/** @param {string} name */
const example = name => JSON.parse(readFileSync(new URL(`${name}.json`, folder), 'utf8'))
const digestOf = (/** @type {any} */ said) => `sha256:${said.subject[0].digest.sha256}`
/** The same statement with other words in it. @param {string} name @param {Record<string, any>} other */
const with_ = (name, other) => { const said = example(name); Object.assign(said.predicate, other); return said }
const at = (/** @type {string} */ time) => new Date(time)

for (const file of readdirSync(folder)) test(`a good example: ${file}`, () => {
  const said = example(file.replace('.json', '')), statement = said.predicateType.split('/').at(-2)
  assert.deepEqual(wrongWith(said, { statement, digest: digestOf(said), now: at(said.predicate.timestamp), deciding: true }), [])
  assert.deepEqual(statementOf({ name: said.subject[0].name.replace('ghcr.io/pavedroads/', ''), digest: digestOf(said), statement, predicate: said.predicate }), said)
})

describe('it is about one digest', () => {
  test('another digest, another type, no statement at all', () => {
    const said = example('permit-app'), digest = digestOf(said)
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digest.replace('9f', '8f') }), ['This statement is about something else.'])
    assert.deepEqual(wrongWith(said, { statement: 'ready', digest }), ['This is no ready: its type is another one.'])
    for (const nothing of [undefined, null, 'yes', {}, []]) assert.deepEqual(wrongWith(nothing, { statement: 'permit', digest }), ['This is no statement.'])
  })
  test('the text names another image than the one it is attached to', () => {
    const other = `sha256:${'a'.repeat(64)}`
    assert.deepEqual(wrongWith(with_('permit-app', { image: other }), { statement: 'permit', digest: digestOf(example('permit-app')) }), ['It names another digest than the one it is attached to.'])
  })
})

describe('a date is looked at only when a person decides', () => {
  const said = example('ready'), digest = digestOf(said), later = at('2027-09-09T13:00:00Z')
  test('A machine dies on day three', () => assert.deepEqual(wrongWith(said, { statement: 'ready', digest, now: later }), []))
  test('the same ready is too old for a yes', () => assert.deepEqual(wrongWith(said, { statement: 'ready', digest, now: later, deciding: true }), ['It ended at 2027-09-08T13:05:00Z.']))
  test('nobody signs a ready for a week', () => {
    assert.deepEqual(wrongWith(with_('ready', { until: '2027-09-13T13:05:00Z' }), { statement: 'ready', digest }), ['It counts for 48 hours at most, and this one says more.'])
  })
})

describe('ready says who looked, when and by which rules', () => {
  test('A stranger reads it: the exception, and never the flaw', () => {
    const said = example('ready-with-an-exception')
    assert.deepEqual(said.predicate.exceptions, ['E-12'])
    assert.deepEqual(wrongWith(with_('ready-with-an-exception', { findings: ['a library'] }), { statement: 'ready', digest: digestOf(said) }).length, 1)
  })
  test('when nobody looked it says so, with two names', () => {
    const digest = digestOf(example('ready-nobody-looked'))
    assert.deepEqual(wrongWith(with_('ready-nobody-looked', { approvedBy: ['sofia-marques'] }), { statement: 'ready', digest }), ['approvedBy: the names of two people, one of them from Security.'])
    const alone = example('ready-nobody-looked')
    delete alone.predicate.approvedBy
    assert.deepEqual(wrongWith(alone, { statement: 'ready', digest }), ['approvedBy is missing. When nobody looked, two people stand in for Porthos.'])
  })
})

describe('a permit names the place', () => {
  const app = example('permit-app'), digest = digestOf(app)
  test('Everybody in Checkout is played: the permit says rehearsal, and counts', () => {
    assert.equal(app.predicate.rehearsal, true)
    assert.deepEqual(wrongWith(app, { statement: 'permit', digest, same: { app: 'refunds', environment: 'production' } }), [])
  })
  test('a permit of refunds does not start payouts', () => {
    assert.deepEqual(wrongWith(app, { statement: 'permit', digest, same: { app: 'payouts' } }), ['app: it was given for refunds, and not for payouts.'])
  })
  test('without a run record it takes two people, unless Pave was up', () => {
    assert.deepEqual(wrongWith(with_('permit-app', { record: null }), { statement: 'permit', digest }), ['approvedBy: without a run record it takes the names of two people.'])
    const none = example('permit-app')
    delete none.predicate.record
    assert.deepEqual(wrongWith(none, { statement: 'permit', digest }), ['record is missing.'])
    assert.deepEqual(wrongWith(with_('permit-app-while-pave-was-down', { approvedBy: ['sofia-marques', 'sofia-marques'] }), { statement: 'permit', digest }), ['approvedBy: without a run record it takes the names of two people.'])
  })
  for (const [what, file] of [['blocks an image', 'permit-package-that-only-blocks'], ['closes a partner', 'permit-package-that-only-closes-a-partner']]) test(`a package that only ${what} needs one person from Security while Pave is down`, () => {
    const only = example(file)
    assert.equal(kindOfPermit(only.predicate), 'package')
    assert.deepEqual(wrongWith(only, { statement: 'permit', digest: digestOf(only) }), [])
    const { blocks, closes, ...more } = only.predicate
    assert.deepEqual(wrongWith({ ...only, predicate: more }, { statement: 'permit', digest: digestOf(only) }), ['approvedBy: without a run record it takes the names of two people.'])
  })
})

describe('two short permits have an end', () => {
  test("Yuki's permit of last week", () => {
    const said = example('permit-look'), digest = digestOf(said)
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest, now: at('2027-09-15T15:11:59Z') }), [])
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest, now: at('2027-09-22T09:00:00Z') }), ['It ended at 2027-09-15T15:12:00Z.'])
  })
  test('a statement for later counts today for nobody', () => {
    const now = at('2027-09-06T12:00:00Z'), later = '2027-09-07T09:00:00Z', plus = (/** @type {number} */ minutes, from = later) => new Date(Date.parse(from) + minutes * 60_000).toISOString().replace('.000', '')
    const says = `It was signed for ${later}, and that is still to come.`
    for (const [name, minutes] of /** @type {[string, number][]} */ ([['permit-look', 60], ['permit-secret', 10]])) {
      const said = with_(name, { timestamp: later, end: plus(minutes) })
      assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digestOf(said), now }), [says], name)
      assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digestOf(said), now: at(plus(-0.5)) }), [], 'clocks differ a little')
      assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digestOf(said), now: at(plus(-2)) }), [says])
    }
    const ready = with_('ready', { looked: later, timestamp: later, until: plus(48 * 60) })
    assert.deepEqual(wrongWith(ready, { statement: 'ready', digest: digestOf(ready), now, deciding: true }), [says])
    assert.deepEqual(wrongWith(ready, { statement: 'ready', digest: digestOf(ready), now }), [], 'a program that starts does not read the date')
  })
  test('a look for more than an hour', () => {
    assert.deepEqual(wrongWith(with_('permit-look', { end: '2027-09-15T15:12:01Z' }), { statement: 'permit', digest: digestOf(example('permit-look')), now: at('2027-09-15T14:20:00Z') }), ['It counts for 60 minutes at most, and this one says more.'])
  })
  test('a secret with another sealed value', () => {
    const said = example('permit-secret'), other = `sha256:${'b'.repeat(64)}`, now = at('2027-03-05T09:31:00Z')
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digestOf(said), now }), [])
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest: other, now }), ['This statement is about something else.'])
    assert.deepEqual(wrongWith(said, { statement: 'permit', digest: digestOf(said), now: at('2027-03-05T09:41:00Z') }), ['It ended at 2027-03-05T09:40:00Z.'])
  })
})

test('Whose Java is this? A copy says whose it is, and how we knew', () => {
  const said = example('copy'), digest = digestOf(said)
  assert.match(said.predicate.copyOf, /^gcr\.io\/distroless\/java25/)
  assert.deepEqual(wrongWith(with_('copy', { maker: {} }), { statement: 'copy', digest }), ['maker: signer and issuer, or key, or sameAs, or comparedBy.'])
})
test('Two people compared it: with twelve letters each, and a rehearsal says so', () => {
  const said = example('copy-compared-by-two'), digest = digestOf(said), wrong = ['maker: signer and issuer, or key, or sameAs, or comparedBy.']
  assert.equal(said.predicate.maker.rehearsal, true)
  for (const maker of [{ comparedBy: { 'elin-berg': '5162fca0f56e' } }, { comparedBy: { 'elin-berg': 'c669', 'daniel-cho': 'c669' } }, { key: 'https://example.org/key.pub' }, { sameAs: 'gcr.io/other', rehearsal: true }]) {
    assert.deepEqual(wrongWith(with_('copy-compared-by-two', { maker }), { statement: 'copy', digest }), wrong)
  }
  assert.deepEqual(wrongWith(with_('copy-compared-by-two', { maker: { key: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE' } }), { statement: 'copy', digest }), [])
})
test('we sign nothing that would not count', () => {
  const { predicate } = example('permit-app')
  assert.throws(() => statementOf({ name: 'refunds', digest: `sha256:${'c'.repeat(64)}`, statement: 'permit', predicate }), /We do not sign this\. It names another digest/)
})
