#!/usr/bin/env node
// Plays Pave, from the examples in api/pave-v1.yaml and nothing else. The command, the portal, the approval machine and the
// letterbox are tried against it, without a cluster and without a database.
//   ./node_modules/.bin/pavedroads-stand-in 7091
//   curl -H 'Authorization: Bearer leila-haddad' http://127.0.0.1:7091/v1/apps/refunds
// The pass is a name (leila-haddad, upkeep, pave-approval, letterbox-staging, r-1042 for the program of that task, agents-place), or a JWT that nobody checks here.
// `Prefer: code=422` or `Prefer: example=still-called` asks for one answer. Examples for the same call follow each other.
import { createServer } from 'node:http'
import { realpathSync } from 'node:fs'
import { calls, callFor, examplesOf, wrongWithAsk } from '../api/description.js'
import { nextEntry, sorted } from '../check/record.js'
import { address, appRepository, handbook, pageOf, site, title } from '../words.js'

/** @typedef {import('../api/description.js').Call} Call */
/** @typedef {{ method: string, path: string, headers?: Record<string, string | string[] | undefined>, body?: any }} Asked */
/** @typedef {{ status: number, body: any, headers?: Record<string, string> }} Answer */
/** @typedef {{ name: string, kind: 'person' | 'agent' | 'pave-approval' | 'letterbox' | 'task' | 'agents-place' | 'model-door' | 'look-door', signedInAt?: number, me?: any }} Caller */

/** A map with nothing in it but what we put there: an ordinary one knows a `constructor` too. @param {[string, any][]} pairs @returns {Record<string, any>} */
const named = pairs => Object.assign(Object.create(null), Object.fromEntries(pairs))
/** Only the words. Whatever else somebody sends in place of a name is refused by the form. @param {Record<string, any>} values @returns {Record<string, string>} */
const wordsIn = values => Object.fromEntries(Object.entries(values).filter(([, value]) => typeof value === 'string'))
const operation = (/** @type {string} */ id) => /** @type {Call} */ (calls.find(call => call.operation.operationId === id)).operation
const [first] = examplesOf(operation('apps')), people = named(examplesOf(operation('me')).filter(one => one.status === 200).map(one => [one.name, one.value]))
const agents = examplesOf(operation('agents'))[0].value.agents
/** The repository of each app, from the link to its code. */
const homes = named(examplesOf(operation('app')).filter(one => one.status === 200).map(({ value }) => [value.name, value.links.code.split('/').at(-1)]))
/** @param {string} team  the people who can agree there */
const approvers = team => Object.values(people).filter(me => me.teams.some((/** @type {any} */ one) => one.team === team && ['approver', 'platform', 'security'].includes(one.role))).map(me => me.name.split(' ')[0])

export class StandIn {
  /** @param {{ now?: () => number, until?: string }} [options] until: the last day of this version, once there is a newer one */
  constructor({ now = Date.now, until } = {}) {
    this.now = now
    this.until = until
    /** Every call that came in, for a test that wants to see what was asked. @type {(Asked & { who?: string })[]} */
    this.asked = []
    /** One answer for a call until somebody takes it away: { release: 'a-serious-flaw' }. @type {Record<string, string>} */
    this.prefer = {}
    /** @type {Record<string, string>} */
    this.apps = named(first.value.apps.map((/** @type {any} */ app) => [app.name, app.team]))
    /** The repository of each app. A new one gets its name from its type. @type {Record<string, string>} */
    this.homes = named(Object.entries(homes))
    /** @type {Map<string, { text: string, answer: Answer }>} */
    this.keys = new Map()
    /** @type {Map<string, number>} */
    this.firstSeen = new Map()
    /** @type {Map<string, number>} */
    this.turns = new Map()
    /** Records of this run that no example tells. @type {Map<string, any>} */
    this.records = new Map()
  }

  /** @param {Asked} asked @returns {Answer} */
  answer(asked) {
    const { status, body } = this.#answer(asked)
    // The examples tell a story of 2027. A page is named where people can open it today.
    const page = typeof body?.page === 'string' ? { page: body.page.replace(site, handbook) } : undefined
    return { status, body: page ? { ...body, ...page } : body, headers: { ...json, ...(this.until ? { sunset: new Date(`${this.until}T23:59:59Z`).toUTCString() } : {}) } }
  }

