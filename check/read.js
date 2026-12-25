// Reads one file. Every value is text, exactly as written, and every word knows its line.
// Otherwise YAML turns 1.10 into 1.1 and no into false, and nobody can say which line is wrong.
import { LineCounter, isAlias, isMap, isScalar, isSeq, parseAllDocuments } from 'yaml'
import { tell } from './hints.js'

/** @typedef {string | Data[] | { [key: string]: Data }} Data */
/** @typedef {(string | number)[]} Place  where something stands: ['components', 'api', 'calls', 0] */
/** @typedef {{ line: number, message: string, place?: string, about?: string, follows?: string }} Remark  place: where it stands, whatever its line is. about: what the word means that we think was meant. follows: the file whose own mistake may be the reason. */

const largest = 256 * 1024
/** Stands in place of the text when somebody put a link where a file belongs. */
export const link = '\0link'
const unreadable = "We can't read this line. A tab, a colon or an open bracket is the usual reason."

/** One file: its values as text, the line of each, and what was wrong with the reading itself. */
export class Doc {
  /** @param {string} file @param {string} text @param {Data} [whenEmpty] what a file without a value means. Without it an empty file is a mistake. */
  constructor(file, text, whenEmpty) {
    this.file = file
    this.text = text
    this.whenEmpty = whenEmpty
    /** Everybody looks for .yaml only. */
    this.wrongEnding = file.endsWith('.yml')
    /** @type {any} */
    this.data = undefined
    /** @type {Remark[]} */
    this.problems = []
    /** @type {Remark[]} */
    this.notes = []
    /** @type {Map<string, number>} */
    this.lines = new Map()
    this.#read()
  }

  #read() {
    if (this.text === link) return this.say([], 'This is a link, and nobody follows it. Write the file itself.')
    if (this.wrongEnding) return this.say([], `Nobody reads ${this.file.split('/').at(-1)}. Its name has to end in .yaml.`)
    if (Buffer.byteLength(this.text) > largest) return this.say([], 'This file is larger than 256 KB, and we read none of that size.')
    const line = this.file.endsWith('.json') && this.text.trim() ? wrongLineOf(this.text) : undefined
    if (line) return void this.problems.push({ line, message: 'This is not JSON. A comma too many, a remark or a missing quote is the usual reason.' })
    const counter = new LineCounter()
    // JSON may begin a line with a tab, and YAML may not.
    const text = this.file.endsWith('.json') ? this.text.replace(/^[ \t]+/gm, spaces => ' '.repeat(spaces.length)) : this.text
    const documents = parseAllDocuments(text, { lineCounter: counter, schema: 'failsafe', uniqueKeys: false, merge: false, logLevel: 'silent' })
    const [first, second] = documents
    const broken = documents.flatMap(document => [...document.errors, ...document.warnings])[0]
    // A tab where spaces belong is found a line late, so we look for it ourselves.
    const tab = text.split('\n').findIndex(line => /^ *\t/.test(line)) + 1
    if (broken) return void this.problems.push({ line: tab || broken.linePos?.[0].line || 1, message: unreadable })
    if (tab) return void this.problems.push({ line: tab, message: unreadable })
    if (second) return void this.problems.push({ line: counter.linePos(second.range[0]).line, message: 'One file says one thing. Take out the line --- and all that follows.' })
    if (!first?.contents || (first.contents.range[0] === first.contents.range[1] && isScalar(first.contents))) {
      if (this.whenEmpty === undefined) return this.say([], 'This file is empty.')
      this.data = this.whenEmpty
      return
    }
    const lineOf = (/** @type {any} */ node) => (node?.range ? counter.linePos(node.range[0]).line : 1)

    /** @param {any} node @param {Place} at @param {number} [from] @returns {Data} */
    const walk = (node, at, from) => {
      if (!this.lines.has(key(at))) this.lines.set(key(at), from ?? lineOf(node))
      if (isAlias(node) || node?.anchor) {
        this.problems.push({ line: lineOf(node), message: "Links inside a file (& and *) can hide something. Write the value out." })
        return ''
      }
      // A password that begins with ! looks like this too, so it is not repeated.
      if (node?.tag && !/^tag:yaml\.org,2002:(str|map|seq)$/.test(node.tag)) this.problems.push({ line: lineOf(node), message: 'A word that begins with ! means something else here. Put the value in quotes.' })
      if (isMap(node)) {
        /** @type {{ [key: string]: Data }} */
        const out = Object.create(null)
        for (const pair of node.items) {
          const name = isScalar(pair.key) ? String(pair.key.value ?? '') : undefined
          if (name === undefined) { this.problems.push({ line: lineOf(pair.key ?? node), message: unreadable }); continue }
          const place = [...at, name], start = lineOf(pair.key)
          if (name in out) this.problems.push({ line: start, message: tell`${name} stands there twice.` })
          this.lines.set(key(place), start)
          out[name] = walk(pair.value, place, start)
        }
        return Object.setPrototypeOf(out, Object.prototype)
      }
      if (isSeq(node)) return node.items.map((item, i) => walk(item, [...at, i]))
      return node === null || node === undefined ? '' : String(/** @type {any} */ (node).value ?? '')
    }
    this.data = walk(first.contents, [])
    if (Array.isArray(this.data) || typeof this.data === 'object') return
    this.data = undefined
    this.say([], unreadable)
  }

  /** The line of a place, or of the nearest one around it. @param {Place} at */
  line(at) {
    for (let i = at.length; i >= 0; i--) {
      const line = this.lines.get(key(at.slice(0, i)))
      if (line) return line
    }
    return 1
  }

  /** @param {Place} at @param {string} message @param {{ about?: string, follows?: string }} [more] */
  say(at, message, more = {}) { add(this.problems, { line: this.line(at), place: key(at), message, ...more }) }
  /** @param {number} line @param {string} message */
  sayOnLine(line, message) { add(this.problems, { line, message }) }
  /** @param {Place} at @param {string} message @param {{ follows?: string }} [more] */
  note(at, message, more = {}) { add(this.notes, { line: this.line(at), place: key(at), message, ...more }) }
}

/** @param {Remark[]} list @param {Remark} remark */
const add = (list, remark) => { if (!list.some(r => r.line === remark.line && r.message === remark.message)) list.push(remark) }
/** @param {Place} at */
const key = at => JSON.stringify(at.map(String))

/** The line on which a text stops being JSON, or nothing when all of it is. YAML takes much that no program of ours can read as JSON. @param {string} text */
function wrongLineOf(text) {
  try { JSON.parse(text) } catch (error) {
    // Not every error of JavaScript says where. Then it is the first piece that JSON does not have, or a comma before a bracket.
    let place = Number(/position (\d+)/.exec(String(error))?.[1] ?? -1)
    if (place < 0) {
      const piece = /\s*(?:[{}[\],:]|"(?:[^"\\]|\\.)*"|-?\d[\d.eE+-]*|true|false|null)|\s+/y
      let end = 0
      while (piece.test(text)) end = piece.lastIndex
      place = end < text.length ? text.slice(end).search(/\S/) + end : Math.max(0, text.search(/,\s*[\]}]/))
    }
    return text.slice(0, place).split('\n').length
  }
}

/** @param {string} text @param {string} [file] */
export const read = (text, file = 'the file') => new Doc(file, text)
