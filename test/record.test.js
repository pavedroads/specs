// The run record: a chain that shows every change, and nothing in it that must not be read.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, test } from 'node:test'
import { brokenAt, checkFile, digestOf, nextEntry, privateIn, tooMuchIn } from '../index.js'
import { linesOf } from './company.js'

const folder = new URL('../contracts/run-record/v1/examples/', import.meta.url)
const text = (/** @type {string} */ name) => readFileSync(new URL(`${name}.json`, folder), 'utf8')
const record = (/** @type {string} */ name) => JSON.parse(text(name))
const wrong = (/** @type {any} */ changed) => checkFile('records/one.json', JSON.stringify(changed, null, 2)).problems.map(p => p.message)
/** The same record with another first entry, and a chain that holds. @param {any} old @param {(first: any) => void} change */
const from = (old, change) => {
  /** @type {any[]} */
  const entries = []
  change(old.entries[0])
  for (const { n, before, digest, ...said } of old.entries) entries.push(nextEntry(entries, said))
  return { ...old, entries }
}

for (const file of readdirSync(folder)) test(`a good example: ${file}`, () => assert.deepEqual(checkFile(file, readFileSync(new URL(file, folder), 'utf8')).problems, []))

describe('it names people, and what each of them did', () => {
  test('Refunds v1.1.0', () => {
    const { wrote, read, asked, agreed } = record('R-1077')
    assert.deepEqual([wrote, read, [asked], agreed].map(people => people.map((/** @type {any} */ who) => who.person)), [['leila-haddad'], ['sofia-marques'], ['leila-haddad'], ['sofia-marques']])
    for (const who of [...wrote, ...read, asked, ...agreed]) assert.match(who.at, /^2027-09-06T/)
  })
  test('An agent asked for Owen', () => {
    const release = record('R-1077')
    release.asked = { person: 'owen-price', agent: 'upkeep', at: '2027-09-06T12:40:00Z' }
    for (const who of ['upkeep', 'owen-price']) assert.deepEqual(wrong(from(release, first => { first.who = who })), [])
  })
  test('nobody reads their own change', () => {
    const release = from(record('R-1077'), first => { first.data.read = ['leila-haddad'] })
    release.read = [{ person: 'leila-haddad' }]
    assert.deepEqual(wrong(release), ["leila-haddad wrote it, so they can't be the one who read it."])
    release.read[0].note = 'no second person'
    assert.deepEqual(wrong(release), [], 'unless it says that nobody else was there')
  })
})
test('A refused ask: the record still says who refused, and why', () => {
  const { state, entries } = record('R-1080')
  assert.equal(state, 'refused')
  assert.deepEqual([entries.at(-1).who, entries.at(-1).data.reason], ['sofia-marques', 'Not on the day before the audit. Ask again on Friday'])
})
test('A rule changed since then: the record names the version and its limit on that day', () => {
  const { rules } = record('R-1077').entries.find((/** @type {any} */ entry) => entry.what === 'checked').data
  assert.deepEqual(rules.find((/** @type {any} */ rule) => rule.rule === 'SEC-04'), { rule: 'SEC-04', version: 3, answer: 'passed', limits: { serious: '14 days' } })
})
test('The night of INC-209', () => {
  const { asked, reason, incident, entries } = record('R-1093')
  assert.deepEqual([asked.at, asked.person, entries[0].data.from, entries[0].data.to, entries.at(-1).data.seconds, reason, incident], ['2027-09-15T02:12:00Z', 'chloe-dubois', 'v1.2.0', 'v1.1.0', 41, 'INC-209', 'INC-209'])
})

