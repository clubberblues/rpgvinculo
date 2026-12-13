'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213152000_allow_spell_mastery_zero_int_mod.sql'), 'utf8');
const spellMasteryMigration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213160000_spell_mastery_pt_names_and_status.sql'), 'utf8');
const parameterMigration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213163000_spell_mastery_parameter_type.sql'), 'utf8');

test('Maestria em Magia considera o modificador de INT após o aumento do nível', () => {
  assert.match(ficha, /masteryCount=Math\.max\(0,plannedInt\)/);
  assert.match(ficha, /parameterAttrs=Object\.assign\(\{\},attrs\)/);
});

test('Maestria em Magia pode ser registrada sem escolhas quando o modificador de INT é zero', () => {
  assert.match(ficha, /paramType==='spell_list'&&masteryCount===0/);
  assert.match(ficha, /não concede magias dominadas com esse modificador/);
  assert.match(migration, /NOT \(v_parameter_type='spell_list' AND GREATEST\(0,v_int_mod\)=0\)/);
  assert.doesNotMatch(migration, /v_int_mod<1/);
});

test('o servidor continua exigindo que cada magia dominada esteja no grimório do Mago', () => {
  assert.match(spellMasteryMigration, /A magia % não consta no grimório deste personagem/);
  assert.match(migration, /cardinality\(v_spell_mastery_ids\)<>GREATEST\(0,v_int_mod\)/);
});

test('Maestria em Magia aceita nomes em português e valida se as magias estão no grimório', () => {
  assert.match(ficha, /nomes das magias já conhecidas no grimório, em português/);
  assert.match(ficha, /knownIds=dnd35SpellState\(state\)\.conhecidas/);
  assert.match(ficha, /dnd35FeatParamNorm\(spell\.nome_pt\)/);
  assert.match(spellMasteryMigration, /spell\.nome_pt/);
  assert.match(migration, /A magia % não consta no grimório deste personagem/);
});

test('o registro de Maestria em Magia exibe corretamente nomes de magias informados em português', () => {
  assert.match(ficha, /dnd35FeatParamNorm\(spell\.nome_pt\)===dnd35FeatParamNorm\(id\)/);
  assert.match(ficha, /Maestria em Magia · escolha/);
});

test('Maestria em Magia deixa de carregar a pendência antiga de implementação', () => {
  assert.match(spellMasteryMigration, /dynamic_prerequisites/);
  assert.match(spellMasteryMigration, /engine_status/);
  assert.match(spellMasteryMigration, /'implemented'/);
});

test('o catálogo informa ao formulário que Maestria em Magia exige a lista de magias', () => {
  assert.match(ficha, /function dnd35FeatParameterType\(feat\)/);
  assert.match(parameterMigration, /\\{parameter_type\\}/);
  assert.match(parameterMigration, /'spell_list'/);
});
