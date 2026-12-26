// The company as it stands on main, read from GitHub without a sign-in, because all of it is public.
// Unknown is never read as empty: when one file can't be read, nothing is checked.
import { gunzipSync } from 'node:zlib'
import { read } from './read.js'
import { kindOfPlace } from './company.js'
import { appOf, organisation, sharedFileOf } from '../words.js'

/** @typedef {import('./company.js').Files} Files */

/** Repositories that hold files for others, besides the apps themselves. */
const shared = ['company-org', 'platform-agents', 'platform-archetypes', 'platform-deployments', 'platform-images', 'security-guardrails']

/** GitHub did not answer, or not in the way we know. It is not the fault of whoever asked. */
export class Unreadable extends Error {}

/** How long we wait before each try. Half a minute together: GitHub is sometimes away for ten seconds, and a red check starts nobody again by itself. */
const WAITS = [0, 1000, 4000, 10_000, 15_000]

/** What lies at an address, or nothing when GitHub says that nothing is there. @template T @param {string} address @param {typeof fetch} ask @param {(bytes: Buffer) => T} open @param {number[]} waits @returns {Promise<T | undefined>} */
async function get(address, ask, open, waits) {
  let trouble = ''
  for (const wait of waits) {
    await new Promise(done => setTimeout(done, wait))
    try {
      const answer = await ask(address, { signal: AbortSignal.timeout(20_000) })
      if (answer.status === 404 || answer.status === 401) return undefined      // Git says 401 where nothing is, or nothing that everybody may see
      // Opened in here, so half an answer is asked for once more, like no answer at all.
      if (answer.ok) return open(Buffer.from(await answer.arrayBuffer()))
      trouble = `GitHub answered ${answer.status}`
    } catch { trouble = 'GitHub did not answer, or sent only a part' }
  }
  throw unread(address.split('/').slice(3, 5).join('/'), trouble)
}

/** @param {string} what @param {string} trouble */
const unread = (what, trouble) => new Unreadable(`We could not read ${what}: ${trouble}. It is not you. Try again in a minute.`)

/**
 * The newest commit on main. GitHub's file servers hand out what they gave somebody up to five minutes ago, and a check that reads
 * the door of yesterday sends a team back to the neighbour who has just opened it. Git itself is never old, and a commit never changes.
 * @param {string} repository @param {typeof fetch} ask @param {number[]} waits
 */
const newest = (repository, ask, waits) => get(`https://github.com/${organisation}/${repository}/info/refs?service=git-upload-pack`, ask, bytes => {
  const commit = /^[0-9a-f]{4}([0-9a-f]{40}) refs\/heads\/main$/m.exec(bytes.toString('latin1'))?.[1]
  if (!commit) throw new Error('no main in it')
  return commit
}, waits)

/** The files of a packed repository, without the folder that GitHub puts around them. @param {Uint8Array} packed @returns {Files} */
export function unpack(packed) {
  const all = gunzipSync(packed, { maxOutputLength: 256 * 1024 * 1024 })
  const word = (/** @type {number} */ from, /** @type {number} */ length) => all.toString('utf8', from, from + length).split('\0')[0]
  /** @type {Files} */
  const files = {}
  for (let at = 0; at + 512 <= all.length && all[at] !== 0;) {
    const size = parseInt(word(at + 124, 12).trim() || '0', 8), path = [word(at + 345, 155), word(at, 100)].filter(Boolean).join('/')
    if (all[at + 156] === 48 || all[at + 156] === 0) files[path.replace(/^[^/]+\//, '')] = all.toString('utf8', at + 512, at + 512 + size)
    at += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

/**
 * Everything on main that a check compares with: teams, partners, rules, images, agents, paths, cells and every app.yaml.
 * @param {typeof fetch} [ask] @param {number[]} [waits] @returns {Promise<Files>}
 */
export async function companyOnMain(ask = fetch, waits = WAITS) {
  /** @type {Files} */
  const files = {}
  await Promise.all(shared.map(async repository => {
    const commit = await newest(repository, ask, waits), found = commit && await get(`https://codeload.github.com/${organisation}/${repository}/tar.gz/${commit}`, ask, unpack, waits)
    if (!found) throw unread(`${organisation}/${repository}`, 'GitHub says that it is not there')
    for (const [path, text] of Object.entries(found)) if (kindOfPlace(`${repository}/${path}`)) files[`${repository}/${path}`] = text
  }))
  const list = read(files['company-org/repositories.yaml'] ?? '').data
  if (!list) throw unread('company-org/repositories.yaml', 'it is not there, or nobody can read it')
  await Promise.all(Object.entries(list).filter(([name, line]) => sharedFileOf(name) === 'app.yml' && !line?.retired).map(async ([name, line]) => {
    // company-org writes a new name first, and GitHub has it about a minute later. Until then the app lies where it lay.
    for (const repository of line?.was && appOf(line.was) === appOf(name) ? [name, line.was] : [name]) {
      const commit = await newest(repository, ask, waits)
      if (!commit) continue
      const text = await get(`https://raw.githubusercontent.com/${organisation}/${repository}/${commit}/app.yaml`, ask, String, waits)
      if (text !== undefined) files[`${repository}/app.yaml`] = text
      return
    }
  }))
  return files
}
