// A change of a contract may give more. What it takes away is a new version, because somebody uses it today.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { contractsIn, refusedNow, takenAway } from '../check/older.js'

const root = join(import.meta.dirname, '..'), now = contractsIn(root)
const app = 'contracts/app-file/v1/app.schema.json', record = 'contracts/run-record/v1/record.schema.json', common = 'contracts/common/v1/common.schema.json', api = 'api/pave-v1.yaml'
const copy = 'contracts/evidence/v1/copy.schema.json', request = 'contracts/pave-api/v1/request.schema.json', agent = 'contracts/agent-card/v1/agent.schema.json'
/** What we say after a change of today's contracts. @param {(files: any) => void} change */
const after = change => { const files = structuredClone(now); change(files); return takenAway(now, files) }

test('all contracts and the API are looked at', () => assert.ok(Object.keys(now).length > 20 && now[api] && now[app]))
describe('a small change', () => {
  /** @type {[string, (files: any) => void][]} */
  const small = [
    ['nothing', () => {}],
    ['one more optional key', files => { files[app].properties.nickname = { type: 'string' } }],
    ['one more word', files => { files[app].properties.tier.enum.push('experimental') }],
    ['one more call', files => { files[api].paths['/v1/weather'] = { get: { responses: {} } } }],
    ['one more field in an answer', files => { files[api].components.schemas.Refusal.properties.since = { type: 'string' } }],
    ['a form that moves to a place where two can use it', files => { files[common].$defs.tier = files[app].properties.tier; files[app].properties.tier = { $ref: '../../common/v1/common.schema.json#/$defs/tier' } }],
    ['a whole number may be any number now', files => { files[api].components.schemas.Pounds = { type: 'number' } }],
    ['one more type, one more form and a wider limit', files => { files[app].properties.name.type = ['string', 'integer']; files[app].$defs.component.properties.nickname = { anyOf: [{ type: 'string' }, { type: 'object' }] }; files[common].$defs.sentence.maxLength = 9999 }],
    ['one more condition with nothing in it, and other words for people', files => { files[app].properties.purpose.description = 'Why'; files[app].properties.purpose.say = 'Say why.' }],
    ['v1 goes, and v2 stands beside it already', files => { files[app.replace('v1', 'v2')] = files[app]; delete files[app] }]
  ]
  for (const [what, change] of small) test(what, () => assert.deepEqual(after(change), []))
})
describe('a new version', () => {
  /** @type {[string, (files: any) => void, RegExp][]} */
  const big = [
    ['a key goes', files => { delete files[app].properties.purpose }, /^contracts\/app-file\/v1\/app\.schema\.json: purpose is gone\.$/],
    ['a key gets another name', files => { const { asked, ...rest } = files[record].properties; files[record].properties = { ...rest, askedBy: asked } }, /asked is gone\.$/],
    ['a key becomes a must', files => { files[app].properties.nickname = { type: 'string' }; files[app].required.push('nickname') }, /nickname is a must now\.$/],
    ['a word goes', files => { files[app].properties.tier.enum = files[app].properties.tier.enum.filter((/** @type {string} */ word) => word !== 'low') }, /tier: the word low is gone\.$/],
    ['a whole contract goes', files => { delete files[app] }, /^contracts\/app-file\/v1\/app\.schema\.json is gone\.$/],
    ['a call goes', files => { delete files[api].paths['/v1/waiting'] }, /GET \/v1\/waiting: this call is gone\.$/],
    ['an answer goes', files => { delete files[api].paths['/v1/releases'].post.responses['422'] }, /POST \/v1\/releases: the answer 422 is gone\.$/],
    ['an answer leaves something out, behind two references', files => { delete files[api].components.schemas.Refusal.properties.page }, /page is gone\.$/],
    ['an ask wants more', files => { files[api].components.schemas.NewApp.required.push('reason') }, /POST \/v1\/apps, ask: reason is a must now\.$/],
    ['another type', files => { files[app].properties.purpose.type = 'array' }, /purpose: a string does not fit any more\.$/],
    ['one of two types goes', files => { files[copy].properties.maker.type = 'array' }, /maker: an object does not fit any more\.$/],
    ['one of its forms goes', files => { files[copy].properties.maker.oneOf.shift() }, /maker: its form 1 is gone, or takes less\.$/],
    ['closed for other keys', files => { files[record].additionalProperties = false }, /other keys are refused now\.$/],
    ['less behind a condition', files => { files[request].$defs.version.properties.version = { type: 'integer' } }, /when ask is version, version: a string does not fit any more\.$|^contracts\/pave-api\/v1\/request\.schema\.json: version, version: a string does not fit any more\.$/],
    ['a new condition', files => { files[app].allOf = [...(files[app].allOf ?? []), { if: { required: ['tier'] }, then: { required: ['budget'] } }] }, /there is a new condition\.$/],
    ['a smaller limit', files => { files[app].properties.purpose.maxLength = 5 }, /purpose: maxLength is 5 now\.$/],
    ['a greater limit from below', files => { files[common].$defs.sentence.minLength = 20 }, /minLength is 20 now\.$/],
    ['a pattern where none was', files => { files[agent].properties.model.properties.name.pattern = '^x' }, /model, name: it has to fit a pattern now\.$/],
    ['one more must behind a condition', files => { files[app].$defs.resource.allOf[0].then.required.push('size') }, /when type is database, .*size is a must now\.$|size is a must now\.$/],
    ['fewer names for a setting', files => { files[app].$defs.settings.propertyNames.maxLength = 3 }, /each key: maxLength is 3 now\.$/],
    ['only some words', files => { files[app].properties.purpose.enum = ['x'] }, /purpose: only some words fit now\.$/],
    ['a question wants more', files => { files[api].paths['/v1/waiting'].get.parameters = [{ name: 'team', in: 'query', required: true }] }, /GET \/v1\/waiting: team is a must now\.$/]
  ]
  for (const [what, change, says] of big) test(what, () => {
    const said = after(change)
    assert.ok(said.length)
    for (const line of said) assert.match(line, says)
  })
})
test('as a program: it names the line that hurts, and ends with 3', t => {
  const before = mkdtempSync(join(tmpdir(), 'older-'))
  t.after(() => rmSync(before, { recursive: true, force: true }))
  mkdirSync(join(before, 'api'))
  cpSync(join(root, 'contracts'), join(before, 'contracts'), { recursive: true })
  const run = () => { try { return { status: 0, out: execFileSync(process.execPath, [join(root, 'check/older.js'), before], { encoding: 'utf8' }) } } catch (error) { return { status: /** @type {any} */ (error).status, out: String(/** @type {any} */ (error).stdout) } } }
  assert.deepEqual(run(), { status: 0, out: 'Nothing is taken away.\n' })
  const file = join(before, app), old = JSON.parse(readFileSync(file, 'utf8'))
  old.properties.nickname = { type: 'string' }
  writeFileSync(file, JSON.stringify(old))
  const { status, out } = run()
  assert.equal(status, 3)
  assert.match(out, /^contracts\/app-file\/v1\/app\.schema\.json: nickname is gone\.\n\nSomebody uses this today\. Make a new version/)
})
test('a file that was fine before has to be fine today, whatever the forms say', t => {
  const before = mkdtempSync(join(tmpdir(), 'older-'))
  t.after(() => rmSync(before, { recursive: true, force: true }))
  for (const name of ['company', 'contracts']) cpSync(join(root, name), join(before, name), { recursive: true })
  assert.deepEqual(refusedNow(before), [])
  const change = (/** @type {string} */ file, /** @type {string} */ from, /** @type {string} */ to) => { const text = readFileSync(join(before, file), 'utf8'); assert.ok(text.includes(from), file); writeFileSync(join(before, file), text.replace(from, to)) }
  change('company/product-api-refunds/app.yaml', 'tier: critical', 'tier: vital')
  change('contracts/run-record/v1/examples/R-1077.json', '"state": "done"', '"state": "refused"')
  change('contracts/evidence/v1/examples/permit-app.json', '"environment": "production"', '"environment": "somewhere"')
  assert.deepEqual(refusedNow(before).map(line => line.replace(/ line \d+ .*/, '')).sort(), ['company/product-api-refunds/app.yaml', 'contracts/evidence/v1/examples/permit-app.json', 'contracts/run-record/v1/examples/R-1077.json'])
  assert.throws(() => execFileSync(process.execPath, [join(root, 'check/older.js'), before], { stdio: 'pipe' }), error => /** @type {any} */ (error).status === 3 && /^company\/product-api-refunds\/app\.yaml line 6 was fine before: tier: vital does not exist\./m.test(String(/** @type {any} */ (error).stdout)), 'as a program too')
})
