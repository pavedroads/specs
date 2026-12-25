// The company as it stands on main, read from GitHub. A change in one repository is compared with it, and pays only for what it adds.
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { test } from 'node:test'
import { checkChange, companyOnMain } from '../index.js'
import { company, linesOf, today } from './company.js'

/** A packed repository, as GitHub sends one: a folder around everything, and each file in blocks of 512. @param {Record<string, string>} files */
function pack(files) {
  const blocks = Object.entries(files).flatMap(([path, text]) => {
    const head = Buffer.alloc(512), body = Buffer.from(text)
    head.write(`main/${path}`, 0)
    head.write(body.length.toString(8).padStart(11, '0'), 124)
    head.write('0', 156)
    return [head, body, Buffer.alloc((512 - body.length % 512) % 512)]
  })
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]))
}

/** GitHub, played with the files of our examples. @param {Record<string, string>} files */
const github = files => /** @type {typeof fetch} */ (/** @type {unknown} */ (async (/** @type {string} */ address) => {
  const [, repository, rest] = /** @type {RegExpExecArray} */ (/com\/pavedroads\/([^/]+)\/(.+)$/.exec(address))
  if (rest.startsWith('main/')) {
    const text = files[`${repository}/${rest.slice(5)}`]
    return text === undefined ? { ok: false, status: 404 } : { ok: true, status: 200, arrayBuffer: async () => Buffer.from(text) }
  }
  const mine = Object.fromEntries(Object.entries(files).filter(([file]) => file.startsWith(`${repository}/`)).map(([file, text]) => [file.slice(repository.length + 1), text]))
  return Object.keys(mine).length ? { ok: true, status: 200, arrayBuffer: async () => pack(mine) } : { ok: false, status: 404 }
}))

const cell = 'deployments/apps/refunds/production.yaml'
const other = (/** @type {string} */ app) => company[cell].replaceAll('refunds', app)

test('main holds the cells of every app too', async () => {
  const main = await companyOnMain(github(company))
  assert.deepEqual(Object.keys(main).filter(file => file.startsWith('deployments/')).sort(), Object.keys(company).filter(file => file.startsWith('deployments/')).sort())
})

test('a new version of refunds does not pay for the cell of an app that has ended', async () => {
  const main = await companyOnMain(github({ ...company, 'deployments/apps/fees/production.yaml': other('fees') }))
  const answer = checkChange(main, { ...main, [cell]: main[cell].replace(/version: v[0-9.]+/, 'version: v9.9.9') }, { today })
  assert.deepEqual(linesOf(answer.problems), [])
  assert.ok(linesOf(answer.notes).some(line => line.endsWith('This was wrong before, so it holds nothing up: There is no app fees.')), linesOf(answer.notes).join('\n'))
})

test('a new cell for an app that does not exist is refused, and a practice cell of the platform is not', async () => {
  const main = await companyOnMain(github(company))
  const add = (/** @type {string} */ app) => linesOf(checkChange(main, { ...main, [`deployments/apps/${app}/production.yaml`]: other(app) }, { today }).problems)
  assert.deepEqual(add('fees').map(line => line.replace(/^line \d+: /, '')), ['There is no app fees.'])
  assert.deepEqual(add('practice-caller'), [])
})
