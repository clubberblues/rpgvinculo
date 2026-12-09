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
const raceDataStart = source.indexOf('const WIZARD_RACE_LANGUAGES=');
assert.notEqual(raceDataStart, -1);
const raceDataEnd = source.indexOf('};', raceDataStart) + 2;
const raceData = source.slice(raceDataStart, raceDataEnd);
const sandbox = {
  normalizeSkillName(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
};
vm.createContext(sandbox);
vm.runInContext(raceData + '\n' + extractFunction('wizardLanguageRules') + '\nglobalThis.rules = wizardLanguageRules;', sandbox);

test('Elfo recebe idiomas automáticos e opções adicionais raciais oficiais', () => {
  const catalog = ['Comum','Élfico','Dracônico','Gnoll','Gnômico','Goblin','Orc','Silvestre','Druídico'].map(nome => ({ nome, is_secret: nome === 'Druídico' }));
  const result = sandbox.rules({ id: 'elfo' }, catalog, 2);
  assert.deepEqual(Array.from(result.automatic), ['Comum','Élfico']);
  assert.deepEqual(Array.from(result.options), ['Dracônico','Gnoll','Gnômico','Goblin','Orc','Silvestre']);
  assert.equal(result.count, 2);
});

test('Mago pode escolher Dracônico mesmo quando não consta nos idiomas adicionais da raça', () => {
  const catalog = ['Comum','Anão','Gigante','Gnômico','Goblin','Orc','Terrano','Subcomum','Dracônico'].map(nome => ({ nome, is_secret: false }));
  const result = sandbox.rules({ id: 'anao' }, catalog, 1);
  assert.ok(Array.from(result.options).includes('Dracônico'));
  assert.ok(!Array.from(result.options).includes('Comum'));
});

test('Humano pode escolher qualquer idioma oficial não secreto', () => {
  const catalog = ['Comum','Élfico','Dracônico','Druídico'].map(nome => ({ nome, is_secret: nome === 'Druídico' }));
  const result = sandbox.rules({ id: 'humano' }, catalog, 1);
  assert.deepEqual(Array.from(result.options), ['Élfico','Dracônico']);
});

test('modificador negativo de Inteligência não concede idiomas adicionais', () => {
  const catalog = ['Comum','Élfico','Dracônico'].map(nome => ({ nome, is_secret: false }));
  const result = sandbox.rules({ id: 'elfo' }, catalog, -1);
  assert.equal(result.count, 0);
});

test('a criação exige que a escolha de familiar seja válida apenas quando preenchida', () => {
  assert.match(source, /if\(wizardFeatures\.familiar&&!familiarIds\.has\(wizardFeatures\.familiar\)\)/);
  assert.match(source, /A definir durante a campanha/);
});

test('a criação persiste idiomas no campo estruturado consumido pela ficha salva', () => {
  assert.match(source, /idiomas_conhecidos:wizardLanguagePayload\(\)/);
  assert.match(source, /function wizardLanguagePayload\(/);
});

test('as sete raças possuem idiomas automáticos e opções adicionais corretos para o Mago', () => {
  const catalog = [
    ['Abissal',false],['Anão',false],['Aquan',false],['Auran',false],['Celestial',false],
    ['Comum',false],['Dracônico',false],['Druídico',true],['Élfico',false],['Gigante',false],
    ['Gnoll',false],['Gnômico',false],['Goblin',false],['Halfling',false],['Ígneo',false],
    ['Infernal',false],['Orc',false],['Silvestre',false],['Subcomum',false],['Terrano',false]
  ].map(([nome,is_secret]) => ({ nome, is_secret }));
  const expected = {
    anao: { automatic: ['Comum','Anão'], options: ['Dracônico','Gigante','Gnômico','Goblin','Orc','Terrano','Subcomum'] },
    elfo: { automatic: ['Comum','Élfico'], options: ['Dracônico','Gnoll','Gnômico','Goblin','Orc','Silvestre'] },
    gnomo: { automatic: ['Comum','Gnômico'], options: ['Dracônico','Anão','Élfico','Gigante','Goblin','Orc'] },
    halfling: { automatic: ['Comum','Halfling'], options: ['Dracônico','Anão','Élfico','Gnômico','Goblin','Orc'] },
    humano: { automatic: ['Comum'], options: catalog.filter(x => !x.is_secret && x.nome !== 'Comum').map(x => x.nome) },
    'meio-elfo': { automatic: ['Comum','Élfico'], options: catalog.filter(x => !x.is_secret && !['Comum','Élfico'].includes(x.nome)).map(x => x.nome) },
    'meio-orc': { automatic: ['Comum','Orc'], options: ['Dracônico','Gigante','Gnoll','Goblin','Abissal'] }
  };
  for (const [raceId, rule] of Object.entries(expected)) {
    const actual = sandbox.rules({ id: raceId }, catalog, 2);
    assert.deepEqual(Array.from(actual.automatic).sort(), rule.automatic.slice().sort(), raceId + ' automatic');
    assert.deepEqual(Array.from(actual.options).sort(), rule.options.slice().sort(), raceId + ' options');
    assert.equal(actual.count, 2, raceId + ' INT bonus');
  }
});
