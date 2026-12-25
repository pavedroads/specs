// An app keeps its one name, and its repository gets another one: before, in the minute between, and after.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { appOf, checkChange, checkCompany, checkFile, checkRepository, kindOfPlace } from '../index.js'
import { company, linesOf, today, withChange } from './company.js'

const list = 'org/repositories.yaml'
/** The six apps that stood there before their repositories had a type in front: the team, and the new name. */
const six = /** @type {Record<string, [string, string]>} */ ({
  ledger: ['settlement', 'app-api-ledger'], 'merchant-app': ['merchants', 'app-web-merchant-app'], payments: ['checkout', 'app-api-payments'],
  payouts: ['settlement', 'app-api-payouts'], 'practice-letters': ['checkout', 'app-api-practice-letters'], refunds: ['checkout', 'app-api-refunds']
}), apps = Object.keys(six)
const letters = 'apiVersion: pavedroads.dev/v1\nkind: App\nname: practice-letters\nowner: checkout\npurpose: A made-up app that shows how a secret travels\ntier: low\ndata: internal\ncomponents:\n  api:\n    type: api\n    secrets: [PARTNER_KEY]\n'
const own = /** @type {Record<string, string>} */ (Object.fromEntries(apps.map(app => [app, company[`${six[app][1]}/app.yaml`] ?? letters])))
const ours = Object.fromEntries(Object.entries(company).filter(([file]) => !file.startsWith('app-')))

const before = (/** @type {string} */ app) => `${app}: ${six[app][0]}`, now = (/** @type {string} */ app) => `${six[app][1]}: {team: ${six[app][0]}, was: ${app}}`
/** The list in org: our own repositories, and one line for each app. @param {(app: string) => string | undefined} line */
const orgWith = line => `${company[list].split('\n').filter(text => text && !text.startsWith('app-')).join('\n')}\n${apps.map(line).filter(Boolean).join('\n')}\n`
/** Everything on main, when org has the new line of some apps already, and GitHub the new name of some. @param {string[]} [inOrg] @param {string[]} [onGitHub] */
const main = (inOrg = [], onGitHub = []) => ({ ...ours, [list]: orgWith(app => (inOrg.includes(app) ? now : before)(app)), ...Object.fromEntries(apps.map(app => [`${onGitHub.includes(app) ? six[app][1] : app}/app.yaml`, own[app]])) })
const none = { problems: /** @type {string[]} */ ([]), notes: /** @type {string[]} */ ([]) }
const said = (/** @type {import('../index.js').Answer} */ { problems, notes }) => ({ problems: problems.map(one => `${one.file} ${linesOf([one])}`), notes: notes.map(one => `${one.file} ${linesOf([one])}`) })
/** One pull request in org. @param {Record<string, string>} files @param {string} text  the list with the change */
const inOrg = (files, text) => said(checkChange(files, { ...files, [list]: text }, { today }))
/** One pull request in the repository of an app: a new sentence, and everything else as it was. @param {Record<string, string>} files @param {string} repository @param {string} app */
const inApp = (files, repository, app) => said(checkRepository(files, repository, { [`${repository}/app.yaml`]: own[app].replace(/^purpose: .*$/m, 'purpose: Says it in other words') }, { today }))

describe('today', () => {
  test('six lines in the form of before hold nothing up, in no repository', () => {
    const files = main()
    assert.deepEqual(said(checkCompany(files, { today })), none)
    for (const repository of new Set(Object.keys(files).map(file => file.split('/')[0]))) {
      const mine = Object.fromEntries(Object.entries(files).filter(([file]) => file.startsWith(`${repository}/`)))
      assert.deepEqual(said(checkRepository(files, repository, mine, { today })), none, repository)
    }
    for (const app of apps) assert.deepEqual(inApp(files, app, app), none, `a change in ${app}`)
    assert.deepEqual(inOrg(files, `${files[list]}app-api-loyalty: merchants\n`), none, 'and a new app beside them has the new form')
  })
  test('a new team gets its repository without a type, and a repository of ours needs none', () => {
    const files = main(), treasury = files['org/teams/settlement.yaml'].replace('name: settlement', 'name: treasury'), { [list]: old, ...rest } = files
    const answer = checkChange(files, { ...rest, 'org/teams/treasury.yaml': treasury, [list]: `${old}team-treasury: treasury\n` }, { today })
    assert.deepEqual(answer.problems.filter(problem => problem.file === list), [])
    const without = { ...files, [list]: old.replace('security-porthos-results: security\n', '') }
    assert.notEqual(without[list], old)
    assert.deepEqual(inOrg(without, old), none)
  })
  test('the six files are right under the old and under the new name', () => {
    for (const app of apps) for (const repository of [app, six[app][1]]) {
      assert.deepEqual(said(checkFile(`${repository}/app.yaml`, own[app], { today })), none, repository)
      assert.deepEqual(kindOfPlace(`${repository}/app.yaml`), { kind: 'App', name: app })
    }
  })
})

