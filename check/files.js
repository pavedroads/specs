// Reads the files of the company from a folder: one folder for each repository, or one repository by itself.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { kindOfPlace } from './company.js'
import { link } from './read.js'

/** @typedef {import('./company.js').Files} Files */

/** Every file in a place of ours below a folder. What lies elsewhere, such as starter code or an example, nobody reads. @param {string} folder @param {string} [name] what each path begins with @returns {Files} */
function below(folder, name = '') {
  /** @type {Files} */
  const files = {}
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name), file = `${name}${entry.name}`
    if (entry.isDirectory()) { if (!['.git', 'node_modules'].includes(entry.name)) Object.assign(files, below(path, `${file}/`)) }
    else if (kindOfPlace(file)) files[file] = entry.isFile() ? readFileSync(path, 'utf8') : link
  }
  return files
}

/** A folder that holds one folder for each repository. @param {string} folder @returns {Files} */
export const readCompany = folder => below(folder)
/** One repository. Its name decides what kind of file stands where. @param {string} folder @param {string} repository @returns {Files} */
export const readRepository = (folder, repository) => below(folder, `${repository}/`)
