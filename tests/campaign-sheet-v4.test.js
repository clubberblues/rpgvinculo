'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const ficha = fs.readFileSync(path.join(root, 'ficha.html'), 'utf8');
const mesa = fs.readFileSync(path.join(root, 'mesa.html'), 'utf8');
const equipmentMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261215023543_srd35_campaign_arcane_experience_v1.sql'),
  'utf8'
);
const wizardMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261215225839_srd35_secure_wizard_spell_copy_approval.sql'),
  'utf8'
);
const wizardDailyPreparationMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216031701_srd35_wizard_daily_preparation_rules.sql'),
  'utf8'
);
const wizardStudyMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032026_srd35_wizard_spellbook_study_completion.sql'),
  'utf8'
);
const wizardCastMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032228_srd35_wizard_manual_cast_consumption.sql'),
  'utf8'
);
const wizardRestGateMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032240_srd35_wizard_preparation_requires_rest.sql'),
  'utf8'
);
const wizardRestStateMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032419_srd35_preserve_wizard_spellbook_rest_state.sql'),
  'utf8'
);
const wizardFreshRestMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032625_srd35_wizard_study_requires_fresh_rest.sql'),
  'utf8'
);
const campaignTimeRestMigration = fs.readFileSync(
  path.join(root, 'supabase/migrations/20261216032837_srd35_rest_uses_campaign_time_not_wall_clock.sql'),
  'utf8'
);

