// The program itself, as a person and a workflow start it.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

const here = new URL('..', import.meta.url).pathname, story = ['--today', '2027-03-10']
const work = mkdtempSync(join(tmpdir(), 'specs-cli-'))
after(() => rmSync(work, { recursive: true }))
cpSync(join(here, 'company'), join(work, 'company'), { recursive: true })
/** @param {string[]} args @param {Record<string, string>} [env] */
const run = (args, env = {}) => spawnSync(process.execPath, [join(here, 'check/cli.js'), ...args], { encoding: 'utf8', env: { PATH: process.env.PATH ?? '', ...env } })

test('a whole company is fine', () => {
  const { status, stdout } = run([join(work, 'company'), ...story])
  assert.match(stdout, /^\d+ files, 0 problems, 0 notes\n$/)
  assert.equal(status, 0)
})
test('one repository, compared with main, gets its line, the sentence and the page', () => {
  const refunds = join(work, 'app-api-refunds')
  cpSync(join(work, 'company/app-api-refunds'), refunds, { recursive: true })
  writeFileSync(join(refunds, 'app.yaml'), readFileSync(join(refunds, 'app.yaml'), 'utf8').replace('    openTo:', '    openFor:'))
  const args = [refunds, '--repository', 'app-api-refunds', '--main', join(work, 'company'), ...story]
  const { status, stdout } = run(args)
  assert.equal(stdout, `app.yaml line 11: openFor is not a key. Did you mean openTo?
  It says who may come in, and to do what.
  More: https://pavedroads.github.io/handbook/schemas/app-file/v1/
1 file, 1 problem, 0 notes
`)
  assert.equal(status, 3)
  assert.match(run(args, { GITHUB_ACTIONS: 'true' }).stdout, /^::error file=app\.yaml,line=11::openFor is not a key\. Did you mean openTo\?$/m)
  assert.equal(JSON.parse(run([...args, '--json']).stdout).problems[0].line, 11)
})
test('one repository under either of its two names: main has the other one, and nothing lies there twice', () => {
  const main = join(work, 'main'), list = join(main, 'org/repositories.yaml'), line = 'app-api-payments: {team: checkout, was: payments}'
  cpSync(join(work, 'company'), main, { recursive: true })
  const check = (/** @type {string} */ name) => run([join(work, 'company/app-api-payments'), '--repository', name, '--main', main, ...story]).stdout
  assert.equal(check('payments'), '1 file, 0 problems, 0 notes\n', 'a run that began before the repository got its name')
  renameSync(join(main, 'app-api-payments'), join(main, 'payments'))
  assert.equal(check('app-api-payments'), '1 file, 0 problems, 0 notes\n', 'main was read a minute earlier')
  writeFileSync(list, readFileSync(list, 'utf8').replace(line, 'payments: checkout'))
  for (const name of ['payments', 'app-api-payments']) assert.equal(check(name), '1 file, 0 problems, 0 notes\n', `${name}, before org says so`)
})
test('a folder that is not there, and a word that it does not know', () => {
  assert.equal(run([join(work, 'nowhere')]).status, 3)
  assert.equal(run(['--sure']).status, 3)
})
test('the types that others import are current', () => {
  const out = join(work, 'types')
  execFileSync(process.execPath, [join(here, 'node_modules/typescript/bin/tsc'), '-p', join(here, 'tsconfig.json'), '--outDir', out])
  const list = (/** @type {string} */ folder) => execFileSync('find', ['.', '-name', '*.d.ts'], { cwd: folder, encoding: 'utf8' }).trim().split('\n').sort()
  assert.deepEqual(list(join(here, 'types')), list(out))
  for (const file of list(out)) assert.equal(readFileSync(join(here, 'types', file), 'utf8'), readFileSync(join(out, file), 'utf8'), `${file}: run npm run types`)
})
