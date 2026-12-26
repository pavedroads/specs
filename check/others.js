// What no schema can say about the other kinds of file.
import { componentTypes, isTakenForTeams, longestName, namesOf, organisation, rolesOfOneTeam, sharedFileOf, title, withoutFront } from '../words.js'
import { hasTeam, taken, teamOf } from './app.js'
import { teamOfLine } from './company.js'
import { minutes, noApp, tell } from './hints.js'
import { has, listOf, mapOf, under } from './maps.js'

/** @typedef {import('./company.js').Company} Company */
/** @typedef {import('./company.js').Known} Known */

const day = 24 * 60 * 60 * 1000
/** @param {string} from @param {string} to  whole days between two days like 2027-03-31 */
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / day)
/** Does this day exist? 2027-02-30 does not. @param {unknown} text */
export const isDay = text => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text)

/** The day at a place, if there is one and it exists. @param {Known} doc @param {string[]} at */
function realDay(doc, ...at) {
  const value = at.reduce((/** @type {any} */ part, step) => part?.[step], doc.data)
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined
  if (isDay(value)) return value
  doc.say(at, tell`${at.at(-1)}: there is no day ${value}.`)
}

/** @param {Known} doc @param {Company} [company] */
export function checkTeam(doc, company) {
  const team = doc.data, members = mapOf(team.members)
  if (typeof team.name === 'string' && isTakenForTeams(team.name)) doc.say(['name'], tell`${team.name} is taken: it is a word of ours, or a group with rights of its own.`)
  /** @type {Map<string, string>} */
  const plays = new Map()
  for (const [person, line] of Object.entries(members)) {
    const at = ['members', person], { role, playedBy } = typeof line === 'string' ? { role: line, playedBy: undefined } : mapOf(line)
    if (/** @type {readonly string[]} */ (rolesOfOneTeam).includes(role) && team.name !== role) doc.say(at, tell`${person}: ${role} stands only in the file of ${title(role)}.`)
    if (typeof line === 'object') realDay(doc, 'members', person, 'away')
    if (!playedBy) continue
    if (!team.invented) doc.say(at, tell`${person} is a real person, so nobody can play them.`)
    if (plays.has(playedBy)) doc.say(at, tell`${playedBy} plays ${plays.get(playedBy)} in this team already.`)
    else plays.set(playedBy, person)
    const accounts = company?.list('accounts')
    if (accounts && !has(accounts, playedBy)) doc.say(at, tell`${playedBy} has no number in company-org/accounts.yaml, so they can't sign in.`)
  }
  if (typeof team.lead === 'string' && Object.keys(members).length && !has(members, team.lead)) doc.note(['lead'], tell`${team.lead} is not in this team any more. Who leads it now?`)
  if (team.buddy !== undefined && team.buddy === team.name) doc.say(['buddy'], "A team can't be its own buddy.")
  if (!company) return
  if (team.buddy !== team.name && typeof team.buddy === 'string' && !hasTeam(company, team.buddy)) doc.note(['buddy'], tell`There is no team ${team.buddy} yet. Platform stands in until there is.`)
  for (const [name, other] of company.all('Team')) {
    if (other === doc || !team.was) continue
    if (name === team.was || other.data?.was === team.was) doc.say(['was'], tell`was: ${team.was} belongs to another team, so its name can't be yours.`)
  }
}

/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export function checkPartner(doc, company, today) {
  const { data } = doc
  for (const [environment, hosts] of Object.entries(mapOf(data.addresses))) for (const host of listOf(hosts)) {
    if (/(^|\.)(localhost|local|internal|svc|cluster|lan|home|arpa)$|(^|\.)pavedroads\.dev$/.test(host)) doc.say(['addresses', environment], tell`addresses: ${host} is no full host name of a partner.`)
  }
  for (const who of Object.keys(mapOf(data.openTo))) {
    const ends = realDay(doc, 'openTo', who, 'ends')
    if (ends && ends < today) doc.note(['openTo', who, 'ends'], tell`The way for ${who} ended on ${ends}. Nothing new opens until somebody asks again.`)
  }
  checkOwner(doc, company)
}