  /** @param {Asked} asked @returns {Answer} */
  #answer(asked) {
    // `//` at the beginning would be the name of another computer.
    const url = URL.parse(asked.path.replace(/^\/+/, '/'), 'http://pave')
    if (!url) return no(400, 'We can\'t read this address.', 'not-a-word')
    const found = callFor(asked.method, url.pathname), caller = this.#caller(asked.headers?.authorization)
    this.asked.push({ ...asked, who: caller?.name })
    if (!found) return no(404, `Pave has no call ${asked.method} ${url.pathname}.`, 'not-found')
    const { call, words } = found, { operation: about } = call, query = Object.fromEntries(url.searchParams), plan = query.plan === 'yes'
    const values = { ...query, ...(typeof asked.body === 'object' ? asked.body : {}), ...words }, examples = examplesOf(about)
    if (about['x-who'].includes('everybody')) return { status: 200, body: examples[0].value }
    if (!caller) return this.#example(examples, 'sign-in', values)

    const wanted = this.prefer[about.operationId] ?? /example=([\w-]+)/.exec(String(asked.headers?.prefer ?? ''))?.[1], code = /code=(\d+)/.exec(String(asked.headers?.prefer ?? ''))?.[1]
    if (wanted || code) {
      const one = examples.find(example => (wanted ? example.name === wanted : example.status === Number(code)))
      return one ? { status: one.status, body: this.#named(one, values) } : no(400, `This call has no example ${wanted ?? code}. There is ${examples.map(example => example.name).join(', ')}.`, 'not-a-word')
    }
    if (caller.kind === 'person' && !caller.me) return no(403, `Pave knows nobody called ${caller.name}. A line in company-org/teams opens the doors.`, 'not-your-role')
    const missing = this.#missing(wordsIn(values))
    if (missing) return no(404, `There is nothing called ${missing} here.`, 'not-found')
    // A no for this person alone counts when their role is not enough. One for this person and this record counts always.
    const may = this.#may(call, caller, wordsIn(values)), enough = may ? 2 : 1
    const own = examples.find(example => example.status === 403 && fits(example.when, { ...values, who: caller.kind === 'agent' ? 'agent' : caller.name }) >= enough)
    if (own) return { status: 403, body: this.#named(own, values) }
    if (!may) {
      const refusal = /** @type {import('../api/description.js').Example} */ (examples.find(example => example.status === 403 && example.when === undefined))
      return { status: 403, body: this.#named(refusal, values) }
    }

    const wrong = wrongWithAsk(call, asked.body, { plan })[0]
    if (wrong) return no(400, wrong, wrong.startsWith('This looks like') ? 'something-private' : 'not-a-word')
    if (call.method === 'GET' || plan || caller.kind !== 'person') return this.#pick(call, examples, values, caller, plan)
    return this.#once(call, examples, values, caller, asked)
  }

  /** One key, one ask: the same ask gets the same answer, however often it comes. @param {Call} call @param {import('../api/description.js').Example[]} examples @param {Record<string, any>} values @param {Caller} caller @param {Asked} asked @returns {Answer} */
  #once(call, examples, values, caller, asked) {
    const key = String(asked.headers?.['idempotency-key'] ?? '')
    if (!/^[\w.:-]{8,100}$/.test(key)) return no(400, 'Each ask needs a key of its own, in the header Idempotency-Key.', 'not-a-word')
    const own = `${caller.name} ${key}`, text = `${asked.method} ${asked.path} ${sorted(asked.body ?? null)}`, before = this.keys.get(own)
    if (before) return before.text === text ? before.answer : this.#example(examples, 'a-key-for-two-asks', values)
    const seen = this.firstSeen.get(own)
    if (seen === undefined) this.firstSeen.set(own, this.now())
    // The second factor has to come after the ask. A pass that says no time counts when the same ask comes again.
    if (call.operation['x-again'] && (values.environment ?? 'production') === 'production') {
      const fresh = seen !== undefined && (caller.signedInAt === undefined || (caller.signedInAt + 1) * 1000 > seen)
      if (!fresh) return this.#example(examples, 'again', values)
    }
    const answer = this.#pick(call, examples, values, caller, false)
    if (answer.status < 400) this.keys.set(own, { text, answer })
    if (answer.status === 202) this.#remember(call, values, caller, answer.body)
    return answer
  }

  /** The example that fits best. Several that fit the same call follow each other. @param {Call} call @param {import('../api/description.js').Example[]} examples @param {Record<string, any>} values @param {Caller} caller @param {boolean} plan @returns {Answer} */
  #pick(call, examples, values, caller, plan) {
    const all = { ...values, who: caller.name }
    const scored = examples.filter(example => (example.status >= 400 ? example.when !== undefined : call.method === 'GET' || example.would === plan)).map(example => ({ example, score: fits(example.when, all) }))
    const best = Math.max(-1, ...scored.map(one => one.score)), list = scored.filter(one => one.score === best).map(one => one.example)
    const told = call.operation.operationId === 'record' ? this.records.get(values.record) : undefined
    if (told && best < 1) return { status: 200, body: this.#tell(told) }
    if (best < 0) return this.#example(examples, 'not-there', values)
    const turn = `${call.method} ${call.path} ${sorted(values)}`, n = this.turns.get(turn) ?? 0
    this.turns.set(turn, n + 1)
    const one = list[Math.min(n, list.length - 1)]
    return { status: one.status, body: this.#named(one, values) }
  }

  /** @param {import('../api/description.js').Example[]} examples @param {string | string[]} name @param {Record<string, any>} values @returns {Answer} */
  #example(examples, name, values) {
    const one = examples.find(example => [name].flat().includes(example.name))
    return one ? { status: one.status, body: this.#named(one, values) } : no(404, `There is nothing called ${values.record ?? values.app ?? 'this'} here.`, 'not-found')
  }

  /** The examples speak of refunds in Checkout. For another app its own names take their place. @param {import('../api/description.js').Example} example @param {Record<string, any>} all */
  #named(example, all) {
    const values = wordsIn(all)
    const app = values.app ?? (this.apps[values.name] === undefined && values.type ? values.name : undefined), told = example.name in this.apps ? example.name : 'refunds'
    if (!app || app === told || (typeof example.when === 'object' && 'app' in example.when)) return example.value
    const team = this.apps[app] ?? values.team, before = this.apps[told]
    if (!team) return example.value
    const home = this.homes[app] ?? appRepository(values.type ?? 'api', app)
    const swap = /** @type {[string, string][]} */ ([[this.homes[told], home], [told, app], [`team-${before}`, `team-${team}`], [before, team], [title(before), title(team)], [approvers(before).join(' or '), approvers(team).join(' or ')], [approvers(before).join('","'), approvers(team).join('","')]])
    return JSON.parse(swap.reduce((text, [old, fresh]) => text.replace(new RegExp(`(?<![\\w-])${old}(?![\\w-])`, 'g'), fresh), JSON.stringify(example.value)))
  }

  /** @param {string | string[] | undefined} header @returns {Caller | undefined} */
  #caller(header) {
    const pass = /^Bearer (\S+)$/i.exec(String(header ?? ''))?.[1], parts = pass?.split('.') ?? []
    if (!pass) return undefined
    /** @type {any} */
    let claims = {}
    if (parts.length === 3) try { claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) } catch { return undefined }
    const name = String(parts.length === 3 ? claims.preferred_username ?? (claims.iss === 'pave-approval' ? 'pave-approval' : claims.sub?.split(':').at(-1)) : pass)
    if (name === 'pave-approval') return { name, kind: 'pave-approval' }
    if (/^letterbox-(development|staging|production)$/.test(name)) return { name, kind: 'letterbox' }
    if (/^r-\d+$/.test(name)) return { name, kind: 'task' }
    if (['agents-place', 'model-door', 'look-door'].includes(name)) return { name, kind: /** @type {Caller['kind']} */ (name) }
    if (agents.some((/** @type {any} */ agent) => agent.name === name)) return { name, kind: 'agent' }
    return { name, kind: 'person', signedInAt: claims.auth_time, me: people[name] }
  }

  /** @param {Call} call @param {Caller} caller @param {Record<string, any>} values */
  #may({ method, operation: about }, caller, values) {
    const who = /** @type {string[]} */ (about['x-who'])
    if (caller.kind === 'agent') return method === 'GET' && who.includes('person')
    if (caller.kind !== 'person') return who.includes(caller.kind)
    const { teams, onCall, guest } = caller.me
    if (guest) return who.includes('guest')
    if (who.includes('person')) return true
    const owner = values.agent ? 'platform' : this.apps[values.app ?? values.message?.replace(/-\d+$/, '')] ?? values.team
    const works = teams.some((/** @type {any} */ one) => one.team === owner && one.role !== 'product')
    return (who.includes('team') && works) || (who.includes('on-call') && onCall) || (who.includes('security') && teams.some((/** @type {any} */ one) => one.role === 'security'))
  }

  /** The first name in an ask that nobody knows. @param {Record<string, any>} values @returns {string | undefined} */
  #missing({ app, about, message, team, record, agent, name }) {
    const owner = app ?? about?.split('/')[0] ?? message?.replace(/-\d+$/, '')
    if (owner !== undefined && !(owner in this.apps)) return String(owner)
    if (team !== undefined && !first.value.teams.some((/** @type {any} */ one) => one.name === team)) return String(team)
    if (agent !== undefined && agent !== 'all' && !agents.some((/** @type {any} */ one) => one.name === agent)) return String(agent)
    if (record !== undefined && name === undefined && !this.records.has(record) && !examplesOf(operation('record')).some(one => one.value.record === record) && !['R-1046', 'R-1090', 'R-1094', 'R-1107'].includes(record)) return String(record)
  }

  /** What was asked here can be followed, like every other record: first open, then done. @param {Call} call @param {Record<string, any>} values @param {Caller} caller @param {any} accepted */
  #remember({ operation: about }, values, caller, accepted) {
    if (about.operationId === 'create') { this.apps[values.name] = values.team; this.homes[values.name] = appRepository(values.type, values.name) }
    const time = () => new Date(this.now()).toISOString(), app = values.app ?? values.name ?? 'pave', asked = { person: caller.name, at: time() }
    const { record, page, waitsFor, usually, ...more } = accepted
    const entries = [nextEntry([], { at: asked.at, who: caller.name, what: 'asked', data: { ...more, ...(values.reason ? { reason: values.reason } : {}), with: 'pave' } })]
    this.records.set(record, {
      looks: 0, open: { waitsFor, since: asked.at, usually, page },
      record: { apiVersion: 'pavedroads.dev/v1', kind: 'RunRecord', record, ask: about.operationId, app, ...(this.apps[app] ? { team: this.apps[app] } : {}), asked, wrote: [], read: [], agreed: [], ...(values.reason ? { reason: values.reason } : {}), ...(more.address ? { address: more.address } : {}), entries }
    })
  }

  /** @param {any} told */
  #tell(told) {
    const { record, open } = told
    if (told.looks++ === 0) return { ...record, state: 'open', ...open }
    const at = told.ended ??= new Date(this.now()).toISOString()
    return { ...record, state: 'done', ended: at, page: open.page.replace('//approve.', '//portal.').replace('/requests/', '/records/'), entries: [...record.entries, nextEntry(record.entries, { at, who: 'pave', what: 'done', data: { says: 'done' } })] }
  }

  /** Listens on this computer only. Port 0 takes a free one. @param {number} [port] @returns {Promise<{ port: number, address: string, close: () => Promise<void> }>} */
  async listen(port = 0) {
    const server = createServer(async (ask, answer) => {
      /** @type {Answer} */
      let said
      try {
        let text = '', body
        for await (const piece of ask) text += piece
        try { body = text ? JSON.parse(text) : undefined } catch { said = no(400, 'This is not JSON.', 'not-a-word') }
        said ??= this.answer({ method: ask.method ?? 'GET', path: ask.url ?? '/', headers: ask.headers, body })
      } catch (error) {
        // One odd ask may not stop the others. Somebody who hung up reads no answer.
        if (ask.destroyed && !ask.complete) return
        console.error(error)
        said = no(503, 'The stand-in made a mistake. This is our turn, not yours.', 'our-turn')
      }
      answer.writeHead(said.status, { ...json, ...said.headers }).end(JSON.stringify(said.body))
    })
    await new Promise((done, failed) => server.once('error', failed).listen(port, '127.0.0.1', () => done(undefined)))
    const own = /** @type {import('node:net').AddressInfo} */ (server.address()).port
    return { port: own, address: `http://127.0.0.1:${own}`, close: () => new Promise(done => { server.close(() => done()); server.closeAllConnections() }) }
  }
}

