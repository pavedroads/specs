// What happens to the files later on. After each pull request the check reads the whole company.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { checkChange, checkCompany } from '../index.js'
import { company, linesOf, today, withChange } from './company.js'

/** Follows the files through one story. A change that is refused is not merged. */
function story() {
  let files = { ...company }
  return {
    get files() { return files },
    /** @param {...[string, string | null, (string | null)?]} changes file, old words, new words. Without old words: a new file, or null to take it away. */
    change(...changes) {
      let after = { ...files }
      for (const [file, from, to] of changes) {
        if (from === null && to === null) delete after[file]
        else if (from === null) after[file] = /** @type {string} */ (to)
        else after = withChange(after, file, from, /** @type {string} */ (to))
      }
      const answer = checkChange(files, after, { today })
      if (answer.ok) files = after
      return { problems: answer.problems.map(p => `${p.file} ${linesOf([p])}`), notes: answer.notes.map(n => `${n.file} ${linesOf([n])}`) }
    }
  }
}
const fine = { problems: [], notes: [] }
const refused = (...problems) => ({ problems, notes: [] })
const noted = (...notes) => ({ problems: [], notes })

const statements = `apiVersion: pavedroads.dev/v1
kind: App
name: statements
owner: settlement
purpose: Tells each business what it was paid
tier: standard
data: confidential
components:
  job:
    type: job
    schedule: "0 7 1 * *"
`
const [L, R, P, M, O, S] = ['product-api-ledger/app.yaml', 'product-api-refunds/app.yaml', 'product-api-payouts/app.yaml', 'product-web-merchant-app/app.yaml', 'company-org/repositories.yaml', 'product-job-statements/app.yaml']
const doorOfLedger = /** @type {const} */ ([L, '      payouts: [read, write]\n', '      payouts: [read, write]\n      statements: [read]\n'])
const callOfStatements = /** @type {const} */ ([S, '    schedule: "0 7 1 * *"\n', '    schedule: "0 7 1 * *"\n    calls: [ledger]\n'])

test('a new app that calls ledger, and the end of that call', () => {
  const k = story()
  assert.deepEqual(k.change([...doorOfLedger]), refused(`${L} line 15: There is no app statements. Is it planned? Make it first with pave app create statements, or take this out until it is there.`), 'ledger opens to an app that does not exist')
  assert.deepEqual(k.change([S, null, statements], [O, 'security-scanning-results: security\n', 'security-scanning-results: security\nproduct-job-statements: settlement\n']), fine, 'pave app create statements --type job')
  assert.deepEqual(k.change([...callOfStatements]), refused(`${S} line 12: ledger is not open to statements. Ask settlement to add 'statements: [...]' under openTo in product-api-ledger/app.yaml.`), 'it calls before the door is open')
  assert.deepEqual(k.change([...doorOfLedger]), noted(`${L} line 15: statements does not call ledger yet. Nothing is open until it does.`), 'ledger opens')
  assert.deepEqual(k.change([...callOfStatements]), fine, 'statements calls')
  assert.deepEqual(k.change([L, '      statements: [read]\n', '']), refused(`${S} line 12: ledger is not open to statements. Ask settlement to add 'statements: [...]' under openTo in product-api-ledger/app.yaml.`), 'ledger closes a door that is still in use')
  assert.deepEqual(k.change([S, '    calls: [ledger]\n', '']), noted(`${L} line 15: statements does not call ledger yet. Nothing is open until it does.`), 'statements stops calling')
  assert.deepEqual(k.change([L, '      statements: [read]\n', '']), fine, 'ledger closes the door')
})

test('refunds is retired', () => {
  const k = story()
  const early = k.change([R, null, null])
  assert.ok(early.problems.includes(`${M} line 12: There is no app refunds. Is it planned? Make it first with pave app create refunds, or take this out until it is there.`), JSON.stringify(early.problems))
  assert.deepEqual(k.change([M, '    calls: [payments, refunds, payouts, partner', '    calls: [payments, payouts, partner'], [M, '    calls: [payments, refunds, payouts]', '    calls: [payments, payouts]']),
    noted(`${R} line 12: merchant-app does not call refunds yet. Nothing is open until it does.`), 'first merchant-app stops calling')
  assert.deepEqual(k.change([R, null, null], [L, '      refunds: [write]\n', ''], ['product-api-payments/app.yaml', '      refunds: [read]\n', ''],
    ['security-guardrails/partners/card-processor.yaml', '  refunds:\n    sends: [amount, token]\n    ends: 2027-12-24\n    record: P-4\ncalls: [refunds]\n', ''],
    ['platform-deployments/apps/refunds/development.yaml', null, null], ['platform-deployments/apps/refunds/staging.yaml', null, null], ['platform-deployments/apps/refunds/production.yaml', null, null]), fine, 'then it goes, with every line that names it')
})