test('One app gets its new repository, and five wait', () => {
  const files = main(), after = main(['practice-letters']), done = main(['practice-letters'], ['practice-letters'])
  assert.deepEqual(inOrg(files, after[list]), none, 'the line in org goes first, and the file still lies under the old name')
  for (const app of apps) assert.deepEqual(inApp(after, app, app), none, `${app}, in the minute before GitHub knows it`)
  for (const app of apps) assert.deepEqual(inApp(done, app === 'practice-letters' ? six[app][1] : app, app), none, `${app}, afterwards`)
  assert.deepEqual(inOrg(done, main(apps)[list]), none, 'and the five follow later')
})
test('All six at once', () => {
  assert.deepEqual(inOrg(main(), main(apps)[list]), none)
  for (const app of apps) {
    assert.deepEqual(inApp(main(apps), app, app), none, `${app}, in the minute before GitHub knows it`)
    assert.deepEqual(inApp(main(apps, apps), six[app][1], app), none, `${app}, afterwards`)
    assert.deepEqual(inApp(main(apps, apps), app, app), none, `${app}, in a run that began before`)
    assert.deepEqual(inApp(main([], apps), six[app][1], app), none, `${app}, when GitHub is ahead of org`)
  }
})

describe('A line that just goes', () => {
  const gone = 'org/repositories.yaml line 1: The line of payments is gone. A repository is retired, never forgotten: payments: {team: checkout, retired: the day}.'
  const unsaid = (/** @type {string} */ text) => `org/repositories.yaml line ${text.split('\n').findIndex(line => line.startsWith('app-api-payments:')) + 1}: app-api-payments: say what it was called before. Write {team: checkout, was: payments}.`
  test('is refused, once', () => assert.deepEqual(inOrg(main(), orgWith(app => (app === 'payments' ? undefined : before(app)))), { ...none, problems: [gone] }))
  test('is refused when the new one does not name it', () => {
    const text = orgWith(app => (app === 'payments' ? 'app-api-payments: checkout' : before(app)))
    assert.deepEqual(inOrg(main(), text), { ...none, problems: [unsaid(text)] })
  })
  test('is refused for all six', () => {
    const { problems } = inOrg(main(), orgWith(app => `${six[app][1]}: ${six[app][0]}`))
    assert.equal(problems.length, 6)
    assert.ok(problems.every(problem => /: say what it was called before\. Write \{team: [a-z]+, was: [a-z-]+\}\.$/.test(problem)), problems.join('\n'))
  })
  test('is refused in the new form too, and nobody goes back to the old one', () => {
    const files = main(apps, apps)
    assert.deepEqual(inOrg(files, orgWith(app => (app === 'payments' ? undefined : now(app)))).problems, ['org/repositories.yaml line 1: The line of app-api-payments is gone. A repository is retired, never forgotten: app-api-payments: {team: checkout, was: payments, retired: the day}.'])
    for (const line of ['payments: checkout', 'app-web-payments: checkout']) {
      const { problems } = inOrg(files, orgWith(app => (app === 'payments' ? line : now(app))))
      assert.deepEqual(problems.map(problem => problem.replace(/line \d+/, 'line')), ['org/repositories.yaml line: app-api-payments keeps its name for good. Bring its line back.'], line)
    }
  })
})

describe('An app in the place of another', () => {
  const evil = 'app-api-evil: {team: merchants, was: payments}', says = 'app-api-evil: was can only say evil, the name of the same app. Nobody gets the place of another one.'
  const messages = (/** @type {Record<string, string>} */ files, /** @type {string} */ text) => inOrg(files, text).problems.map(problem => problem.replace(/^.*? line \d+: /, ''))
  test('beside it', () => assert.deepEqual(messages(main(), `${main()[list]}${evil}\n`), [says]))
  test('and in place of its line', () => assert.deepEqual(messages(main(), orgWith(app => (app === 'payments' ? evil : before(app)))), [says, 'The line of payments is gone. A repository is retired, never forgotten: payments: {team: checkout, retired: the day}.']))
  test('under the same name with another type', () => {
    for (const files of [main(), main(apps, apps)]) assert.match(messages(files, `${files[list]}app-web-payments: merchants\n`).join('\n'), /^app-web-payments: there is an app payments already, in (app-api-)?payments\. A name is given once, whatever the type\.$/)
  })
  test('and none of them reads the other one\'s doors', () => {
    const files = main(apps, apps), other = own.payments.replace('name: payments', 'name: evil')
    assert.deepEqual(said(checkRepository({ ...files, [list]: `${files[list]}app-api-evil: checkout\n` }, 'app-api-evil', { 'app-api-evil/app.yaml': other }, { today })).problems.filter(problem => !problem.startsWith('app-api-evil/')), [])
  })
})

