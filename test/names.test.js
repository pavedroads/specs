// An app keeps its one name, and its repository gets another front: before, in the minute between, and after.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { appOf, checkChange, checkCompany, checkFile, checkRepository, kindOfPlace } from '../index.js'
import { namesOf } from '../words.js'
import { company, linesOf, today, withChange } from './company.js'

const list = 'company-org/repositories.yaml'
/** Six apps: the team, and the name of the repository. */
const six = /** @type {Record<string, [string, string]>} */ ({
  ledger: ['settlement', 'product-api-ledger'], 'merchant-app': ['merchants', 'product-web-merchant-app'], payments: ['checkout', 'product-api-payments'],
  payouts: ['settlement', 'product-api-payouts'], 'practice-letters': ['checkout', 'product-api-practice-letters'], refunds: ['checkout', 'product-api-refunds']
}), apps = Object.keys(six)
const letters = 'apiVersion: pavedroads.dev/v1\nkind: App\nname: practice-letters\nowner: checkout\npurpose: A made-up app that shows how a secret travels\ntier: low\ndata: internal\ncomponents:\n  api:\n    type: api\n    secrets: [PARTNER_KEY]\n'
const own = /** @type {Record<string, string>} */ (Object.fromEntries(apps.map(app => [app, company[`${six[app][1]}/app.yaml`] ?? letters])))
const ours = Object.fromEntries(Object.entries(company).filter(([file]) => !file.startsWith('product-')))

/** What GitHub calls it until the change is in: app-api-payments. @param {string} app */
const old = app => six[app][1].replace('product-', 'app-')
const before = (/** @type {string} */ app) => `${old(app)}: ${six[app][0]}`, now = (/** @type {string} */ app) => `${six[app][1]}: {team: ${six[app][0]}, was: ${old(app)}}`, later = (/** @type {string} */ app) => `${six[app][1]}: ${six[app][0]}`
/** The list in company-org: our own repositories, and one line for each app. @param {(app: string) => string | undefined} line */
const orgWith = line => `${company[list].split('\n').filter(text => text && !text.startsWith('product-')).join('\n')}\n${apps.map(line).filter(Boolean).join('\n')}\n`
/** Everything on main, when company-org has the new line of some apps already, and GitHub the new name of some. @param {string[]} [inOrg] @param {string[]} [onGitHub] */
const main = (inOrg = [], onGitHub = []) => ({ ...ours, [list]: orgWith(app => (inOrg.includes(app) ? now : before)(app)), ...Object.fromEntries(apps.map(app => [`${onGitHub.includes(app) ? six[app][1] : old(app)}/app.yaml`, own[app]])) })
/** Everything on main on any other day. */
const calm = { ...main(apps, apps), [list]: orgWith(later) }
const none = { problems: /** @type {string[]} */ ([]), notes: /** @type {string[]} */ ([]) }
const said = (/** @type {import('../index.js').Answer} */ { problems, notes }) => ({ problems: problems.map(one => `${one.file} ${linesOf([one])}`), notes: notes.map(one => `${one.file} ${linesOf([one])}`) })
/** One pull request in company-org. @param {Record<string, string>} files @param {string} text  the list with the change */
const inOrg = (files, text) => said(checkChange(files, { ...files, [list]: text }, { today }))
/** One pull request in the repository of an app: a new sentence, and everything else as it was. @param {Record<string, string>} files @param {string} repository @param {string} app */
const inApp = (files, repository, app) => said(checkRepository(files, repository, { [`${repository}/app.yaml`]: own[app].replace(/^purpose: .*$/m, 'purpose: Says it in other words') }, { today }))

