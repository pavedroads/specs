// Reads the files of the company from a folder: one folder for each repository, or one repository by itself.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { isOurs } from './company.js'

/** @typedef {import('./company.js').Files} Files */

// Folders with files that are wrong on purpose, that others wrote, or that a program made.
const skipped = new Set(['.git', 'node_modules', 'openspec', 'test', 'tests', 'examples', 'stand-in', 'dist'])

/** Every file of ours below a folder, by its path. @param {string} folder @returns {Files} */
function below(folder) {
  /** @type {Files} */
  const files = {}
  const look = (/** @type {string} */ at) => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      const path = join(at, entry.name)
      if (entry.isDirectory() && !skipped.has(entry.name)) look(path)
      // The answers of a called app lie among the tests: tests/stand-ins/payments.json.
      if (entry.isDirectory() && entry.name === 'tests' && existsSync(join(path, 'stand-ins'))) look(join(path, 'stand-ins'))
      if (entry.isFile() && (/\.ya?ml$/.test(entry.name) || entry.name === 'pave-request.json' || /tests\/stand-ins$/.test(at.split(sep).join('/')))) files[relative(folder, path).split(sep).join('/')] = readFileSync(path, 'utf8')
    }
  }
  look(folder)
  return files
}

/** A folder that holds one folder for each repository. @param {string} folder @returns {Files} */
export const readCompany = folder => onlyOurs(below(folder))
/** One repository. Its name decides what kind of file stands where. @param {string} folder @param {string} repository @returns {Files} */
export const readRepository = (folder, repository) => onlyOurs(Object.fromEntries(Object.entries(below(folder)).map(([path, text]) => [`${repository}/${path}`, text])))
/** @param {Files} files @returns {Files} */
const onlyOurs = files => Object.fromEntries(Object.entries(files).filter(([file, text]) => isOurs(file, text)))
