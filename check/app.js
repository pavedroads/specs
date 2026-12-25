// What no schema can say about an app: it needs other lines, other files, or some arithmetic.
import { componentTypes, longestName, plain, takenEndings, takenWords, tools } from '../words.js'
import { didYouMean, minutes } from './hints.js'

/** @typedef {import('./company.js').Company} Company */
/** @typedef {import('./company.js').Known} Known */
/** @typedef {import('./read.js').Place} Place */

const looksSecret = /(PASSWORD|SECRET|TOKEN|_PWD|_KEY)$|^(PASSWORD|SECRET|TOKEN)/
const setByPave = /_URL$|^OTEL_|^PORT$/
// Each of these loads or runs something else.
const startsMore = /^LD_|^NODE_(?!ENV$)|^(JAVA_TOOL|JDK_JAVA|_JAVA)_OPTIONS$/
const goodName = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

/** @param {any} value @returns {value is Record<string, any>} */
const isMap = value => typeof value === 'object' && value !== null && !Array.isArray(value)
/** @param {any} value @returns {Record<string, any>} */
export const mapOf = value => (isMap(value) ? value : {})
/** Did somebody write this key? Never ask with `in`: every map has a `constructor`, although nobody wrote one. @param {any} map @param {string} key */
export const has = (map, key) => isMap(map) && Object.hasOwn(map, key)
/** What somebody wrote under a key. @param {any} map @param {string} key */
export const under = (map, key) => (has(map, key) ? map[key] : undefined)
/** @param {any} value @returns {string[]} */
export const listOf = value => (Array.isArray(value) ? value.filter(item => typeof item === 'string') : [])
/** Names without words from other tools, for a guess by spelling. @param {Iterable<string>} names */
const justNames = names => Object.fromEntries([...names].map(name => [name, []]))

/** An app's own file. Without the company we check only what stands in it. @param {Known} doc @param {Company} [company] */
export function checkApp(doc, company) {
  const app = doc.data
  checkNames(doc)
  if (company) checkOwner(doc, company)
  const components = mapOf(app.components), resources = mapOf(app.resources)
  /** @type {Map<string, string>} */
  const callers = new Map()
  for (const [name, part] of Object.entries(components)) {
    if (!isMap(part) || !/** @type {readonly string[]} */ (componentTypes).includes(part.type)) continue
    checkComponent(doc, name, part, callers, company)
    checkDifferences(doc, ['components', name], part)
  }
  for (const [name, thing] of Object.entries(resources)) {
    if (!isMap(thing)) continue
    if (!Object.values(components).some(part => listOf(mapOf(part).uses).includes(name))) doc.say(['resources', name], `Nothing uses ${name}.`)
  }
}

/** @param {Known} doc */
function checkNames(doc) {
  const { name } = doc.data
  const taken = [...takenWords, ...tools, ...plain]
  if (typeof name === 'string') {
    if (taken.includes(name)) doc.say(['name'], `${name} is taken: it is a word or a repository of ours.`)
    else if (name.startsWith('team-')) doc.say(['name'], `${name} is taken: every team has a repository with such a name.`)
  }
  const seen = new Set()
  for (const part of ['components', 'resources']) for (const own of Object.keys(mapOf(doc.data[part]))) {
    const at = [part, own]
    if (!goodName.test(own) || own.length > longestName) doc.say(at, `${own}: use lower case, digits and hyphens, at most ${longestName}.`)
    else if (takenWords.includes(own)) doc.say(at, `${own} is taken: it is a word or a repository of ours.`)
    else if (takenEndings.some(end => own.endsWith(end))) doc.say(at, `${own}: take a name that does not end in ${takenEndings.join(', ')}. The platform uses these endings.`)
    else if (part === 'components' && typeof name === 'string' && name.length <= longestName && name.length + own.length > 37) doc.say(at, `${name} and ${own} are too long together: at most 37 letters.`)
    if (seen.has(own)) doc.say(at, `${own} is used twice in this app.`)
    seen.add(own)
  }
}

/** @param {Known} doc @param {Company} company */
function checkOwner(doc, company) {
  const { name, owner } = doc.data
  if (typeof owner !== 'string' || !company.knows('Team')) return
  const lines = company.list('repositories'), line = under(lines, name), home = teamOfLine(line)
  if (!hasTeam(company, owner)) doc.say(['owner'], `There is no team ${owner}.`)
  else if (!lines || doc.file.startsWith('golden-paths/')) return // a practice app has no line there
  else if (line === undefined) doc.say(['owner'], `org does not know ${name}. Use pave app create.`)
  else if (company.ended(name)) doc.say(['name'], `${name} was retired on ${company.ended(name)}, and its name is never given again. Pick another.`)
  else if (home && !sameTeam(company, home, owner)) doc.say(['owner'], `org says ${name} belongs to ${home}. Use pave app move.`, { follows: 'org/repositories.yaml' })
}

