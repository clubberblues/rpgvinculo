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
function extractConst(source, name) {
  const start = source.indexOf('const ' + name + '=');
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
      if (depth === 0) return source.slice(start, i + 1) + ';';
    }
  }
  throw new Error('Unclosed ' + name);
}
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
function ageInfoFor(filename, category, age) {
  const source = fs.readFileSync(path.join(root, filename), 'utf8');
  const sandbox = {
    race: { nome: 'Humano' },
    identity: { age, age_category: category }
  };
  vm.createContext(sandbox);
  const code = [
    extractConst(source, 'AGE_THRESHOLDS'),
    ...(source.includes('const WIZARD_STARTING_AGE_DICE=') ? [
      extractConst(source, 'WIZARD_STARTING_AGE_DICE'),
      extractFunction(source, 'minimumStartingAge')
    ] : []),
    extractFunction(source, 'raceAgeThresholds'),
    extractFunction(source, 'ageRange'),
    extractFunction(source, 'ageInfo'),
    'globalThis.getAgeInfo = ageInfo;'
  ].join('\\n');
  vm.runInContext(code, sandbox);
  return sandbox.getAgeInfo();
}

test('as 11 classes aplicam os ajustes cumulativos corretos de idade D&D 3.5', () => {
  for (const filename of scripts) {
    const middle = ageInfoFor(filename, 'Meia-idade', 40);
    const old = ageInfoFor(filename, 'Idoso', 60);
    const venerable = ageInfoFor(filename, 'Venerável', 75);
    assert.deepEqual([middle.physical, middle.mental], [-1, 1], filename + ' meia-idade');
    assert.deepEqual([old.physical, old.mental], [-3, 2], filename + ' idoso');
    assert.deepEqual([venerable.physical, venerable.mental], [-6, 3], filename + ' venerável');
  }
});
