// The one check for every kind of file. The command, the portal, the workflows, Pave and the approval machine use it.
import { contractOf } from './pages.js'
import { checkApp, checkBothSides, checkStandIn } from './app.js'
import { Company, checkBegin, isSameFile, kindOfPlace, kindsIn } from './company.js'
import { tell } from './hints.js'
import { has, mapOf, under } from './maps.js'
import { checkAgent, checkCell, checkException, checkImage, checkList, checkPartner, checkPath, checkRule, checkTeam } from './others.js'
import { checkRecord } from './record.js'
import { checkSchema } from './schema.js'
import { appOf, componentTypes, kinds } from '../words.js'

/** @typedef {import('./company.js').Files} Files */
/** @typedef {import('./company.js').Known} Known */
/** @typedef {{ file: string, line: number, message: string, about?: string, page?: string }} Remark  about: what the word means that we think was meant */
/** @typedef {Remark & { follows?: string, place?: string }} Said */
/** @typedef {{ ok: boolean, files: number, problems: Remark[], notes: Remark[] }} Answer */
/** @typedef {{ today?: string }} Options  today, like 2027-03-31. Without it: the clock of this computer. */

const schemaOf = /** @type {Record<string, string>} */ ({
  App: 'app', Cell: 'cell', Team: 'team', Partner: 'partner', Exception: 'exception', Image: 'image', Agent: 'agent', Rule: 'rule', Path: 'path', Request: 'request', RunRecord: 'record'
})

/** Checks one file by itself and, when there is a company, against all others. @param {Known} doc @param {Company | undefined} company @param {string} today */
function checkOne(doc, company, today) {
  const { kind } = doc
  if (doc.broken) return
  if (!kind) return doc.say(['kind'], tell`kind: ${doc.data?.kind} does not exist.` + ` Use ${Object.keys(kinds).join(', ')}.`)
  if (Object.hasOwn(kinds, kind)) checkBegin(doc, kind)
  checkSchema(doc, schemaOf[kind] ?? kind)
  if (doc.home && Object.hasOwn(kinds, kind) && kind !== 'Cell' && kind !== 'Request' && typeof doc.data.name === 'string' && doc.data.name !== doc.name) {
    doc.say(['name'], tell`name: this file belongs to ${doc.name}. Write ${doc.name}.`)
  }
  if (kind === 'App') checkApp(doc, company)
  else if (kind === 'Team') checkTeam(doc, company)
  else if (kind === 'Partner') checkPartner(doc, company, today)
  else if (kind === 'Exception') checkException(doc, company, today)
  else if (kind === 'Image') checkImage(doc, company)
  else if (kind === 'Agent') checkAgent(doc, company, today)
  else if (kind === 'Rule') checkRule(doc, company, today)
  else if (kind === 'Path') checkPath(doc, company)
  else if (kind === 'Cell') checkCell(doc, company)
  else if (kind === 'RunRecord') checkRecord(doc)
  else if (kind === 'stand-in') checkStandIn(doc, company)
  else if (kind !== 'Request') checkList(doc, company, today)
}

/** So begins a note about a trouble that stood there already. */
export const wrongBefore = 'This was wrong before, so it holds nothing up: '
const now = () => new Date().toISOString().slice(0, 10)

/** Everything that was said about the files, in the order of their lines. @param {Company} company @param {'problems' | 'notes'} which @returns {Said[]} */
const said = (company, which) => company.docs.flatMap(doc => [...doc[which]].sort((a, b) => a.line - b.line).map(remark => ({ file: doc.file, ...remark, page: contractOf(doc.kind) })))

/**
 * One mistake, one answer: what only follows from a mistake in another file waits until that one is gone.
 * It leaves nothing through, because the other mistake stands in the same list and refuses. @param {Said[]} list @param {Said[]} [problems]
 */
const causesOnly = (list, problems = list) => list.filter(({ follows }) => !follows || !problems.some(other => other.file === follows && !other.follows))
/** @param {Said[]} list @returns {Remark[]} */
const plain = list => list.map(({ follows, place, ...remark }) => remark)

/** @param {Files} files @param {string} today @param {Iterable<any>} [sees] kinds of file that count as seen, although there is none yet */
function companyOf(files, today, sees) {
  const company = new Company(files, sees)
  for (const doc of company.docs) checkOne(doc, company, today)
  checkBothSides(company)
  return company
}

/** @param {Company} company @returns {Answer} */
function answerOf(company) {
  const problems = said(company, 'problems'), causes = causesOnly(problems)
  return { ok: causes.length === 0, files: company.docs.length, problems: plain(causes), notes: plain(causesOnly(said(company, 'notes'), problems)) }
}