test('Pave retires refunds: the line in company-org changes, and the last file still stands in its repository', () => {
  const k = story(), line = /** @type {const} */ ([O, 'refunds: checkout', 'refunds: {team: checkout, retired: 2027-03-10}'])
  assert.ok(k.change([...line]).problems.includes(`${M} line 12: There is no app refunds. Is it planned? Make it first with pave app create refunds, or take this out until it is there.`), 'not while merchant-app still calls it')
  k.change([M, '    calls: [payments, refunds, payouts, partner', '    calls: [payments, payouts, partner'], [M, '    calls: [payments, refunds, payouts]', '    calls: [payments, payouts]'])
  k.change(['platform-deployments/apps/refunds/development.yaml', null, null], ['platform-deployments/apps/refunds/staging.yaml', null, null], ['platform-deployments/apps/refunds/production.yaml', null, null])
  const over = k.change([...line])
  assert.deepEqual(over.problems, [], 'then the line changes')
  assert.deepEqual(over.notes, [`${L} line 13: refunds was retired. Take this line out.`, 'product-api-payments/app.yaml line 14: refunds was retired. Take this line out.',
    'security-guardrails/partners/card-processor.yaml line 14: refunds was retired. Take this line out.', 'security-guardrails/partners/card-processor.yaml line 18: refunds was retired. Take this line out.'], 'an open door for an app that never comes again holds nothing up')
  const again = checkChange({ ...k.files, [R]: '' }, { ...k.files, [R]: company[R].replace('tier: critical', 'tier: low') }, { today })
  assert.ok(linesOf(again.problems).includes('line 3: refunds was retired on 2027-03-10, and its name is never given again. Pick another.'), JSON.stringify(again.problems))
})

describe('nobody makes room by taking everything away', () => {
  const without = (/** @type {string} */ start) => Object.fromEntries(Object.entries(company).filter(([file]) => !file.startsWith(start)))
  const said = (/** @type {string} */ start) => checkChange(company, without(start), { today }).problems.map(p => `${p.file} ${linesOf([p])}`)
  test('one partner, or all of them', () => {
    assert.deepEqual(said('security-guardrails/partners/bank'), [`${P} line 21: bank is not open to payouts. Ask with pave partner request bank.`])
    assert.ok(said('security-guardrails/partners/').includes(`${P} line 21: bank is not open to payouts. Ask with pave partner request bank.`))
  })
  test('all teams', () => assert.ok(said('company-org/teams/').includes(`${L} line 4: There is no team settlement.`)))
  test('all rules', () => assert.deepEqual(said('security-guardrails/rules/'), ['security-guardrails/exceptions/sec-04-payouts.yaml line 5: There is no rule SEC-04.']))
  for (const list of ['company-org/accounts.yaml', 'company-org/strong-accounts.yaml', 'company-org/guests.yaml', 'company-org/rota.yaml', 'company-org/repositories.yaml', 'security-guardrails/blocked.yaml', 'security-guardrails/build-versions.yaml', 'platform-archetypes/versions.yaml']) test(list, () => {
    assert.deepEqual(said(list), [`${list} line 1: ${list} is gone, and others read it. Bring it back.`])
  })
})

describe('a word that JavaScript finds in every map opens nothing', () => {
  const called = '[payments, ledger, partner/bank, partner/card-processor]', app = (/** @type {string} */ name) => statements.replace('name: statements', `name: ${name}`).replace('    schedule: "0 7 1 * *"\n', `    schedule: "0 7 1 * *"\n    calls: ${called}\n    uses: [toString]\n`)
  const said = (/** @type {string} */ name) => checkChange(company, withChange({ ...company, [`product-job-${name}/app.yaml`]: app(name) }, O, 'security-scanning-results: security\n', `security-scanning-results: security\nproduct-job-${name}: settlement\n`), { today }).problems.map(p => p.message.replaceAll(name, 'NAME'))
  test('an app called constructor gets the same answers as any other, and its name is taken', () => {
    assert.equal(said('fees').length, 5)
    const taken = 'NAME is taken: it is a word or a repository of ours.'
    assert.deepEqual(said('constructor'), [taken, taken, ...said('fees')], 'the line in company-org says it, and its own file')
  })
  test('a kind, a role and a key with that name', () => {
    assert.match(checkCompany({ 'fees.yaml': 'apiVersion: pavedroads.dev/v1\nkind: constructor\n' }, { today }).problems[0].message, /^kind: constructor does not exist\. Use App, /)
    for (const [file, from, to, says] of /** @type {[string, string, string, string][]} */ ([
      ['company-org/teams/checkout.yaml', 'yuki-tanaka: approver', 'yuki-tanaka: constructor', 'yuki-tanaka: constructor does not exist. Use engineer, approver, product, platform, security.'],
      [R, 'tier: critical', 'tier: critical\nconstructor: x', 'constructor is not a key.'],
      [R, 'tier: critical', 'tier: constructor', 'tier: constructor does not exist. Use critical, standard, low.']
    ])) assert.ok(linesOf(checkCompany(withChange(company, file, from, to), { today }).problems)[0].includes(says), says)
  })
})

