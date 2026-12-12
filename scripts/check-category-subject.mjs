#!/usr/bin/env node
/**
 * Category-subject gate for templates/*.json.
 *
 * A field copied from one category's template into another keeps its old
 * subject: construction once shipped "Whether the battery bears the CE marking"
 * (reported from outside as issue #1). Schema, locale and citation checks all
 * pass such a field. This gate reads each field's English label and description
 * and reports one that names another category's product as its subject
 * ("the battery", "each toy", "this garment"), unless the field's key names
 * that product too (electronics' `batteryUserReplaceable` is about the
 * device's battery, by design).
 *
 *   node scripts/check-category-subject.mjs      # npm run check:subject
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// The product noun each category's fields speak about, and the key fragment
// that marks a field as deliberately about that product.
export const SUBJECTS = {
  battery: { noun: /batter(?:y|ies)/, key: /battery/i },
  textile: { noun: /(?:textile|garment|fabric)s?/, key: /textile|garment|fabric/i },
  electronics: { noun: /(?:device|appliance)s?/, key: /device|appliance/i },
  construction: { noun: /construction products?/, key: /construction/i },
  steel: { noun: /steel products?/, key: /steel/i },
  detergents: { noun: /detergents?/, key: /detergent/i },
  'paints-coatings': { noun: /(?:paint|coating)s?/, key: /paint|coating/i },
  packaging: { noun: /packaging/, key: /packaging/i },
  furniture: { noun: /(?:furniture|mattress(?:es)?)/, key: /furniture|mattress/i },
  tyres: { noun: /tyres?/, key: /tyre/i },
  jewelry: { noun: /(?:jewel(?:le)?ry|gemstones?)/, key: /jewel|gem/i },
  toys: { noun: /toys?/, key: /toy/i },
  fmcg: { noun: /food products?/, key: /food/i },
}

/** Fields of `category` whose English text names another category's product as its subject. */
export function foreignSubjects(category, fields) {
  const found = []
  for (const field of fields) {
    for (const part of ['label', 'description']) {
      const text = field[part]?.en ?? ''
      for (const [other, { noun, key }] of Object.entries(SUBJECTS)) {
        if (other === category || key.test(field.key)) continue
        const m = text.match(new RegExp(`\\b(?:the|this|each|a|an) ${noun.source}\\b`, 'i'))
        if (m) found.push(`${category}.${field.key} ${part}: "${m[0]}" is the ${other} subject`)
      }
    }
  }
  return found
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates')
  const problems = []
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const t = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    problems.push(...foreignSubjects(t.category, t.fields))
  }
  for (const p of problems) console.log('FAIL', p)
  console.log(problems.length ? `${problems.length} field(s) name another category's product` : 'ok   no field names another category\'s product')
  process.exit(problems.length ? 1 : 0)
}
