import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const classes = [
  ['Barbarian', '../barbarian-creation-v1.js', 'barbarianExoticWeapon'],
  ['Fighter', '../fighter-creation-v1.js', 'fighterExoticWeapon'],
  ['Paladin', '../paladin-creation-v1.js', 'paladinExoticWeapon'],
  ['Ranger', '../ranger-creation-v1.js', 'rangerExoticWeapon'],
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
  throw new Error(`Unclosed function ${name}`);
}

for (const [className, file, helperName] of classes) {
  test(`${className} validates exotic weapon proficiency parameters without missing dependencies`, () => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    const declarations = ['normalizeSkillName', 'featParameterKey', helperName]
      .map(name => extractFunction(source, name)).join('\n');
    const sandbox = {};
    vm.createContext(sandbox);
    vm.runInContext(`${declarations}\nglobalThis.checkExotic = ${helperName};`, sandbox);
    assert.equal(sandbox.checkExotic('Espada bastarda'), true);
    assert.equal(sandbox.checkExotic('Martelo-gancho gnomo'), true);
    assert.equal(sandbox.checkExotic('Nunchaku'), true);
    assert.equal(sandbox.checkExotic('Bolas'), true);
    assert.equal(sandbox.checkExotic('Kukri'), false);
  });
}


test('Todas as outras classes validam o tipo de arma exótica pelo catálogo comum', () => {
  const sharedValidated = [
    '../bard-creation-v1.js',
    '../cleric-creation-v1.js',
    '../druid-creation-v1.js',
    '../monk-creation-v1.js',
    '../rogue-creation-v1.js',
    '../sorcerer-creation-v1.js',
    '../mage-creation-v2.js',
  ];
  for (const file of sharedValidated) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /type==='weapon_exotic'&&!rules\.isExoticWeapon\(parameter\)/, file);
  }
});
