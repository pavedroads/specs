#!/usr/bin/env node
// Checks the files of one repository, or of a whole company.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { checkChange, checkCompany, wrongBefore } from './check.js'
import { readCompany, readRepository } from './files.js'
import { Unreadable, companyOnMain } from './github.js'

const help = `pavedroads-check FOLDER                       a folder with one folder for each repository
pavedroads-check FOLDER --repository refunds  one repository, by itself
  --main FOLDER|github    compare with all others as they are on main, and refuse only what this change adds
  --today 2027-03-31      another day than today
  --json                  the answer for a program
Exit: 0 fine, 3 something to fix, 9 we failed.`

let given
try {
  given = parseArgs({ allowPositionals: true, options: { repository: { type: 'string' }, main: { type: 'string' }, today: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean' } } })
} catch (error) {
  console.error(`${/** @type {Error} */ (error).message}\n${help}`)
  process.exit(3)
}
const { values, positionals } = given
const folder = resolve(positionals[0] ?? '.')
if (values.help || positionals.length > 1 || !existsSync(folder)) {
  console.error(values.help ? help : `${existsSync(folder) ? 'One folder at a time.' : `There is no folder ${positionals[0]}.`}\n${help}`)
  process.exit(values.help ? 0 : 3)
}

/** The name of a clone, from where it came. */
function nameOfClone() {
  if (process.env.GITHUB_REPOSITORY && folder === resolve(process.env.GITHUB_WORKSPACE ?? '')) return basename(process.env.GITHUB_REPOSITORY)
  if (!existsSync(`${folder}/.git`)) return undefined
  try { return basename(execFileSync('git', ['-C', folder, 'remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), '.git') } catch { return basename(folder) }
}

try {
  const repository = values.repository ?? nameOfClone(), options = values.today ? { today: values.today } : {}
  const mine = repository ? readRepository(folder, repository) : readCompany(folder)
  let answer
  if (values.main) {
    const main = values.main === 'github' ? await companyOnMain() : readCompany(resolve(values.main))
    const others = Object.fromEntries(Object.entries(main).filter(([file]) => !repository || !file.startsWith(`${repository}/`)))
    answer = checkChange(main, { ...others, ...mine }, options)
  } else answer = checkCompany(mine, options)

  if (values.json) console.log(JSON.stringify(answer, null, 2))
  else {
    const short = (/** @type {string} */ file) => (repository && file.startsWith(`${repository}/`) ? file.slice(repository.length + 1) : file)
    const inGitHub = process.env.GITHUB_ACTIONS === 'true'
    const safe = (/** @type {string} */ text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
    for (const { file, line, message, about, page } of answer.problems) {
      console.log(`${short(file)} line ${line}: ${message}${about ? `\n  ${about}` : ''}${page ? `\n  More: ${page}` : ''}`)
      if (inGitHub) console.log(`::error file=${safe(short(file))},line=${line}::${safe(message)}`)
    }
    // An old trouble in the repository of somebody else helps nobody here.
    const notes = answer.notes.filter(({ file, message }) => !repository || file.startsWith(`${repository}/`) || !message.startsWith(wrongBefore))
    for (const { file, line, message } of notes) console.log(`${short(file)} line ${line}: note: ${message}`)
    const some = (/** @type {number} */ n, /** @type {string} */ word) => `${n} ${word}${n === 1 ? '' : 's'}`
    console.log(`${some(Object.keys(mine).length, 'file')}, ${some(answer.problems.length, 'problem')}, ${some(notes.length, 'note')}`)
  }
  process.exitCode = answer.ok ? 0 : 3
} catch (error) {
  if (!(error instanceof Unreadable)) throw error
  console.error(error.message)
  process.exitCode = 9
}