/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export function checkException(doc, company, today) {
  const { rule, app, name, image } = doc.data, ends = realDay(doc, 'ends')
  const never = ['SEC-01', 'SEC-03'].includes(rule), unknown = company?.knows('Rule') && !company.one('Rule', String(rule).toLowerCase())
  if (never) doc.say(['rule'], tell`There is no exception for ${rule}. Nobody leaves out a signature or the second person.`)
  else if (unknown) doc.say(['rule'], tell`There is no rule ${rule}.`)
  if (company?.knows('App') && !company.one('App', app)) doc.say(['app'], noApp(app, company.all('App').keys()))
  if (!never && !unknown && typeof rule === 'string' && typeof app === 'string' && typeof name === 'string' && name !== `${rule.toLowerCase()}-${app}` && !name.startsWith(`${rule.toLowerCase()}-${app}-`)) doc.say(['name'], tell`name: write ${rule.toLowerCase()}-${app}, the rule and the app.`)
  if (rule === 'SEC-10' && !image) doc.say(['image'], 'image is missing. For SEC-10 name the image with its digest.')
  if (rule !== 'SEC-10' && image) doc.say(['image'], tell`image goes with SEC-10 only, and this is for ${rule}.`)
  if (ends && daysBetween(today, ends) > 30) doc.say(['ends'], 'ends: 30 days at most. Ask again when it is over.')
  if (ends && ends < today) doc.note(['ends'], tell`This ended on ${ends}. It opens nothing new.`)
  checkOwner(doc, company)
}

const ourCopies = new RegExp(`^ghcr\\.io/${organisation}/`, 'i')

/** @param {Known} doc @param {Company} [company] */
export function checkImage(doc, company) {
  const { image, signer, issuer, key, sameAs, comparedBy } = doc.data
  const ways = [signer !== undefined || issuer !== undefined, key !== undefined, sameAs !== undefined, comparedBy !== undefined].filter(Boolean).length
  if (ways !== 1 || (signer === undefined) !== (issuer === undefined)) doc.say([], 'Say how we know its maker: signer and issuer, or key, or sameAs for a maker who signs nothing, or comparedBy if there is no second place.')
  const [place, digest] = String(image).split('@')
  if (ourCopies.test(place)) doc.say(['image'], `image: ghcr.io/${organisation} holds our own copies. Name the place where its maker puts it.`)
  if (ourCopies.test(String(sameAs))) doc.say(['sameAs'], `sameAs: ghcr.io/${organisation} holds our own copies, so it is no second place.`)
  if (sameAs !== undefined && /** @param {string} text */ (text => text.replace(/:[^/:]*$/, ''))(place) === String(sameAs).replace(/@.*$/, '').replace(/:[^/:]*$/, '')) doc.say(['sameAs'], 'sameAs: this is the same place, so it shows nothing. Name a second place that the maker fills, or use comparedBy.')
  const read = Object.values(mapOf(comparedBy)).filter(letters => /^[0-9a-f]{12}$/.test(String(letters)))
  if (typeof digest === 'string' && read.some(letters => !digest.startsWith(`sha256:${letters}`))) doc.say(['comparedBy'], 'comparedBy: two people have to read the new digest first.')
  const next = doc.data.next
  if (next !== undefined && company?.knows('Image') && !company.one('Image', next)) doc.say(['next'], tell`There is no image ${next}.`)
  checkOwner(doc, company)
}

/** Work that no agent ever does: a yes, a rule, an access, a partner. */
const neverForAgents = /(^|-)(yes|approve|approval|approvals|rule|rules|access|right|rights|partner|partners|secret|secrets|exception|exceptions)(-|$)/

/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export function checkAgent(doc, company, today) {
  const { data } = doc, may = listOf(data.may)
  for (const kind of Object.keys(mapOf(data.levels))) {
    if (neverForAgents.test(kind)) doc.say(['levels', kind], tell`levels: ${kind} is no work for an agent. A person does it.`)
    if (company?.knows('Team')) for (const team of Object.keys(mapOf(data.levels[kind]))) if (!hasTeam(company, team)) doc.say(['levels', kind, team], tell`There is no team ${team}.`)
  }
  if (may.includes('read-logs') && may.some(word => !['read-logs', 'answer'].includes(word))) doc.say(['may'], 'read-logs stands alone, or with answer. An agent that reads logs answers the person who asked, and does nothing else.')
  const ends = realDay(doc, 'ends')
  if (ends && ends < today) doc.note(['ends'], tell`This card ended on ${ends}. The agent starts nothing.`)
  if (company?.knows('Partner') && typeof data.model?.partner === 'string') {
    const partner = company.one('Partner', data.model.partner)
    if (!partner) doc.say(['model', 'partner'], tell`There is no partner ${data.model.partner}. Security adds it first.`)
    else if (!partner.broken && !has(partner.data.openTo, `agent/${data.name}`)) doc.note(['model', 'partner'], tell`${data.model.partner} is not open to agent/${data.name} yet. Nothing is open until it is.`)
  }
  if (company?.knows('Team')) {
    const team = teamOf(company, data.owner)
    if (team && !team.broken && typeof data.lead === 'string' && !has(team.data.members, data.lead)) doc.say(['lead'], tell`${data.lead} is not in the team ${data.owner}. Name a person of that team, who answers for the agent.`)
  }
  checkOwner(doc, company)
}

