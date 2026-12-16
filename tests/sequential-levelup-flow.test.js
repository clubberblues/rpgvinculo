'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const migration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216003000_srd35_sequential_levelup_flow.sql'),
  'utf8'
);
const levelUpRules = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261102232329_srd35_level_up_assistant_v2.sql'),
  'utf8'
);

test('XP desbloqueia níveis pendentes sem mudar o nível efetivo', () => {
  assert.match(migration, /niveis_pendentes=GREATEST\(0,p_target_level-v_current_level\)/);
  assert.doesNotMatch(migration, /set nivel=p_target_level/);
  assert.match(migration, /'level',v_current_level,'level_unlocked',p_target_level/);
  assert.match(migration, /'nivel',v_old_level,'nivel_disponivel',v_target_level/);
});

test('a progressão de classe acompanha somente o nível efetivamente concluído', () => {
  assert.match(migration, /values\(v_character\.id,v_class\.id,v_current_level,1,0/);
  assert.match(migration, /for v_class_level in \(v_current_level\+1\)\.\.p_target_level loop/);
  assert.match(levelUpRules, /niveis_pendentes=GREATEST\(0,v_pending-1\)/);
});

test('a conclusão registra decisões do nível e mantém apenas a escolha do grimório pendente', () => {
  assert.match(migration, /'hit_die',jsonb_build_object/);
  assert.match(migration, /'skill_points',COALESCE\(p_skill_ranks/);
  assert.match(migration, /WHERE item->>'key'='wizard_spells'/);
  assert.match(migration, /d\.character_level=v_level/);
});

test('o par de magias gratuitas resolve somente a pendência arcana daquele nível', () => {
  assert.match(migration, /jsonb_array_length\(v_learned_entry\)=2/);
  assert.match(migration, /'wizard_spells',v_learned_entry/);
  assert.match(migration, /WHERE item->>'key'<>'wizard_spells'/);
  assert.match(migration, /d\.character_level=v_required_learning_level/);
});
