// All files of the company that we check, sorted by kind and name. A key is a repository and a path: "product-api-refunds/app.yaml", "company-org/teams/checkout.yaml".
import { tell } from './hints.js'
import { mapOf } from './maps.js'
import { Doc } from './read.js'
import { apiVersion, kinds, sharedFileOf, withoutFront } from '../words.js'

/** @typedef {Record<string, string>} Files  repository and path, then the text */
/** @typedef {keyof typeof kinds} Kind */
/** @typedef {'accounts' | 'strong-accounts' | 'guests' | 'rota' | 'repositories' | 'build-versions' | 'blocked' | 'versions' | 'stand-in'} List */
/** @typedef {Doc & { kind?: Kind | List, name: string, home: boolean, broken: boolean }} Known */
/** @typedef {{ repository: string, was?: string, team?: string, retired?: string }} Line  what company-org says about one app */

/** Where each kind lives. The first word is the repository. @type {[Kind | List, RegExp][]} */
const places = [
  ['Team', /^company-org\/teams\/([^/]+)\.ya?ml$/],
  ['accounts', /^company-org\/accounts\.ya?ml$/],
  ['strong-accounts', /^company-org\/strong-accounts\.ya?ml$/],
  ['guests', /^company-org\/guests\.ya?ml$/],
  ['rota', /^company-org\/rota\.ya?ml$/],
  ['repositories', /^company-org\/repositories\.ya?ml$/],
  ['Partner', /^security-guardrails\/partners\/([^/]+)\.ya?ml$/],
  ['Exception', /^security-guardrails\/exceptions\/([^/]+)\.ya?ml$/],
  ['Rule', /^security-guardrails\/rules\/([^/]+)\.ya?ml$/],
  ['build-versions', /^security-guardrails\/build-versions\.ya?ml$/],
  ['blocked', /^security-guardrails\/blocked\.ya?ml$/],
  ['Cell', /^platform-deployments\/apps\/([^/]+)\/([^/]+)\.ya?ml$/],
  ['Path', /^platform-archetypes\/paths\/([^/]+)\.ya?ml$/],
  ['versions', /^platform-archetypes\/versions\.ya?ml$/],
  ['Agent', /^platform-agents\/([^/]+)\/agent\.ya?ml$/],
  ['Image', /^platform-images\/([^/]+)\.ya?ml$/],
  // Our practice apps have no repository of their own. They lie beside the starter code, and their cells in platform-deployments like all others.
  ['App', /^(?:platform-archetypes\/practice\/(?=practice-))?([^/]+)\/app\.ya?ml$/],
  ['stand-in', /^([^/]+)\/tests\/stand-ins\/([^/]+)\.json$/],
  ['Request', /^(?:[^/]+\/)?pave-request\.json$/]
]

/** Two lists are often empty, and then they hold only a comment. @type {Record<string, any>} */
const mayBeEmpty = { guests: {}, blocked: [] }

/** What kind of file stands at a place, and the name it gives: for the file of an app the name of the app, whatever its repository is called. A name that ends in .yml counts too: the check says that nobody reads it. @param {string} file @returns {{ kind: Kind | List, name: string } | undefined} */
export function kindOfPlace(file) {
  for (const [kind, form] of places) {
    const hit = form.exec(file)
    if (!hit) continue
    const [first = '', ...rest] = hit.slice(1).filter(Boolean)
    return { kind, name: [kind === 'App' || kind === 'stand-in' ? withoutFront(first) : first, ...rest].join('/') }
  }
}

/** Are these two one file? The one of an app stays the same when its repository gets another name. @param {string} a @param {string} b */
export function isSameFile(a, b) {
  const one = kindOfPlace(a), other = kindOfPlace(b)
  return a === b || (one !== undefined && one.kind === other?.kind && one.name === other.name)
}

