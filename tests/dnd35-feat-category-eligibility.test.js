'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing ' + name);
  const open = source.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed ' + name);
}

const sandbox = {
  dnd35Objeto(value) {
    return value && typeof value === 'object' ? value : {};
  }
};
vm.createContext(sandbox);
vm.runInContext([
  extractFunction(ficha, 'dnd35InitialFeatAllowed'),
  extractFunction(ficha, 'dnd35LevelupFeatAllowed'),
  'globalThis.initialAllowed = dnd35InitialFeatAllowed;',
  'globalThis.levelupAllowed = dnd35LevelupFeatAllowed;'
].join('\n'), sandbox);

test('criação inicial aceita talentos de todas as categorias quando os requisitos permitem', () => {
  for (const category of ['General', 'Item Creation', 'Metamagic', 'Special']) {
    assert.equal(
      sandbox.initialAllowed({ id: 'example_' + category, requisitos: { type: category } }, 'wizard'),
      true,
      category
    );
  }
  assert.equal(
    sandbox.initialAllowed({ id: 'example_without_type', requisitos: {} }, 'wizard'),
    true
  );
});

test('talentos concedidos automaticamente continuam fora da escolha básica correspondente', () => {
  assert.equal(
    sandbox.initialAllowed({ id: 'srd35_feat_scribe_scroll', requisitos: { type: 'Item Creation' } }, 'wizard'),
    false
  );
  assert.equal(
    sandbox.initialAllowed({ id: 'srd35_feat_improved_unarmed_strike', requisitos: { type: 'General' } }, 'monk'),
    false
  );
  assert.equal(
    sandbox.initialAllowed({ id: 'srd35_feat_improved_unarmed_strike', requisitos: { type: 'General' } }, 'wizard'),
    true
  );
});

test('talento geral recebido no avanço de nível não é limitado ao rótulo General', () => {
  for (const category of ['General', 'Item Creation', 'Metamagic', 'Special']) {
    assert.equal(
      sandbox.levelupAllowed({ id: 'example_' + category, requisitos: { type: category } }, 'general', 3),
      true,
      category
    );
  }
});

test('talentos bônus de Mago aceitam apenas criação de itens, metamágicos e Maestria em Magia', () => {
  for (const category of ['General', 'Item Creation', 'Metamagic', 'Special']) {
    assert.equal(
      sandbox.levelupAllowed({ id: 'example_' + category, requisitos: { type: category } }, 'wizard', 5),
      ['Item Creation', 'Metamagic'].includes(category),
      category
    );
  }
  assert.equal(
    sandbox.levelupAllowed({ id: 'srd35_feat_spell_mastery', requisitos: { type: 'Special' } }, 'wizard', 5),
    true,
    'Maestria em Magia é a exceção expressa'
  );
});

test('filtro da criação usa o validador de exceções de classe, sem filtrar a categoria', () => {
  assert.match(
    ficha,
    /state\.feats\.filter\(function\(f\)\{return dnd35InitialFeatAllowed\(f,classKey\);\}\)/
  );
});
