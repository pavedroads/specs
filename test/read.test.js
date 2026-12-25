// How a file is read: every value as written, every word with its line, and nothing that can hide something.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkFile, read } from '../index.js'
import { linesOf } from './company.js'

const cannot = "We can't read this line. A tab, a colon or an open bracket is the usual reason."

test('every value is text, as written', () => {
  const { data, problems } = read('version: 1.10\nanswer: no\nday: 2027-03-31\nempty:\nlist: [010, 1e3, true]\n')
  assert.deepEqual(data, { version: '1.10', answer: 'no', day: '2027-03-31', empty: '', list: ['010', '1e3', 'true'] })
  assert.deepEqual(problems, [])
})
test('every word knows its line', () => {
  const doc = read('# first\na:\n  b: 1\n  c: [x,\n    y]\n')
  assert.deepEqual([doc.line(['a']), doc.line(['a', 'b']), doc.line(['a', 'c', 1]), doc.line(['a', 'nowhere'])], [2, 3, 5, 2])
})
for (const [what, text, line, message] of /** @type {[string, string, number, string][]} */ ([
  ['a tab', 'a:\n\tb: 1\n', 2, cannot],
  ['an open bracket', 'a: [1, 2\nb: 3\n', 2, cannot],
  ['a key that stands there twice', 'a: 1\nb: 2\na: 3\n', 3, 'a stands there twice.'],
  ['a link inside the file', 'a: &x {b: 1}\nc: *x\n', 1, 'Links inside a file (& and *) can hide something. Write the value out.'],
  ['two files in one', 'a: 1\n---\nb: 2\n', 2, 'One file says one thing. Take out the line --- and all that follows.'],
  ['a value that wants to be something else', 'a: !!binary aGk=\n', 1, 'A word that begins with ! means something else here. Put the value in quotes.'],
  ['an empty file', '# nothing here\n', 1, 'This file is empty.'],
  ['only one word', 'hello\n', 1, cannot],
  ['a file over 256 KB', `a: ${'x'.repeat(256 * 1024)}\n`, 1, 'This file is larger than 256 KB, and we read none of that size.']
])) test(`refused: ${what}`, () => {
  const { problems } = read(text)
  assert.ok(problems.length, 'it says something')
  assert.deepEqual([problems[0].line, problems[0].message], [line, message])
})
test('a word like __proto__ is a word like any other', () => {
  const { data } = read('__proto__: {admin: true}\n')
  assert.deepEqual(Object.keys(data), ['__proto__'])
  assert.equal(/** @type {any} */ ({}).admin, undefined)
})
test('a file with none of our words is not ours', () => {
  assert.deepEqual(linesOf(checkFile('refunds/compose.yaml', 'services: {}\n').problems), ['line 1: We do not know this kind of file. It begins with apiVersion and kind.'])
})
test('the first two lines say how to read the rest', () => {
  const [head, ...rest] = ['apiVersion: pavedroads.dev/v2', 'kind: App', 'name: refunds', 'owner: checkout', 'purpose: x', 'tier: low', 'data: public', 'components: {api: {type: api}}']
  assert.deepEqual(linesOf(checkFile('product-api-refunds/app.yaml', [head, ...rest].join('\n')).problems), ['line 1: apiVersion: we do not know this version of the form. Write pavedroads.dev/v1.'])
  assert.deepEqual(linesOf(checkFile('product-api-refunds/app.yaml', rest.join('\n')).problems), ['line 1: apiVersion is missing. Write pavedroads.dev/v1.'])
  assert.deepEqual(linesOf(checkFile('product-api-refunds/app.yaml', ['apiVersion: pavedroads.dev/v1', 'kind: Team', ...rest.slice(1)].join('\n')).problems), ['line 2: kind: Team does not belong here. Write App.'])
})