/** All files of the company at once, each against all others. @param {Files} files @param {Options} [options] @returns {Answer} */
export const checkCompany = (files, { today = now() } = {}) => answerOf(companyOf(files, today))

/** One file by itself: what stands in it, and nothing about the others. @param {string} file where it lies, such as app-api-refunds/app.yaml @param {string} text @param {Options} [options] @returns {Answer} */
export function checkFile(file, text, { today = now() } = {}) {
  const company = new Company({ [file]: text })
  for (const doc of company.docs) checkOne(doc, undefined, today)
  if (company.docs.length) return answerOf(company)
  return { ok: false, files: 0, problems: [{ file, line: 1, message: 'We do not know this kind of file. It begins with apiVersion and kind.' }], notes: [] }
}

/**
 * What a change does to the company. It is refused only for a problem that it adds: an old one is a note.
 * @param {Files} before all files as they are on main @param {Files} after the same files with the change @param {Options} [options] @returns {Answer}
 */
export function checkChange(before, after, { today = now() } = {}) {
  after = withoutRetired(before, after)
  // Both are asked with the same eyes. Else the first app of the company would bring to light old troubles of others, and pay for them.
  // And whoever takes away the last partner would hear nothing, because nobody could say any more which partners there are.
  const kinds = new Set([...kindsIn(before), ...kindsIn(after)]), fresh = companyOf(after, today, kinds), old = companyOf(before, today, kinds)
  const problems = said(fresh, 'problems'), known = standing(said(old, 'problems'), problems), follows = problems.filter(problem => !known.has(problem) && isSecondHalf(problem, before, after, fresh)), added = problems.filter(problem => !known.has(problem) && !follows.includes(problem))
  const notes = said(fresh, 'notes'), waiting = standing(said(old, 'notes'), notes)
  added.push(...linesOfApps(old, fresh))
  const refused = [...plain(causesOnly(added)), ...forGood(before, after), ...listsGone(before, after)]
  const told = [
    ...causesOnly(notes.filter(note => !waiting.has(note)), added),
    ...follows.map(problem => ({ ...problem, message: 'The line in org goes first. Write the same team here next.' })),
    ...causesOnly(problems.filter(problem => known.has(problem))).map(problem => ({ ...problem, message: `${wrongBefore}${problem.message}` })),
    ...lost(before, after)
  ]
  return { ok: refused.length === 0, files: fresh.docs.length, problems: refused, notes: plain(told) }
}

/**
 * One repository as somebody wants to have it, against all others as they are on main. Of the same app nothing else may lie beside it:
 * for a minute main still has it under the name of before, or already under the new one.
 * @param {Files} main @param {string} repository @param {Files} files  what lies in it now, each file as repository and path @param {Options} [options] @returns {Answer}
 */
export function checkRepository(main, repository, files, options) {
  const app = appOf(repository), others = Object.entries(main).filter(([file]) => { const [home] = file.split('/'); return home !== repository && !(app && appOf(home) === app) })
  return checkChange(main, { ...Object.fromEntries(others), ...files }, options)
}

/** An app moves to another team in two repositories, so one half is always first. It is the line in org: it needs a yes from outside the team. The other way round stays refused, and so does a line that is gone. @param {Said} problem @param {Files} before @param {Files} after @param {Company} fresh */
const isSecondHalf = ({ file, place }, before, after, fresh) => place === '["owner"]' && fresh.apps.has(String(kindOfPlace(file)?.name)) && before[file] === after[file] && before['org/repositories.yaml'] !== after['org/repositories.yaml']

/**
 * What stood there before, whatever its line is now. The same words count only as often as they stood there, first at their own place:
 * one old password among the settings makes no room for a second one. @param {Said[]} old @param {Said[]} fresh @returns {Set<Said>}
 */
function standing(old, fresh) {
  const left = [...old], found = /** @type {Set<Said>} */ (new Set())
  for (const place of [true, false]) for (const remark of fresh) {
    const i = found.has(remark) ? -1 : left.findIndex(one => one.message === remark.message && isSameFile(one.file, remark.file) && (!place || one.place === remark.place))
    if (i >= 0) { left.splice(i, 1); found.add(remark) }
  }
  return found
}

/** Apps that stood in both, before and after. @param {Files} before @param {Files} after @returns {[string, Known, Known][]} */
function appsInBoth(before, after) {
  const pick = (/** @type {Files} */ files) => new Company(Object.fromEntries(Object.entries(files).filter(([file]) => kindOfPlace(file)?.kind === 'App')))
  const old = pick(before), fresh = pick(after)
  return [...old.all('App')].flatMap(([name, doc]) => {
    const now = fresh.one('App', name)
    return now && !now.broken && !doc.broken ? [/** @type {[string, Known, Known]} */ ([name, doc, now])] : []
  })
}