/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export function checkRule(doc, company, today) {
  const { data } = doc, from = realDay(doc, 'blocksFrom')
  if (data.before && !data.blocksFrom) doc.say(['before'], 'before goes with blocksFrom: the day on which the new version starts to refuse.')
  if (data.before && Number(mapOf(data.before).version) >= Number(data.version)) doc.say(['before', 'version'], tell`before: its version is lower than ${data.version}.`)
  if (from && from < today && data.before) doc.note(['before'], tell`The new version has refused since ${from}. Take out before and blocksFrom.`)
  for (const [name, limit] of Object.entries(mapOf(data.limits))) for (const value of typeof limit === 'object' ? Object.values(limit) : [limit]) {
    if (/^\d+(\.\d+)?\s*[a-z]/i.test(String(value)) && minutes(value) === undefined) doc.say(['limits', name], tell`${name}: write a number, a space and a unit, such as 14 days.`)
  }
  checkOwner(doc, company)
}

/** @param {Known} doc @param {Company} [company] */
export function checkPath(doc, company) { checkOwner(doc, company) }

/** @param {Known} doc @param {Company} [company] */
export function checkCell(doc, company) {
  const { app, environment, components, resources, version } = doc.data, [folder, file] = doc.home ? doc.name.split('/') : [app, environment]
  if (typeof app === 'string' && folder !== app) doc.say(['app'], withoutFront(folder) === app
    ? tell`app: ${folder} is the repository, and a cell lies in the folder of its app. Move this file to apps/${app}.`
    : tell`app: this file lies in the folder of ${folder}. Write ${folder}.`)
  if (typeof version === 'string' && version.startsWith('pr-') !== (environment === 'preview')) doc.say(['version'], 'version: a preview has the number of its pull request, such as pr-41, and nothing else has.')
  if (environment === 'preview') doc.home && doc.say(['environment'], 'A preview never stands in Git. It goes by itself.')
  else if (typeof environment === 'string' && file !== environment) doc.say(['environment'], tell`environment: this file is called ${file}. Write ${file}.`)
  if (typeof app === 'string' && company?.knows('App') && !company.one('App', app)) doc.say(['app'], tell`There is no app ${app}.`)
  for (const [name, part] of Object.entries(mapOf(components))) for (const used of listOf(mapOf(part).uses)) {
    if (!has(resources, used) && !has(components, used)) doc.say(['components', name, 'uses'], tell`${used} is not in this file.`)
  }
}

/** @param {Known} doc @param {Company} [company] */
function checkOwner(doc, company) {
  const { owner } = doc.data
  if (typeof owner === 'string' && company?.knows('Team') && !hasTeam(company, owner)) doc.say(['owner'], tell`There is no team ${owner}.`)
}

/** Two accounts of one person count as one: company-org/accounts.yaml says whose they are. @param {Company | undefined} company @param {string} account @returns {string} */
const personBehind = (company, account) => mapOf(under(company?.list('accounts'), account)).person ?? account