/** The team in a line of org/repositories.yaml: `checkout`, or `{team: checkout, retired: 2027-03-01}`. @param {any} line @returns {string | undefined} */
export const teamOfLine = line => (typeof line === 'string' ? line : mapOf(line).team)

/** A team by its name, or by the name it had before. @param {Company} company @param {string} name */
export const teamOf = (company, name) => company.one('Team', name) ?? [...company.all('Team').values()].find(team => team.data?.was === name)
/** @param {Company} company @param {string} name */
export const hasTeam = (company, name) => Boolean(teamOf(company, name))
/** @param {Company} company @param {string} a @param {string} b */
const sameTeam = (company, a, b) => a === b || teamOf(company, a) === teamOf(company, b)

/** @param {Known} doc @param {string} name @param {Record<string, any>} part @param {Map<string, string>} callers @param {Company} [company] */
function checkComponent(doc, name, part, callers, company) {
  /** @type {Place} */
  const at = ['components', name]
  const app = doc.data, resources = mapOf(app.resources)
  if (part.type === 'job') checkSchedule(doc, name, part)
  if (isMap(part.openTo)) checkDoors(doc, name, part.openTo, callers, company)
  if (Array.isArray(part.openTo) && company?.knows('Team')) for (const who of listOf(part.openTo)) {
    if (who.startsWith('team/') && !hasTeam(company, who.slice(5))) doc.say([...at, 'openTo'], `There is no team ${who.slice(5)}.`)
  }

  for (const used of listOf(part.uses)) {
    if (has(resources, used) || (has(app.components, used) && used !== name)) continue
    const place = [...at, 'uses'], other = used.split('/')[0], home = company?.one('App', other)
    if (used === name) doc.say(place, `${name} does not use itself.`)
    else if (home && other !== app.name) doc.say(place, `${used} belongs to ${other}, and only ${other} can use it. Call ${other}, or ask ${home.data?.owner ?? 'its team'} for a worker that calls ${app.name}.`)
    else doc.say(place, `${used} is not in this app.${didYouMean(used, justNames(Object.keys(resources)))}`)
  }
  if (part.type === 'worker') {
    const topics = listOf(part.uses).filter(used => mapOf(under(resources, used)).type === 'topic')
    if (!topics.length) doc.say(at, `${name} uses no topic, so nothing starts it. Add its topic to uses. If the clock or a person starts it, it is a job.`)
    else if (topics.length > 1) doc.say([...at, 'uses'], `${name} uses ${topics.length} topics. A worker takes its work from one. Make a worker for each.`)
  }
  for (const [setting, value] of Object.entries(mapOf(part.settings))) checkSetting(doc, [...at, 'settings', setting], setting, value)
}

/** @param {Known} doc @param {Place} at @param {string} setting @param {unknown} value */
function checkSetting(doc, at, setting, value) {
  if (looksSecret.test(setting.toUpperCase())) doc.say(at, `${setting} looks like a secret. Write only its name, under secrets, and give the value to pave secret set.`)
  else if (startsMore.test(setting)) doc.say(at, `${setting} changes how the program starts. Leave it out.`)
  else if (setting === 'CALLER_KEYS') doc.say(at, 'CALLER_KEYS comes from Pave, for every component that others may call. Leave it out.')
  else if (setByPave.test(setting) || String(value).includes('://')) doc.say(at, `${setting}: addresses come from Pave. Name the app or the partner under calls.`)
}

/** Only three things may differ, and the schema says which. Here: a setting has to exist for all. @param {Known} doc @param {Place} at @param {Record<string, any>} part */
function checkDifferences(doc, at, part) {
  for (const [environment, differs] of Object.entries(mapOf(part.environments))) {
    for (const [setting, value] of Object.entries(mapOf(mapOf(differs).settings))) {
      const place = [...at, 'environments', environment, 'settings', setting]
      checkSetting(doc, place, setting, value)
      if (!has(part.settings, setting)) doc.say([...at, 'environments', environment], `${setting} exists only in ${environment}. Say it once for all first.`)
    }
  }
}

