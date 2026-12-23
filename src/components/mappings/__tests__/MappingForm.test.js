/* global globalThis, setImmediate */
import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

import { loadComponent } from '../../../common/__tests__/loadComponent.js'

const API = 'https://api.example.org'
const SOURCE_URL = '/orgs/CIEL/sources/CIEL/'
const concept = (id, public_can_view, display_name) => ({id, url: `${SOURCE_URL}concepts/${id}/`, display_name, public_can_view})
const PUBLIC = concept('1', true, 'Malaria')
const PRIVATE = concept('2', false, 'Malaria')
const OTHER = concept('3', true, 'Cholera')

// Concepts are answered when a test says so; a save is kept for the test to read
let pending, saved
const require = createRequire(import.meta.url)
const axios = require('axios')
axios.defaults.adapter = config => {
  if(config.method !== 'get') {
    saved = JSON.parse(config.data)
    return Promise.resolve({status: 400, data: {}, headers: {}, config})
  }
  return new Promise(resolve => pending.push({url: config.url, resolve, config}))
}
const settle = () => new Promise(resolve => setImmediate(resolve))
const answer = async () => {
  await settle()
  pending.splice(0).forEach(({url, resolve, config}) => {
    const data = [PUBLIC, PRIVATE, OTHER].find(c => url === `${API}${c.url}`)
    resolve({status: data ? 200 : 404, data, headers: {}, config})
  })
  await settle()
}

// alertify needs a whole page to load; the form's alerts aren't what these tests check
const alertify = require.resolve('alertifyjs')
require.cache[alertify] = {id: alertify, filename: alertify, loaded: true, exports: {success: () => {}, error: () => {}, warning: () => {}}}
const MappingForm = loadComponent('components/mappings/MappingForm')
// after the load: a library that sees a window or a document at load expects a whole page
globalThis.window = {location: {origin: 'https://app.example.org'}, API_URL: API}
globalThis.localStorage = {getItem: () => null}
globalThis.document = {
  baseURI: 'https://app.example.org/',
  getElementsByTagName: () => [{reportValidity: () => true, checkValidity: () => true}],
}

beforeEach(() => {
  pending = []
  saved = undefined
})

// The form's own handlers, with its state applied at once in place of React
const form = (props = {}) => {
  const source = {url: '/orgs/MyOrg/sources/Mine/', owner: 'MyOrg', owner_type: 'Organization'}
  const component = new MappingForm({source, parentURL: source.url, onCancel: () => {}, ...props})
  component.setState = (update, callback) => {
    const changes = typeof update === 'function' ? update(component.state) : update
    component.state = {...component.state, ...changes}
    if(callback)
      callback()
  }
  component.state = {...component.state, mapTypes: [{id: 'SAME-AS', name: 'SAME-AS'}], parent: source}
  component.state.fields.map_type = 'SAME-AS'
  if(props.selectedConcepts)
    component.setFieldsFromSelectedConcepts()
  else if(props.mapping)
    component.setFieldsForEdit()
  return component
}
const edit = mapping => form({edit: true, mapping: {id: '7', map_type: 'SAME-AS', owner: 'MyOrg', owner_type: 'Organization', from_concept_url: OTHER.url, from_concept_name: 'Cholera', ...mapping}})

const type = (component, field, value) => component.onTextFieldChange({target: {id: `fields.${field}`, value}})
const submit = component => {
  component.onSubmit({preventDefault: () => {}, stopPropagation: () => {}})
  return settle().then(() => saved)
}
// A text box of the form
const element = (component, field) => {
  const find = node => {
    if(Array.isArray(node))
      return node.map(find).find(Boolean)
    if(!node?.props)
      return undefined
    return node.props.id === `fields.${field}` ? node : find(node.props.children)
  }
  return find(component.render())
}
const box = (component, field) => element(component, field).props.value
// The author moves on from a field of the form
const leave = (component, field) => element(component, field).props.onBlur()

test('editing a mapping: another concept URL empties the name box, and the old name is not saved', async () => {
  const component = edit({to_concept_url: PUBLIC.url, to_concept_code: '1', to_concept_name: 'Typed'})
  type(component, 'to_concept_url', PRIVATE.url)
  type(component, 'to_concept_code', '2')
  assert.equal(box(component, 'to_concept_name'), '')
  const payload = await submit(component)
  assert.equal(payload.to_concept_url, PRIVATE.url)
  assert.equal('to_concept_name' in payload, false)
  assert.equal(payload.from_concept_name, 'Cholera')
})

test('editing a mapping: the name comes back when the URL does', async () => {
  const component = edit({to_concept_url: PUBLIC.url, to_concept_name: 'Typed'})
  type(component, 'to_concept_url', PRIVATE.url)
  type(component, 'to_concept_url', PUBLIC.url)
  assert.equal(box(component, 'to_concept_name'), 'Typed')
  assert.equal((await submit(component)).to_concept_name, 'Typed')
})

test('a saved name shows for a URL saved without its last slash', () => {
  const component = edit({to_concept_url: PUBLIC.url.slice(0, -1), to_concept_name: 'Typed'})
  type(component, 'to_concept_url', PUBLIC.url)
  assert.equal(box(component, 'to_concept_name'), 'Typed')
})