describe('today', () => {
  test('nothing is wrong, in no repository', () => {
    const files = calm
    assert.deepEqual(said(checkCompany(files, { today })), none)
    for (const repository of new Set(Object.keys(files).map(file => file.split('/')[0]))) {
      const mine = Object.fromEntries(Object.entries(files).filter(([file]) => file.startsWith(`${repository}/`)))
      assert.deepEqual(said(checkRepository(files, repository, mine, { today })), none, repository)
    }
    for (const app of apps) assert.deepEqual(inApp(files, six[app][1], app), none, `a change in ${app}`)
    assert.deepEqual(inOrg(files, `${files[list]}product-api-loyalty: merchants\n`), none, 'and a new app beside them')
  })
  test('a new team gets its repository without a type, and a repository of ours needs none', () => {
    const files = calm, treasury = files['company-org/teams/settlement.yaml'].replace('name: settlement', 'name: treasury'), { [list]: lines, ...rest } = files
    const answer = checkChange(files, { ...rest, 'company-org/teams/treasury.yaml': treasury, [list]: `${lines}team-treasury: treasury\n` }, { today })
    assert.deepEqual(answer.problems.filter(problem => problem.file === list), [])
    const without = { ...files, [list]: lines.replace('security-scanning-results: security\n', '') }
    assert.notEqual(without[list], lines)
    assert.deepEqual(inOrg(without, lines), none)
  })
  test('one of our own says another word than before: the team in front stays, and nothing of ours has the old name any more', () => {
    const files = calm, at = files[list].split('\n').indexOf('platform-cli: platform') + 1
    assert.deepEqual(inOrg(files, files[list].replace('platform-cli: platform', 'platform-cli: {team: platform, was: platform-old-word}')), none)
    assert.deepEqual(inOrg(files, files[list].replace('platform-cli: platform', 'platform-cli: {team: platform, was: cli}')), none, 'or it had no team in front')
    assert.deepEqual(inOrg(files, files[list].replace('company-org: security', 'company-org: {team: security, was: org}')), none, 'also what belongs to all of us')
    const before = { ...files, [list]: files[list].replace('platform-cli: platform', 'platform-old-word: platform') }
    assert.deepEqual(inOrg(before, files[list].replace('platform-cli: platform', 'platform-cli: {team: platform, was: platform-old-word}')), none, 'the change that says it: the line of before is not gone')
    assert.match(inOrg(before, files[list]).problems.join(), /The line of platform-old-word is gone/, 'and nobody forgets to say it')
    // The place of another one of ours, of an app or of nobody we know: all of them could take what lies there.
    for (const was of ['platform-clusters', 'platform-images', 'platform-cli', 'security-old-word', 'company-old-word', 'old-word', 'product-api-payments', 'payments', 'team-platform', 'company-org'])
      assert.deepEqual(inOrg(files, files[list].replace('platform-cli: platform', `platform-cli: {team: platform, was: ${was}}`)).problems, [`company-org/repositories.yaml line ${at}: platform-cli: was says how this very repository was called before, and nothing else. No other one of ours can have that name now. Leave was out.`], was)
  })
  test('the six files are right under every name that their repository has had', () => {
    for (const app of apps) for (const repository of namesOf(six[app][1])) {
      assert.deepEqual(said(checkFile(`${repository}/app.yaml`, own[app], { today })), none, repository)
      assert.deepEqual(kindOfPlace(`${repository}/app.yaml`), { kind: 'App', name: app })
    }
  })
})

test('One app gets its new repository, and five wait', () => {
  const files = main(), after = main(['practice-letters']), done = main(['practice-letters'], ['practice-letters'])
  assert.deepEqual(inOrg(files, after[list]).problems, [], 'the line in company-org goes first, and the file still lies under the old name')
  for (const app of apps) assert.deepEqual(inApp(after, old(app), app).problems, [], `${app}, in the minute before GitHub knows it`)
  for (const app of apps) assert.deepEqual(inApp(done, app === 'practice-letters' ? six[app][1] : old(app), app).problems, [], `${app}, afterwards`)
  assert.deepEqual(inOrg(done, main(apps)[list]), none, 'and the five follow later')
})
test('All six at once', () => {
  assert.deepEqual(inOrg(main(), main(apps)[list]), none)
  for (const app of apps) {
    assert.deepEqual(inApp(main(apps), old(app), app), none, `${app}, in the minute before GitHub knows it`)
    assert.deepEqual(inApp(main(apps, apps), six[app][1], app), none, `${app}, afterwards`)
    assert.deepEqual(inApp(main(apps, apps), old(app), app), none, `${app}, in a run that began before`)
  }
})

