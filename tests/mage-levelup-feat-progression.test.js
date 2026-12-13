'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213170000_fix_retroactive_skill_points_floor.sql'), 'utf8');
const source = ficha.match(/function dnd35LevelupFeatSpec\(state,nextLevel\)[\s\S]*?\n  \}/)[0];
const sandbox = { dnd35Norm: value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() };
vm.runInNewContext(source + '\\nglobalThis.spec = dnd35LevelupFeatSpec;', sandbox);
const wizard = { classe: { id: 'mago', class_key: 'wizard', nome: 'Mago' } };

test('Mago recebe talento geral a cada três níveis e talento adicional nos níveis 5, 10, 15 e 20', () => {
  for (const level of [3, 6, 9, 12, 18]) assert.deepEqual(Array.from(sandbox.spec(wizard, level), x => x.type), ['general']);
  for (const level of [5, 10, 20]) assert.deepEqual(Array.from(sandbox.spec(wizard, level), x => x.type), ['wizard']);
  assert.deepEqual(Array.from(sandbox.spec(wizard, 15), x => x.type), ['general', 'wizard']);
  assert.deepEqual(Array.from(sandbox.spec(wizard, 4), x => x.type), []);
});

test('o servidor exige a mesma progressão de talentos gerais e bônus do Mago', () => {
  assert.match(migration, /IF MOD\(v_next_level,3\)=0 THEN v_general_feats:=1/);
  assert.match(migration, /v_class\.class_key='wizard'.*v_next_level IN \(5,10,15,20\)/);
});
