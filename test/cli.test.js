// The program itself, as a person and a workflow start it.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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
  const refunds = join(work, 'refunds')
  cpSync(join(work, 'company/refunds'), refunds, { recursive: true })
  writeFileSync(join(refunds, 'app.yaml'), readFileSync(join(refunds, 'app.yaml'), 'utf8').replace('    openTo:', '    openFor:'))
  const args = [refunds, '--repository', 'refunds', '--main', join(work, 'company'), ...story]
  const { status, stdout } = run(args)
  assert.equal(stdout, `app.yaml line 11: openFor is not a key. Did you mean openTo?
  Who may come in, and what each may do: an app, public, staff, agents, team/NAME or partner/NAME. The actions are the app's own words, from its API description.
  More: https://pavedroads.dev/schemas/app-file/v1/
1 file, 1 problem, 0 notes
`)
  assert.equal(status, 3)
  assert.match(run(args, { GITHUB_ACTIONS: 'true' }).stdout, /^::error file=app\.yaml,line=11::openFor is not a key\. Did you mean openTo\?$/m)
  assert.equal(JSON.parse(run([...args, '--json']).stdout).problems[0].line, 11)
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
