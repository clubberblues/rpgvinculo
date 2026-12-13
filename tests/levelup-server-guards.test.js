'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213142000_require_complete_levelup_choices.sql'), 'utf8');

test('o banco exige duas magias gratuitas em cada nível do Mago após o primeiro', () => {
  assert.match(migration, /FOR v_required_learning_level IN 2\.\.v_level LOOP/);
  assert.match(migration, /jsonb_array_length\(v_learned_entry\) <> 2/);
  assert.match(migration, /O Mago deve registrar exatamente duas magias gratuitas/);
});

test('o banco impede avançar o Mago sem completar o aprendizado dos níveis anteriores', () => {
  assert.match(migration, /FOR v_learning_level IN 2\.\.v_level LOOP/);
  assert.match(migration, /Antes de avançar, registre exatamente duas magias gratuitas/);
});

test('o banco exige gastar todos os pontos de perícia do avanço', () => {
  assert.match(migration, /v_spent<v_skill_points/);
  assert.match(migration, /Distribua todos os pontos de perícia/);
});
