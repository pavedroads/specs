// Somebody will write a password into a file one day. No answer may say it again, because answers stand in public logs.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkChange, checkCompany, checkFile } from '../index.js'
import { shown } from '../check/hints.js'
import { privateIn } from '../check/private.js'
import { addSchema, checkSchema } from '../check/schema.js'
import { company, today, withChange } from './company.js'

const password = 'hunter2-Correct.Horse'
const goals = 'objectives: {availability: 99.9%, within: 500 ms}'
const R = 'product-api-refunds/app.yaml', A = 'platform-agents/upkeep/agent.yaml', T = 'company-org/teams/checkout.yaml'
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
  ['as the name of a setting', R, '{REFUND_WINDOW_DAYS: 120}', `{${password}: MAIL_PASSWORD}`],
  ['in the address of a partner', R, 'calls: [payments, ledger, partner/card-processor]', `calls: ["https://refunds:${password}@pay.example"]`],
  ['in the address of a database', R, 'uses: [db, refund-asked]', `uses: ["postgres://refunds:${password}@db/refunds"]`],
  ['in place of a type', R, 'type: worker', `type: ${password}`],
  ['in the name of an environment', R, goals, `${goals}\n    environments: {"MAIL_PASSWORD=${password}": {copies: 2}}`],
  ['among those who may come in', R, 'openTo:\n', `openTo:\n      ${password}: [ask]\n`],
  ['as the name of a component', R, '  sender:\n', `  ${password}:\n`],
  ['in place of a schedule', 'product-api-payouts/app.yaml', '    type: job\n    schedule: ', `    type: job\n    schedule: "${password} 1 * * *" #`],
  ['behind a ! that means something else', R, '{REFUND_WINDOW_DAYS: 120}', `{MAIL: !${password} x}`],
  ['as a repository', 'company-org/repositories.yaml', 'security-scanning-results: security', `security-scanning-results: security\n${password}: platform`],
  ['as the name of a person', T, '  yuki-tanaka: approver', `  ${password}: approver`],
  ['as a role', T, '  yuki-tanaka: approver', `  yuki-tanaka: ${password}`],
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
test('an answer repeats what looks like a word, because that helps, and nothing else', () => {
  for (const word of ['refunds', 'Refund Service', 'refund_api2', 'partner/bank', 'v1.2.0', '2027-02-30', '45 minutes', '99.9%', 'SEC-04', 'CARD_PROCESSOR_KEY', '*.bank.example', 'api.bank.example:22']) assert.equal(shown(word), word)
  for (const word of ['livenessProbe', 'k3s', 'java25', 'sha256', 'pr-41', 'R-1077']) assert.equal(shown(word), word)
  for (const secret of ['8c1f03a97be24d56', 'a3f5c2d49e5b3c6a78f0', 'JBSWY3DPEHPK3PXP', 'QzRkTmPwLsBx', 'api/8c1f03a97be24d56', password, 'hunter2-Xq9', 'MAIL=x1', 'a3f5c2d49e5b3c6a78f0e1d2c3b4a596', 'https://a:b@c.example', `AKIA${'X'.repeat(16)}`, 'x'.repeat(42), 'x1 '.repeat(14), '', undefined, {}]) assert.equal(shown(secret), 'this value')
})
test('also a schema that asks for the value does not get it', () => {
  const schema = addSchema({ $id: 'https://example.org/asks-for-the-value', type: 'object', properties: { secrets: { enum: ['MAIL_PASSWORD'] }, sealed: { type: 'string', pattern: '^x$', say: 'sealed: {value} is not locked.' } } })
  /** @type {string[]} */
  const said = []
  checkSchema({ data: { secrets: password, sealed: password }, say: (/** @type {any} */ _, /** @type {string} */ message) => { said.push(message) } }, schema)
  assert.deepEqual(said, ['secrets: this value does not exist. Use MAIL_PASSWORD.', 'sealed: this value is not locked.'])
})
test('what is private is found however somebody writes it, and a sentence about it is not', () => {
  const card = ['4111', '1111', '1111', '1111'], long = 'aB3dE6gH9jK2mN5p'
  for (const between of [' ', '-', '.', '/', '\u2013', '\u00a0', '']) assert.equal(privateIn(`card ${card.join(between)}`), 'a card number', JSON.stringify(between))
  for (const account of ['DE89 3704 0044 0532 0130 00', 'gb29nwbk60161331926819']) assert.equal(privateIn(`pay ${account}`), 'an account at a bank')
  for (const begins of ['npm', 'whsec', 'rk_live', 'sk_live', 'ghp']) assert.equal(privateIn(`${begins}_${long}`), 'a key', begins)
  assert.equal(privateIn(`AIza${long}`), 'a key')
  assert.equal(privateIn(`Authorization: Bearer ${long}`), 'a pass')
  for (const says of ['the password is hunter2hunter2', 'password hunter2hunter2', 'token=abcd1234']) assert.equal(privateIn(says), 'a password', says)
  for (const fine of ['The password is slow to change', 'A new token for the letterbox', 'INC-209', 'v1.2.0 of 2027-09-06, 12:40', 'Customers can ask for 120 days instead of 90', 'The bearer of the news']) assert.equal(privateIn(fine), undefined, fine)
})
test('the number of a trace or a commit is no account at a bank, whatever it begins with', () => {
  for (const number of ['ea68539007547034', 'bf12c3d4e5f60718', 'ab12cd34ef56ab78cd90ef12ab34cd56', 'cd34'.padEnd(40, 'e'), 'de89'.padEnd(64, 'a')]) assert.equal(privateIn(`trace ${number} ended`), undefined, number)
  for (const account of ['BE68 5390 0754 7034', 'be68539007547034']) assert.equal(privateIn(`pay ${account}`), 'an account at a bank', account)
})
