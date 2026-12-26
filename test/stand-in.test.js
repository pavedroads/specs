// Pave's stand-in keeps the promises of the contract, so a program that works with it meets the same Pave later.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { connect } from 'node:net'
import { describe, test } from 'node:test'
import { calls } from '../api/description.js'
import { brokenAt, exitCodes, words } from '../index.js'
import { StandIn, standIn } from '../stand-in/pave.js'

let n = 0
const key = () => `key-of-a-test-${++n}`
/** One ask by somebody. @param {StandIn} pave @param {string} who @param {string} call @param {any} [body] @param {Record<string, string>} [headers] */
const ask = (pave, who, call, body, headers = {}) => {
  const [method, path] = call.split(' ')
  return pave.answer({ method, path, body, headers: { ...(who ? { authorization: `Bearer ${who}` } : {}), ...(method === 'POST' ? { 'idempotency-key': key() } : {}), ...headers } })
}
const refunds = { name: 'refunds', team: 'checkout', type: 'api', purpose: 'Gives a customer their money back', tier: 'critical', data: 'confidential' }
const hello = { ...refunds, name: 'hello', purpose: 'Says hello to whoever calls it' }
const pass = (/** @type {object} */ claims) => ['{}', JSON.stringify(claims), 'x'].map(part => Buffer.from(part).toString('base64url')).join('.')

test('all seven exit codes', () => {
  const pave = new StandIn(), leila = 'leila-haddad'
  const seen = {
    200: ask(pave, leila, 'GET /v1/apps/refunds'), 202: ask(pave, leila, 'POST /v1/apps', hello), 400: ask(pave, leila, 'POST /v1/apps', { ...hello, tier: 'high' }), 401: ask(pave, '', 'GET /v1/apps'),
    403: ask(pave, 'ben-whitfield', 'POST /v1/releases', { app: 'refunds' }), 404: ask(pave, leila, 'GET /v1/apps/nowhere'), 409: ask(pave, leila, 'POST /v1/apps', { ...refunds, name: 'payments' }),
    422: ask(pave, 'chloe-dubois', 'POST /v1/releases', { app: 'payouts' }), 503: ask(pave, leila, 'POST /v1/apps', { ...refunds, name: 'fees' })
  }
  assert.deepEqual(Object.values(seen).map(({ status }) => status), Object.keys(seen).map(Number))
  assert.deepEqual([...new Set(Object.keys(seen).map(code => /** @type {any} */ (exitCodes)[code]))].sort((a, b) => a - b), [0, 3, 4, 5, 6, 9, 10])
  for (const [code, { body }] of Object.entries(seen)) if (Number(code) >= 400) assert.ok(body.message && body.page.startsWith(`${words.handbook}/`), code)
})

