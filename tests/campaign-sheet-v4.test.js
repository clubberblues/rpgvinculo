'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const ficha = fs.readFileSync(path.join(root, 'ficha.html'), 'utf8');
const equipmentMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261215023543_srd35_campaign_arcane_experience_v1.sql'),
  'utf8'
);
const wizardMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261215225839_srd35_secure_wizard_spell_copy_approval.sql'),
  'utf8'
);

test('ficha de campanha usa composição compacta com arte e sete tópicos', () => {
  assert.match(ficha, /dnd35-campaign-sheet-v4/);
  assert.match(ficha, /dnd35-v4-portrait/);
  for (const topic of ['attributes', 'skills', 'feats', 'magic', 'equipment', 'combat', 'features']) {
    assert.match(ficha, new RegExp("id:'" + topic + "'"));
  }
  assert.match(ficha, /dnd35-v4-overlay/);
});

test('as escolhas de progressão aparecem nos tópicos de atributo, perícia e talento', () => {
  assert.match(ficha, /levelupSections=\{/);
  assert.match(ficha, /attributes:nextLevel%4===0/);
  assert.match(ficha, /skills:'<section class="dnd35-levelup/);
  assert.match(ficha, /feats:featCount\?/);
  assert.match(ficha, /data-lu-skill-step/);
  assert.match(ficha, /data-lu-attribute-delta/);
  assert.match(ficha, /data-lu-feat/);
});

test('entregas do Mestre são carregadas e notificadas no tópico de equipamento', () => {
  assert.match(ficha, /from\('srd_character_equipment'\)/);
  assert.match(ficha, /from\('srd_equipment'\)/);
  assert.match(ficha, /id:'equipment',label:'Equipamento'/);
  assert.match(ficha, /state\.equipmentGrantPending/);
  assert.match(ficha, /srd35_marcar_entregas_equipamento_vistas/);
  assert.match(equipmentMigration, /ch\.user_id=v_user/);
  assert.match(equipmentMigration, /equipment_grants_seen_at/);
});

test('cópia de magia não é aprovada pelo jogador no cliente', () => {
  assert.match(ficha, /srd35_aprovar_copia_magia_mago/);
  assert.match(ficha, /data-grimoire-copy-approve/);
  assert.match(wizardMigration, /CREATE TABLE IF NOT EXISTS public\.srd_character_spellbook_copy_approvals/);
  assert.match(wizardMigration, /public\.my_role\(p_campaign_id\) IS DISTINCT FROM 'GM'/);
  assert.match(wizardMigration, /Somente o Mestre pode aprovar a cópia/);
  assert.match(wizardMigration, /FROM public\.srd_character_spellbook_copy_approvals approval/);
  assert.doesNotMatch(wizardMigration, /gm_approved/);
});

test('cada nível do Mago pode manter zero ou registrar exatamente duas magias gratuitas', () => {
  assert.match(wizardMigration, /jsonb_array_length\(v_learned_entry\) NOT IN \(0,2\)/);
  assert.match(wizardMigration, /aprendidas_por_nivel/);
  assert.match(wizardMigration, /aprendidas_por_copia/);
});

test('preparação do Mago distingue espaço comum e espaço da escola especializada', () => {
  assert.match(ficha, /data-spell-track/);
  assert.match(ficha, /trackSelect&&trackSelect.value==='special'/);
  assert.match(wizardMigration, /'source_track',v_source_track/);
  assert.match(wizardMigration, /v_source_track='special'/);
  assert.match(wizardMigration, /v_special_prepared/);
  assert.match(wizardMigration, /O espaço adicional exige uma magia da escola de especialização do Mago/);
});


test('nova linguagem visual usa superfície transparente, linhas e navegação tipográfica', () => {
  assert.match(ficha, /VINCULO_CAMPAIGN_SHEET_CLEAN/);
  assert.match(ficha, /background:transparent!important/);
  assert.match(ficha, /grid-template-areas:"art details" "nav nav"/);
  assert.match(ficha, /backdrop-filter:blur\(12px\)/);
  assert.match(ficha, /dnd35-magic-school-line/);
  assert.match(ficha, /label:'Magias'/);
  assert.match(ficha, /ARTE DO AVENTUREIRO/);
});

 
test('interface nova usa painéis próprios e não injeta os renderizadores legados nos tópicos', () => {
  assert.match(ficha, /VINCULO_EXPERIENCE_INTERFACE/);
  assert.match(ficha, /VINCULO_GRIMOIRE_EXPERIENCE/);
  assert.match(ficha, /Vínculo Character Experience/);
  assert.match(ficha, /data-game-sheet-panel=/);
  assert.match(ficha, /vx-entry/);
  assert.match(ficha, /data-grimoire-open>ABRIR GRIMÓRIO/);
  assert.match(ficha, /gameGrimoireModal/);
  assert.doesNotMatch(ficha, /\['skills','Perícias',[^\n]*reviewSkillView\.html/);
  assert.doesNotMatch(ficha, /\['equipment','Equipamentos e objetos',dnd35EquipmentMarkup\(state\)\]/);
});
