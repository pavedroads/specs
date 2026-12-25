// An editor reads YAML with numbers, dates and yes or no, and knows the plain schema only. It must not mark a good file.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { parse } from 'yaml'
import { kindOfPlace, schemas } from '../index.js'
import { company } from './company.js'

const ajv = new Ajv2020({ allErrors: true, strict: false })
for (const schema of Object.values(schemas)) ajv.addSchema(schema)
/** What an editor marks in this text: the places, and the word when it is not a key. @param {string} file @param {string} text */
const marked = (file, text) => {
  const place = kindOfPlace(file), check = ajv.getSchema(schemas[String(place?.kind).toLowerCase()].$id)
  return check?.(parse(text)) ? [] : check?.errors?.map(error => error.params.additionalProperty ?? error.instancePath)
}
describe('good files stay unmarked', () => { for (const [file, text] of Object.entries(company)) test(file, () => assert.deepEqual(marked(file, text), [])) })
test('openFor is marked, and three copies are not', () => {
  const file = 'product-api-refunds/app.yaml', change = (/** @type {string} */ from, /** @type {string} */ to) => { assert.ok(company[file].includes(from)); return company[file].replace(from, to) }
  assert.ok(marked(file, change('    openTo:', '    openFor:'))?.includes('openFor'))
  assert.deepEqual(marked(file, change('    objectives: {availability: 99.9%, within: 500 ms}\n', '    objectives: {availability: 99.9%, within: 500 ms}\n    environments: {production: {copies: 3}}\n')), [])
  assert.ok(marked(file, change('    objectives: {availability: 99.9%, within: 500 ms}\n', '    objectives: {availability: 99.9%, within: 500 ms}\n    environments: {production: {copies: many}}\n'))?.length)
})