describe('who may ask', () => {
  test('Three doors, one no', () => {
    const pave = new StandIn()
    pave.prefer = { release: 'a-serious-flaw' }
    // The command, the portal and an agent that works for Leila carry their own passes, and all of them say who asks.
    const [command, portal, agent] = [{ azp: 'pave' }, { azp: 'portal' }, { azp: 'pave', act: { sub: 'upkeep' } }].map(door => ask(pave, pass({ preferred_username: 'leila-haddad', ...door }), 'POST /v1/releases', { app: 'refunds' }))
    assert.equal(command.status, 422)
    assert.deepEqual(portal, command)
    assert.deepEqual(agent, command)
  })
  test('An agent tries to say yes', () => {
    const { status, body } = ask(new StandIn(), 'upkeep', 'POST /v1/records/R-1077/yes')
    assert.deepEqual([status, body.message], [403, 'No. An agent is never one of the two.'])
  })
  test('nobody but pave-approval says that somebody agreed', () => {
    const pave = new StandIn(), answer = { record: 'R-1077', answer: 'yes', by: ['sofia-marques'] }
    for (const who of ['sofia-marques', 'daniel-cho', 'upkeep', 'letterbox-production']) assert.equal(ask(pave, who, 'POST /v1/approval/answers', answer).status, 403, who)
    assert.deepEqual(ask(pave, 'pave-approval', 'POST /v1/approval/answers', answer).body, { record: 'R-1077', state: 'open' })
    assert.equal(ask(pave, pass({ iss: 'pave-approval' }), 'POST /v1/approval/answers', { ...answer, answer: 'no', reason: 'Not today' }).body.state, 'refused')
    assert.equal(ask(pave, 'pave-approval', 'POST /v1/approval/answers', { ...answer, answer: 'no' }).body.message, 'reason is missing. A no says why, so the other person knows what to do.')
  })
  test('a yes of a person is a page, and never for their own ask', () => {
    const pave = new StandIn()
    assert.deepEqual(ask(pave, 'sofia-marques', 'POST /v1/records/R-1077/yes').body, { page: 'http://approve.pavedroads.localhost:7080/requests/R-1077' })
    assert.equal(ask(pave, 'leila-haddad', 'POST /v1/records/R-1077/yes').body.message, 'You asked for this. Somebody else has to agree.')
  })
  for (const [who, call, body, status] of /** @type {[string, string, any, number][]} */ ([
    ['leila-haddad', 'POST /v1/releases', { app: 'refunds' }, 202], ['ben-whitfield', 'POST /v1/releases', { app: 'refunds' }, 403], ['marta-nowak', 'POST /v1/releases', { app: 'refunds' }, 403], ['daniel-cho', 'POST /v1/releases', { app: 'refunds' }, 403],
    ['chloe-dubois', 'POST /v1/apps/refunds/pause?plan=yes', { reason: 'INC-209' }, 200], ['daniel-cho', 'POST /v1/apps/refunds/pause?plan=yes', { reason: 'INC-209' }, 200], ['ravi-shah', 'POST /v1/apps/refunds/pause?plan=yes', { reason: 'INC-209' }, 403],
    ['chloe-dubois', 'GET /v1/apps/refunds/logs', undefined, 200], ['ines-carvalho', 'GET /v1/apps/refunds/logs', undefined, 403], ['an-auditor', 'GET /v1/records/R-1077', undefined, 200], ['an-auditor', 'GET /v1/apps', undefined, 403],
    ['upkeep', 'GET /v1/apps/refunds', undefined, 200], ['upkeep', 'POST /v1/apps/refunds/retire', {}, 403], ['somebody-else', 'GET /v1/me', undefined, 403],
    ['letterbox-staging', 'GET /v1/letters', undefined, 200], ['yuki-tanaka', 'GET /v1/access/R-1094', undefined, 200], ['look-door', 'GET /v1/looks', undefined, 200], ['yuki-tanaka', 'GET /v1/looks', undefined, 403], ['letterbox-production', 'GET /v1/looks', undefined, 403], ['look-door', 'GET /v1/letters', undefined, 403], ['look-door', 'POST /v1/looks/R-1094', { over: 'time' }, 200], ['leila-haddad', 'GET /v1/letters', undefined, 403], ['letterbox-staging', 'GET /v1/apps', undefined, 403], ['tom-okafor', 'POST /v1/agents/upkeep/resume', {}, 202], ['leila-haddad', 'POST /v1/agents/upkeep/resume', {}, 202],
    ['ben-whitfield', 'POST /v1/agents/upkeep/pause', { reason: 'Too many pull requests' }, 202], ['an-auditor', 'POST /v1/agents/upkeep/pause', { reason: 'Too many pull requests' }, 403], ['an-auditor', 'POST /v1/records/R-1077/yes', undefined, 403], ['upkeep', 'POST /v1/agents/all/pause', { reason: 'Too many pull requests' }, 403], ['daniel-cho', 'POST /v1/agents/all/pause', { reason: 'INC-231' }, 202], ['chloe-dubois', 'POST /v1/agents/upkeep/pause', { reason: 'INC-231' }, 202], ['daniel-cho', 'POST /v1/agents/nobody/pause', { reason: 'INC-231' }, 404]
  ])) test(`${who}: ${call} gives ${status}`, () => assert.equal(ask(new StandIn(), who, call, body).status, status))
  test('a no for another app names its own team and people', () => {
    const { body } = ask(new StandIn(), 'leila-haddad', 'POST /v1/releases', { app: 'ledger' })
    assert.deepEqual([body.message, body.owner, body.ask], ['ledger belongs to Settlement. An engineer or an approver of that team can do it.', 'settlement', 'Marta or Ravi'])
  })
})