test('a new mapping: a public concept\'s name fills in, goes with another URL and fills in again when its URL comes back', async () => {
  const component = form({selectedConcepts: [OTHER, PUBLIC]})
  await answer()
  assert.equal(box(component, 'to_concept_name'), 'Malaria')
  type(component, 'to_concept_url', PRIVATE.url)
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
  type(component, 'to_concept_url', PUBLIC.url)
  assert.equal(box(component, 'to_concept_name'), 'Malaria')
  assert.equal((await submit(component)).to_concept_name, 'Malaria')
})

test('a private concept\'s name does not fill in', async () => {
  const component = form({selectedConcepts: [OTHER, PRIVATE]})
  await answer()
  assert.equal(box(component, 'from_concept_name'), 'Cholera')
  assert.equal(box(component, 'to_concept_name'), '')
})

test('a name typed for a new URL is saved, though the previous concept had the same, and is not carried further', async () => {
  const component = form({selectedConcepts: [OTHER, PUBLIC]})
  await answer()
  type(component, 'to_concept_url', PRIVATE.url)
  type(component, 'to_concept_name', 'Malaria')
  assert.equal(box(component, 'to_concept_name'), 'Malaria')
  assert.equal((await submit(component)).to_concept_name, 'Malaria')
  type(component, 'to_concept_url', OTHER.url)
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
})

test('names follow their concepts when the two ends are swapped before the answers arrive', async () => {
  const component = form({selectedConcepts: [OTHER, PUBLIC]})
  component.swapConcepts()
  await answer()
  assert.equal(box(component, 'from_concept_name'), 'Malaria')
  assert.equal(box(component, 'to_concept_name'), 'Cholera')
})

test('a name that is hidden after a URL change stays hidden on the end it is swapped to', async () => {
  const component = edit({to_concept_url: PUBLIC.url, to_concept_name: 'Typed'})
  type(component, 'to_concept_url', PRIVATE.url)
  component.swapConcepts()
  assert.equal(box(component, 'from_concept_name'), '')
  assert.equal(box(component, 'to_concept_name'), 'Cholera')
  const payload = await submit(component)
  assert.equal('from_concept_name' in payload, false)
  assert.equal(payload.to_concept_name, 'Cholera')
})

const byCode = () => edit({to_source_url: SOURCE_URL, to_concept_code: '9', to_concept_name: 'Typed'})

test('a name saved with a source and code goes when another concept\'s URL is entered', async () => {
  const component = byCode()
  type(component, 'to_concept_url', PRIVATE.url)
  assert.equal(box(component, 'to_concept_name'), '')
  const payload = await submit(component)
  assert.equal(payload.to_concept_url, PRIVATE.url)
  assert.equal('to_concept_name' in payload, false)
})

test('a name saved with a source and code goes when the code changes', async () => {
  const component = byCode()
  type(component, 'to_concept_code', '10')
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
})

test('a name saved with a source and code stays when the URL of that code is entered', async () => {
  const component = byCode()
  type(component, 'to_concept_url', `${SOURCE_URL}concepts/9/`)
  assert.equal(box(component, 'to_concept_name'), 'Typed')
  assert.equal((await submit(component)).to_concept_name, 'Typed')
})

test('a name typed before its concept goes when the concept entered after it is replaced', async () => {
  const component = form({selectedConcepts: [OTHER]})
  await answer()
  type(component, 'to_concept_name', 'Typed')
  type(component, 'to_concept_url', PUBLIC.url)
  leave(component, 'to_concept_url')
  assert.equal((await submit(component)).to_concept_name, 'Typed')
  type(component, 'to_concept_url', PRIVATE.url)
  leave(component, 'to_concept_url')
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
})

test('an escaped slash in a code is not the slash at the end of a URL', async () => {
  const component = edit({to_concept_url: `${SOURCE_URL}concepts/A/`, to_source_url: SOURCE_URL, to_concept_code: 'A', to_concept_name: 'Typed'})
  type(component, 'to_concept_url', `${SOURCE_URL}concepts/A%2F`)
  type(component, 'to_concept_code', 'A/')
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
})

test('editing a mapping: a name saved with a source and code goes when the source changes and the code is cleared', async () => {
  const component = byCode()
  type(component, 'to_source_url', '/orgs/Other/sources/Other/')
  type(component, 'to_concept_code', '')
  assert.equal(box(component, 'to_concept_name'), '')
  assert.equal('to_concept_name' in await submit(component), false)
})

test('editing a mapping: a name saved with a source and code stays when the code is cleared, as the saved one is kept', async () => {
  const component = byCode()
  type(component, 'to_concept_code', '')
  assert.equal(box(component, 'to_concept_name'), 'Typed')
  assert.equal((await submit(component)).to_concept_name, 'Typed')
})

test('a name typed before its concept stays with the concept it was saved with, though saved from the keyboard', async () => {
  const component = form({selectedConcepts: [OTHER]})
  await answer()
  type(component, 'to_concept_name', 'Typed')
  type(component, 'to_concept_url', PUBLIC.url)
  assert.equal((await submit(component)).to_concept_name, 'Typed')
  type(component, 'to_concept_url', PRIVATE.url)
  leave(component, 'to_concept_url')
  assert.equal(box(component, 'to_concept_name'), '')
  const payload = await submit(component)
  assert.equal(payload.to_concept_url, PRIVATE.url)
  assert.equal('to_concept_name' in payload, false)
})
