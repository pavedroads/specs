// Forms that came after the first files: the answers of a called app, the longer line of a repository, an ask with lists.
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { checkChange, checkCompany, checkFile, kindOfPlace, readRepository } from '../index.js'
import { company, linesOf, today, withChange } from './company.js'

const file = 'product-api-refunds/tests/stand-ins/payments.json'
const answers = [{ method: 'POST', path: '/charges/{charge}/refunds', answer: { status: 201, body: { refund: 're_1', state: 'on-its-way' } } }]
const told = (/** @type {any} */ content, path = file) => {
  const answer = checkCompany({ ...company, [path]: typeof content === 'string' ? content : JSON.stringify(content, null, 2) }, { today })
  return linesOf([...answer.problems, ...answer.notes])
}

describe('tests/stand-ins/payments.json plays payments on a laptop', () => {
  test('a good one', () => assert.deepEqual(told(answers), []))
  test('a partner is played the same way', () => assert.deepEqual(told(answers, 'product-api-refunds/tests/stand-ins/card-processor.json'), []))
  test('nobody asks it', () => assert.deepEqual(told(answers, 'product-api-refunds/tests/stand-ins/payouts.json'), ['line 1: refunds does not call payouts, so nothing asks this file.']))
  test('mistakes get their line', () => {
    assert.deepEqual(told([{ method: 'post', path: 'charges', response: { status: 200 } }]), [
      'line 3: method: post does not exist. Did you mean POST?', 'line 4: path begins with a slash, such as /charges/{charge}. What stands in {…} fits any one word.',
      'line 5: response is not a key of a call. Did you mean answer?', 'line 2: answer is missing. Write its status and its body.'
    ].sort((a, b) => Number(a.split(/ |:/)[1]) - Number(b.split(/ |:/)[1])))
  })
  test('it is found in the folder of an app, and other tests are left alone', t => {
    const folder = mkdtempSync(join(tmpdir(), 'specs-'))
    t.after(() => rmSync(folder, { recursive: true }))
    cpSync(new URL('../company/product-api-refunds', import.meta.url).pathname, folder, { recursive: true })
    mkdirSync(join(folder, 'tests/stand-ins'), { recursive: true })
    writeFileSync(join(folder, 'tests/stand-ins/payments.json'), JSON.stringify(answers))
    writeFileSync(join(folder, 'tests/wrong.yaml'), 'apiVersion: pavedroads.dev/v1\nkind: App\n')
    assert.deepEqual(Object.keys(readRepository(folder, 'product-api-refunds')).sort(), ['product-api-refunds/app.yaml', file])
  })
})

test("the first app of the company does not pay for others' old troubles", () => {
  const { 'product-api-refunds/app.yaml': refunds, ...rest } = Object.fromEntries(Object.entries(company).filter(([name]) => !/^product-(?!api-refunds\/)/.test(name)))
  const before = withChange(rest, 'company-org/repositories.yaml', 'product-api-refunds: checkout\n', '')
  const answer = checkChange(before, { ...rest, 'product-api-refunds/app.yaml': refunds }, { today })
  assert.deepEqual(answer.problems.map(problem => problem.file), Array(4).fill('product-api-refunds/app.yaml'), 'only its own: the apps it calls are not there yet')
  assert.ok(answer.notes.some(note => note.file === 'security-guardrails/partners/bank.yaml' && note.message.includes('There is no app payouts. Is it planned? Make it first with pave app create payouts, or ')))
})

test('the name of a retired app is never given again', () => {
  const answer = checkCompany(withChange(company, 'company-org/repositories.yaml', 'refunds: checkout', 'refunds: {team: checkout, retired: 2027-03-01}'), { today })
  assert.deepEqual(linesOf(answer.problems), ['line 3: refunds was retired on 2027-03-01, and its name is never given again. Pick another.'])
})

test('a card is platform-agents/<name>/agent.yaml, and a list beside the folders is none', () => {
  assert.deepEqual(kindOfPlace('platform-agents/upkeep/agent.yaml'), { kind: 'Agent', name: 'upkeep' })
  assert.equal(kindOfPlace('platform-agents/levels.yaml'), undefined)
})

describe('pave-request.json', () => {
  const ask = (/** @type {any} */ more) => linesOf(checkFile('pave-request.json', JSON.stringify({ apiVersion: 'pavedroads.dev/v1', kind: 'Request', ...more }, null, 2)).problems)
  const digest = `sha256:${'a'.repeat(64)}`, files = [{ name: 'pave-linux-x64', sha256: 'b'.repeat(64) }]
  for (const [what, good] of Object.entries({
    'an image from main': { ask: 'image', image: digest }, 'a preview': { ask: 'preview', image: digest },
    'a tool with two images and a file': { ask: 'version', version: 'v1.4.0', images: [{ name: 'pave', digest }, { name: 'portal', digest }], files },
    'a tool without an image': { ask: 'version', version: 'v1.4.0', files }, 'a tool without a file': { ask: 'version', version: 'v1.4.0', images: [{ name: 'people', digest }] },
    'new copies': { ask: 'copy', images: [{ name: 'node-26', digest }] }, 'the site': { ask: 'site' }, 'news for a team': { ask: 'news', sealed: 'bmV3cw'.repeat(20) }
  })) test(`fine: ${what}`, () => assert.deepEqual(ask(good), []))
  test('A run says it is somebody else', () => {
    assert.deepEqual(ask({ ask: 'image', image: digest, repository: 'product-api-payments' }), ['line 6: repository is not a key. Leave it out, Pave asks GitHub.'])
    assert.deepEqual(ask({ ask: 'image', image: digest, person: 'owen-price' }), ['line 6: person is not a key. Leave it out, Pave asks GitHub.'])
  })
  test('a version with nothing in it', () => assert.deepEqual(ask({ ask: 'version', version: 'v1.4.0' }), ['line 1: A version brings images, files or both. Name them with their digests.']))
  test('an ask that nobody knows', () => assert.deepEqual(ask({ ask: 'delete' }), ['line 4: ask: delete does not exist. Use image, preview, version, copy, site, news.']))
})
