import { createRequire } from 'node:module'
import { transformFileSync } from '@babel/core'

// Lets a Node test load the app's components as they are; Babel compiles the app's own files for it.
const require = createRequire(import.meta.url)
const loadJS = require.extensions['.js']
const compile = (module, filename) => module._compile(transformFileSync(filename, {
  presets: [['@babel/preset-env', {targets: {node: 'current'}}], '@babel/preset-react'],
  babelrc: false, // eslint-disable-line spellcheck/spell-checker
}).code, filename)
require.extensions['.js'] = (module, filename) => (filename.includes('node_modules') ? loadJS : compile)(module, filename)
require.extensions['.jsx'] = compile // eslint-disable-line spellcheck/spell-checker
require.extensions['.scss'] = require.extensions['.css'] = () => {}

// By path in src: loadComponent('components/mappings/MappingForm')
export const loadComponent = path => require(`../../${path}`).default
