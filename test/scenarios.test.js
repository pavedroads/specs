// Every scenario of the contracts has a test with its name, here or in the repository that has to keep the promise.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { parse } from 'yaml'

const root = new URL('..', import.meta.url)
const text = (/** @type {string} */ path) => readFileSync(new URL(path, root), 'utf8')

/** What only a running program can show, and whose tests have to show it. @type {Record<string, string[]>} */
const elsewhere = {
  'platform-cli': ['Sofia reads five lines', 'Workers get more time', 'Back to an old form', 'v1.2.0 failed', 'Three changes in one version', 'Which one runs?', 'After the night of INC-209', 'Somebody deletes a page', 'Who still uses v1?', 'A database that is long gone'],
  'platform-agents': ['A team that nobody wrote down', 'A newer model'],
  'platform-workflows': ['A quick test with something from the web', 'A tool that wants to ship', 'A changed file'],
  'platform-images': ['A nicer way to write it'],
  'security-guardrails': ['The wrong signer', 'A real signature of somebody else', 'Permits in two versions', 'Payouts waits for the bank'],
  'company-handbook': ['Leila sees all of it before the start', 'Leila asks what SEC-04 is', 'The auditor asks'],
  'platform-archetypes': ['Version 4 asks one thing more'],
  'platform-clusters': ['A cluster that is behind']
}

test('no scenario is forgotten', () => {
  const tests = readdirSync(new URL('test', root)).filter(file => file.endsWith('.test.js')).flatMap(file => [...text(`test/${file}`).matchAll(/\b(?:test|describe)\((['"`])(.*?)\1,/g)].map(hit => hit[2]))
  for (const contract of readdirSync(new URL('contracts', root))) {
    const file = `contracts/${contract}/v1/mistakes.yaml`
    if (existsSync(new URL(file, root))) tests.push(...parse(text(file)).map((/** @type {any} */ mistake) => mistake.what))
  }
  const folder = existsSync(new URL('openspec/changes/agree-the-contracts', root)) ? 'openspec/changes/agree-the-contracts/specs' : 'openspec/specs'
  const scenarios = readdirSync(new URL(folder, root)).flatMap(contract => [...text(`${folder}/${contract}/spec.md`).matchAll(/^#### Scenario: (.*)$/gm)].map(hit => hit[1]))
  const shown = (/** @type {string} */ scenario) => tests.some(name => name.toLowerCase().startsWith(scenario.toLowerCase()))
  const others = Object.values(elsewhere).flat()
  assert.ok(scenarios.length > 80)
  assert.deepEqual(scenarios.filter(scenario => !shown(scenario) && !others.includes(scenario)), [])
  assert.deepEqual(others.filter(scenario => !scenarios.includes(scenario) || shown(scenario)), [], 'and none stands in that list without a reason')
})