test('payouts moves to Checkout', () => {
  const k = story(), org = /** @type {const} */ ([O, 'product-api-payouts: settlement', 'product-api-payouts: checkout'])
  assert.deepEqual(k.change([P, 'owner: settlement', 'owner: checkout']), refused(`${P} line 4: company-org says payouts belongs to settlement. Use pave app move.`), 'only the owner line, by hand')
  assert.deepEqual(k.change([P, 'owner: settlement', 'owner: checkout'], [...org]), fine, 'pave app move payouts --to checkout')
  const two = story()
  assert.deepEqual(two.change([...org]), noted(`${P} line 4: The line in company-org goes first. Write the same team here next.`), 'they stand in two repositories, so one goes first')
  assert.deepEqual(two.change([P, 'owner: settlement', 'owner: checkout']), fine, 'and then the app follows')
})

test('a new partner calls us', () => {
  const k = story()
  const door = /** @type {const} */ ([R, '      partner/card-processor: [reply]\n', '      partner/card-processor: [reply]\n      partner/bank: [reply]\n'])
  assert.deepEqual(k.change([...door]), refused(`${R} line 14: bank may not call refunds. Ask with pave partner request bank --answers.`), 'nobody asked Security')
  assert.deepEqual(k.change(['security-guardrails/partners/bank.yaml', '    record: P-5\n', '    record: P-5\ncalls: [refunds]\n']), noted('security-guardrails/partners/bank.yaml line 14: refunds is not open to bank yet. Nothing is open until it is.'), "the bank's file first")
  assert.deepEqual(k.change([...door]), fine, 'then refunds opens')
})

test('the product grows', () => {
  const k = story()
  assert.deepEqual(k.change([R, '  refund-asked: {type: topic}\n', '  refund-asked: {type: topic}\n  refund-paid: {type: topic}\n'], [R, 'resources:\n', '  mailer:\n    type: worker\n    uses: [refund-paid]\nresources:\n']), fine, 'a second worker with its own topic')
  assert.deepEqual(k.change([R, 'resources:\n', '  desk:\n    type: web\n    openTo: [team/checkout]\n    uses: [db]\nresources:\n']), fine, 'a page for the team')
  assert.deepEqual(k.change([R, 'resources:\n', '  tidy:\n    type: job\n    schedule: "0 4 * * 0"\n    uses: [db]\nresources:\n']), fine, 'a job that throws away old lines')
})

describe('names and types are for good', () => {
  test('A worker becomes a job', () => {
    const answer = story().change([R, '  sender:\n    type: worker\n', '  sender:\n    type: job\n    schedule: by hand\n'])
    assert.deepEqual(answer, refused(`${R} line 19: sender was a worker. A type is for good. Add a new component, then take this one out.`))
  })
  test('A new name for the database', () => {
    const answer = story().change([R, '  db:\n', '  store:\n'], [R, 'uses: [db, refund-asked]\n    settings', 'uses: [store, refund-asked]\n    settings'], [R, 'uses: [db, refund-asked]\n    secrets', 'uses: [store, refund-asked]\n    secrets'])
    assert.deepEqual(answer, noted(`${R} line 24: db goes, with everything in it`))
  })
})