/** How many conditions of an example this call meets. -1: one of them is not met. @param {'never' | Record<string, string> | undefined} when @param {Record<string, any>} values */
function fits(when, values) {
  if (when === undefined) return 0
  if (when === 'never') return -1
  return Object.entries(when).every(([key, value]) => String(values[key]) === String(value)) ? Object.keys(when).length : -1
}

const json = { 'content-type': 'application/json; charset=utf-8' }
/** @param {number} status @param {string} message @param {string} word @returns {Answer} */
const no = (status, message, word) => ({ status, body: { message, page: pageOf.no(word) } })

/** A stand-in that listens already. @param {{ port?: number, now?: () => number, until?: string }} [options] */
export async function standIn({ port = 0, ...options } = {}) {
  const pave = new StandIn(options), server = await pave.listen(port)
  return Object.assign(pave, server)
}

if (process.argv[1] && realpathSync(process.argv[1]) === new URL(import.meta.url).pathname) {
  const port = Number(process.argv[2] ?? 7091)
  const { address: at } = await standIn({ port }).catch(error => {
    console.error(error.code === 'EADDRINUSE' ? `Somebody listens at port ${port} already. Name another one, or 0 for a free one.` : error.message)
    process.exit(3)
  })
  console.log(`Pave's stand-in answers at ${at}, from the examples in api/pave-v1.yaml.\nTry it: curl -H 'Authorization: Bearer leila-haddad' ${at}/v1/apps/refunds\nIn front of the demo it would be ${address}.`)
}
