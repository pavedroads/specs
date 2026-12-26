// What the files of the example company show by themselves.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { checkChange, checkCompany, checkFile, read } from '../index.js'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { isTakenForTeams, roles } from '../words.js'
import { readCompany, readRepository } from '../check/files.js'
import { company, linesOf, today, withChange } from './company.js'

const smallest = `apiVersion: pavedroads.dev/v1
kind: App
name: hello
owner: checkout
purpose: Says hello to whoever calls it
tier: low
data: public
components:
  api: {type: api}
`
const data = (/** @type {string} */ file) => /** @type {any} */ (read(company[file], file).data)

test('Nine lines are enough', () => {
  assert.equal(smallest.trim().split('\n').length, 9)
  const files = withChange({ ...company, 'product-api-hello/app.yaml': smallest }, 'company-org/repositories.yaml', 'company-handbook: platform\n', 'product-api-hello: checkout\ncompany-handbook: platform\n')
  assert.deepEqual(checkCompany(files, { today }).problems, [])
})
test('Two copies that nobody asked for', () => {
  assert.equal(data('product-api-refunds/app.yaml').components.sender.environments, undefined)
  const { copies, size } = data('platform-deployments/apps/refunds/production.yaml').components.sender
  assert.deepEqual([copies, size], ['2', 'small'])
})
test('Chloe looks at night', () => {
  const cell = data('platform-deployments/apps/refunds/production.yaml')
  assert.deepEqual([cell.version, cell.record], ['v1.1.0', 'R-1077'])
  for (const part of /** @type {any[]} */ (Object.values(cell.components))) assert.match(part.copies, /^\d+$/)
  assert.deepEqual(cell.components.sender.calls, ['payments', 'ledger', 'partner/card-processor'])
})
test('The bank asks to wait', () => {
  assert.equal(data('platform-deployments/apps/payouts/production.yaml').components['payout-file'].paused, 'R-1101')
  const file = 'platform-deployments/apps/payouts/production.yaml'
  assert.deepEqual(linesOf(checkCompany(withChange(company, file, 'paused: R-1101', 'paused: none'), { today }).problems).map(line => line.replace(/^line \d+: /, '')), ['paused: write the number of the run record, such as R-1101. Without a pause leave it out.'])
})
test('One place only', () => {
  const card = data('platform-images/barman-cloud.yaml')
  assert.equal(Object.keys(card.comparedBy).length, 2)
  for (const letters of /** @type {string[]} */ (Object.values(card.comparedBy))) assert.ok(card.image.includes(`@sha256:${letters}`))
})
test('A card with a tab in it: it stops only that agent', () => {
  const file = 'platform-agents/upkeep/agent.yaml'
  const answer = checkCompany(withChange(company, file, 'purpose:', '\tpurpose:'), { today })
  assert.deepEqual(answer.problems.map(problem => problem.file), [file])
})
test('One day late: an exception that is over stays a note, and opens nothing new', () => {
  const file = 'security-guardrails/exceptions/sec-04-payouts.yaml', ends = data(file).ends
  const later = new Date(Date.parse(ends) + 86_400_000).toISOString().slice(0, 10)
  const answer = checkCompany(company, { today: later })
  assert.deepEqual(answer.problems, [])
  assert.ok(linesOf(answer.notes.filter(note => note.file === file)).some(line => line.endsWith(`This ended on ${ends}. It opens nothing new.`)))
})
test('a preview is written like a cell, and never stands in Git', () => {
  const preview = company['platform-deployments/apps/refunds/staging.yaml'].replace('environment: staging', 'environment: preview').replace(/^version: .*$/m, 'version: pr-41')
  assert.deepEqual(checkFile('preview.yaml', preview).problems, [])
  assert.deepEqual(linesOf(checkFile('preview.yaml', preview.replace('version: pr-41', 'version: v1.2.0')).problems).map(line => line.replace(/^line \d+: /, '')), ['version: a preview has the number of its pull request, such as pr-41, and nothing else has.'])
  const answer = checkChange(company, { ...company, 'platform-deployments/apps/refunds/preview.yaml': preview }, { today })
  assert.ok(linesOf(answer.problems).some(line => line.endsWith('A preview never stands in Git. It goes by itself.')))
})
test('an app of type custom', () => {
  const custom = smallest.replace('api: {type: api}', `render:
    type: custom
    openTo: {staff: [read]}
    objectives: {within: 2 s}`)
  assert.deepEqual(checkFile('product-custom-hello/app.yaml', custom).problems, [])
})
test('a team can not take the name of a group that opens doors', () => {
  for (const name of ['everyone', 'on-call', 'guests', 'me-leila-haddad', 'all', 'staff', 'public', 'constructor', ...roles.map(role => `checkout-${role}`)]) {
    const files = Object.fromEntries(Object.entries({ ...company, [`company-org/teams/${name}.yaml`]: company['company-org/teams/merchants.yaml'].replace('name: merchants', `name: ${name}`) }))
    const says = checkCompany(files, { today }).problems.filter(problem => problem.file === `company-org/teams/${name}.yaml`).map(problem => problem.message)
    assert.ok(says.includes(`${name} is taken: it is a word of ours, or a group with rights of its own.`), `${name}: ${says}`)
  }
  for (const name of ['checkout', 'platform', 'security', 'on-call-tools', 'approver-tools', 'mean-time']) assert.equal(isTakenForTeams(name), false, name)
})