test('Something looks wrong at night: one person stops all agents, and starting again takes two', () => {
  const pave = new StandIn()
  assert.deepEqual(ask(pave, 'daniel-cho', 'POST /v1/agents/all/pause?plan=yes', { reason: 'INC-231' }).body.would, ['no agent takes another step', 'apps, releases and Dependabot go on'])
  assert.equal(ask(pave, 'daniel-cho', 'POST /v1/agents/all/pause', { reason: 'INC-231' }).body.waitsFor, 'the end of their steps')
  assert.equal(ask(pave, 'tom-okafor', 'POST /v1/agents/all/resume', {}).body.waitsFor, 'a yes from a second person')
  const serious = { reason: 'It merged a change that no test had run', serious: true }
  assert.match(ask(pave, 'sofia-marques', 'POST /v1/agents/upkeep/pause?plan=yes', serious).body.would[1], /^it is at 0 for this work in every team/)
  assert.equal(ask(pave, 'sofia-marques', 'POST /v1/agents/upkeep/pause', serious).body.record, 'R-1123')
  assert.deepEqual(ask(pave, 'sofia-marques', 'POST /v1/agents/upkeep/pause', serious, { prefer: 'example=serious-needs-a-team-that-uses-it' }).status, 403)
  assert.equal(ask(pave, 'sofia-marques', 'POST /v1/agents/upkeep/pause', { serious: true }).body.message, 'reason is missing. Say why, in one sentence.')
})

test('A rule says no', () => {
  const { status, body } = ask(new StandIn(), 'leila-haddad', 'POST /v1/releases', { app: 'refunds' }, { prefer: 'example=a-serious-flaw' })
  assert.equal(status, 422)
  assert.deepEqual([body.rule, body.limit, body.ask], ['SEC-04', '14 days', 'Security'])
  assert.match(body.fix, /merge pull request 41.*pave exception request SEC-04/)
  assert.match(body.message, /16 days/)
})

describe('Accepted is not ready', () => {
  test('Leila waits for a database', () => {
    const pave = new StandIn()
    pave.prefer = { app: 'waits-for-a-database' }
    const [{ since, ...open }] = ask(pave, 'leila-haddad', 'GET /v1/apps/refunds').body.open
    assert.deepEqual([open.waitsFor, open.usually], ['the database', '3 minutes'])
    assert.equal(ask(pave, 'leila-haddad', 'GET /v1/records/R-1045').body.state, 'open')
    assert.ok(since)
  })
  test('a new app, from the ask to the first version', () => {
    const pave = new StandIn(), { record } = ask(pave, 'leila-haddad', 'POST /v1/apps', refunds).body
    const looks = [1, 2, 3, 4].map(() => ask(pave, 'leila-haddad', `GET /v1/records/${record}`).body)
    assert.deepEqual(looks.map(look => [look.state, look.waitsFor, look.entries.length]), [['open', 'the repository', 1], ['open', 'the first version', 2], ['done', undefined, 4], ['done', undefined, 4]])
  })
  test('an ask that no example tells can be followed too', () => {
    const pave = new StandIn(), { record } = ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/pause', { component: 'payout-file', environment: 'staging', reason: 'The bank asks us to wait' }).body
    const [open, done] = [1, 2].map(() => ask(pave, 'chloe-dubois', `GET /v1/records/${record}`).body)
    assert.deepEqual([record, open.state, open.waitsFor, done.state, done.asked.person, done.reason], ['R-1101', 'open', 'production', 'done', 'chloe-dubois', 'The bank asks us to wait'])
    assert.equal(brokenAt(done.entries), undefined)
  })
  test('a new app is there from then on, under its own name', () => {
    const pave = new StandIn()
    assert.equal(ask(pave, 'leila-haddad', 'GET /v1/apps/hello').status, 404)
    assert.equal(ask(pave, 'leila-haddad', 'POST /v1/apps', hello).body.address, 'http://hello.development.pavedroads.localhost:7080')
    assert.equal(ask(pave, 'leila-haddad', 'GET /v1/apps/hello').body.name, 'hello')
  })
})

