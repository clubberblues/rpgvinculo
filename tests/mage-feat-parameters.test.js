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
const sandbox = {
  normalizeSkillName(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
};
vm.createContext(sandbox);
const code = [
  extractFunction('featParameterKey'),
  extractFunction('featParameterTypeErrors'),
  extractFunction('featParameterPrerequisiteErrors'),
  'globalThis.schoolErrors = featParameterTypeErrors;',
  'globalThis.prerequisiteErrors = featParameterPrerequisiteErrors;'
].join('\n');
vm.runInContext(code, sandbox);

test('Foco em Magia aceita as oito escolas selecionadas em português', () => {
  const schools = ['Abjuração','Conjuração','Adivinhação','Encantamento','Evocação','Ilusão','Necromancia','Transmutação'];
  for (const school of schools) {
    assert.deepEqual(Array.from(sandbox.schoolErrors({ parameter_type: 'spell_school' }, school, {})), [], school);
  }
});

test('escola inexistente é recusada como parâmetro de Foco em Magia', () => {
  assert.deepEqual(Array.from(sandbox.schoolErrors({ parameter_type: 'spell_school' }, 'Escola inventada', {})), ['Escolha uma das oito escolas de magia.']);
});

test('Foco em Magia Maior exige Foco em Magia na mesma escola', () => {
  const req = { feat_parameter_matches: ['srd35_feat_spell_focus'] };
  const same = [{ id: 'srd35_feat_spell_focus', parameter: 'Ilusão' }];
  const different = [{ id: 'srd35_feat_spell_focus', parameter: 'Evocação' }];
  assert.deepEqual(Array.from(sandbox.prerequisiteErrors(req, 'Ilusão', same)), []);
  assert.equal(sandbox.prerequisiteErrors(req, 'Ilusão', different).length, 1);
});

test('pré-requisito com parâmetro fixo exige a escolha exata', () => {
  const req = { feat_parameters: { srd35_feat_spell_focus: 'Ilusão' } };
  assert.deepEqual(Array.from(sandbox.prerequisiteErrors(req, 'Ilusão', [{ id: 'srd35_feat_spell_focus', parameter: 'Ilusão' }])), []);
  assert.equal(sandbox.prerequisiteErrors(req, 'Ilusão', [{ id: 'srd35_feat_spell_focus', parameter: 'Evocação' }]).length, 1);
});

test('o validador do Mago executa a verificação de parâmetros dos pré-requisitos', () => {
  assert.match(source, /featParameterPrerequisiteErrors\(req,parameter,featSelections\)/);
});