test('orçamento de perícias tolera atributos ausentes e usa INT padrão', () => {
  assert.match(ficha, /function dnd35PericiaBudget\\(state, attrs\\) \\{\\s*state = state \\|\\| \\{\\};\\s*attrs = attrs && typeof attrs === 'object' \\? attrs : \\(state\\.criacao \\? dnd35AtributosIniciais\\(state\\.raca, state\\.baseAtributos, state\\.identidade\\) : dnd35Objeto\\(state\\.sheet && state\\.sheet\\.atributos\\)\\);\\s*attrs = attrs \\|\\| \\{\\};/);
  assert.match(ficha, /dnd35Modificador\(Number\(attrs\.INT\) \|\| 10\)/);
});

test('regras de idiomas usam atributos padrão quando o objeto não é fornecido', () => {
  assert.match(ficha, /function dnd35LanguageRules\(state,attrs\)\{\s*state=state\|\|\{\};\s*attrs=attrs&&typeof attrs==='object'\?attrs:dnd35AtributosIniciais\(state\.raca,state\.baseAtributos,state\.identidade\);/);
  assert.match(ficha, /dnd35Modificador\(Number\(attrs\.INT\)\|\|10\)/);
});
test('talentos e progressão de nível toleram atributos ausentes', () => {
  assert.match(ficha, /function dnd35FeatWarnings\(feat, attrs, state, pickIndex, featParameter\) \{\s*state=state\|\|\{\};\s*attrs=attrs&&typeof attrs==='object'\?attrs:dnd35AtributosIniciais\(state.raca,state.baseAtributos,state.identidade\);\s*attrs=attrs\|\|\{\};/);
  assert.match(ficha, /function dnd35LevelupMarkup\(state,attrs\)\{\s*state=state\|\|\{\};\s*state.sheet=state.sheet\|\|\{\};\s*attrs=attrs&&typeof attrs==='object'\?attrs:dnd35Objeto\(state.sheet.atributos\);\s*attrs=attrs\|\|\{\};/);
});


test('dnd35GrimoireAvailability aceita a chamada real sem attrs e deriva INT da ficha', () => {
  const start = ficha.indexOf('function dnd35GrimoireAvailability(state,attrs,charLevel)');
  const end = ficha.indexOf('function dnd35SpellMatchesClass', start);
  assert.ok(start >= 0 && end > start, 'função de disponibilidade do grimório encontrada');
  const source = ficha.slice(start, end) + '\nthis.grimoireAvailability = dnd35GrimoireAvailability;';
  const context = {
    dnd35SpellClassKey: value => /mago|wizard/i.test(String(value || '')) ? 'wizard' : '',
    dnd35SpellClassLabels: () => ['wizard', 'mago'],
    dnd35SpellProgressionCount: (_state, kind, _level, circle) => kind === 'slots_by_level' ? (circle === 0 ? 3 : circle === 1 ? 1 : -1) : 0,
    dnd35SpellBonusSlots: () => 0,
    dnd35Modificador: value => Math.floor((Number(value || 10) - 10) / 2),
    dnd35AtributosIniciais: () => ({FOR:10,DES:10,CON:10,INT:10,SAB:10,CAR:10}),
    dnd35Objeto: value => value && typeof value === 'object' ? value : {}
  };
  vm.runInNewContext(source, context);
  const state = {classe:{id:'mago',nome:'Mago'},sheet:{nivel:1,atributos:{FOR:10,DES:10,CON:10,INT:16,SAB:10,CAR:10}},progressions:[]};
  const result = context.grimoireAvailability(state);
  assert.equal(result.key, 'wizard');
  assert.equal(result.ability, 'INT');
  assert.equal(result.mod, 3);
  const fallback = context.grimoireAvailability({classe:{id:'mago',nome:'Mago'},sheet:{nivel:1},progressions:[]});
  assert.equal(fallback.mod, 0);
  assert.match(ficha, /dnd35GrimoireAvailability\(state\)\.key==='wizard'/);
});

test('ficha segue diagramação de referência em cabeçalho ilustrado e três colunas', () => {
  assert.match(ficha, /vx-reference-hero/);
  assert.match(ficha, /vx-reference-identity/);
  assert.match(ficha, /vx-reference-facts/);
  assert.match(ficha, /vx-reference-vitals/);
  assert.match(ficha, /vx-reference-left/);
  assert.match(ficha, /vx-reference-center/);
  assert.match(ficha, /vx-reference-right/);
  assert.match(ficha, /VINCULO_MAGE_SHEET_LAYOUT_REFINEMENT_20261216/);
  assert.match(ficha, /grid-template-columns:minmax\(240px,\.92fr\) minmax\(270px,1fr\) minmax\(300px,1\.08fr\)/);
  assert.match(ficha, /vx-reference-body>\.vx-topic-skills\{\s*grid-column:1\/-1!important/);
  assert.match(ficha, /background:transparent!important/);
  assert.match(ficha, /pendingLevelup\.attributes/);
  assert.match(ficha, /wizardPendingSpellLevel/);
  assert.match(ficha, /equipmentGrantPending/);
  assert.doesNotMatch(ficha, /<aside class="dnd35-v4-navigation"/);
});



test('dashboard MMORPG mantém atributos, resistências e perícias compactas na coluna de status', () => {
  assert.match(ficha, /VINCULO_MAGE_MMRPG_DASHBOARD_20261216/);
  assert.match(ficha, /vx-mmorpg-dashboard/);
  assert.match(ficha, /vx-skills-compact/);
  assert.match(ficha, /<th>Perícia<\/th>/);
  assert.match(ficha, /title="Graduações">Gr<\/th>/);
  assert.match(ficha, /title="Total">To<\/th>/);
  assert.match(ficha, /vx-skill-investment/);
  assert.match(ficha, /vx-topic-magic/);
  assert.match(ficha, /dnd35-v4-hp/);
});
test('ficha de consulta apresenta resistências e XP dentro do painel de combate', () => {
  assert.doesNotMatch(ficha, /<small>Resistências<\/small><strong>F \/ /);
  assert.match(ficha, /combatItem\('Fortitude'/);
  assert.match(ficha, /combatItem\('Reflexos'/);
  assert.match(ficha, /combatItem\('Vontade'/);
  assert.match(ficha, /vx-combat-xp/);
  assert.match(ficha, /vx-combat-pv/);
  assert.match(ficha, /xpThresholds=\[0,1000,3000,6000,10000,15000/);
  assert.match(ficha, /\.vx-topic-magic/);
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


test('ficha de campanha mantém transparência e não usa menus ou overlays para consultar seções', () => {
  assert.match(ficha, /VINCULO_REFERENCE_SHEET_2026/);
  assert.match(ficha, /vx-reference-body/);
  assert.match(ficha, /vx-reference-left/);
  assert.match(ficha, /vx-reference-center/);
  assert.match(ficha, /vx-reference-right/);
  assert.match(ficha, /background:transparent!important/);
  assert.doesNotMatch(ficha, /<aside class="dnd35-v4-navigation"/);
  assert.doesNotMatch(ficha, /data-game-sheet-overlay hidden/);
});

 
test('atributos, perícias e combate são apresentados em tabelas compactas sem acordeões', () => {
  assert.match(ficha, /vx-data-table/);
  assert.match(ficha, /Classe de Armadura/);
  assert.match(ficha, /Desprevenido/);
  assert.match(ficha, /gameSkillRows/);
  assert.doesNotMatch(ficha, /<details class="vx-entry"/);
  assert.match(ficha, /class="vx-magic-grimoire-open" data-vx-open-grimoire/);
});

test('modal da mesa usa fundo translúcido, blur e iframe sem moldura', () => {
  assert.match(mesa, /backdrop-filter:blur\(14px\)/);
  assert.match(mesa, /background:transparent;box-shadow:none;overflow:hidden/);
  assert.match(mesa, /allowtransparency/);
  assert.match(mesa, /border:0;background:transparent/);
});


test('tabela de perícias apresenta catálogo completo, inclusive perícias sem graduação', () => {
  assert.match(ficha, /var gameSkillRanks=/);
  assert.match(ficha, /gameSkillRows=/);
  assert.match(ficha, /gameSkillEntries\.slice\(0,gameSkillMid\)/);
  assert.match(ficha, /gameSkillEntries\.slice\(gameSkillMid\)/);
  assert.match(ficha, /vx-skills-columns/);
  assert.doesNotMatch(ficha, /if\(rank<=0&&!isClass\)return ''/);
});


test('descrições longas de talentos e magias ficam recolhidas até clicar no nome', () => {
  assert.match(ficha, /vx-entry-disclosure/);
  assert.match(ficha, /<details class="vx-inline-disclosure"><summary>/);
  assert.match(ficha, /vx-entry-description/);
  assert.match(ficha, /dnd35FeatDescriptionPt\(feat\)/);
  assert.match(ficha, /dnd35SpellDescriptionPt\(sp\)/);
  assert.match(ficha, /data-spell-card/);
  assert.match(ficha, /dnd35SpellDescriptionPt\(sp\)/);
  assert.match(ficha, /dnd35SpellFieldValuePt/);
  assert.doesNotMatch(ficha, /<th>Magia<\/th><th>Escola<\/th><th>Círculo<\/th><th>Descrição<\/th>/);
});


test('características raciais e habilidades de classe recolhem descrições até o clique', () => {
  assert.match(ficha, /gameRacialFeatureRows/);
  assert.match(ficha, /vx-class-intro/);
  assert.match(ficha, /Sobre as habilidades da classe/);
  assert.match(ficha, /gameClassFeatureMarkup/);
  assert.match(ficha, /vx-inline-disclosure/);
  assert.match(ficha, /dnd35ClassFeaturesMarkup\(state\)\.replace/);
});

test('características raciais e de classe recolhem descrições até clique no nome', () => {
  assert.match(ficha, /var gameRacialFeatureRows=.*?<details class="vx-inline-disclosure"><summary>/s);
  assert.match(ficha, /vx-entry-description/);
  assert.match(ficha, /vx-class-intro/);
  assert.match(ficha, /<summary>\$1<\/summary><div class="vx-entry-description">\$2<\/div>/);
  assert.match(ficha, /vx-feature-level/);
  assert.match(ficha, /vx-class-feature-heading/);
  assert.match(ficha, /\.vx-topic-features \.vx-inline-disclosure>summary\{display:list-item;cursor:pointer/);
});

test('ficha exibe área dedicada às magias preparadas e abre preparação do grimório', () => {
  assert.match(ficha, /vx-prepared-area/);
  assert.match(ficha, /Magias preparadas/);
  assert.doesNotMatch(ficha, /data-grimoire-prepare-open/);
  assert.match(ficha, /data-vx-open-grimoire>Abrir Grimório/);
  assert.match(ficha, /data-grimoire-stage="prepare"/);
  assert.match(ficha, /Preparar e organizar/);
  assert.match(ficha, /state\.grimoireStage='book'/);
  assert.match(ficha, /function gameSpellDamageLabel\(sp\)/);
  assert.match(ficha, /vx-prepared-spell/);
});


test('Mago controla espaços diários, descanso, estudo e consumo sem substituir magias já gastas', () => {
  assert.match(ficha, /wizardCanAddPreparation/);
  assert.match(ficha, /wizardCanReorganize/);
  assert.match(ficha, /wizardPreparedAt<=wizardRestAt/);
  assert.match(ficha, /wizardCanAddPreparation=!creating&&wizardRestAt>0/);
  assert.match(ficha, /magias_descanso_em/);
  assert.match(ficha, /magias_preparacao_em/);
  assert.match(ficha, /magias_estudo_pendente/);
  assert.match(ficha, /data-daily-level/);
  assert.match(ficha, /data-daily-cell/);
  assert.match(ficha, /Prontas: /);
  assert.match(ficha, /Gastas: /);
  assert.match(ficha, /Livres: /);
  assert.match(ficha, /Descanso longo · 8 horas/);
  assert.match(ficha, /1 hora por interrupção/);
  assert.match(ficha, /última hora antes de preparar as magias deve ser ininterrupta/);
  assert.match(ficha, /tempo da campanha/);
  assert.match(ficha, /o Mestre confirma quando ele passou/);
  assert.match(ficha, /data-grimoire-study/);
  assert.match(ficha, /Concluir estudo do grimório/);
  assert.match(ficha, /state\.grimoireStage==='prepare'/);
  assert.match(ficha, /srd35_confirmar_estudo_grimorio_mago/);
  assert.match(ficha, /data-wizard-cast/);
  assert.match(ficha, /var gameIsWizard=dnd35GrimoireAvailability\(state\)\.key==='wizard'/);
  assert.match(ficha, /vx-prepared-spell button:disabled/);
  assert.match(ficha, /srd35_consumir_magia_preparada_mago/);
  assert.match(ficha, /o espaço correspondente é consumido automaticamente/);
  assert.doesNotMatch(ficha, /Sem bloqueios de descanso, limites diários ou consumo automático/);
  assert.match(wizardDailyPreparationMigration, /magias_preparacao_em timestamptz/);
  assert.match(wizardDailyPreparationMigration, /primeira preparação diária/);
  assert.match(wizardDailyPreparationMigration, /Magias já preparadas não podem ser removidas ou substituídas/);
  assert.match(wizardDailyPreparationMigration, /v_class<>'druid'/);
  assert.match(wizardDailyPreparationMigration, /COALESCE\(v_state,'\{\}'::jsonb\)/);
  assert.match(wizardStudyMigration, /magias_estudo_pendente boolean NOT NULL DEFAULT true/);
  assert.match(wizardStudyMigration, /srd35_confirmar_estudo_grimorio_mago/);
  assert.match(wizardStudyMigration, /precisa concluir o estudo do grimório após o descanso/);
  assert.match(wizardStudyMigration, /magias_estudo_pendente=false/);
  assert.match(wizardCastMigration, /srd35_consumir_magia_preparada_mago/);
  assert.match(wizardCastMigration, /jsonb_build_object\('expended',true\)/);
  assert.match(wizardCastMigration, /magias_estudo_pendente/);
  assert.match(wizardRestGateMigration, /magias_descanso_em IS NULL OR v_sheet\.magias_preparacao_em IS NULL/);
  assert.match(wizardRestStateMigration, /v_state\|\|jsonb_build_object/);
  assert.match(wizardRestStateMigration, /v_spell_state\|\|jsonb_build_object/);
  assert.match(wizardRestStateMigration, /magias_estudo_pendente=\(v_class_key='wizard'\)/);
  assert.match(wizardFreshRestMigration, /magias_descanso_em=NULL/);
  assert.match(wizardFreshRestMigration, /v_sheet\.magias_preparacao_em>v_sheet\.magias_descanso_em/);
  assert.match(campaignTimeRestMigration, /tempo ficcional da campanha/);
  assert.doesNotMatch(campaignTimeRestMigration, /8 hours entre descansos/);
});


test('grimório da ficha de campanha usa um único acesso para consultar, aprender e preparar', () => {
  assert.match(ficha, /data-vx-open-grimoire>Abrir Grimório/);
  assert.doesNotMatch(ficha, /data-grimoire-prepare-open/);
  assert.match(ficha, /data-grimoire-stage="book"/);
  assert.match(ficha, /data-grimoire-stage="learn"/);
  assert.match(ficha, /data-grimoire-stage="prepare"/);
  assert.match(ficha, /data-spell-prepared-add/);
  assert.match(ficha, /dnd35SpellDescriptionPt\(sp\)/);
  assert.match(ficha, /dnd35SpellFieldValuePt/);
  assert.match(ficha, /data-daily-level/);
});

test('perícias exibem em colunas todos os componentes do total', () => {
  for (const heading of ['Perícia','Graduações','Modificador de atributo','Bônus de perícia de classe','Bônus racial','Bônus de talento','Bônus de sinergia','Penalidade de armadura','Total']) {
    assert.ok(ficha.includes('title="' + heading + '"') || ficha.includes('<th>' + heading + '</th>'), 'coluna ' + heading + ' presente');
  }
  assert.match(ficha, /gameSkillEntries\.slice\(0,gameSkillMid\)/);
  assert.match(ficha, /gameSkillEntries\.slice\(gameSkillMid\)/);
  assert.match(ficha, /total=rank\+mod\+classBonus\+racial\+featBonus\+synergy\.total-armor/);
  assert.match(ficha, /vx-skills-columns/);
  assert.match(ficha, /vx-skill-investment/);
});
test('painel de Combate abre a composição calculada de cada indicador', () => {
  for (const marker of ['hpFormula','caFormula','initiativeFormula','speedFormula','babFormula']) {
    assert.ok(ficha.includes(marker), marker + ' definido');
  }
  assert.match(ficha, /class="vx-combat-detail/);
  assert.match(ficha, /class="vx-combat-popover"/);
  assert.match(ficha, /<summary>/);
  assert.match(ficha, /PV-base registrado pela progressão de Dados de Vida e Constituição/);
  assert.match(ficha, /Modificador de Destreza/);
  assert.match(ficha, /Deslocamento racial/);
  assert.match(ficha, /Progressão de BBA da classe/);
  assert.match(ficha, /combatItem\('CA de toque'/);
  assert.match(ficha, /combatItem\('CA desprevenido'/);
  assert.match(ficha, /combatItem\('Agarrar'/);
});

test('ficha usa três colunas iguais com Identificação central, arte e Combate à esquerda e Perícias à direita', () => {
  const body = ficha.slice(ficha.indexOf('var campaignSheetHtml'), ficha.indexOf("var heroHtml"));
  const left = body.slice(body.indexOf('vx-reference-left'), body.indexOf('vx-reference-center'));
  const center = body.slice(body.indexOf('vx-reference-center'), body.indexOf('vx-reference-right'));
  const right = body.slice(body.indexOf('vx-reference-right'), body.indexOf('vx-progression-inline'));
  assert.ok(left.indexOf('vx-adventurer-art') < left.indexOf('combatPanel'));
  assert.ok(left.indexOf('combatPanel') < left.indexOf('vx-topic-features'));
  assert.ok(center.indexOf('identityPanel') < center.indexOf('vx-ability-band'));
  assert.ok(center.indexOf('vx-ability-band') < center.indexOf('vx-topic-equipment'));
  assert.ok(center.indexOf('vx-topic-equipment') < center.indexOf('vx-topic-magic'));
  assert.ok(center.indexOf('vx-topic-magic') < center.indexOf('vx-topic-feats'));
  assert.match(right, /vx-topic-skills/);
  assert.doesNotMatch(left + center, /vx-topic-skills/);
  assert.match(ficha, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/);
  assert.match(ficha, /height:clamp\(390px,47vw,650px\)/);
});

test('Características ficam sob Combate à esquerda, com descrições recolhidas; Talentos ficam sob Magias no centro', () => {
  const body = ficha.slice(ficha.indexOf('var campaignSheetHtml'), ficha.indexOf('var heroHtml'));
  const left = body.slice(body.indexOf('vx-reference-left'), body.indexOf('vx-reference-center'));
  const center = body.slice(body.indexOf('vx-reference-center'), body.indexOf('vx-reference-right'));
  assert.ok(left.indexOf('vx-topic-combat') < left.indexOf('vx-topic-features'));
  assert.ok(center.indexOf('vx-topic-magic') < center.indexOf('vx-topic-feats'));
  assert.doesNotMatch(left, /vx-topic-feats/);
  assert.doesNotMatch(center, /vx-topic-features/);
  assert.match(ficha, /var gameRacialFeatureRows=.*?<details class="vx-inline-disclosure"><summary>/s);
  assert.match(ficha, /<summary>Sobre as habilidades da classe<\/summary><div class="vx-entry-description">/);
  assert.match(ficha, /<summary>Proficiências<\/summary><div class="vx-entry-description">/);
  assert.match(ficha, /\.vx-topic-features \.vx-prose>h3\{display:none\}/);
});

test('alteração da arte D&D 3.5 usa upload versionado sem upsert e confirma a atualização do personagem', () => {
  assert.match(ficha, /art-'\+Date\.now\(\)\+'-/);
  assert.match(ficha, /upload\(path,file,\{upsert:false,contentType:file\.type/);
  assert.match(ficha, /\.select\('id'\)\.maybeSingle\(\)/);
  assert.match(ficha, /Sua sessão expirou/);
  assert.match(ficha, /Não foi possível salvar a arte/);
});


test('alterar arte sincroniza arte_url e retrato_url para os dois renderizadores de ficha', () => {
  assert.ok(ficha.includes('update({arte_url:publicUrl,retrato_url:publicUrl})'));
  assert.ok(ficha.includes('state.character.arte_url=publicUrl;state.character.retrato_url=publicUrl'));
  assert.ok(ficha.includes('data-dnd35-portrait-area'));
  assert.ok(ficha.includes('ch.retrato_url'));
});

test('cabeçalho de identificação não exibe faixa Vínculo D&D 3.5 nem Dado de Vida', () => {
  const start = ficha.indexOf("identityPanel='<section");
  const end = ficha.indexOf("var campaignSheetHtml", start);
  const identity = ficha.slice(start, end);
  assert.doesNotMatch(identity, /dnd35-kicker/);
  assert.doesNotMatch(identity, /VÍNCULO · D&amp;D 3\.5/);
  assert.match(identity, /heroStats\.filter\(function\(item\)\{return item\[0\]!=='XP'&&item\[0\]!=='Dado de Vida';\}\)/);
});


test('Combate usa apenas barra de XP, separadores dourados e indicadores sem cartões ou títulos de categoria', () => {
  assert.match(ficha, /combatXP='<div class="vx-combat-resource vx-combat-xp">[\s\S]*?<div class="vx-combat-bar"><i style="width:'\+xpProgress/);
  assert.doesNotMatch(ficha, /combatItem\('XP',xpTotal/);
  assert.doesNotMatch(ficha, /vx-combat-category/);
  assert.match(ficha, /VINCULO_COMBAT_TEXT_ONLY/);
  assert.match(ficha, /\.vx-combat-detail>summary\{display:flex;flex-direction:column/);
  assert.match(ficha, /\.vx-combat-detail\{display:block;min-width:0;margin:0;padding:0;border:0!important/);
  assert.match(ficha, /border-top:1px solid rgba\(185,155,96,\.58\)/);
});