describe('kept, and never edited', () => {
  test('Somebody changes the past', () => {
    for (const n of [1, 2, 3, 4]) {
      const changed = record('R-1042')
      changed.entries[n - 1].who = 'owen-price'
      assert.deepEqual(wrong(changed), [`Entry ${n} does not fit any more. Somebody changed it, or one before it is gone.`])
      // Whoever also writes a new digest breaks the next one, or the copy outside.
      changed.entries[n - 1].digest = digestOf(changed.entries[n - 1])
      assert.equal(brokenAt(changed.entries), n === 4 ? undefined : n + 1)
    }
  })
  test('Somebody changes only the top, where people look first', () => {
    const release = record('R-1077'), mallory = [{ person: 'mallory' }]
    /** @type {[Record<string, any>, string][]} */
    const tries = [
      [{ asked: { person: 'mallory' } }, 'asked: the first entry names leila-haddad, and this names somebody else.'],
      [{ wrote: mallory }, 'wrote: the entries name other people.'], [{ read: mallory }, 'read: the entries name other people.'], [{ read: [] }, 'read: the entries name other people.'],
      [{ agreed: [...release.agreed, ...mallory] }, 'agreed: mallory said yes in none of the entries.'], [{ agreed: [] }, 'agreed: sofia-marques said yes in an entry, and is missing here.'],
      [{ reason: 'Nothing special' }, 'reason: the first entry says something else.'], [{ state: 'refused' }, 'state: the entries say done.'], [{ state: 'open' }, 'state: the entries say done.']
    ]
    for (const [top, says] of tries) assert.deepEqual(wrong({ ...release, ...top }), [says])
    assert.deepEqual(wrong({ ...release, entries: release.entries.slice(0, -3) }), ['state: the entries say open.'], 'and an end that is cut off shows')
  })
  test('a record from before says the reason only at the top: that is a note, and no mistake', () => {
    const old = from(record('R-1077'), first => { for (const key of ['reason', 'wrote', 'read']) delete first.data[key] })
    const { problems, notes } = checkFile('records/one.json', JSON.stringify(old))
    assert.deepEqual([problems, notes.map(note => note.message)], [[], ['wrote', 'read', 'reason'].map(key => `${key}: no entry says it, so nobody would see a change.`)])
  })
  test('odd records get a sentence, and never a crash', () => {
    const good = record('R-1077')
    for (const odd of [null, 5, 'x', [], {}, { ...good, entries: [] }, { ...good, entries: [null] }, { ...good, entries: 'x' }, { ...good, wrote: 'x' }, { ...good, read: [null] }, { ...good, agreed: null }, { ...good, asked: 'x' }]) assert.ok(wrong(odd).length, JSON.stringify(odd)?.slice(0, 60))
  })
  test('an entry in the middle is gone', () => {
    const changed = record('R-1042')
    changed.entries.splice(1, 1)
    assert.equal(brokenAt(changed.entries), 2)
  })
  test('the order of the keys changes nothing', () => {
    const [first] = record('R-1042').entries
    assert.equal(digestOf(Object.fromEntries(Object.entries(first).reverse())), first.digest)
  })
  test('a mistake is put right by a new entry', () => {
    const { entries } = record('R-1042')
    const more = [...entries, nextEntry(entries, { at: '2027-03-05T08:00:00Z', who: 'leila-haddad', what: 'corrected', data: { entry: 1, says: 'the tier is standard' } })]
    assert.equal(brokenAt(more), undefined)
    assert.equal(more.at(-1).before, entries.at(-1).digest)
  })
})
test('A record from last year: a field that nobody here knows does no harm', () => {
  assert.deepEqual(wrong({ ...record('R-1077'), weather: 'rain' }), [])
})

describe('nothing in it that must not be read', () => {
  test('A reason with too much in it', () => {
    const said = tooMuchIn('Customer with card 4242 4242 4242 4242 waits since Monday')
    assert.equal(said, 'This looks like a card number, and a run record is kept for years. Nothing was written. Name the incident instead, such as INC-209.')
    assert.ok(!said?.includes('4242'))
  })
  for (const [text, what] of /** @type {[string, string | undefined][]} */ ([
    ['password: hunter2', 'a password'], ['write to somebody@example.org', 'the address of a person'], [`it is ghp_${'a1'.repeat(18)}`, 'a key'],
    ['GB33 BUKB 2020 1555 5555 55', 'an account at a bank'], [`-----BEGIN EC ${'private key'.toUpperCase()}-----`, 'a private key'],
    ['INC-209, stuck refunds', undefined], ['order 1234567890123 is late', undefined], ['REFUND_WINDOW_DAYS 90 to 120', undefined], ['the password page is slow', undefined], ['since 2027-09-15T02:12:00Z', undefined]
  ])) test(`${what ? 'refused' : 'fine'}: ${what ?? text}`, () => assert.equal(privateIn(text), what))
})
