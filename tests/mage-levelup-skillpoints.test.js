'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213170000_fix_retroactive_skill_points_floor.sql'), 'utf8');

test('a ficha calcula pontos retroativos pela diferença real após o mínimo de 1 ponto por nível', () => {
  assert.match(ficha, /function dnd35LevelupSkillPointBudget\(classPoints,oldModifier,newModifier,currentLevel,isHuman\)/);
  assert.match(ficha, /dnd35LevelupSkillPointBudget\(state\.classe\.pericias_por_nivel,oldInt,plannedInt,currentLevel/);
});

test('o servidor usa a mesma regra de mínimo ao recalcular pontos retroativos', () => {
  assert.match(migration, /GREATEST\(1,COALESCE\(v_class\.pericias_por_nivel,0\)\+v_int_mod\)/);
  assert.match(migration, /GREATEST\(1,COALESCE\(v_class\.pericias_por_nivel,0\)\+v_int_mod_old\)/);
  assert.match(migration, /\)\*v_level;/);
});

test('aumentar INT de -2 para -1 não cria pontos retroativos além do mínimo de 1', () => {
  const helper = ficha.match(/function dnd35LevelupSkillPointBudget[\s\S]*?\n  \}/)[0];
  const sandbox = {};
  vm.runInNewContext(helper + '\\nglobalThis.budget = dnd35LevelupSkillPointBudget;', sandbox);
  assert.equal(sandbox.budget(2, -2, -1, 3, false), 1);
});

test('aumentar INT de -1 para 0 gera pontos retroativos quando o total por nível realmente aumenta', () => {
  const helper = ficha.match(/function dnd35LevelupSkillPointBudget[\s\S]*?\n  \}/)[0];
  const sandbox = {};
  vm.runInNewContext(helper + '\\nglobalThis.budget = dnd35LevelupSkillPointBudget;', sandbox);
  assert.equal(sandbox.budget(2, -1, 0, 3, false), 5);
  assert.equal(sandbox.budget(2, -1, 0, 3, true), 6);
});