describe('A new app without its type', () => {
  const says = 'loyalty: the repository of a new app has its type in front. Write app-api-loyalty, or another type in place of api: web, worker, job, custom.'
  test('is refused in org, today and later', () => {
    for (const files of [main(), main(apps, apps)]) assert.deepEqual(inOrg(files, `${files[list]}loyalty: merchants\n`), { ...none, problems: [`org/repositories.yaml line ${files[list].split('\n').length}: ${says}`] })
  })
  test('is right with it', () => assert.deepEqual(inOrg(main(), `${main()[list]}app-api-loyalty: merchants\n`), none))
  test('and it never had another name', () => {
    for (const files of [main(), { ...main(), [list]: `${main()[list]}app-api-loyalty: merchants\n` }]) assert.deepEqual(inOrg(files, `${main()[list]}app-api-loyalty: {team: merchants, was: loyalty}\n`).problems.map(problem => problem.replace(/^.*? line \d+: /, '')), ['app-api-loyalty never had another name. Leave was out.'])
  })
})

describe('A new app in a repository that org calls otherwise', () => {
  const files = { ...main(), [list]: `${main()[list]}app-api-loyalty: merchants\n` }, text = letters.replace('name: practice-letters', 'name: loyalty').replace('owner: checkout', 'owner: merchants')
  const loyalty = (/** @type {string} */ repository) => said(checkRepository(files, repository, { [`${repository}/app.yaml`]: text }, { today }))
  test('is right where org says', () => assert.deepEqual(loyalty('app-api-loyalty'), none))
  test('is refused anywhere else', () => {
    for (const repository of ['loyalty', 'app-web-loyalty']) assert.deepEqual(loyalty(repository), { ...none, problems: [`${repository}/app.yaml line 3: org says loyalty lives in app-api-loyalty, and this repository is called ${repository}. pave app create gives a repository its name.`] })
  })
  test('is refused as long as org has no line for it', () => assert.deepEqual(said(checkRepository(main(), 'app-api-loyalty', { 'app-api-loyalty/app.yaml': text }, { today })), { ...none, problems: ['app-api-loyalty/app.yaml line 4: org does not know loyalty. Use pave app create.'] }))
  test('and an old app does not move to a third name', () => assert.deepEqual(inApp(main(apps), 'app-web-payments', 'payments').problems, ['app-web-payments/app.yaml line 3: org says payments lives in app-api-payments, and this repository is called app-web-payments. pave app create gives a repository its name.']))
})

describe('the name of before', () => {
  const files = main(apps, apps), line = files[list].split('\n').findIndex(text => text.startsWith('app-api-payments:')) + 1
  test('stays for good', () => {
    assert.deepEqual(inOrg(files, files[list].replace(now('payments'), 'app-api-payments: checkout')).problems, [`org/repositories.yaml line ${line}: app-api-payments: was: payments is gone. It stays for good, so that nobody else ever gets this name. Bring it back.`])
    assert.deepEqual(inOrg(files, files[list].replace('was: payments', 'was: payment')).problems, [`org/repositories.yaml line ${line}: app-api-payments: was can only say payments, the name of the same app. Nobody gets the place of another one.`])
  })
  test('stays when the app moves to another team, and when it ends', () => {
    assert.deepEqual(inOrg(files, files[list].replace(now('practice-letters'), 'app-api-practice-letters: {team: merchants, was: practice-letters}')).problems, [])
    assert.deepEqual(inOrg(files, files[list].replace(now('practice-letters'), 'app-api-practice-letters: {team: checkout, was: practice-letters, retired: 2027-03-10}')), none)
  })
  test('is never given again, also when the app has ended', () => {
    const ended = { ...files, [list]: files[list].replace(now('practice-letters'), 'app-api-practice-letters: {team: checkout, was: practice-letters, retired: 2027-03-01}') }
    delete ended['app-api-practice-letters/app.yaml']
    for (const again of ['practice-letters: merchants', 'app-web-practice-letters: merchants']) assert.match(inOrg(ended, `${ended[list]}${again}\n`).problems.join('\n'), /: there is an app practice-letters already, in app-api-practice-letters\. A name is given once, whatever the type\.$/, again)
  })
})

