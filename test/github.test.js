// The company as it stands on main, from a GitHub that this test plays.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { Unreadable, checkChange, checkCompany, companyOnMain } from '../index.js'
import { company, linesOf, today, withChange } from './company.js'

/** One file in a tar, the way GitHub packs it. @param {string} path @param {string} text */
const packed = (path, text) => {
  const body = Buffer.from(text), head = Buffer.alloc(512)
  head.write(path, 0); head.write(body.length.toString(8).padStart(11, '0'), 124); head.write('0', 156)
  return Buffer.concat([head, body, Buffer.alloc((512 - body.length % 512) % 512)])
}
/** The newest commit on main of a repository. @param {string} repository */
const commitOf = repository => createHash('sha1').update(repository).digest('hex')
/** What Git says about its branches, as GitHub sends it: main stands somewhere in the middle. @param {string} repository */
const refs = repository => ['001e# service=git-upload-pack', `00000159${commitOf(repository)} HEAD\0multi_ack symref=HEAD:refs/heads/main agent=git/github`,
  `0044${commitOf('another branch')} refs/heads/a-branch`, `003d${commitOf(repository)} refs/heads/main`, `004a${commitOf('main of somebody')} refs/heads/pave/refs/heads/main`, '0000'].join('\n')
/** @param {Record<string, string>} files  as they stand on main @param {(address: string) => Response | undefined} [odd] another answer for some addresses */
const gitHub = (files, odd = () => undefined) => /** @type {typeof fetch} */ (async address => {
  const at = String(address), other = odd(at), [, repository] = /github(?:usercontent)?\.com\/pavedroads\/([^/]+)\//.exec(at) ?? []
  if (other) return other
  const own = Object.entries(files).filter(([file]) => file.startsWith(`${repository}/`)).map(([file, text]) => /** @type {[string, string]} */ ([file.slice(String(repository).length + 1), text]))
  if (at.endsWith('/info/refs?service=git-upload-pack')) return own.length === 0 ? new Response('Repository not found.', { status: 401 }) : new Response(refs(String(repository)))
  if (!at.includes(commitOf(String(repository)))) return new Response('a copy of up to five minutes ago')
  if (at.endsWith('/app.yaml')) { const file = own.find(([path]) => path === 'app.yaml'); return file ? new Response(file[1]) : new Response('404', { status: 404 }) }
  return new Response(gzipSync(Buffer.concat([...own.map(([path, text]) => packed(`${repository}-main/${path}`, text)), Buffer.alloc(1024)])))
})
const practice = `apiVersion: pavedroads.dev/v1\nkind: App\nname: practice-app\nowner: platform\npurpose: Shows every night that a release goes out\ntier: low\ndata: internal\ncomponents:\n  api: {type: api}\n`
const cellOf = (/** @type {string} */ app) => company['platform-deployments/apps/refunds/staging.yaml'].replaceAll('refunds', app)

