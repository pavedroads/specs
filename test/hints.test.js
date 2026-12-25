// People bring words from other tools. A guess helps only when it is right.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { checkFile } from '../index.js'
import { company, today } from './company.js'

const file = 'product-api-refunds/app.yaml', goals = 'objectives: {availability: 99.9%, within: 500 ms}\n'
/** What the check says about one more line in the app file. @param {string} line @param {string} after the line it stands behind */
const said = (line, after) => {
  assert.ok(company[file].includes(after))
  return checkFile(file, company[file].replace(after, `${after}${line}\n`), { today }).problems.map(problem => problem.message).join(' ')
}
describe('a word from another tool gets ours', () => {
  for (const [line, after, ours] of [
    ['    environments: {production: {replicas: 3}}', goals, 'copies'], ['    environments: {production: {memory: 1Gi}}', goals, 'size'], ['    egress: [ledger]', goals, 'calls'], ['    dependsOn: [db]', goals, 'uses'],
    ['    allowFrom: {payments: [ask]}', goals, 'openTo'], ['    ENV: {A: b}', goals, 'settings'], ['    credentials: [A_KEY]', goals, 'secrets'], ['    slo: {within: 1 s}', goals, 'objectives'], ['team: checkout', 'tier: critical\n', 'owner'], ['description: x', 'tier: critical\n', 'purpose']
  ]) test(line.trim(), () => assert.match(said(line, after), new RegExp(`Did you mean ${ours}\\?`)))
})
describe('a word that has no place here gets no guess', () => {
  for (const line of ['    port: 8080', '    healthcheck: /health', '    namespace: refunds', '    colour: green', '    apiVersion: v1']) test(line.trim(), () => {
    const says = said(line, goals)
    assert.match(says, new RegExp(`${line.trim().split(':')[0]} is not a key`))
    assert.doesNotMatch(says, /Did you mean/)
  })
})