describe('what lies in a folder', () => {
  /** @param {import('node:test').TestContext} t @param {Record<string, string>} files */
  const folderWith = (t, files) => {
    const folder = mkdtempSync(join(tmpdir(), 'files-'))
    t.after(() => rmSync(folder, { recursive: true, force: true }))
    for (const [file, text] of Object.entries(files)) { mkdirSync(join(folder, dirname(file)), { recursive: true }); writeFileSync(join(folder, file), text) }
    return folder
  }
  const says = (/** @type {Record<string, string>} */ files) => checkCompany(files, { today }).problems.map(problem => `${problem.file}: ${problem.message}`)

  test('app.yml: a file that nobody reads is refused, and not passed over', t => {
    const files = readCompany(folderWith(t, { 'product-api-refunds/app.yml': company['product-api-refunds/app.yaml'], 'company-org/repositories.yml': 'refunds: checkout\n' }))
    assert.deepEqual(says(files).sort(), ['company-org/repositories.yml: Nobody reads repositories.yml. Its name has to end in .yaml.', 'product-api-refunds/app.yml: Nobody reads app.yml. Its name has to end in .yaml.'])
  })
  test('a link in place of a file', t => {
    const folder = folderWith(t, { 'product-api-refunds/other.yaml': company['product-api-refunds/app.yaml'] })
    symlinkSync('other.yaml', join(folder, 'product-api-refunds/app.yaml'))
    assert.deepEqual(says(readCompany(folder)), ['product-api-refunds/app.yaml: This is a link, and nobody follows it. Write the file itself.'])
    assert.deepEqual(says(readRepository(join(folder, 'product-api-refunds'), 'product-api-refunds')), ['product-api-refunds/app.yaml: This is a link, and nobody follows it. Write the file itself.'])
  })
  test('an app called test, tests or examples is read like any other', t => {
    const cell = company['platform-deployments/apps/refunds/production.yaml']
    for (const name of ['test', 'tests', 'examples', 'dist', 'stand-in', 'openspec']) assert.deepEqual(Object.keys(readCompany(folderWith(t, { [`platform-deployments/apps/${name}/production.yaml`]: cell }))), [`platform-deployments/apps/${name}/production.yaml`])
  })
  test('starter code, an example and a store of packages are nobody\'s files', t => {
    const app = company['product-api-refunds/app.yaml']
    assert.deepEqual(readCompany(folderWith(t, { 'platform-archetypes/start/node/types/api/app.yaml': app, 'product-api-refunds/docs/app.yaml': app, 'product-api-refunds/node_modules/app.yaml': app, 'product-api-refunds/readme.yml': 'a: 1\n', 'product-api-refunds/tests/fixtures/pave-request.json': '{}' })), {})
  })
})

test('a .json file is JSON: what only YAML can read is refused, because our programs read JSON', () => {
  const file = 'product-api-refunds/tests/stand-ins/payments.json', good = JSON.stringify([{ method: 'POST', path: '/charges/{charge}/refunds', answer: { status: 201, body: { refund: 're_1' } } }], null, 2), says = 'This is not JSON. A comma too many, a remark or a missing quote is the usual reason.'
  /** @type {[string, string, number][]} */
  const tries = [['a remark', good.replace('\n', '\n  // a remark\n'), 2], ['a comma too many', good.replace(/\]$/, ',]'), good.split('\n').length], ['YAML', 'calls:\n  - method: GET\n', 1], ['an empty file', '', 1]]
  for (const [what, text, line] of tries) {
    const { problems } = checkFile(file, text)
    assert.deepEqual(problems.map(problem => [problem.line, problem.message]), [[line, what === 'an empty file' ? 'This file is empty.' : says]], what)
  }
  assert.deepEqual(checkFile(file, good).problems, [])
})