describe('teams', () => {
  const treasury = company['company-org/teams/settlement.yaml'].replace('name: settlement', 'name: treasury\nwas: settlement')
  test('Settlement gets a new name', () => {
    const k = story()
    const renamed = k.change(['company-org/teams/settlement.yaml', null, null], ['company-org/teams/treasury.yaml', null, treasury])
    assert.deepEqual(renamed, fine, 'payouts still says owner: settlement')
    assert.deepEqual(k.change([P, 'keep: 5 years', 'keep: 6 years']), fine, 'and so does the next change in payouts')
  })
  test('a second team can not take that old name', () => {
    const k = story()
    k.change(['company-org/teams/settlement.yaml', null, null], ['company-org/teams/treasury.yaml', null, treasury])
    assert.deepEqual(k.change(['company-org/teams/checkout.yaml', 'purpose:', 'was: settlement\npurpose:']).problems[0], "company-org/teams/checkout.yaml line 4: was: settlement belongs to another team, so its name can't be yours.")
  })
  test('A file nobody can read', () => {
    const broken = withChange(company, 'company-org/teams/checkout.yaml', '  yuki-tanaka', '\tyuki-tanaka')
    const answer = checkCompany(broken, { today })
    assert.deepEqual(answer.problems.map(p => `${p.file} ${linesOf([p])}`), ["company-org/teams/checkout.yaml line 11: We can't read this line. A tab, a colon or an open bracket is the usual reason."])
    const next = checkChange(broken, withChange(broken, 'company-org/teams/merchants.yaml', '£', '£1'), { today })
    assert.ok(next.ok, 'a change in the file of Merchants still counts')
  })
})

describe('a pull request is refused only for a problem that it adds', () => {
  const old = withChange(company, L, 'tier: critical', 'tier: high')
  test('an old problem in ledger is a note in a change of refunds', () => {
    const answer = checkChange(old, withChange(old, R, 'keep: 5 years', 'keep: 6 years'), { today })
    assert.equal(answer.ok, true)
    assert.deepEqual(answer.notes.map(n => n.message), ['This was wrong before, so it holds nothing up: tier: high does not exist. Use critical, standard, low.'])
  })
  test('an old problem in ledger does not hide a new call to its closed door', () => {
    const answer = checkChange(old, withChange(old, M, 'calls: [payments, refunds, payouts, partner', 'calls: [payments, refunds, payouts, ledger, partner'), { today })
    assert.deepEqual(linesOf(answer.problems), ["line 12: ledger is not open to merchant-app. Ask settlement to add 'merchant-app: [...]' under openTo in product-api-ledger/app.yaml."])
  })
  test('an old password among the settings makes no room for a second one', () => {
    const setting = '    settings: {REFUND_WINDOW_DAYS: 120', secrets = '    secrets: [CARD_PROCESSOR_KEY]\n', main = withChange(company, R, setting, `${setting}, MAIL_PASSWORD: x`), says = 'MAIL_PASSWORD looks like a secret. Write only its name, under secrets, and give the value to pave secret set.'
    const second = checkChange(main, withChange(main, R, secrets, `${secrets}    settings: {MAIL_PASSWORD: y}\n`), { today })
    assert.deepEqual([linesOf(second.problems), linesOf(second.notes)], [[`line 23: ${says}`], [`line 16: This was wrong before, so it holds nothing up: ${says}`]])
    const moved = checkChange(main, withChange(withChange(main, R, ', MAIL_PASSWORD: x', ''), R, secrets, `${secrets}    settings: {MAIL_PASSWORD: x}\n`), { today })
    assert.deepEqual([moved.problems, moved.notes.length], [[], 1], 'the old one at another place is still the old one')
    const inSender = withChange(company, R, secrets, `${secrets}    settings: {MAIL_PASSWORD: x}\n`), first = checkChange(inSender, withChange(inSender, R, setting, `${setting}, MAIL_PASSWORD: y`), { today })
    assert.deepEqual([linesOf(first.problems), linesOf(first.notes)], [[`line 16: ${says}`], [`line 23: This was wrong before, so it holds nothing up: ${says}`]], 'the new one is named, also when it stands above the old one')
    const above = checkChange(main, withChange(main, R, 'tier: critical\n', '# one more line\ntier: critical\n'), { today })
    assert.deepEqual([above.problems, linesOf(above.notes)], [[], [`line 17: This was wrong before, so it holds nothing up: ${says}`]], 'and so it is on another line')
  })
  test('one new mistake at a door gets one answer', () => {
    const answer = checkChange(company, withChange(company, R, '    openTo:\n      merchant-app', '    open_for:\n      merchant-app'), { today })
    assert.deepEqual(linesOf(answer.problems), ['line 11: open_for is not a key. Did you mean openTo?'])
  })
})

test('One broken file: it stops only itself', () => {
  const broken = withChange(company, R, '    type: worker\n', '\ttype: worker\n')
  const answer = checkCompany(withChange(broken, L, 'tier: critical', 'tier: high'), { today })
  assert.deepEqual(answer.problems.map(p => `${p.file} ${linesOf([p])}`), [
    `${L} line 6: tier: high does not exist. Use critical, standard, low.`,
    `${R} line 19: We can't read this line. A tab, a colon or an open bracket is the usual reason.`
  ])
})
