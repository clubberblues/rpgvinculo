'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'mage-creation-v2.js'), 'utf8');
function extractFunction(name) {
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
function createWizard(intelligence, modifier, prohibited = []) {
  const sandbox = {
    spellCatalog: [
      { id: 'cantrip-universal', circulo: 0, escola: 'universal' },
      { id: 'cantrip-illusion', circulo: 0, escola: 'illusion' },
      { id: 'level1-universal', circulo: 1, escola: 'universal' },
      { id: 'level1-illusion', circulo: 1, escola: 'illusion' },
      { id: 'level2-universal', circulo: 2, escola: 'universal' }
    ],
    wizardFeatures: { prohibited },
    result() { return { abilities: { INT: { final: intelligence, modifier } } }; },
    uniqueSpellCatalog(items) { return items; },
    spellSchoolId(spell) { return spell.escola; }
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction('availableWizardSpells'),
    extractFunction('requiredFirstLevelSpells'),
    'globalThis.available = availableWizardSpells;',
    'globalThis.required = requiredFirstLevelSpells;'
  ].join('\n'), sandbox);
  return sandbox;
}

test('INT 8 não permite aprender truques nem magias de 1º círculo', () => {
  const wizard = createWizard(8, -1);
  assert.deepEqual(Array.from(wizard.available().map(x => x.id)), []);
  assert.equal(wizard.required(), 0);
});

test('INT 10 permite truques, mas não magias de 1º círculo', () => {
  const wizard = createWizard(10, 0);
  assert.deepEqual(Array.from(wizard.available().map(x => x.id)), ['cantrip-universal','cantrip-illusion']);
  assert.equal(wizard.required(), 0);
});

test('INT 11 permite aprender magias de 1º círculo e exige três escolhas iniciais', () => {
  const wizard = createWizard(11, 0);
  assert.deepEqual(Array.from(wizard.available().map(x => x.id)), ['cantrip-universal','cantrip-illusion','level1-universal','level1-illusion']);
  assert.equal(wizard.required(), 3);
});

test('INT 14 permite cinco magias iniciais de 1º círculo', () => {
  const wizard = createWizard(14, 2);
  assert.equal(wizard.required(), 5);
});

test('escolas proibidas continuam excluídas após aplicar o limite de Inteligência', () => {
  const wizard = createWizard(11, 0, ['illusion']);
  assert.deepEqual(Array.from(wizard.available().map(x => x.id)), ['cantrip-universal','level1-universal']);
});
