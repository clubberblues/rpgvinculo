import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../criacao-clerigo.html', import.meta.url), 'utf8');
const script = readFileSync(new URL('../cleric-creation-v1.js', import.meta.url), 'utf8');
const lobby = readFileSync(new URL('../lobby.html', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../scripts/prepare-mobile.mjs', import.meta.url), 'utf8');

test('Cleric creation script parses and is routed from class selection', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  assert.match(html, /cleric-creation-v1\.js\?v=/);
  assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
  assert.match(mobile, /'criacao-clerigo\.html'/);
  assert.match(mobile, /'cleric-creation-v1\.js'/);
  assert.match(script, /klass\.class_key!=='cleric'/);
});

test('Cleric uses the D&D 3.5 divine spell list and deity/domain catalogues', () => {
  assert.match(script, /from\('srd_spells'\)\.select\('id,nome_pt,descricao_pt,nivel,circulo,escola,classes'\)\.order\('circulo'\)/);
  assert.match(script, /from\('srd_deities'\)/);
  assert.match(script, /from\('srd_domains'\)/);
  assert.match(script, /function clericDomainsAreValid\(\)/);
  assert.match(html, /id="cleric-deity-select"/);
});

test('Cleric creation defers spell preparation to campaign play', () => {
  assert.match(script, /tipo_conjuracao:'divina_preparada'/);
  assert.match(script, /preparacao:'durante a campanha'/);
  assert.match(script, /dominios:selectedDomainIds\.slice\(\)/);
  assert.match(script, /Você não escolhe magias nesta etapa/);
});

test('Cleric level-one values use d8, Fortitude +2, Reflexes +0, Will +2 and Wisdom casting', () => {
  assert.match(script, /Math\.max\(1,8\+calc\.abilities\.CON\.modifier\)/);
  assert.match(script, /modifierLabel\(2\+con\+racialSaveBonus\('fortitude'\)\)/);
  assert.match(script, /modifierLabel\(dex\+racialSaveBonus\('reflexos'\)\)/);
  assert.match(script, /modifierLabel\(2\+wis\+racialSaveBonus\('vontade'\)\)/);
  assert.match(script, /a\.SAB\.final>=10\?10\+a\.SAB\.modifier/);
});

test('Cleric initial wealth is exactly 5d4 x 10 gp', () => {
  assert.match(script, /dice\.length!==5/);
  assert.match(script, /Array\.from\(\{length:5\}/);
  assert.match(script, /formula:'5d4 × 10'/);
  assert.match(html, /5d4 × 10/);
});

test('Cleric has no Bard music, Bard knowledge, known-spell selection or spontaneous casting', () => {
  assert.doesNotMatch(html, /Música de Clérigo|Conhecimento de Clérigo|cleric-music-grid/);
  assert.doesNotMatch(script, /Música de Clérigo|Contracanto|Inspirar Coragem/);
  assert.match(script, /tipo_conjuracao:'divina_preparada'/);
  assert.match(script, /magias_conhecidas:\[\]/);
  assert.match(script, /registra a preparação durante a campanha/);
  assert.doesNotMatch(script, /O Clérigo conjura espontaneamente/);
});

test('Cleric casting panel explains Wisdom, divine preparation, domain slots and no automatic daily lock', () => {
  assert.match(script, /Atributo-chave: Sabedoria/);
  assert.match(script, /3 espaços de 0º círculo e 1 espaço de 1º círculo/);
  assert.match(script, /1 espaço de domínio de 1º círculo/);
  assert.match(script, /não bloqueia usos diários/);
  assert.match(script, /function clericSpellLevel\(spell\).*Clr/);
});

test('Old Bard-derived spell selections are discarded when restoring Cleric drafts', () => {
  assert.match(script, /parsed\.selectedDomainIds\.filter\(id=>typeof id==='string'&&domainCatalog\.some\(domain=>domain\.domain_id===id\)\)\.slice\(0,2\)/);
});

test('Cleric domain selection is separate from spell preparation and clearly shows granted domain spells', () => {
  assert.doesNotMatch(html, /known-spells-search|Buscar domínio pelo nome/);
  assert.match(script, /function domainSpells\(domain\)/);
  assert.match(script, /Magias concedidas pelos domínios/);
  assert.match(script, /Magias da classe cadastradas em português:/);
  assert.match(script, /selectedDomainIds\.length\+' de 2 domínios escolhidos'/);
  assert.match(script, /Escolher domínio/);
  assert.match(script, /Remover domínio/);
  assert.match(script, /domainAllowed\(domain\)/);
  assert.doesNotMatch(script, /known-spells-search|openKnownSpellDetail|availableClericSpells/);
  assert.match(script, /openClericDomainSpellDetail/);
});


test('Domínios do Clérigo são definidos antes das perícias e alteram a lista de classe', () => {
  assert.match(script, /function clericDomainClassSkills\(\)/);
  assert.match(script, /animal.*plant.*Conhecimento \(Natureza\)/s);
  assert.match(script, /selectedDomainIds\.includes\('knowledge'\)/);
  assert.match(script, /selectedDomainIds\.includes\('travel'\)/);
  assert.match(script, /selectedDomainIds\.includes\('trickery'\)/);
  assert.match(script, /function confirmAttributes\(\).*showKnownSpellsStage\(\)/);
  assert.match(script, /function skillIsClass\(skill\).*clericDomainClassSkills\(\)/);
});

test('Domínio da Guerra concede Foco em Arma e proficiência marcial quando necessário', () => {
  assert.match(script, /selectedDomainIds\.includes\('war'\)/);
  assert.match(script, /id:'foco_em_arma',parametro:weapon,origem:'dominio_guerra'/);
  assert.match(script, /id:'srd35_feat_martial_weapon_proficiency',parametro:weapon/);
  assert.match(script, /favored_weapon/);
});

test('Clérigo registra aura, energia de expulsão e conversão espontânea', () => {
  assert.match(script, /function clericTurningMode\(\)/);
  assert.match(script, /function clericAura\(\)/);
  assert.match(script, /function clericSpontaneousConversion\(\)/);
  assert.match(script, /identity\.turningChoice/);
  assert.match(script, /conversao_espontanea:\{tipo:clericSpontaneousConversion\(\)/);
  assert.match(script, /Math\.max\(0,3\+Number\(calc\.abilities\.CAR\.modifier/);
  assert.match(script, /cleric-turning-choice/);
});

test('A etapa de domínios precede a distribuição de perícias no fluxo e na barra de progresso', () => {
  assert.match(script, /knownSpellsActive\?3:skillsActive\?4:talentsActive\?5:clericActive\?6/);
  assert.match(html, /stage-known-spells">Domínios/);
  assert.match(html, /stage-known-spells[\s\S]*stage-skills/);
});
