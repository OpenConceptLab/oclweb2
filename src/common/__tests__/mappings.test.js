import test from 'node:test'
import assert from 'node:assert/strict'

import { conceptAt, getNameToCopy } from '../mappings.js'

test('a mapping copies the name of a concept only if it is public', () => {
  assert.equal(getNameToCopy({display_name: 'Malaria', public_can_view: true}), 'Malaria')
  assert.equal(getNameToCopy({display_name: 'Malaria', public_can_view: false}), '')
  assert.equal(getNameToCopy({display_name: 'Malaria'}), '')
  assert.equal(getNameToCopy({public_can_view: true}), '')
  assert.equal(getNameToCopy(undefined), '')
})

test('an end of a mapping is the same concept by its URL, with or without the last slash, or by its source and code', () => {
  const URL = '/orgs/CIEL/sources/CIEL/concepts/A%2F1/'
  assert.equal(conceptAt({to_concept_url: URL.slice(0, -1)}, 'to'), conceptAt({to_concept_url: URL}, 'to'))
  assert.equal(conceptAt({to_source_url: '/orgs/CIEL/sources/CIEL', to_concept_code: 'A/1'}, 'to'), conceptAt({to_concept_url: URL}, 'to'))
  assert.notEqual(conceptAt({to_source_url: '/orgs/CIEL/sources/CIEL/', to_concept_code: 'A/2'}, 'to'), conceptAt({to_concept_url: URL}, 'to'))
  assert.equal(conceptAt({to_concept_code: 'A/1'}, 'to'), '')
  assert.equal(conceptAt({}, 'to'), '')
})
