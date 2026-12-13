'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261213170000_fix_retroactive_skill_points_floor.sql'), 'utf8');

test('a ficha calcula pontos retroativos pela diferença real após o mínimo de 1 ponto por nível', () => {
  assert.match(ficha, /pointsPerLevel=Math\.max\(1,Number\(state\.classe\.pericias_por_nivel\|\|0\)\+plannedInt\)/);
  assert.match(ficha, /oldPointsPerLevel=Math\.max\(1,Number\(state\.classe\.pericias_por_nivel\|\|0\)\+oldInt\)/);
  assert.match(ficha, /Math\.max\(0,pointsPerLevel-oldPointsPerLevel\)\*currentLevel/);
});

test('o servidor usa a mesma regra de mínimo ao recalcular pontos retroativos', () => {
  assert.match(migration, /GREATEST\(1,COALESCE\(v_class\.pericias_por_nivel,0\)\+v_int_mod\)/);
  assert.match(migration, /GREATEST\(1,COALESCE\(v_class\.pericias_por_nivel,0\)\+v_int_mod_old\)/);
  assert.match(migration, /\)\*v_level;/);
});