/** A type is for good: OpenRiti gives a thing its type once. @param {Files} before @param {Files} after @returns {Remark[]} */
function forGood(before, after) {
  return appsInBoth(before, after).flatMap(([, old, fresh]) => ['components', 'resources'].flatMap(part => Object.entries(old.data[part] ?? {}).flatMap(([name, thing]) => {
    const now = under(fresh.data[part], name), was = /** @type {any} */ (thing)?.type
    if (!now || typeof now.type !== 'string' || typeof was !== 'string' || now.type === was) return []
    const message = tell`${name} was a ${was}. A type is for good. Add a new ${part === 'components' ? 'component' : 'resource'}, then take this one out.`
    return [{ file: fresh.file, line: fresh.line([part, name, 'type']), message, page: contractOf('App') }]
  })))
}

/**
 * The lines of the apps in org, before and after. A repository gets another name once: app-<type>- comes in front, and `was` says how it was called.
 * So nobody else ever gets a name that led to an app, and whoever has an old link, an old image or an old yes still finds the right one.
 * A line of before without its type stays right until somebody changes it, so it holds nothing up. @param {Company} old @param {Company} fresh @returns {Said[]}
 */
function linesOfApps(old, fresh) {
  const [list, before] = [fresh, old].map(company => [...company.all('repositories').values()][0]), problems = /** @type {Said[]} */ ([])
  if (!list || list.broken || !before || before.broken) return []      // a list that nobody could read tells us nothing about what is new
  const say = (/** @type {string[]} */ at, /** @type {string} */ message) => problems.push({ file: list.file, line: list.line(at), message, page: contractOf('repositories') })
  for (const [app, { repository, team, was }] of old.apps) {
    const now = fresh.apps.get(app)
    if (!now) say([], tell`The line of ${repository} is gone. A repository is retired, never forgotten: ${repository}: {team: ${team}, ` + (was ? tell`was: ${was}, ` : '') + 'retired: the day}.')
    else if (now.repository !== repository && repository !== app) say([now.repository], tell`${repository} keeps its name for good. Bring its line back.`)
    else if (now.repository !== repository && now.was === undefined) say([now.repository], tell`${now.repository}: say what it was called before. Write {team: ${now.team}, was: ${repository}}.`)
    else if (now.repository === repository && was !== undefined && now.was === undefined) say([repository], tell`${repository}: was: ${was} is gone. It stays for good, so that nobody else ever gets this name. Bring it back.`)
    else if (now.repository === repository && was === undefined && now.was === app) say([repository, 'was'], tell`${repository} never had another name. Leave was out.`)
  }
  for (const [app, { repository, was }] of fresh.apps) {
    if (old.apps.has(app)) continue
    if (repository === app) say([repository], tell`${repository}: the repository of a new app has its type in front. Write app-api-${app}, or another type in place of api: ` + `${componentTypes.slice(1).join(', ')}.`)
    else if (was === app) say([repository, 'was'], tell`${repository} never had another name. Leave was out.`)
  }
  return problems
}

/** The plain lists that everybody reads. Without one of them nobody could say no any more, so none can go. @param {Files} before @param {Files} after @returns {Remark[]} */
const listsGone = (before, after) => Object.keys(before).filter(file => !Object.hasOwn(after, file) && lists.has(kindOfPlace(file)?.kind))
  .map(file => ({ file, line: 1, message: `${file} is gone, and others read it. Bring it back.`, page: contractOf(kindOfPlace(file)?.kind) }))
const lists = new Set(/** @type {(string | undefined)[]} */ (['accounts', 'strong-accounts', 'guests', 'rota', 'repositories', 'build-versions', 'blocked', 'versions']))

/** An app that this change retires in org keeps its last files, in a repository that nobody can write to any more. They count as gone. @param {Files} before @param {Files} after @returns {Files} */
function withoutRetired(before, after) {
  const org = new Company('org/repositories.yaml' in after ? { 'org/repositories.yaml': after['org/repositories.yaml'] } : {})
  return Object.fromEntries(Object.entries(after).filter(([file, text]) => { const place = kindOfPlace(file); return !(place?.kind === 'App' && org.ended(place.name) && before[file] === text) }))
}

/** What would be gone with everything in it. Pave stops there, shows it, and an approver has to agree. @param {Files} before @param {Files} after @returns {Remark[]} */
function lost(before, after) {
  return appsInBoth(before, after).flatMap(([, old, fresh]) => Object.keys(mapOf(old.data.resources)).filter(name => !has(fresh.data.resources, name))
    .map(name => ({ file: fresh.file, line: fresh.line(['resources']), message: tell`${name} goes, with everything in it`, page: contractOf('App') })))
}
