'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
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
  dnd35Objeto(value) {
    if (typeof value === 'string') { try { return JSON.parse(value); } catch { return {}; } }
    return value || {};
  },
  dnd35Norm(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  },
  window: { DND35RaceRules: { get(race) {
    const id = race && race.id || race;
    return { conditional: { illusionDc: id === 'gnomo' ? 1 : 0 } };
  } } }
};
vm.createContext(sandbox);
const functions = [
  'dnd35FeatParamNorm',
  'dnd35SpellSchoolKey',
  'dnd35SpellSchoolNamePt',
  'dnd35SavedFeatRecords',
  'dnd35HasFeatParameter',
  'dnd35SpellDcBonuses'
].map(extractFunction).join('\n');
vm.runInContext(functions + '\nglobalThis.saved = dnd35SavedFeatRecords; globalThis.hasParameter = dnd35HasFeatParameter; globalThis.bonuses = dnd35SpellDcBonuses;', sandbox);

test('parâmetros de talentos da identidade são recuperados quando sheet.talentos contém só IDs', () => {
  const state = {
    sheet: { talentos: ['srd35_feat_spell_focus', 'srd35_feat_scribe_scroll'] },
    identidade: {
      talentos_detalhados: [{ id: 'srd35_feat_spell_focus', parametro: 'Ilusão' }],
      talentos_automaticos_classe: [{ id: 'srd35_feat_scribe_scroll' }]
    }
  };
  const result = sandbox.saved(state);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'srd35_feat_spell_focus');
  assert.equal(result[0].parametro, 'Ilusão');
  assert.equal(result[1].id, 'srd35_feat_scribe_scroll');
  assert.equal(result[1].origem, 'class_feature');
});

test('Foco em Magia acrescenta +1 à CD somente na escola escolhida', () => {
  const state = {
    raca: { id: 'humano' },
    sheet: { talentos: ['srd35_feat_spell_focus'] },
    identidade: { talentos_detalhados: [{ id: 'srd35_feat_spell_focus', parametro: 'Ilusão' }] }
  };
  assert.equal(sandbox.bonuses(state, 'illusion').total, 1);
  assert.equal(sandbox.bonuses(state, 'evocation').total, 0);
});

test('Foco em Magia Maior soma +1 adicional quando corresponde à mesma escola', () => {
  const state = {
    raca: { id: 'humano' },
    sheet: { talentos: ['srd35_feat_spell_focus', 'srd35_feat_greater_spell_focus'] },
    identidade: { talentos_detalhados: [
      { id: 'srd35_feat_spell_focus', parametro: 'Ilusão' },
      { id: 'srd35_feat_greater_spell_focus', parametro: 'Ilusão' }
    ] }
  };
  const result = sandbox.bonuses(state, 'illusion');
  assert.equal(result.total, 2);
  assert.deepEqual(Array.from(result.labels), ['Foco em Magia +1', 'Foco em Magia Maior +1']);
});

test('Gnomo recebe +1 adicional na CD de magias da escola Ilusão', () => {
  const state = { raca: { id: 'gnomo' }, sheet: { talentos: [] }, identidade: {} };
  assert.equal(sandbox.bonuses(state, 'illusion').total, 1);
  assert.equal(sandbox.bonuses(state, 'abjuration').total, 0);
});

test('Foco em Magia e bônus racial de Gnomo se acumulam na CD de Ilusão', () => {
  const state = {
    raca: { id: 'gnomo' },
    sheet: { talentos: ['srd35_feat_spell_focus'] },
    identidade: { talentos_detalhados: [{ id: 'srd35_feat_spell_focus', parametro: 'Ilusão' }] }
  };
  assert.equal(sandbox.bonuses(state, 'illusion').total, 2);
});

test('escola Evocação em português corresponde ao identificador de escola do catálogo', () => {
  assert.match(source, /'evocation':'evocacao'/);
  const state = {
    raca: { id: 'humano' },
    sheet: { talentos: ['srd35_feat_spell_focus'] },
    identidade: { talentos_detalhados: [{ id: 'srd35_feat_spell_focus', parametro: 'Evocação' }] }
  };
  assert.equal(sandbox.bonuses(state, 'evocation').total, 1);
});

test('talentos repetíveis reconhecem qualquer seleção anterior com o mesmo parâmetro', () => {
  const records = [
    { id: 'srd35_feat_spell_focus', parametro: 'Ilusão' },
    { id: 'srd35_feat_spell_focus', parametro: 'Evocação' }
  ];
  assert.equal(sandbox.hasParameter(records, 'srd35_feat_spell_focus', 'Evocação'), true);
  assert.equal(sandbox.hasParameter(records, 'srd35_feat_spell_focus', 'Ilusão'), true);
  assert.equal(sandbox.hasParameter(records, 'srd35_feat_spell_focus', 'Adivinhação'), false);
});

test('a ficha salva renderiza os talentos a partir dos detalhes preservados na identidade', () => {
  assert.match(source, /dnd35SavedFeatRecords\(state\)\.filter/);
  assert.match(source, /Escolha: '\+esc\(parameter\)/);
  assert.match(source, /dnd35SpellDcBonuses\(state,schoolKey\)/);
});