describe('Asking twice does it once', () => {
  const again = { component: 'payout-file', reason: 'The bank asked for it again', environment: 'staging' }
  test('The answer got lost', () => {
    const pave = new StandIn(), headers = { 'idempotency-key': 'one-key-of-chloe' }
    const [first, second] = [1, 2].map(() => ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', again, headers))
    assert.equal(first.status, 202)
    assert.deepEqual(second, first)
  })
  test('the order of the words changes nothing', () => {
    const pave = new StandIn(), headers = { 'idempotency-key': 'one-key-of-chloe' }
    ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', again, headers)
    assert.equal(ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', Object.fromEntries(Object.entries(again).reverse()), headers).status, 202)
  })
  test('one key for two asks', () => {
    const pave = new StandIn(), headers = { 'idempotency-key': 'one-key-of-chloe' }
    ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', again, headers)
    const { status, body } = ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', { ...again, reason: 'Something else' }, headers)
    assert.deepEqual([status, body.message], [409, 'This key was used for another ask already. Make up a new one for each ask.'])
  })
  test('two people with the same key are two asks', () => {
    const pave = new StandIn(), headers = { 'idempotency-key': 'the-same-key' }
    ask(pave, 'chloe-dubois', 'POST /v1/apps/payouts/start', again, headers)
    assert.equal(ask(pave, 'marta-nowak', 'POST /v1/apps/payouts/start', { ...again, reason: 'Something else' }, headers).status, 202)
  })
  test('no key', () => assert.equal(ask(new StandIn(), 'chloe-dubois', 'POST /v1/apps/payouts/start', again, { 'idempotency-key': '' }).body.message, 'Each ask needs a key of its own, in the header Idempotency-Key.'))
  test('?plan=yes needs no key, and does nothing', () => {
    const pave = new StandIn(), { status, body } = ask(pave, 'leila-haddad', 'POST /v1/apps?plan=yes', hello, { 'idempotency-key': '' })
    assert.equal(status, 200)
    assert.deepEqual(body.would.slice(0, 2), ['repository pavedroads/product-api-hello', 'owner checkout (approvers: Sofia, Yuki)'])
    assert.equal(ask(pave, 'leila-haddad', 'GET /v1/apps/hello').status, 404)
  })
})

describe('A new app gets a repository with its type in front', () => {
  const linksOf = (/** @type {string} */ team, /** @type {string} */ home) => ({
    board: `https://github.com/orgs/pavedroads/projects?query=${team}`, wiki: `https://github.com/pavedroads/team-${team}/wiki`,
    runbook: `https://github.com/pavedroads/${home}/blob/main/docs/when-it-fails.md`, code: `https://github.com/pavedroads/${home}`
  })
  test('in the plan, and in its links afterwards', () => {
    const pave = new StandIn(), web = { ...hello, type: 'web' }
    assert.equal(ask(pave, 'leila-haddad', 'POST /v1/apps?plan=yes', web).body.would[0], 'repository pavedroads/product-web-hello')
    assert.equal(ask(pave, 'leila-haddad', 'POST /v1/apps', web).status, 202)
    const { body } = ask(pave, 'leila-haddad', 'GET /v1/apps/hello')
    assert.deepEqual(body.links, linksOf('checkout', 'product-web-hello'))
    assert.doesNotMatch(JSON.stringify(body), /refunds/, 'and nothing speaks of the app in the example any more')
    assert.equal(ask(pave, 'ines-carvalho', 'POST /v1/apps', { ...hello, name: 'loyalty', team: 'merchants' }).status, 202)
    assert.deepEqual(ask(pave, 'ines-carvalho', 'GET /v1/apps/loyalty').body.links, linksOf('merchants', 'product-api-loyalty'))
  })
  test('and the apps that are there keep theirs', () => {
    for (const [app, team, home] of [['refunds', 'checkout', 'product-api-refunds'], ['merchant-app', 'merchants', 'product-web-merchant-app'], ['ledger', 'settlement', 'product-api-ledger']]) {
      assert.deepEqual(ask(new StandIn(), 'leila-haddad', `GET /v1/apps/${app}`).body.links, linksOf(team, home), app)
    }
  })
})

describe('the second factor once more, after the ask', () => {
  const start = Date.parse('2027-09-15T02:12:00Z'), back = { reason: 'INC-209' }, headers = { 'idempotency-key': 'the-night-of-inc-209' }
  const chloe = (/** @type {number} */ seconds) => pass({ preferred_username: 'chloe-dubois', auth_time: start / 1000 + seconds })
  test('a pass from before the ask is not enough, one from after it is', () => {
    const pave = new StandIn({ now: () => start })
    const first = ask(pave, chloe(-20), 'POST /v1/apps/refunds/rollback', back, headers)
    assert.deepEqual([first.status, first.body.again], [401, true])
    assert.equal(ask(pave, chloe(-20), 'POST /v1/apps/refunds/rollback', back, headers).status, 401, 'the old pass does not get better')
    const { status, body } = ask(pave, chloe(9), 'POST /v1/apps/refunds/rollback', back, headers)
    assert.deepEqual([status, body.record, body.from, body.to], [202, 'R-1093', 'v1.2.0', 'v1.1.0'])
  })
  test('nobody asks for it outside production', () => {
    assert.equal(ask(new StandIn(), 'chloe-dubois', 'POST /v1/apps/payouts/pause', { component: 'payout-file', environment: 'staging', reason: 'A test' }).status, 202)
  })
})

test('Leila asks what a new secret would do, before she types it', () => {
  const secret = { app: 'refunds', component: 'sender', name: 'CARD_PROCESSOR_KEY', environment: 'production' }
  assert.equal(ask(new StandIn(), 'leila-haddad', 'POST /v1/secrets?plan=yes', secret).status, 200)
  const { status, body } = ask(new StandIn(), 'leila-haddad', 'POST /v1/secrets', secret)
  assert.deepEqual([status, body.message], [400, 'sealed is missing.'])
})
test('Owen has an old command', () => {
  const [before, after] = [new StandIn(), new StandIn({ until: '2027-12-31' })].map(pave => ask(pave, 'owen-price', 'GET /v1/apps/refunds'))
  assert.deepEqual(after.body, before.body)
  assert.equal(before.headers?.sunset, undefined)
  assert.equal(after.headers?.sunset, 'Fri, 31 Dec 2027 23:59:59 GMT')
})
test('a wish for an answer that is not there names those that are', () => {
  assert.match(ask(new StandIn(), 'leila-haddad', 'GET /v1/apps', undefined, { prefer: 'example=nothing' }).body.message, /^This call has no example nothing\. There is all, sign-in/)
})

test('over the wire, as a program of its own', async t => {
  const pave = await standIn()
  t.after(() => pave.close())
  const get = async (/** @type {string} */ path, /** @type {RequestInit} */ init = {}) => { const answer = await fetch(pave.address + path, init); return { status: answer.status, type: answer.headers.get('content-type'), body: await answer.json() } }
  assert.deepEqual(await get('/health'), { status: 200, type: 'application/json; charset=utf-8', body: { ok: true } })
  assert.equal((await get('/v1/apps')).status, 401)
  assert.equal((await get('/v1/releases', { method: 'POST', headers: { authorization: 'Bearer leila-haddad', 'idempotency-key': key() }, body: '{"app": "refunds"}' })).body.record, 'R-1077')
  assert.equal((await get('/v1/releases', { method: 'POST', headers: { authorization: 'Bearer leila-haddad', 'idempotency-key': key() }, body: 'app: refunds' })).body.message, 'This is not JSON.')
  assert.deepEqual(pave.asked.slice(1, 3).map(({ method, path, who }) => [method, path, who]), [['GET', '/v1/apps', undefined], ['POST', '/v1/releases', 'leila-haddad']])

  const program = spawn(process.execPath, [new URL('../stand-in/pave.js', import.meta.url).pathname, '0'], { stdio: ['ignore', 'pipe', 'inherit'] })
  t.after(() => { program.kill() })
  const said = await new Promise(done => program.stdout.once('data', text => done(String(text))))
  const at = /http:\/\/127\.0\.0\.1:\d+/.exec(said)?.[0]
  assert.equal((await fetch(`${at}/v1/me`, { headers: { authorization: 'Bearer sofia-marques' } }).then(answer => answer.json())).name, 'Sofia Marques')
  assert.throws(() => execFileSync(process.execPath, [new URL('../stand-in/pave.js', import.meta.url).pathname, String(pave.port)], { stdio: 'pipe' }), error => /** @type {any} */ (error).status === 3 && /listens at port \d+ already/.test(String(/** @type {any} */ (error).stderr)))
})

describe('an odd ask gets an answer, and the next one too', () => {
  const headers = { authorization: 'Bearer leila-haddad', 'idempotency-key': 'one-odd-ask', 'content-type': 'application/json' }
  test('odd addresses', async t => {
    const pave = await standIn()
    t.after(() => pave.close())
    for (const path of ['/v1/apps/%ff', '/v1/records/%', '/v1/apps/constructor', '/v1/apps/__proto__', '/v1/apps/toString/logs', '/v1/teams/constructor', '//', '//:', '//v1/apps/refunds/%', '/v1/apps?environment=%ff&__proto__=1']) {
      const { status, body } = await raw(pave.port, `GET ${path} HTTP/1.1\r\nhost: pave\r\nauthorization: Bearer leila-haddad\r\nconnection: close\r\n\r\n`)
      assert.ok([200, 400, 404].includes(status), `${path}: ${status}`)
      if (status !== 200) assert.ok(body.message && body.page, path)
    }
    assert.equal((await fetch(`${pave.address}/v1/apps/refunds`, { headers })).status, 200)
  })
  test('odd bodies, at every call that takes one', async t => {
    const pave = await standIn()
    t.after(() => pave.close())
    const keys = ['app', 'about', 'message', 'team', 'agent', 'record', 'name', 'environment', 'reason', 'component'], odd = [5, null, true, ['refunds'], { a: 1 }, 'constructor', '__proto__', '']
    for (const { method, path, operation } of calls.filter(call => call.operation.requestBody)) {
      const address = pave.address + path.replace('{app}', 'refunds').replace('{record}', 'R-1077').replace('{team}', 'checkout').replace('{agent}', 'upkeep')
      for (const body of [...keys.flatMap(key => odd.map(value => ({ [key]: value }))), { name: 'hello', type: 'api' }, { name: 'hello', type: 'api', team: 5 }, 5, 'x', [], null]) for (const who of ['leila-haddad', 'letterbox-staging', 'constructor']) {
        const answer = await fetch(address, { method, headers: { ...headers, authorization: `Bearer ${who}` }, body: JSON.stringify(body) }), said = await answer.json()
        assert.ok(answer.status < 500, `${operation.operationId} ${who} ${JSON.stringify(body)}: ${answer.status}`)
        if (answer.status >= 400) assert.ok(said.message && said.page)
      }
    }
  })
  test('somebody hangs up in the middle of a word: that is no mistake of ours', async t => {
    const pave = await standIn(), told = t.mock.method(console, 'error', () => {})
    t.after(() => pave.close())
    await new Promise(done => {
      const line = connect(pave.port, '127.0.0.1', () => line.write('POST /v1/apps HTTP/1.1\r\nhost: pave\r\ncontent-length: 500\r\n\r\n{"name":', () => { line.destroy(); done(undefined) }))
    })
    await new Promise(done => setTimeout(done, 50))
    assert.equal((await fetch(`${pave.address}/v1/apps/refunds`, { headers })).status, 200)
    assert.equal(told.mock.callCount(), 0)
  })
})
/** Sends exactly these letters: fetch mends an odd address before it leaves. @param {number} port @param {string} text @returns {Promise<{ status: number, body: any }>} */
const raw = (port, text) => new Promise((done, failed) => {
  let all = ''
  const line = connect(port, '127.0.0.1', () => line.write(text)).on('data', piece => { all += piece }).on('error', failed)
  line.on('end', () => {
    const [head, ...rest] = all.split('\r\n\r\n'), body = rest.join('\r\n\r\n')
    done({ status: Number(head.split(' ')[1]), body: JSON.parse(body.slice(body.indexOf('{'), body.lastIndexOf('}') + 1)) })
  })
})