test('everything on main is read, and nothing else', async () => {
  assert.deepEqual(await companyOnMain(gitHub({ ...company, 'company-org/README.md': '# company-org', 'platform-archetypes/start/node/app.yaml': practice })), company)
})
test('ledger opened its door a second ago: the check never reads the copy of five minutes ago', async () => {
  /** @type {string[]} */
  const asked = [], opened = await companyOnMain(gitHub(company, at => void asked.push(at)))
  assert.equal(opened['product-api-ledger/app.yaml'], company['product-api-ledger/app.yaml'])
  assert.deepEqual(asked.filter(at => /\/(refs\/heads\/)?main(\/|$)/.test(at)), [], 'no address says main: a copy lies behind each of them')
})
describe('The minute before GitHub knows the new name', () => {
  const list = 'company-org/repositories.yaml', { 'product-api-payments/app.yaml': text, ...rest } = withChange(company, 'company-org/repositories.yaml', 'product-api-payments: checkout', 'product-api-payments: {team: checkout, was: app-api-payments}')
  /** Which repositories somebody asked for, each once. @param {string[]} asked */
  const repositories = asked => new Set(asked.map(at => /pavedroads\/([^/]+)\//.exec(at)?.[1]))
  test('the app lies where it lay, and is found there', async () => {
    const there = { ...rest, 'app-api-payments/app.yaml': text }, main = await companyOnMain(gitHub(there))
    assert.deepEqual(main, there)
    assert.deepEqual(checkCompany(main, { today }).problems, [], 'and whoever is checked in this minute hears nothing of it')
  })
  test('afterwards nobody asks for the old name', async () => {
    /** @type {string[]} */
    const asked = []
    assert.deepEqual(await companyOnMain(gitHub(company, at => void asked.push(at))), company)
    assert.deepEqual([...repositories(asked)].filter(name => /^app-/.test(name ?? '')), [])
  })
  test('GitHub is ahead of company-org: it leads the old name on', async () => {
    const before = withChange(company, list, 'product-api-payments: checkout', 'app-api-payments: checkout')
    /** @type {typeof fetch} */
    const leadsOn = (address, how) => gitHub(before)(String(address).replace('/pavedroads/app-api-payments/', '/pavedroads/product-api-payments/'), how)
    const { 'app-api-payments/app.yaml': found, ...others } = await companyOnMain(leadsOn)
    assert.deepEqual([found, others], [text, { ...rest, [list]: before[list] }])
  })
  test('nothing at all is there yet, under neither name', async () => assert.deepEqual(await companyOnMain(gitHub(rest)), rest))
  test('a name of before that belongs to another app is not asked for', async () => {
    const files = { ...withChange(company, list, 'product-api-refunds: checkout', 'product-api-evil: {team: checkout, was: app-api-refunds}'), 'app-api-refunds/app.yaml': company['product-api-refunds/app.yaml'] }
    assert.equal((await companyOnMain(gitHub(files)))['app-api-refunds/app.yaml'], undefined)
    assert.ok((await companyOnMain(gitHub(withChange(files, list, 'product-api-evil:', 'product-web-refunds:'))))['app-api-refunds/app.yaml'], 'and it would be, for the same app')
  })
  test('GitHub is busy: the old name is no way round it', async () => {
    await assert.rejects(companyOnMain(gitHub(company, at => (at.includes('/product-api-payments/') ? new Response('busy', { status: 503 }) : undefined)), [0, 10]), error => error instanceof Unreadable && /pavedroads\/product-api-payments: GitHub answered 503/.test(error.message))
  })
})
test('company-org names an app whose repository is not there yet', async () => {
  const { 'product-api-ledger/app.yaml': _, ...rest } = company
  assert.deepEqual(await companyOnMain(gitHub(rest)), rest)
})
test('the first real app comes, and the cells of our practice apps stand in nobody\'s way', async () => {
  const cell = 'platform-deployments/apps/practice-app/production.yaml'
  const platform = Object.fromEntries(Object.entries(company).filter(([file]) => !/^[^/]+\/app\.yaml$|^platform-deployments\//.test(file)))
  const main = await companyOnMain(gitHub({ ...platform, 'platform-archetypes/practice/practice-app/app.yaml': practice, [cell]: cellOf('practice-app').replace('environment: staging', 'environment: production') }))
  const first = checkChange(main, { ...main, 'product-api-ledger/app.yaml': company['product-api-ledger/app.yaml'] }, { today })
  assert.deepEqual([...first.problems, ...first.notes].filter(({ file }) => /^platform-(archetypes|deployments)\//.test(file)), [], 'and the practice app needs no line in company-org')
  const stranger = checkChange(main, { ...main, 'platform-deployments/apps/fees/staging.yaml': cellOf('fees') }, { today })
  assert.deepEqual(linesOf(stranger.problems), ['line 3: There is no app fees.'], 'a cell without an app is refused as before')
})
test('a cell that stands there without its app holds up nobody else', async () => {
  const main = await companyOnMain(gitHub({ ...company, 'platform-deployments/apps/fees/staging.yaml': cellOf('fees') }))
  const next = checkChange(main, { ...main, 'platform-deployments/apps/refunds/staging.yaml': company['platform-deployments/apps/refunds/staging.yaml'].replace('REFUND_WINDOW_DAYS: 120', 'REFUND_WINDOW_DAYS: 60') }, { today })
  assert.deepEqual(next.problems, [])
  assert.deepEqual(linesOf(next.notes), ['line 3: This was wrong before, so it holds nothing up: There is no app fees.'])
})

test('GitHub is away for twenty seconds: the check waits for it, and nobody has to start it again', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const back = Date.now() + 20_000
  /** @type {import('../index.js').Files | undefined} */
  let files
  const reading = companyOnMain(gitHub(company, at => (at.includes('/ledger/') && Date.now() < back ? new Response('busy', { status: 503 }) : undefined))).then(found => { files = found })
  for (let second = 0; second < 40 && !files; second++) { t.mock.timers.tick(1000); await new Promise(done => setImmediate(done)); await new Promise(done => setImmediate(done)) }
  await reading
  assert.equal(files?.['product-api-ledger/app.yaml'], company['product-api-ledger/app.yaml'])
})

describe('unknown is never read as empty', { concurrency: true }, () => {
  const whole = gzipSync(Buffer.concat([packed('security-guardrails-main/partners/bank.yaml', company['security-guardrails/partners/bank.yaml']), Buffer.alloc(1024)]))
  /** @type {[string, () => Response, RegExp][]} */
  const answers = [
    ['that it is not there', () => new Response('404', { status: 404 }), /^We could not read pavedroads\/security-guardrails: GitHub says that it is not there\. It is not you\. Try again in a minute\.$/],
    ['nothing about main', () => new Response('001e# service=git-upload-pack\n0000'), /GitHub did not answer, or sent only a part/],
    ['503', () => new Response('busy', { status: 503 }), /GitHub answered 503/],
    ['half of it', () => new Response(whole.subarray(0, whole.length >> 1)), /GitHub did not answer, or sent only a part/],
    ['a page for people', () => new Response('<html>busy</html>'), /GitHub did not answer, or sent only a part/]
  ]
  for (const [what, answer, says] of answers) test(`GitHub says ${what} for security-guardrails`, async () => {
    await assert.rejects(companyOnMain(gitHub(company, at => (at.includes('/security-guardrails/') ? answer() : undefined)), [0, 10, 20]), error => error instanceof Unreadable && says.test(error.message))
  })
  test('company-org has no list of repositories', async () => {
    const { 'company-org/repositories.yaml': _, ...rest } = company
    await assert.rejects(companyOnMain(gitHub(rest)), error => error instanceof Unreadable && /We could not read company-org\/repositories\.yaml/.test(error.message))
  })
  test('a second try is enough', async () => {
    let asked = 0
    const files = await companyOnMain(gitHub(company, at => (at.includes('/security-guardrails/') && asked++ === 0 ? new Response(whole.subarray(0, 40)) : undefined)))
    assert.ok(files['security-guardrails/partners/bank.yaml'])
  })
})
