// Somebody will write a password into a file one day. No answer may say it again, because answers stand in public logs.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkChange, checkCompany, checkFile } from '../index.js'
import { addSchema, checkSchema } from '../check/schema.js'
import { company, today, withChange } from './company.js'

const password = 'hunter2-Correct.Horse'
const R = 'refunds/app.yaml', A = 'agents/upkeep/agent.yaml', T = 'org/teams/checkout.yaml'
/** @type {[string, string, string, string][]} */
const places = [
  ['among the settings', R, '{REFUND_WINDOW_DAYS: 120}', `{MAIL_PASSWORD: ${password}}`],
  ['beside a harmless name', R, '{REFUND_WINDOW_DAYS: 120}', `{MAIL: {a: ${password}}}`],
  ['as a list of settings', R, '{REFUND_WINDOW_DAYS: 120}', `[${password}]`],
  ['in place of all settings', R, '{REFUND_WINDOW_DAYS: 120}', password],
  ['among the secrets', R, '[CARD_PROCESSOR_KEY]', `[${password}]`],
  ['as the one secret', R, '[CARD_PROCESSOR_KEY]', password],
  ['beside the name of a secret', R, '[CARD_PROCESSOR_KEY]', `{CARD_PROCESSOR_KEY: ${password}}`],
  ['in one environment only', R, 'objectives: {within: 5 minutes}', `environments: {production: {settings: {MAIL_PASSWORD: ${password}}}}`],
  ['inside an address', R, '{REFUND_WINDOW_DAYS: 120}', `{DATABASE: "postgres://refunds:${password}@db/refunds"}`],
  ['under a key of its own', R, 'tier: critical', `tier: critical\npassword: ${password}`],
  ['on the card of an agent', A, 'levels:\n', `secrets: {KEY: ${password}}\nlevels:\n`],
  ['beside a person', T, '  yuki-tanaka: approver', `  yuki-tanaka: {role: approver, password: ${password}}`],
  ['on a line that nobody can read', R, 'settings: {REFUND_WINDOW_DAYS: 120}', `settings: {MAIL_PASSWORD: ${password}`]
]
for (const [where, file, from, to] of places) test(`a password ${where} is refused, and never repeated`, () => {
  const files = withChange(company, file, from, to)
  for (const answer of [checkCompany(files, { today }), checkChange(company, files, { today }), checkFile(file, files[file], { today })]) {
    assert.equal(answer.ok, false)
    assert.ok(!JSON.stringify(answer).includes(password.slice(0, 7)), JSON.stringify(answer.problems))
  }
})
test('also a schema that asks for the value does not get it', () => {
  const schema = addSchema({ $id: 'https://example.org/asks-for-the-value', type: 'object', properties: { secrets: { enum: ['MAIL_PASSWORD'] }, sealed: { type: 'string', pattern: '^x$', say: 'sealed: {value} is not locked.' } } })
  /** @type {string[]} */
  const said = []
  checkSchema({ data: { secrets: password, sealed: password }, say: (/** @type {any} */ _, /** @type {string} */ message) => { said.push(message) } }, schema)
  assert.deepEqual(said, ['secrets: this value does not exist. Use MAIL_PASSWORD.', 'sealed: this value is not locked.'])
})