/** Who may come in at an api. @param {Known} doc @param {string} name @param {Record<string, any>} openTo @param {Map<string, string>} callers @param {Company} [company] */
function checkDoors(doc, name, openTo, callers, company) {
  const at = ['components', name, 'openTo'], app = doc.data.name
  if (has(openTo, 'agents') && Object.keys(openTo).length > 1) doc.say([...at, 'agents'], 'Agents get a component of their own, because it speaks another language to them.')
  for (const who of Object.keys(openTo)) {
    const place = [...at, who]
    if (who.startsWith('team/')) {
      if (company?.knows('Team') && !hasTeam(company, who.slice(5))) doc.say(place, `There is no team ${who.slice(5)}.`)
    } else if (who.startsWith('partner/')) {
      if (!company?.knows('Partner')) continue
      const partner = company.one('Partner', who.slice(8)), ask = `Ask with pave partner request ${who.slice(8)}.`
      if (!partner) doc.say(place, `There is no partner ${who.slice(8)}. ${ask}`)
      else if (!partner.broken && !listOf(partner.data.calls).includes(app)) doc.say(place, `${who.slice(8)} may not call ${app}. ${ask}`)
    } else if (!['public', 'staff', 'agents'].includes(who)) {
      if (callers.has(who)) doc.say(place, `${who} already has a way in, at ${callers.get(who)}.`)
      callers.set(who, name)
      if (who === app) doc.say(place, 'An app does not call itself. Use uses.')
      else if (company?.ended(who)) doc.note(place, over(who))
      else if (company?.knows('App') && !company.one('App', who)) doc.say(place, `There is no app ${who}.${didYouMean(who, justNames(company.all('App').keys()))}`)
    }
  }
}

/** @param {Known} doc @param {string} name @param {Record<string, any>} part */
function checkSchedule(doc, name, part) {
  const { schedule } = part, at = ['components', name, 'schedule']
  if (typeof schedule !== 'string' || schedule === 'by hand') return
  const { wrong, gap } = clock(schedule)
  if (wrong) return doc.say(at, wrong)
  const within = String(mapOf(part.objectives).within ?? '1 hour')
  if ((minutes(within) ?? 0) > gap) doc.say(at, `${name} may take ${within}, and starts every ${gap} minutes. A run never starts while one is going. Is this a worker?`)
}

/** What is wrong with the five fields of cron, and how many minutes lie between two starts, at least. @param {string} schedule @returns {{ wrong?: string, gap: number }} */
export function clock(schedule) {
  const fields = schedule.trim().split(/\s+/), limits = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]]
  if (fields.length !== 5) return { wrong: 'schedule takes the five fields of cron, in quotes, or: by hand.', gap: 0 }
  for (const [i, field] of fields.entries()) {
    const [low, high] = limits[i], form = /^(\*|\d+(-\d+)?)(\/[1-9]\d*)?(,(\*|\d+(-\d+)?)(\/[1-9]\d*)?)*$/
    const numbers = (field.replace(/\/\d+/g, '').match(/\d+/g) ?? []).map(Number)
    if (!form.test(field) || numbers.some(n => n < low || n > high)) return { wrong: `schedule: ${field} is no such time.`, gap: 0 }
  }
  const starts = startsOf(fields[0], 0, 59), hours = startsOf(fields[1], 0, 23)
  const all = hours.flatMap(hour => starts.map(minute => hour * 60 + minute)).sort((a, b) => a - b)
  const gaps = all.map((time, i) => (i ? time - all[i - 1] : all.length > 1 ? time + 1440 - all[all.length - 1] : 1440))
  const gap = Math.min(...gaps)
  return gap < 5 ? { wrong: 'A job may start every 5 minutes at most. Is this a worker?', gap } : { gap }
}

/** Every number that one field of cron means. @param {string} field @param {number} low @param {number} high */
function startsOf(field, low, high) {
  const out = new Set()
  for (const piece of field.split(',')) {
    const [range, step] = piece.split('/'), [from, to] = range === '*' ? [low, high] : range.split('-').map(Number)
    for (let n = from; n <= (to ?? (step ? high : from)); n += Number(step ?? 1)) out.add(n)
  }
  return /** @type {number[]} */ ([...out])
}

/** An open door for somebody who never comes again lets nobody in, so it holds nothing up. @param {string} app */
const over = app => `${app} was retired. Take this line out.`

/** Does this app let somebody in? @param {Known} doc @param {string} who */
export const opensTo = (doc, who) => Object.values(mapOf(doc.data?.components)).some(part => has(mapOf(part).openTo, who))
/** Does this app call it? @param {Known} doc @param {string} whom */
export const callsIt = (doc, whom) => Object.values(mapOf(doc.data?.components)).some(part => listOf(mapOf(part).calls).includes(whom))

