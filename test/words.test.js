// The words stand in words.js, and in the schemas. Both have to say the same.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { addressOf, appAddress, appOf, appRepository, buildHome, checkFile, contractOf, isTakenForApps, kindOfPlace, namesOf, pageOf, requestPage, schemas, sharedFileOf, words } from '../index.js'
import { company } from './company.js'

const mine = (/** @type {readonly any[]} */ list) => [...list].map(String).sort()
const theirs = (/** @type {any} */ schema) => schema.enum.map(String).sort()

test('the words of the files are the words of the schemas', () => {
  const { app, cell, team, image, agent, rule, path, request, common } = schemas
  assert.deepEqual(theirs(app.properties.tier), mine(words.tiers))
  assert.deepEqual(theirs(app.properties.data), mine(words.dataWords))
  assert.deepEqual(theirs(app.$defs.component.properties.type), mine(words.componentTypes))
  assert.deepEqual(theirs(app.$defs.resource.properties.type), mine(words.resourceTypes))
  assert.deepEqual(theirs(app.$defs.size), mine(words.sizes))
  assert.deepEqual(theirs(common.$defs.environment), mine(words.environments))
  assert.deepEqual(theirs(cell.properties.environment), mine([...words.environments, 'preview']))
  assert.deepEqual(theirs(cell.properties.tier), mine(words.tiers))
  assert.deepEqual(theirs(team.$defs.role), mine(words.roles))
  assert.deepEqual(theirs(image.properties.use), mine(words.imageUses))
  assert.deepEqual(theirs(agent.properties.may.items), mine(words.agentMay))
  assert.deepEqual(theirs(rule.$defs.checked.items), mine(words.rulePlaces))
  assert.deepEqual(theirs(path.properties.covers.items), mine(words.componentTypes))
  assert.deepEqual(theirs(request.properties.ask), mine(words.asks))
  assert.deepEqual(new RegExp(common.$defs.record.pattern).source, /^(R|P|E|INC)-[1-9][0-9]*$/.source)
})
test('every key has one sentence that explains it, because the handbook makes its page from them', () => {
  for (const [name, schema] of Object.entries(schemas)) {
    assert.ok(schema.title && schema.description, `${name} has a title and a sentence`)
    for (const [key, part] of Object.entries(schema.properties ?? {})) {
      if (/** @type {any} */ (part) === true) continue
      assert.ok(/** @type {any} */ (part).description || /** @type {any} */ (part).$ref, `${name}: ${key} says nothing`)
    }
  }
})
test('a branch in a schema asks only for what the check can follow, or the wrong sentence comes out', () => {
  /** @param {any} condition @param {string} at */
  const known = (condition, at) => {
    for (const key of Object.keys(condition)) assert.ok(['type', 'required', 'properties', 'anyOf'].includes(key), `${at}: ${key}`)
    for (const one of condition.anyOf ?? []) known(one, at)
    for (const [key, part] of Object.entries(condition.properties ?? {})) assert.match(Object.keys(/** @type {any} */ (part)).sort().join(' '), /^(const|enum|pattern)( type)?$/, `${at}.${key}`)
  }
  /** @param {any} part @param {string} at */
  const look = (part, at) => {
    if (typeof part !== 'object' || part === null) return
    if (part.if && (part.then || part.else)) known(part.if, at)
    for (const [key, one] of Object.entries(part)) look(one, `${at}.${key}`)
  }
  for (const [name, schema] of Object.entries(schemas)) look(schema, name)
})
test("a kind's page is the page of its contract", () => {
  assert.equal(contractOf('App'), `${words.handbook}/schemas/app-file/v1/`)
  assert.equal(contractOf('blocked'), `${words.handbook}/schemas/guardrails-lists/v1/`)
  for (const [kind, contract] of Object.entries(words.kinds)) assert.equal(contractOf(kind), pageOf.contract(contract))
  assert.equal(pageOf.rule('SEC-04'), `${words.handbook}/rules/sec-04/`)
})

