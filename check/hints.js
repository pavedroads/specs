// The words that an answer may repeat, and the word we think was meant: by its meaning first, then by its spelling. No guess is better than a wrong one.
import { privateIn } from './private.js'
import { appOf } from '../words.js'

/** A word as a person writes one: Refund Service, 45 minutes or *.bank.example:443, CARD_PROCESSOR_KEY or SEC-04. */
const looksLikeWords = /^(?:[A-Za-z]{1,20}(?:[ _-][A-Za-z]{1,20})*|(?:\*\.)?[a-z0-9]{1,20}(?:[ ._/-][a-z0-9]{1,20})*(?:%|:\d{1,5})?|[A-Z][A-Z0-9_-]*)$/
/** Letters and digits by turns, or a capital after every other letter: a program made this up, and that is what a key looks like. @param {string} word */
const looksMadeUp = word => word.split(/[ ._/:-]+/).some(piece => (piece.match(/\d+|\D+/g) ?? []).length > 3 || (/[a-z]/.test(piece) && (piece.match(/[A-Z]/g) ?? []).length > 4))
/** What an answer may repeat. Answers stand in public logs, and everything that does not look like a word may be a secret. @param {unknown} value */
export const shown = value => {
  const word = ['string', 'number', 'boolean'].includes(typeof value) ? String(value) : ''
  return word.length <= 41 && looksLikeWords.test(word) && !looksMadeUp(word) && !privateIn(word) ? word : 'this value'
}
/** Fills a sentence with words from a file: tell`${used} is not in this app.` @param {TemplateStringsArray} parts @param {unknown[]} values */
export const tell = (parts, ...values) => parts.map((part, i) => part + (i < values.length ? shown(values[i]) : '')).join('')

/** @param {string} word */
const plain = word => word.toLowerCase().replace(/[-_ ]/g, '')

/**
 * @param {string} word what somebody wrote
 * @param {Record<string, readonly string[]>} known our words, each with those of other tools
 */
export function meant(word, known) {
  const names = Object.keys(known)
  return names.find(name => plain(name) === plain(word)) ?? names.find(name => known[name].some(other => plain(other) === plain(word))) ?? near(word, names)
}

/** " Did you mean copies?", or " Leave it out, the platform does it.", or nothing. @param {string} word @param {Record<string, readonly string[]>} known @param {readonly string[]} [leaveOut] */
export function didYouMean(word, known, leaveOut = []) {
  if (leaveOut.some(other => plain(other) === plain(word))) return ' Leave it out, the platform does it.'
  const hint = meant(word, known)
  return hint ? ` Did you mean ${hint}?` : ''
}

/** Nobody knows this app: a guess when it is only a slip of the pen or the name of its repository, and otherwise what to do now. @param {string} who @param {Iterable<string>} apps */
export function noApp(who, apps) {
  const names = [...apps], lives = appOf(who), guess = lives && names.includes(lives) ? ` Did you mean ${lives}?` : didYouMean(who, Object.fromEntries(names.map(name => [name, []])))
  return tell`There is no app ${who}.` + (guess || tell` Is it planned? Make it first with pave app create ${who}, or take this out until it is there.`)
}

/** The nearest name, if it is near enough. @param {string} word @param {readonly string[]} names */
export function near(word, names) {
  const scored = names.map(name => ({ name, score: alike(word, name) })).filter(({ score }) => score >= 0.75).sort((a, b) => b.score - a.score)
  return scored[0]?.name
}

/** 1 for the same word, 0 for nothing in common: twice the letters that both share in one order, by all letters. @param {string} a @param {string} b */
function alike(a, b) {
  /** @type {number[]} */
  let row = new Array(b.length + 1).fill(0)
  for (const letter of a) {
    const next = [0]
    for (let i = 0; i < b.length; i++) next.push(letter === b[i] ? row[i] + 1 : Math.max(row[i + 1], next[i]))
    row = next
  }
  return (2 * row[b.length]) / (a.length + b.length || 1)
}

const units = 'ms, s, minutes, hours, days, months, years'
/** @type {Record<string, string>} */
const unitOf = {}
for (const [unit, others] of Object.entries({
  ms: 'milliseconds millisecond msec ms', s: 'seconds second sec secs s', minutes: 'min mins m minutes minute', hours: 'h hr hrs hours hour', days: 'd days day', months: 'months month', years: 'y yr yrs years year', weeks: 'w week weeks'
})) for (const other of others.split(' ')) unitOf[other] = unit

/** "within: write 500 ms." for 500ms. @param {string} key @param {string} value */
export function rightTime(key, value) {
  const [, amount, word] = /^\s*(\d+(?:\.\d+)?)\s*([A-Za-z]+)\s*$/.exec(value) ?? []
  const unit = word ? unitOf[word.toLowerCase()] : undefined
  if (unit === 'weeks') return `${key}: write ${Number(amount) * 7} days.`
  return unit ? `${key}: write ${amount} ${unit}.` : `${key}: write a number, a space and a unit: ${units}.`
}

const inMinutes = { ms: 1 / 60000, s: 1 / 60, minute: 1, hour: 60, day: 1440, month: 43200, year: 525600 }
/** How many minutes "45 minutes" or "5 years" are. @param {unknown} value @returns {number | undefined} */
export function minutes(value) {
  const [, amount, unit] = /^(\d+(?:\.\d+)?) (ms|s|minute|hour|day|month|year)s?$/.exec(String(value)) ?? []
  return unit ? Number(amount) * inMinutes[/** @type {keyof typeof inMinutes} */ (unit)] : undefined
}
