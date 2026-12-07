import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../criacao-bardo.html', import.meta.url), 'utf8');
const script = readFileSync(new URL('../bard-creation-v1.js', import.meta.url), 'utf8');
const lobby = readFileSync(new URL('../lobby.html', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../scripts/prepare-mobile.mjs', import.meta.url), 'utf8');

test('Bard creation page is linked from the class selection flow', () => {
  assert.match(html, /bard-creation-v1\.js\?v=/);
  assert.match(lobby, /classeKey === 'bard' \? 'criacao-bardo\.html'/);
  assert.match(mobile, /'criacao-bardo\.html'/);
  assert.match(mobile, /'bard-creation-v1\.js'/);
});

test('Bard class is validated and loads Bard-specific spell records', () => {
  assert.match(script, /klass\.class_key!=='bard'/);
  assert.match(script, /contains\('classes',\['bard'\]\)/);
  assert.match(script, /function bardSpellLevel\(spell\)/);
  assert.match(script, /Brd\\s\*/);
  assert.match(script, /availableBardSpells\(\)\{return spellCatalog\.filter\(spell=>bardSpellLevel\(spell\)===0\)/);
});

test('Bard level-one spell choices are four cantrips and require Charisma 10', () => {
  assert.match(script, /knownSpellsAreValid\(\)\{return Number\(result\(\)\.abilities\.CAR\.final\|\|0\)>=10&&availableBardSpells\(\)\.filter\(spell=>knownSpellSelections\.includes\(spell\.id\)\)\.length===4/);
  assert.match(html, /Escolha 4 magias de 0º círculo/);
  assert.doesNotMatch(script, /Escolha exatamente 4 magias de 0º círculo e 2 magias de 1º círculo/);
});

test('Bard level-one combat values use d6, BAB +0, Fort +0, Reflex +2 and Will +2', () => {
  assert.match(script, /Math\.max\(1,6\+calc\.abilities\.CON\.modifier\)/);
  assert.match(script, /Math\.max\(1,6\+a\.CON\.modifier\)/);
  assert.match(script, /modifierLabel\(2\+a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
  assert.match(script, /modifierLabel\(2\+wis\+racialSaveBonus\('vontade'\)\)/);
  assert.match(script, /\['Bônus Base de Ataque','\+0'\]/);
});

test('Bard music and Bardic Knowledge are class features, not familiar choices', () => {
  assert.match(script, /name:'Contracanto'/);
  assert.match(script, /name:'Fascinar'/);
  assert.match(script, /name:'Inspirar Coragem \+1'/);
  assert.match(script, /function bardMusicSkill\(\).*>=3/);
  assert.match(script, /function bardKnowledgeBonus\(\)/);
  assert.match(script, /musica_de_bardo:\{usos_diarios_regra:bardMusicUsesPerDay\(\),formula_usos_diarios:'nível de Bardo \+ modificador de Carisma \(mínimo 1\)',controle_de_uso:'narrativo'/);
  assert.doesNotMatch(html, /Familiar arcano/);
});

test('Bard has the correct initial wealth and non-lawful alignment restriction', () => {
  assert.match(script, /function rollBardStartingGold\(\).*length:4.*Math\.floor\(Math\.random\(\)\*4\).*gold=total\*10/);
  assert.match(script, /O Bardo deve ter qualquer tendência que não seja Leal/);
  assert.match(html, /4d4 × 10/);
});

test('Bard page contains every static DOM selector used by its script', () => {
  const ids = [...script.matchAll(/getElementById\('([^']+)'\)/g)].map(match => match[1]);
  const dynamicOrOptional = new Set(['equipment-items', 'spell-detail-format-styles']);
  const missing = [...new Set(ids)].filter(id => !dynamicOrOptional.has(id) && !html.includes('id="' + id + '"'));
  assert.deepEqual(missing, []);
});

test('Bard spell-level parser reads Brd level rather than another class circle', async () => {
  const vm = await import('node:vm');
  const declaration = script.match(/function bardSpellLevel\(spell\)\{[^}]+\}/)?.[0];
  assert.ok(declaration, 'bardSpellLevel declaration exists');
  const values = vm.runInNewContext(declaration + '; ({zero:bardSpellLevel({nivel:"Brd 0, Sor/Wiz 0"}), first:bardSpellLevel({nivel:"Brd 1, Sor/Wiz 2"}), missing:bardSpellLevel({nivel:"Sor/Wiz 1"})})');
  assert.deepEqual({ ...values }, { zero: 0, first: 1, missing: null });
});

test('Bard page has no inherited familiar choice or familiar skill bonuses', () => {
  assert.doesNotMatch(html, /Familiar arcano|bônus próprio do familiar|concedida pelo familiar/i);
  assert.doesNotMatch(script, /familiarHitPointBonus|familiarSaveBonus|familiarSkillBonus|bardFeatures\.familiar/);
});

test('Bard initial gold roll survives draft reloads after entering equipment stage', () => {
  assert.match(script, /\[1,2\]\.includes\(parsed\.equipment\.packageVersion\)/);\n  assert.match(script, /if\(!isValidBardGoldRoll\(equipment\.goldRoll,equipment\.gold\)\)\{equipment\.gold=null;equipment\.goldRoll=null;\}/);
  assert.match(script, /equipmentConfirmed=!!parsed\.equipmentConfirmed&&!!equipment\.goldRoll/);
});

test('Fascinate uses the Perform check result as the Will save DC', () => {
  assert.match(script, /o resultado é a CD do teste de Vontade da criatura/);
  assert.doesNotMatch(script, /CD do teste de Vontade é 10 \+ metade do nível de Bardo/);
});

test('Bardic Music daily uses follow Bard level plus Charisma, without automatic consumption', () => {
  assert.match(script, /function bardMusicUsesPerDay\(\)\{return Math\.max\(1,1\+Number\(result\(\)\.abilities\.CAR\.modifier\|\|0\)\);\}/);
  assert.match(script, /controle_de_uso:'narrativo'/);
  assert.match(script, /uso\(s\) por dia pela regra/);
});

test('Bard wealth rolls four d4 and invalidates old three-die drafts', () => {
  assert.match(script, /function isValidBardGoldRoll\(roll,gold\).*roll\.dice\.length!==4/);
  assert.match(script, /Array\.from\(\{length:4\}/);
  assert.match(script, /formula:'4d4 × 10'/);
  assert.match(html, /4d4 × 10/);
  assert.doesNotMatch(script, /3d4 × 10/);
});
