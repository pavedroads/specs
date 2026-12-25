// What the files of the example company show by themselves.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkChange, checkCompany, checkFile, read } from '../index.js'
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
  const files = withChange({ ...company, 'hello/app.yaml': smallest }, 'org/repositories.yaml', 'images: platform\n', 'hello: checkout\nimages: platform\n')
  assert.deepEqual(checkCompany(files, { today }).problems, [])
})
test('Two copies that nobody asked for', () => {
  assert.equal(data('refunds/app.yaml').components.sender.environments, undefined)
  const { copies, size } = data('deployments/apps/refunds/production.yaml').components.sender
  assert.deepEqual([copies, size], ['2', 'small'])
})
test('Chloe looks at night', () => {
  const cell = data('deployments/apps/refunds/production.yaml')
  assert.deepEqual([cell.version, cell.record], ['v1.1.0', 'R-1077'])
  for (const part of /** @type {any[]} */ (Object.values(cell.components))) assert.match(part.copies, /^\d+$/)
  assert.deepEqual(cell.components.sender.calls, ['payments', 'ledger', 'partner/card-processor'])
})
test('The bank asks to wait', () => {
  assert.equal(data('deployments/apps/payouts/production.yaml').components['payout-file'].paused, 'R-1101')
  const file = 'deployments/apps/payouts/production.yaml'
  assert.deepEqual(linesOf(checkCompany(withChange(company, file, 'paused: R-1101', 'paused: none'), { today }).problems).map(line => line.replace(/^line \d+: /, '')), ['paused: write the number of the run record, such as R-1101. Without a pause leave it out.'])
})
test('One place only', () => {
  const card = data('images/barman-cloud.yaml')
  assert.equal(Object.keys(card.comparedBy).length, 2)
  for (const letters of /** @type {string[]} */ (Object.values(card.comparedBy))) assert.ok(card.image.includes(`@sha256:${letters}`))
})
test('A card with a tab in it: it stops only that agent', () => {
  const file = 'agents/upkeep/agent.yaml'
  const answer = checkCompany(withChange(company, file, 'purpose:', '\tpurpose:'), { today })
  assert.deepEqual(answer.problems.map(problem => problem.file), [file])
})
test('One day late: an exception that is over stays a note, and opens nothing new', () => {
  const file = 'guardrails/exceptions/sec-04-payouts.yaml', ends = data(file).ends
  const later = new Date(Date.parse(ends) + 86_400_000).toISOString().slice(0, 10)
  const answer = checkCompany(company, { today: later })
  assert.deepEqual(answer.problems, [])
  assert.ok(linesOf(answer.notes.filter(note => note.file === file)).some(line => line.endsWith(`This ended on ${ends}. It opens nothing new.`)))
})
test('a preview is written like a cell, and never stands in Git', () => {
  const preview = company['deployments/apps/refunds/staging.yaml'].replace('environment: staging', 'environment: preview').replace(/^version: .*$/m, 'version: pr-41')
  assert.deepEqual(checkFile('preview.yaml', preview).problems, [])
  assert.deepEqual(linesOf(checkFile('preview.yaml', preview.replace('version: pr-41', 'version: v1.2.0')).problems).map(line => line.replace(/^line \d+: /, '')), ['version: a preview has the number of its pull request, such as pr-41, and nothing else has.'])
  const answer = checkChange(company, { ...company, 'deployments/apps/refunds/preview.yaml': preview }, { today })
  assert.ok(linesOf(answer.problems).some(line => line.endsWith('A preview never stands in Git. It goes by itself.')))
})
test('an app of type custom', () => {
  const custom = smallest.replace('api: {type: api}', `render:
    type: custom
    openTo: {staff: [read]}
    objectives: {within: 2 s}`)
  assert.deepEqual(checkFile('hello/app.yaml', custom).problems, [])
})
