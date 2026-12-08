import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const classes = [
  ['barbarian', '../barbarian-creation-v1.js'],
  ['bard', '../bard-creation-v1.js'],
  ['cleric', '../cleric-creation-v1.js'],
  ['druid', '../druid-creation-v1.js'],
  ['fighter', '../fighter-creation-v1.js'],
  ['monk', '../monk-creation-v1.js'],
  ['paladin', '../paladin-creation-v1.js'],
  ['ranger', '../ranger-creation-v1.js'],
  ['rogue', '../rogue-creation-v1.js'],
  ['sorcerer', '../sorcerer-creation-v1.js'],
  ['wizard', '../mage-creation-v2.js'],
];

function extractFunction(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Missing function ${name}`);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\\\') escaped = true;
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
  throw new Error(`Unclosed function ${name}`);
}

function evaluateValidator(classKey, parameter, selections = [], fighterBonusFeat = null) {
  const entry = classes.find(([key]) => key === classKey);
  const source = readFileSync(new URL(entry[1], import.meta.url), 'utf8');
  const declarations = ['normalizeSkillName', 'featParameterKey', 'featParameterTypeErrors']
    .map(name => extractFunction(source, name)).join('\n');
  const sandbox = {
    klass: { class_key: classKey },
    featSelections: selections,
    fighterBonusFeat,
    rules: { isExoticWeapon: () => true },
    visibleSkillCatalog: [],
  };
  vm.createContext(sandbox);
  vm.runInContext(`${declarations}\nglobalThis.validate = (p) => featParameterTypeErrors({parameter_type:'crossbow'}, p, {});`, sandbox);
  return sandbox.validate(parameter);
}

test('light and heavy crossbows are valid for every class except Druid', () => {
  for (const [classKey] of classes) {
    for (const weapon of ['Besta leve', 'Besta pesada']) {
      const errors = evaluateValidator(classKey, weapon);
      assert.equal(errors.length > 0, classKey === 'druid', `${classKey} / ${weapon}`);
    }
  }
});

test('hand crossbow requires Rogue proficiency or Exotic Weapon Proficiency', () => {
  assert.equal(evaluateValidator('rogue', 'Besta de mão').length, 0);
  assert.ok(evaluateValidator('wizard', 'Besta de mão').length > 0);
  assert.equal(evaluateValidator('wizard', 'Besta de mão', [
    { id: 'srd35_feat_exotic_weapon_proficiency', parameter: 'Besta de mão' },
  ]).length, 0);
  assert.equal(evaluateValidator('druid', 'Besta de mão', [
    { id: 'srd35_feat_exotic_weapon_proficiency', parameter: 'Besta de mão' },
  ]).length, 0);
  assert.equal(evaluateValidator('fighter', 'Besta de mão', [], {
    id: 'srd35_feat_exotic_weapon_proficiency', parameter: 'Besta de mão',
  }).length, 0);
});