describe('A line that just goes', () => {
  const gone = 'company-org/repositories.yaml line 1: The line of app-api-payments is gone. A repository is retired, never forgotten: app-api-payments: {team: checkout, retired: the day}.'
  const unsaid = (/** @type {string} */ text) => `company-org/repositories.yaml line ${text.split('\n').findIndex(line => line.startsWith('product-api-payments:')) + 1}: product-api-payments: say what it was called before. Write {team: checkout, was: app-api-payments}.`
  test('is refused, once', () => assert.deepEqual(inOrg(main(), orgWith(app => (app === 'payments' ? undefined : before(app)))).problems, [gone]))
  test('is refused when the new one does not name it', () => {
    const text = orgWith(app => (app === 'payments' ? 'product-api-payments: checkout' : before(app)))
    assert.deepEqual(inOrg(main(), text).problems, [unsaid(text)])
  })
  test('is refused for all six', () => {
    const { problems } = inOrg(main(), orgWith(later))
    assert.equal(problems.length, 6)
    assert.ok(problems.every(problem => /: say what it was called before\. Write \{team: [a-z]+, was: [a-z-]+\}\.$/.test(problem)), problems.join('\n'))
  })
  test('is refused in the new form too, and nobody goes back to the old one', () => {
    const files = main(apps, apps)
    assert.deepEqual(inOrg(files, orgWith(app => (app === 'payments' ? undefined : now(app)))).problems, ['company-org/repositories.yaml line 1: The line of product-api-payments is gone. A repository is retired, never forgotten: product-api-payments: {team: checkout, retired: the day}.'])
    for (const line of ['payments: checkout', 'app-api-payments: checkout', 'product-web-payments: checkout']) {
      const { problems } = inOrg(files, orgWith(app => (app === 'payments' ? line : now(app))))
      assert.equal(problems.at(-1)?.replace(/line \d+/, 'line'), 'company-org/repositories.yaml line: product-api-payments keeps its name for good. Bring its line back.', line)
    }
  })
})

describe('An app in the place of another', () => {
  const evil = 'product-api-evil: {team: merchants, was: payments}', says = 'product-api-evil: was can only say app-api-evil, the name before of the same app. Nobody gets the place of another one.'
  const messages = (/** @type {Record<string, string>} */ files, /** @type {string} */ text) => inOrg(files, text).problems.map(problem => problem.replace(/^.*? line \d+: /, ''))
  test('beside it', () => assert.deepEqual(messages(main(), `${main()[list]}${evil}\n`), [says]))
  test('and in place of its line', () => assert.deepEqual(messages(main(), orgWith(app => (app === 'payments' ? evil : before(app)))), [says, 'The line of app-api-payments is gone. A repository is retired, never forgotten: app-api-payments: {team: checkout, retired: the day}.']))
  test('under the same name with another type', () => {
    for (const files of [main(), main(apps, apps)]) assert.match(messages(files, `${files[list]}product-web-payments: merchants\n`).join('\n'), /^product-web-payments: there is an app payments already, in (product|app)-api-payments\. A name is given once, whatever the type\.$/)
  })
  test('and none of them reads the other one\'s doors', () => {
    const files = main(apps, apps), other = own.payments.replace('name: payments', 'name: evil')
    assert.deepEqual(said(checkRepository({ ...files, [list]: `${files[list]}product-api-evil: checkout\n` }, 'product-api-evil', { 'product-api-evil/app.yaml': other }, { today })).problems.filter(problem => !problem.startsWith('product-api-evil/')), [])
  })
})

describe('A new app without its type', () => {
  const says = 'loyalty: the repository of an app has product- and its type in front. Write product-api-loyalty, or another type in place of api: web, worker, job, custom.'
  test('is refused in company-org, today and later', () => {
    for (const files of [calm, main(apps, apps)]) assert.deepEqual(inOrg(files, `${files[list]}loyalty: merchants\n`), { ...none, problems: [`company-org/repositories.yaml line ${files[list].split('\n').length}: ${says}`] })
  })
  test('another word in front is refused', () => {
    assert.deepEqual(inOrg(calm, `${calm[list]}app-api-loyalty: merchants\n`), { ...none, problems: [`company-org/repositories.yaml line ${calm[list].split('\n').length}: app-api-loyalty: the repository of an app begins with product-. Write product-api-loyalty.`] })
  })
  test('is right with it', () => assert.deepEqual(inOrg(calm, `${calm[list]}product-api-loyalty: merchants\n`), none))
  test('and it never had another name', () => {
    for (const files of [calm, { ...calm, [list]: `${calm[list]}product-api-loyalty: merchants\n` }]) assert.deepEqual(inOrg(files, `${calm[list]}product-api-loyalty: {team: merchants, was: app-api-loyalty}\n`).problems.map(problem => problem.replace(/^.*? line \d+: /, '')), ['product-api-loyalty never had another name. Leave was out.'])
  })
})

