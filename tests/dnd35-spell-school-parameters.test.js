'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const scripts = [
  'barbarian-creation-v1.js','bard-creation-v1.js','cleric-creation-v1.js',
  'druid-creation-v1.js','fighter-creation-v1.js','mage-creation-v2.js',
  'monk-creation-v1.js','paladin-creation-v1.js','ranger-creation-v1.js',
  'rogue-creation-v1.js','sorcerer-creation-v1.js'
];
function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing ' + name);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed ' + name);
}
function schoolErrors(filename, school) {
  const source = fs.readFileSync(path.join(root, filename), 'utf8');
  const sandbox = {
    normalizeSkillName(value) {
      return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(source, 'featParameterKey'),
    extractFunction(source, 'featParameterTypeErrors'),
    'globalThis.check = featParameterTypeErrors;'
  ].join('\n'), sandbox);
  return sandbox.check({ parameter_type: 'spell_school' }, school, {});
}

test('as 11 classes aceitam as oito escolas para Foco em Magia e Foco em Magia Maior', () => {
  const schools = ['Abjuração','Conjuração','Adivinhação','Encantamento','Evocação','Ilusão','Necromancia','Transmutação'];
  for (const filename of scripts) {
    for (const school of schools) {
      assert.deepEqual(Array.from(schoolErrors(filename, school)), [], filename + ' / ' + school);
    }
    assert.equal(schoolErrors(filename, 'Escola inventada').length, 1, filename + ' / invalid');
  }
});
