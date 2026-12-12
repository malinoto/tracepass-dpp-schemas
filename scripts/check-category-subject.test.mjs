/**
 * Proves the category-subject check fires on the shipped templates. Each case
 * reintroduces a defect into a real template and asserts it is reported.
 * Run: npm run test:subject.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { foreignSubjects, SUBJECTS } from './check-category-subject.mjs'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates')
const load = (category) => JSON.parse(readFileSync(join(dir, `${category}.json`), 'utf8'))

test('the shipped templates pass', () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const t = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    assert.deepEqual(foreignSubjects(t.category, t.fields), [], file)
  }
})

test('every template category has a subject entry', () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const { category } = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    assert.ok(SUBJECTS[category], `no subject noun for ${category}`)
  }
})

test('issue #1 is caught: construction describing the battery', () => {
  const t = load('construction')
  const f = t.fields.find((x) => x.key === 'ceMarkingStatus')
  f.description.en = 'Whether the battery bears the CE marking'
  assert.match(foreignSubjects(t.category, t.fields).join('\n'), /construction\.ceMarkingStatus description: "the battery"/)
})

test('a toy label copied into textile is caught', () => {
  const t = load('textile')
  t.fields[0].label.en = 'Age grading of the toy'
  assert.match(foreignSubjects(t.category, t.fields).join('\n'), /is the toys subject/)
})

test('a field whose key names the product is allowed (electronics battery fields)', () => {
  const t = load('electronics')
  assert.ok(t.fields.some((x) => /battery/i.test(x.key) && /the battery/i.test(x.description.en)))
  assert.deepEqual(foreignSubjects(t.category, t.fields), [])
})