describe('one repository in place of what main has', () => {
  const old = own.payments.replace('tier: critical', 'tier: high'), wrong = 'tier: high does not exist. Use critical, standard, low.'
  test('an old problem stays an old one, whichever of its two names the app lies under', () => {
    for (const [there, here] of [['payments', 'app-api-payments'], ['app-api-payments', 'payments'], ['payments', 'payments']]) {
      const { [`${here}/app.yaml`]: _, ...files } = { ...main(apps, there === 'payments' ? [] : ['payments']), [`${there}/app.yaml`]: old }
      if (there === here) files[`${there}/app.yaml`] = old
      const { problems, notes } = said(checkRepository(files, here, { [`${here}/app.yaml`]: old.replace('internal', 'confidential') }, { today }))
      assert.deepEqual(problems, [], `${there}, ${here}`)
      assert.deepEqual(notes.filter(note => note.includes(wrong)), [`${here}/app.yaml line 6: This was wrong before, so it holds nothing up: ${wrong}`], `${there}, ${here}`)
    }
  })
  test('and it excuses no new one in a file of another kind with the same name', () => {
    const partner = 'security-guardrails/partners/bank.yaml', cut = (/** @type {string} */ text) => text.replace(/^apiVersion.*\n/, ''), files = { ...main(), [partner]: cut(company[partner]) }
    const team = cut(company['org/teams/merchants.yaml'].replace('name: merchants', 'name: bank'))
    assert.deepEqual(said(checkChange(files, { ...files, [partner]: company[partner], 'org/teams/bank.yaml': team }, { today })).problems, ['org/teams/bank.yaml line 1: apiVersion is missing. Write pavedroads.dev/v1.'])
  })
  test('a file that the change takes away is gone', () => {
    const files = main(), mine = Object.fromEntries(Object.entries(files).filter(([file]) => file.startsWith('org/') && file !== 'org/teams/settlement.yaml'))
    assert.ok(said(checkRepository(files, 'org', mine, { today })).problems.includes('payouts/app.yaml line 4: There is no team settlement.'))
  })
  test('two files for one app are one too many', () => {
    const files = main(apps, apps)
    for (const second of ['payments', 'app-web-payments']) assert.deepEqual(said(checkChange(files, { ...files, [`${second}/app.yaml`]: own.payments }, { today })).problems, [`${second}/app.yaml line 1: payments has a file in app-api-payments already. An app lives in one repository.`])
  })
  test('a repository that is called like an app of our own words takes nothing else away', () => {
    const { problems } = said(checkRepository(main(), 'app-api-org', { 'app-api-org/app.yaml': letters.replace('name: practice-letters', 'name: org') }, { today }))
    assert.deepEqual(problems, ['app-api-org/app.yaml line 3: org is taken: it is a word or a repository of ours.', 'app-api-org/app.yaml line 4: org does not know org. Use pave app create.'])
  })
})

test('whoever mends a list that nobody could read is not asked for six new names', () => {
  const files = main(), broken = { ...files, [list]: files[list].replace('payments: checkout', '\tpayments: checkout') }
  assert.deepEqual(said(checkChange(broken, files, { today })).problems, [])
})

test('The file in app-api-payments says payments', () => {
  for (const [file, text] of Object.entries(company)) {
    const place = kindOfPlace(file)
    if (place?.kind !== 'App') continue
    assert.match(file, /^app-(api|web)-/)
    assert.equal(place.name, appOf(file.split('/')[0]))
    assert.ok(text.includes(`\nname: ${place.name}\n`), file)
    assert.doesNotMatch(text, /\bapp-(api|web)-/, 'calls and openTo go by the name of the app')
  }
  assert.deepEqual(said(checkCompany(company, { today })), none)
  assert.deepEqual(said(checkCompany(main(), { today })), none, 'and nothing else is said about the same company in the form of before')
})

test('a cell in a folder called after the repository belongs into the folder of its app', () => {
  const { 'platform-deployments/apps/refunds/production.yaml': cell, ...others } = company
  const lies = (/** @type {string} */ folder) => said(checkChange(company, { ...others, [`platform-deployments/apps/${folder}/production.yaml`]: cell }, { today })).problems
  assert.deepEqual(lies('refunds'), [])
  assert.deepEqual(lies('app-api-refunds'), ['platform-deployments/apps/app-api-refunds/production.yaml line 3: app: app-api-refunds is the repository, and a cell lies in the folder of its app. Move this file to apps/refunds.'])
  assert.deepEqual(lies('payouts'), ['platform-deployments/apps/payouts/production.yaml line 3: app: this file lies in the folder of payouts. Write payouts.'])
})
