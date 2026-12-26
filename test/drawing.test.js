// The drawing at the top of the README. The shared check compares the picture with its drawing, and each box with the folder it leads to.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const root = new URL('..', import.meta.url)
const drawing = readFileSync(new URL('docs/drawings/contracts.drawio', root), 'utf8')
/** Every word that somebody can read in it. */
const words = [...drawing.matchAll(/ (?:value|label)="([^"]*)"/g)].flatMap(hit => hit[1].replace(/&lt;.*?&gt;/g, ' ').split(/\s+/))

test('A folder without a place in the drawing', () => {
  const folders = readdirSync(new URL('contracts', root))
  assert.ok(folders.length > 10)
  assert.deepEqual(folders.filter(name => !words.includes(name)), [], 'These contracts are not in docs/drawings/contracts.drawio')
})

test('Tom looks before a word goes: the drawing names all who ask the check', () => {
  for (const name of ['pave app check', 'The shared check', 'Pave']) assert.ok(drawing.includes(`&gt;${name}&lt;`), name)
})