/** The line of each app in company-org/repositories.yaml, by the name of the app. This is the only list that ties an app to its repository. A second line for one app is refused, so the first one counts. @param {any} list @returns {Map<string, Line>} */
export function appsOf(list) {
  const apps = new Map()
  for (const [repository, line] of Object.entries(mapOf(list))) {
    const app = withoutFront(repository), { was, retired } = mapOf(line)
    if (sharedFileOf(repository) === 'app.yml' && !apps.has(app)) apps.set(app, { repository, was, team: teamOfLine(line), retired })
  }
  return apps
}

/** The team in a line of company-org/repositories.yaml: `checkout`, or `{team: checkout, retired: 2027-03-01}`. @param {any} line @returns {string | undefined} */
export const teamOfLine = line => (typeof line === 'string' ? line : mapOf(line).team)

/** Every kind of file that stands in here, by its place. @param {Files} files @returns {Set<Kind | List>} */
export const kindsIn = files => new Set(Object.keys(files).flatMap(file => kindOfPlace(file)?.kind ?? []))

/** Does this file belong to us at all? By its place, or because it begins with our apiVersion. @param {string} file @param {string} text */
export const isOurs = (file, text) => Boolean(kindOfPlace(file)) || /^\s*["']?apiVersion["']?\s*:\s*["']?pavedroads\.dev\//m.test(text) || /^\s*\{\s*"apiVersion"\s*:\s*"pavedroads\.dev\//.test(text)

export class Company {
  /** @param {Files} files @param {Iterable<Kind | List>} [sees] kinds that count as seen, although there is no file yet */
  constructor(files, sees = []) {
    this.sees = new Set(sees)
    /** @type {Known[]} */
    this.docs = []
    /** @type {Map<string, Map<string, Known>>} */
    this.byKind = new Map()
    for (const file of Object.keys(files).sort()) {
      const place = kindOfPlace(file)
      if (!place && !isOurs(file, files[file])) continue
      const doc = /** @type {Known} */ (new Doc(file, files[file], place && mayBeEmpty[place.kind]))
      doc.broken = doc.data === undefined
      doc.home = Boolean(place)
      const said = Array.isArray(doc.data) ? undefined : doc.data?.kind
      doc.kind = place?.kind ?? (typeof said === 'string' && Object.hasOwn(kinds, said) ? /** @type {Kind} */ (said) : undefined)
      doc.name = place?.name ?? String(doc.data?.name ?? '')
      this.docs.push(doc)
      if (!place || doc.wrongEnding) continue
      const same = this.byKind.get(place.kind) ?? new Map()
      this.byKind.set(place.kind, same)
      if (!same.has(place.name)) same.set(place.name, doc)
    }
    this.apps = appsOf(this.list('repositories'))
  }

  /** Every file of one kind, by name. @param {Kind | List} kind @returns {Map<string, Known>} */
  all(kind) { return this.byKind.get(kind) ?? new Map() }
  /** @param {Kind | List} kind @param {string} name */
  one(kind, name) { return this.all(kind).get(name) }
  /** A plain list of company-org or security-guardrails, if it is there and can be read. @param {List} kind @returns {Record<string, any> | undefined} */
  list(kind) { return [...this.all(kind).values()][0]?.data }
  /** The day on which an app ended, if company-org says so. Its name is never given again. @param {string} app @returns {string | undefined} */
  ended(app) { return this.apps.get(app)?.retired }
  /** Do we see files of this kind at all? Without them nobody can say that a name does not exist. @param {Kind | List} kind */
  knows(kind) { return this.sees.has(kind) || this.all(kind).size > 0 }
}

/** The first two lines. Without them nobody knows how to read the rest. @param {Doc} doc @param {string} kind */
export function checkBegin(doc, kind) {
  const { apiVersion: form, kind: said } = doc.data
  if (form !== apiVersion) doc.say(['apiVersion'], form === undefined ? `apiVersion is missing. Write ${apiVersion}.` : `apiVersion: we do not know this version of the form. Write ${apiVersion}.`)
  if (said !== kind) doc.say(['kind'], said === undefined ? `kind is missing. Write ${kind}.` : tell`kind: ${typeof said === 'string' ? said : 'this'} does not belong here. Write ${kind}.`)
}