describe('A new app in a repository that company-org calls otherwise', () => {
  const files = { ...calm, [list]: `${calm[list]}product-api-loyalty: merchants\n` }, text = letters.replace('name: practice-letters', 'name: loyalty').replace('owner: checkout', 'owner: merchants')
  const loyalty = (/** @type {string} */ repository) => said(checkRepository(files, repository, { [`${repository}/app.yaml`]: text }, { today }))
  test('is right where company-org says', () => assert.deepEqual(loyalty('product-api-loyalty'), none))
  test('is refused anywhere else', () => {
    for (const repository of ['loyalty', 'product-web-loyalty']) assert.deepEqual(loyalty(repository), { ...none, problems: [`${repository}/app.yaml line 3: company-org says loyalty lives in product-api-loyalty, and this repository is called ${repository}. pave app create gives a repository its name.`] })
  })
  test('is refused as long as company-org has no line for it', () => assert.deepEqual(said(checkRepository(calm, 'product-api-loyalty', { 'product-api-loyalty/app.yaml': text }, { today })), { ...none, problems: ['product-api-loyalty/app.yaml line 4: company-org does not know loyalty. Use pave app create.'] }))
  test('and an old app does not move to a third name', () => assert.deepEqual(inApp(main(apps), 'product-web-payments', 'payments').problems, ['product-web-payments/app.yaml line 3: company-org says payments lives in product-api-payments, and this repository is called product-web-payments. pave app create gives a repository its name.']))
})

describe('the name of before', () => {
  const files = main(apps, apps), line = files[list].split('\n').findIndex(text => text.startsWith('product-api-payments:')) + 1
  test('GitHub has the new name: it goes with the next change, for one app or for all', () => {
    assert.deepEqual(inOrg(files, files[list].replace(now('payments'), later('payments'))), none)
    assert.deepEqual(inOrg(files, orgWith(later)), none)
  })
  test('does not come back, and names nobody else', () => {
    assert.deepEqual(inOrg(calm, calm[list].replace(later('payments'), now('payments'))).problems, [`company-org/repositories.yaml line ${line}: product-api-payments never had another name. Leave was out.`])
    for (const wrong of ['app-api-payment', 'app-web-payments', 'payouts']) assert.deepEqual(inOrg(files, files[list].replace('was: app-api-payments', `was: ${wrong}`)).problems, [`company-org/repositories.yaml line ${line}: product-api-payments: was can only say app-api-payments, the name before of the same app. Nobody gets the place of another one.`])
  })
  test('may stay when the app moves to another team, and when it ends', () => {
    assert.deepEqual(inOrg(files, files[list].replace(now('practice-letters'), 'product-api-practice-letters: {team: merchants, was: app-api-practice-letters}')).problems, [])
    assert.deepEqual(inOrg(files, files[list].replace(now('practice-letters'), 'product-api-practice-letters: {team: checkout, was: app-api-practice-letters, retired: 2027-03-10}')), none)
  })
  test('is never given again, also when the app has ended', () => {
    const ended = { ...files, [list]: files[list].replace(now('practice-letters'), 'product-api-practice-letters: {team: checkout, retired: 2027-03-01}') }
    delete ended['product-api-practice-letters/app.yaml']
    for (const again of ['practice-letters: merchants', 'app-api-practice-letters: merchants', 'product-web-practice-letters: merchants']) assert.match(inOrg(ended, `${ended[list]}${again}\n`).problems.join('\n'), /: there is an app practice-letters already, in product-api-practice-letters\. A name is given once, whatever the type\.$/, again)
  })
})