describe('repositories', () => {
  test('each repository of ours stands in the list of company-org, and calls the shared file for its kind', () => {
    const list = Object.fromEntries(company['company-org/repositories.yaml'].trim().split('\n').map(line => line.split(': ')))
    for (const name of [...words.tools, ...words.plain]) assert.ok(list[name], `${name} has a team`)
    assert.deepEqual(['platform-cli', 'security-scanning', 'platform-images', 'company-org', 'team-checkout', 'refunds', 'product-api-refunds'].map(sharedFileOf), ['tool.yml', 'tool.yml', 'repository.yml', 'repository.yml', 'repository.yml', 'app.yml', 'app.yml'])
  })
  test('no app is called like a program of ours: in our store its image would lie in the place of that program', () => {
    for (const program of words.programs) {
      assert.equal(isTakenForApps(program), true, program)
      assert.equal(appOf(appRepository('api', program)), undefined, program)
      assert.deepEqual(checkFile(`product-api-${program}/app.yaml`, company['product-api-ledger/app.yaml'].replace('name: ledger', `name: ${program}`)).problems.map(problem => problem.message), [`${program} is taken: a program of ours is called so.`])
      assert.ok(![...words.tools, ...words.plain, ...words.ourThings, ...words.takenWords].includes(program), `${program} stands in one list only`)
    }
    for (const app of ['payments', 'refunds', 'payouts', 'ledger', 'merchant-app', 'practice-letters', 'practice-app', 'practice-caller']) assert.equal(isTakenForApps(app), false, app)
  })
  test('no app is called like something of ours, with or without the team in front: pave and clusters are images in our store too', () => {
    assert.deepEqual(words.ourThings.filter(name => /^(company|platform|security)-/.test(name)), [])
    for (const name of ['pave', 'golden-paths', 'cli', 'archetypes', 'platform-cli', 'platform-old-word', 'security-old-word', 'company-old-word', 'clusters', 'porthos', 'scanning', 'security-scanning-results', 'images', 'org', 'specs', 'handbook', 'company-org']) assert.equal(isTakenForApps(name), true, name)
  })
  test('who signed: the shared build, under the name that its repository had when that version came out', () => {
    assert.deepEqual(['v1.0.0', 'v1.0.1', 'v1.1.0', 'v1.1.12', 'v1.2.0', 'v1.10.0', 'v2.0.0'].map(buildHome), ['workflows', 'workflows', 'workflows', 'workflows', 'platform-workflows', 'platform-workflows', 'platform-workflows'])
  })
  test('which app lives here?', () => {
    assert.deepEqual(['product-web-merchant-app', 'payments', 'product-api-pave'].map(appOf), ['merchant-app', 'payments', undefined])
  })
  test('a repository made from a type and an app leads back to that app, for every type', () => {
    assert.equal(appRepository('api', 'payments'), 'product-api-payments')
    for (const type of words.componentTypes) for (const app of ['payments', 'merchant-app', 'practice-letters', 'api', 'web-shop', 'app', 'application', 'x'.repeat(20)]) assert.equal(appOf(appRepository(type, app)), app)
  })
  test('the name of an app does not begin like the name of a repository', () => {
    const told = (/** @type {string} */ name) => checkFile(`${appRepository('api', name)}/app.yaml`, company['product-api-ledger/app.yaml'].replace('name: ledger', `name: ${name}`)).problems.map(problem => problem.message)
    assert.deepEqual(told('team-letters'), ['team-letters is taken: every team has a repository with such a name.'])
    for (const name of ['app-letters', 'product-letters']) assert.deepEqual(told(name), [`${name} is taken: the name of an app never begins with product- or app-.`])
    for (const name of ['company-letters', 'platform-letters', 'security-letters']) assert.deepEqual(told(name), [`${name} is taken: only what is ours has such a name.`])
    assert.deepEqual(told('teams-letters'), [])
  })
  test('An image from before', () => {
    assert.deepEqual(namesOf('product-api-payments'), ['product-api-payments', 'app-api-payments', 'payments'])
    assert.deepEqual(namesOf('app-web-merchant-app'), ['product-web-merchant-app', 'app-web-merchant-app', 'merchant-app'])
    for (const name of namesOf('product-job-statements')) assert.equal(appOf(name), 'statements')
    for (const name of ['platform-cli', 'team-checkout', 'product-api-pave', 'payments']) assert.deepEqual(namesOf(name), [name], 'it never had another name, or nobody can tell which')
  })
  test('nothing of ours is an app, and neither is a name that no app can have', () => {
    for (const ours of [...words.tools, ...words.plain, ...words.ourThings, ...words.programs, 'team-checkout', ...words.takenWords]) for (const name of [ours, appRepository('api', ours)]) assert.equal(appOf(name), undefined, name)
    for (const name of ['', 'app-', 'product-api', 'product-api-', 'app-payments', 'app-service-payments', 'product-api-app-web-payments', 'product-api-team-checkout', 'product-api-Payments', 'product-api-payments/x', ' payments', 'payments\n', 'product-api-9', appRepository('api', 'x'.repeat(21))])
      assert.equal(appOf(name), undefined, JSON.stringify(name))
  })
})
describe('places and addresses', () => {
  test('the place of a file says its kind', () => {
    assert.deepEqual(['product-api-refunds/app.yaml', 'company-org/teams/checkout.yaml', 'platform-agents/upkeep/agent.yaml', 'platform-deployments/apps/refunds/production.yaml', 'security-guardrails/rules/sec-04.yaml', 'company-org/README.md'].map(file => kindOfPlace(file)?.kind),
      ['App', 'Team', 'Agent', 'Cell', 'Rule', undefined])
  })
  test('every address is made from one', () => {
    assert.equal(addressOf('portal'), 'http://portal.pavedroads.localhost:7080')
    assert.equal(appAddress('refunds', 'staging'), 'http://refunds.staging.pavedroads.localhost:7080')
    assert.equal(requestPage('R-1077'), 'http://approve.pavedroads.localhost:7080/requests/R-1077')
    assert.equal(requestPage('product-api-payouts', 41), 'http://approve.pavedroads.localhost:7080/requests/product-api-payouts/41')
  })
})
test('nothing here can start with a word that only a schema needs', () => {
  const text = readFileSync(new URL('../contracts/common/v1/common.schema.json', import.meta.url), 'utf8')
  assert.ok(!text.includes('schema.json#/'), 'the shared forms point to no other file')
})
test('no page of ours tells people to run us with npx, because it may fetch a stranger with our name', () => {
  for (const file of ['README.md', 'stand-in/pave.js', 'check/cli.js']) assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /npx (?:-\S+ )*pave/)
})
