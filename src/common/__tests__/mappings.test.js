import test from 'node:test'
import assert from 'node:assert/strict'

import { getNameToCopy } from '../mappings.js'

test('a mapping copies the name of a concept only if it is public', () => {
  assert.equal(getNameToCopy({display_name: 'Malaria', public_can_view: true}), 'Malaria')
  assert.equal(getNameToCopy({display_name: 'Malaria', public_can_view: false}), '')
  assert.equal(getNameToCopy({display_name: 'Malaria'}), '')
  assert.equal(getNameToCopy({public_can_view: true}), '')
  assert.equal(getNameToCopy(undefined), '')
})