/** A way opens when both sides agree. The called side opens first: an open door that nobody uses yet is a note, a call to a closed door is refused. @param {Company} company */
export function checkBothSides(company) {
  const apps = company.all('App'), partners = company.all('Partner')
  for (const [app, doc] of apps) for (const [name, part] of Object.entries(mapOf(doc.data?.components))) {
    for (const called of listOf(mapOf(part).calls)) {
      const at = ['components', name, 'calls']
      if (called.startsWith('partner/')) checkPartnerCall(doc, at, called.slice(8), app, company)
      else if (called === app) doc.say(at, 'An app does not call itself. Use uses.')
      else checkCall(doc, at, called, app, company)
    }
    for (const who of Object.keys(mapOf(mapOf(part).openTo))) {
      const caller = apps.get(who)
      if (caller && who !== app && !caller.broken && !callsIt(caller, app)) doc.note(['components', name, 'openTo', who], `${who} does not call ${app} yet. Nothing is open until it does.`, { follows: caller.file })
    }
  }
  for (const [partner, doc] of partners) {
    if (doc.broken || !company.knows('App')) continue
    for (const who of Object.keys(mapOf(doc.data.openTo))) {
      if (who.startsWith('agent/')) { checkAgentWay(doc, who.slice(6), partner, company); continue }
      const app = apps.get(who)
      if (!app && company.ended(who)) doc.note(['openTo', who], over(who))
      else if (!app) doc.say(['openTo', who], `There is no app ${who}.`)
      else if (!app.broken && !callsIt(app, `partner/${partner}`)) doc.note(['openTo', who], `${who} does not call ${partner} yet. Nothing is open until it does.`, { follows: app.file })
    }
    for (const who of listOf(doc.data.calls)) {
      const app = apps.get(who)
      if (!app && company.ended(who)) doc.note(['calls'], over(who))
      else if (!app) doc.say(['calls'], `There is no app ${who}.`)
      else if (!app.broken && !opensTo(app, `partner/${partner}`)) doc.note(['calls'], `${who} is not open to ${partner} yet. Nothing is open until it is.`, { follows: app.file })
    }
  }
  checkClashes(apps)
}

/** @param {Known} doc @param {Place} at @param {string} called @param {string} app @param {Company} company */
function checkCall(doc, at, called, app, company) {
  const other = company.one('App', called)
  if (!other) {
    const own = has(doc.data.components, called) || has(doc.data.resources, called)
    doc.say(at, own ? `${called} is in this app: put it in uses.` : `There is no app ${called}.${didYouMean(called, justNames(company.all('App').keys()))}`)
  } else if (!other.broken && !opensTo(other, app)) {
    doc.say(at, `${called} is not open to ${app}. Ask ${other.data.owner} to add '${app}: [...]' under openTo in ${called}/app.yaml.`, { follows: other.file })
  }
}

/** @param {Known} doc @param {Place} at @param {string} name @param {string} app @param {Company} company */
function checkPartnerCall(doc, at, name, app, company) {
  if (!company.knows('Partner')) return
  const partner = company.one('Partner', name)
  if (!partner || (!partner.broken && !has(partner.data.openTo, app))) doc.say(at, `${name} is not open to ${app}. Ask with pave partner request ${name}.`)
}

/** @param {Known} doc @param {string} agent @param {string} partner @param {Company} company */
function checkAgentWay(doc, agent, partner, company) {
  if (!company.knows('Agent')) return
  const card = company.one('Agent', agent)
  if (!card) doc.say(['openTo', `agent/${agent}`], `There is no agent ${agent}.`)
  else if (!card.broken && mapOf(card.data.model).partner !== partner) doc.note(['openTo', `agent/${agent}`], `The model of ${agent} does not come from ${partner}. Nothing is open until its card says so.`)
}

/** Two apps can't have a thing with one name in OpenRiti: refunds and api-db, or refunds-api and db. @param {Map<string, Known>} apps */
function checkClashes(apps) {
  /** @type {Map<string, string>} */
  const made = new Map()
  for (const [app, doc] of apps) for (const part of ['components', 'resources']) for (const name of Object.keys(mapOf(doc.data?.[part]))) {
    const full = `${app}-${name}`, first = made.get(full) ?? app
    made.set(full, first)
    if (first !== app) doc.say([part, name], `${full} would have the same name as something in ${first}. Pick another.`)
  }
}

/** Answers of a called app or partner, for a laptop and for tests. @param {Known} doc @param {Company} [company] */
export function checkStandIn(doc, company) {
  const [app, played] = doc.name.split('/'), home = company?.one('App', app)
  if (!home || home.broken || callsIt(home, played) || callsIt(home, `partner/${played}`)) return
  doc.note([], `${app} does not call ${played}, so nothing asks this file.`, { follows: home.file })
}