/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export function checkList(doc, company, today) {
  const list = mapOf(doc.data)
  if (doc.kind === 'accounts') {
    /** @type {Map<string, string>} */
    const seen = new Map()
    for (const [name, line] of Object.entries(list)) {
      const number = String(typeof line === 'object' ? mapOf(line).number : line), person = mapOf(line).person
      if (seen.has(number)) doc.say([name], tell`${name}: the number ${number} stands beside ${seen.get(number)} already.`)
      else seen.set(number, name)
      if (person === name) doc.say([name], tell`${name}: person names another account of the same person. Leave it out here.`)
      else if (person !== undefined && !has(list, person)) doc.say([name], tell`${name}: there is no line for ${person}.`)
      else if (person !== undefined && mapOf(under(list, person)).person !== undefined) doc.say([name], tell`${name}: ${person} is a second account too. Name the first one.`)
    }
  }
  if (doc.kind === 'strong-accounts') {
    const accounts = company?.list('accounts')
    for (const [door, sides] of Object.entries(list)) {
      const { platform, security } = mapOf(sides)
      for (const [side, name] of Object.entries(mapOf(sides))) if (accounts && name !== 'no second person' && !has(accounts, name)) doc.say([door, side], tell`${name} has no number in company-org/accounts.yaml.`)
      if (platform === 'no second person' && security === 'no second person') doc.say([door], tell`${door}: somebody has to hold it.`)
      if (platform !== 'no second person' && personBehind(company, platform) === personBehind(company, security)) doc.say([door], tell`${door}: one person can't stand on both sides. Write: no second person.`)
    }
  }
  if (doc.kind === 'guests') for (const name of Object.keys(list)) {
    const until = realDay(doc, name, 'until')
    if (until && daysBetween(today, until) > 30) doc.say([name, 'until'], 'until: 30 days at most. Ask again when it is over.')
    if (until && until < today) doc.note([name, 'until'], tell`${name} was a guest until ${until}. Take the line out.`)
  }
  if (doc.kind === 'rota') for (const [week, who] of Object.entries(list)) {
    if (!isDay(week)) doc.say([week], tell`${week} is no day.`)
    else if (new Date(week).getUTCDay() !== 1) doc.say([week], tell`${week} is no Monday. Each line begins a week.`)
    const { first, second } = mapOf(who)
    if (first && personBehind(company, first) === personBehind(company, second)) doc.say([week], tell`${first} can't be the second call too.`)
    if (company?.knows('Team')) for (const [turn, name] of Object.entries(mapOf(who))) {
      const known = [...company.all('Team').values()].some(team => team.broken || has(team.data.members, name) || Object.values(mapOf(team.data.members)).some(line => mapOf(line).playedBy === name))
      if (!known) doc.say([week, turn], tell`${name} is in no team, so nobody can call them.`)
    }
  }
  const apps = /** @type {Map<string, string>} */ (new Map())
  if (doc.kind === 'repositories') for (const [repository, line] of Object.entries(list)) {
    const team = teamOfLine(line)
    if (typeof team === 'string' && company?.knows('Team') && !hasTeam(company, team)) doc.say([repository], tell`There is no team ${team}.`)
    if (mapOf(line).visibility === 'private' && repository !== 'security-scanning-results') doc.say([repository, 'visibility'], tell`${repository}: everything is public here. Only security-scanning-results is private.`)
    realDay(doc, repository, 'retired')
    if (repository.startsWith('team-') && repository !== `team-${team}`) doc.say([repository], tell`${repository} belongs to the team ${repository.slice(5)}.`)
    checkHome(doc, repository, mapOf(line).was, apps)
  }
  if (doc.kind === 'blocked') checkBlocked(doc)
}

/**
 * The two names in a line of company-org/repositories.yaml: that of the repository, and `was`, the one that GitHub still has. Both have to lead to the same app, or somebody
 * could take the images and the history of another one. @param {Known} doc @param {string} repository @param {any} was @param {Map<string, string>} apps  the apps above, each with its repository
 */
function checkHome(doc, repository, was, apps) {
  if (sharedFileOf(repository) !== 'app.yml') {
    const front = /^(company|platform|security)-/.exec(repository)?.[0]
    // Its own word from the time when nothing stood in front, or another word behind the same front that nothing of ours has now.
    const isOlder = front && typeof was === 'string' && (front + was === repository || (was.startsWith(front) && was !== repository && sharedFileOf(was) === 'app.yml'))
    if (was !== undefined && !isOlder) doc.say([repository, 'was'], tell`${repository}: was says how this very repository was called before, and nothing else. No other one of ours can have that name now. Leave was out.`)
    return
  }
  const app = withoutFront(repository), why = taken(app), above = apps.get(app), [name, ...before] = namesOf(repository)
  if (/^(product|app)-/.test(app)) doc.say([repository], tell`${repository}: write product-<type>-<app>, such as product-api-payments. ` + `The types are ${componentTypes.join(', ')}.`)
  else if (why) doc.say([repository], why)
  else if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(app) || app.length > longestName) doc.say([repository], tell`${app}: use lower case, digits and hyphens, at most ${longestName}.`)
  else if (above) doc.say([repository], tell`${repository}: there is an app ${app} already, in ${above}. A name is given once, whatever the type.`)
  else if (repository === app) doc.say([repository], tell`${repository}: the repository of an app has product- and its type in front. Write product-api-${app}, or another type in place of api: ` + `${componentTypes.slice(1).join(', ')}.`)
  else if (repository !== name) doc.say([repository], tell`${repository}: the repository of an app begins with product-. Write ${name}.`)
  else if (was !== undefined && !before.includes(was)) doc.say([repository, 'was'], tell`${repository}: was can only say ${before[0]}, the name before of the same app. Nobody gets the place of another one.`)
  if (!above) apps.set(app, repository)
}

/** One digest and one run record on a line, and no reason, because strangers can read it. @param {Known} doc */
function checkBlocked(doc) {
  const seen = new Set()
  for (const [i, line] of doc.text.split('\n').entries()) {
    if (!/^\s*-/.test(line)) continue
    const [, digest] = /^- (sha256:[0-9a-f]{64}) # ((?:R|P|E|INC)-[1-9]\d*)\s*$/.exec(line) ?? []
    if (!digest) doc.sayOnLine(i + 1, 'Write one digest and one run record on a line, and no reason: - sha256:<64 characters> # R-1093')
    else if (seen.has(digest)) doc.sayOnLine(i + 1, 'This image is blocked already, by a line above.')
    seen.add(digest)
  }
}
