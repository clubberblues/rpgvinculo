'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'mage-creation-v2.js'), 'utf8');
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
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(extractFunction('wizardFichaIdentity') + '\nglobalThis.convert = wizardFichaIdentity;', sandbox);

test('Mago salva especialização e escolas proibidas no formato consumido pela ficha', () => {
  const result = sandbox.convert({ specialization: 'evocation', prohibited: ['illusion', 'necromancy'] }, {});
  assert.equal(result.wizard_specialization, 'evocation');
  assert.deepEqual(Array.from(result.wizard_prohibited_schools), ['illusion', 'necromancy']);
});

test('Mago generalista é convertido para o identificador universalista da ficha', () => {
  const result = sandbox.convert({ specialization: 'generalist', prohibited: [] }, {});
  assert.equal(result.wizard_specialization, 'universalista');
  assert.deepEqual(Array.from(result.wizard_prohibited_schools), []);
});

test('familiar, proximidade e Prontidão são persistidos com os campos esperados', () => {
  const result = sandbox.convert({ familiar: 'toad' }, { withinMile: true, withinArmReach: true });
  assert.equal(result.familiar_id, 'toad');
  assert.equal(result.familiar_proximo, true);
  assert.equal(result.familiar_alertness, true);
  assert.equal(result.familiar_pv_aplicado, true);
});

test('condições visuais de falcão e coruja usam os identificadores da ficha salva', () => {
  assert.equal(sandbox.convert({ familiar: 'hawk' }, { lighting: 'bright' }).familiar_vision_condition, 'bright');
  assert.equal(sandbox.convert({ familiar: 'owl' }, { lighting: 'shadows' }).familiar_vision_condition, 'dim');
  assert.equal(sandbox.convert({ familiar: 'owl' }, { lighting: 'normal' }).familiar_vision_condition, '');
});

test('ausência de familiar não cria benefícios nem escolhas de escola', () => {
  const result = sandbox.convert({ specialization: 'generalist', prohibited: [], familiar: '' }, {});
  assert.equal(result.familiar_id, '');
  assert.equal(result.familiar_alertness, false);
  assert.equal(result.familiar_vision_condition, '');
  assert.equal(result.familiar_pv_aplicado, false);
});

test('Mago pode seguir sem divindade, pois a classe não exige culto', () => {
  assert.doesNotMatch(source, /if\(!identity\.deity\)\{showError\('Escolha uma divindade/);
  assert.match(source, /Sem divindade específica/);
});
