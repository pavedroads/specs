// Every mistake that stands beside a contract, letter for letter.
import assert from 'node:assert/strict'
import { readdirSync, existsSync, readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { parse } from 'yaml'
import { checkCompany, words } from '../index.js'
import { company, linesOf, today, withChange } from './company.js'

const contracts = new URL('../contracts/', import.meta.url)
for (const contract of readdirSync(contracts)) {
  const file = new URL(`${contract}/v1/mistakes.yaml`, contracts)
  if (!existsSync(file)) continue
  describe(contract, () => {
    for (const { what, file: path, from, to, says = [], notes = [] } of parse(readFileSync(file, 'utf8'))) test(what, () => {
      const answer = checkCompany(withChange(company, path, from, to), { today })
      assert.deepEqual(linesOf(answer.problems).sort(), [...says].sort())
      assert.deepEqual(linesOf(answer.notes.filter(note => note.file === path)).sort(), [...notes].sort())
      assert.ok(answer.problems.every(problem => problem.file === path && problem.page?.startsWith(`${words.handbook}/schemas/`)))
    })
  })
}