describe('one repository in place of what main has', () => {
  const old = own.payments.replace('tier: critical', 'tier: high'), wrong = 'tier: high does not exist. Use critical, standard, low.'
  test('an old problem stays an old one, whichever of its two names the app lies under', () => {
    for (const [there, here] of [['app-api-payments', 'product-api-payments'], ['product-api-payments', 'app-api-payments'], ['product-api-payments', 'product-api-payments']]) {
      const { [`${here}/app.yaml`]: _, ...files } = { ...main(apps, there === 'app-api-payments' ? [] : ['payments']), [`${there}/app.yaml`]: old }
      if (there === here) files[`${there}/app.yaml`] = old
      const { problems, notes } = said(checkRepository(files, here, { [`${here}/app.yaml`]: old.replace('internal', 'confidential') }, { today }))
      assert.deepEqual(problems, [], `${there}, ${here}`)
      assert.deepEqual(notes.filter(note => note.includes(wrong)), [`${here}/app.yaml line 6: This was wrong before, so it holds nothing up: ${wrong}`], `${there}, ${here}`)
    }
  })
  test('and it excuses no new one in a file of another kind with the same name', () => {
    const partner = 'security-guardrails/partners/bank.yaml', cut = (/** @type {string} */ text) => text.replace(/^apiVersion.*\n/, ''), files = { ...calm, [partner]: cut(company[partner]) }
    const team = cut(company['company-org/teams/merchants.yaml'].replace('name: merchants', 'name: bank'))
    assert.deepEqual(said(checkChange(files, { ...files, [partner]: company[partner], 'company-org/teams/bank.yaml': team }, { today })).problems, ['company-org/teams/bank.yaml line 1: apiVersion is missing. Write pavedroads.dev/v1.'])
  })
  test('a file that the change takes away is gone', () => {
    const files = calm, mine = Object.fromEntries(Object.entries(files).filter(([file]) => file.startsWith('company-org/') && file !== 'company-org/teams/settlement.yaml'))
    assert.ok(said(checkRepository(files, 'company-org', mine, { today })).problems.includes('product-api-payouts/app.yaml line 4: There is no team settlement.'))
  })
  test('two files for one app are one too many', () => {
    const files = main(apps, apps)
    for (const second of ['payments', 'app-api-payments', 'product-web-payments']) {
      const { problems } = said(checkChange(files, { ...files, [`${second}/app.yaml`]: own.payments }, { today }))
      assert.ok(problems.some(problem => /lives in (product-api-payments|one repository)/.test(problem)), problems.join('\n'))
    }
  })
  test('a repository that is called like an app of our own words takes nothing else away', () => {
    const { problems } = said(checkRepository(calm, 'product-api-org', { 'product-api-org/app.yaml': letters.replace('name: practice-letters', 'name: org') }, { today }))
    assert.deepEqual(problems, ['product-api-org/app.yaml line 3: org is taken: it is a word or a repository of ours.', 'product-api-org/app.yaml line 4: company-org does not know org. Use pave app create.'])
  })
})

test('whoever mends a list that nobody could read is not asked for six new names', () => {
  const files = main(apps, apps), broken = { ...files, [list]: files[list].replace('product-api-payments:', '\tproduct-api-payments:') }
  assert.deepEqual(said(checkChange(broken, files, { today })).problems, [])
})

test('The file in product-api-payments says payments', () => {
  for (const [file, text] of Object.entries(company)) {
    const place = kindOfPlace(file)
    if (place?.kind !== 'App') continue
    assert.match(file, /^product-(api|web)-/)
    assert.equal(place.name, appOf(file.split('/')[0]))
    assert.ok(text.includes(`\nname: ${place.name}\n`), file)
    assert.doesNotMatch(text, /\b(product|app)-(api|web)-/, 'calls and openTo go by the name of the app')
  }
  assert.deepEqual(said(checkCompany(company, { today })), none)
})

test('a cell in a folder called after the repository belongs into the folder of its app', () => {
  const { 'platform-deployments/apps/refunds/production.yaml': cell, ...others } = company
  const lies = (/** @type {string} */ folder) => said(checkChange(company, { ...others, [`platform-deployments/apps/${folder}/production.yaml`]: cell }, { today })).problems
  assert.deepEqual(lies('refunds'), [])
  assert.deepEqual(lies('product-api-refunds'), ['platform-deployments/apps/product-api-refunds/production.yaml line 3: app: product-api-refunds is the repository, and a cell lies in the folder of its app. Move this file to apps/refunds.'])
  assert.deepEqual(lies('payouts'), ['platform-deployments/apps/payouts/production.yaml line 3: app: this file lies in the folder of payouts. Write payouts.'])
})
