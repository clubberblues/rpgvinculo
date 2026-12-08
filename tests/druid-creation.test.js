import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../criacao-druida.html', import.meta.url), 'utf8');
const script = readFileSync(new URL('../druid-creation-v1.js', import.meta.url), 'utf8');
const lobby = readFileSync(new URL('../lobby.html', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../scripts/prepare-mobile.mjs', import.meta.url), 'utf8');

function extractFunction(name) {
  const start = script.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Missing function ${name}`);
  const open = script.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = open; i < script.length; i += 1) {
    const char = script[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return script.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function ${name}`);
}

const druidSpellLevel = extractFunction('druidSpellLevel');

test('Druid creation page is linked from class selection and included in Android assets', () => {
  assert.match(html, /druid-creation-v1\.js\?v=/);
  assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
  assert.match(mobile, /'criacao-druida\.html'/);
  assert.match(mobile, /'druid-creation-v1\.js'/);
});

test('Druid script parses and loads only the Druid class spell list', () => {
  assert.doesNotThrow(() => new vm.Script(script));
  assert.match(script, /classId==='druida'/);
  assert.match(script, /contains\('classes',\[isDruid\?'druid':'wizard'\]\)/);
  assert.match(script, /function druidSpellLevel\(spell\)/);
});

test('Druid level-one core values follow D&D 3.5: d8, BAB +0, Fort +2, Ref +0, Will +2', () => {
  assert.match(script, /hpBase=isDruid\?8:4,fortBase=isDruid\?2:0/);
  assert.match(script, /Math\.max\(1,8\+a\.CON\.modifier\)/);
  assert.match(script, /modifierLabel\(2\+a\.CON\.modifier\+racialSaveBonus\('fortitude'\)\)/);
  assert.match(script, /modifierLabel\(a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
  assert.match(script, /modifierLabel\(2\+a\.SAB\.modifier\+racialSaveBonus\('vontade'\)\)/);
  assert.match(script, /\['Bônus Base de Ataque','\+0'\]/);
});

test('Druid Nature Bond follows D&D 3.5: one animal companion, with no domain alternative', () => {
  assert.match(html, /id="druid-animals-grid"/);
  assert.match(html, /id="druid-selection-summary"/);
  assert.match(script, /druidBond=\{type:'companion',animal:''\}/);
  assert.match(script, /function druidBondIsValid\(\)\{return druidBond\.type==='companion'/);
  assert.match(script, /No D&D 3\.5, o vínculo de 1º nível do Druida concede um companheiro animal\./);
  assert.match(script, /Escolha um companheiro animal válido para o Druida\./);
  assert.doesNotMatch(script, /companheiro animal ou um domínio|companheiro animal ou domínio válido/i);
});

test('Druid spell levels are read from the Drd entry, not the lowest level shared by other classes', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${druidSpellLevel}; globalThis.getDruidSpellLevel = druidSpellLevel;`, sandbox);
  assert.equal(sandbox.getDruidSpellLevel({ nivel: 'Drd 9, Sor/Wiz 8', circulo: 8 }), 9);
  assert.equal(sandbox.getDruidSpellLevel({ nivel: 'Rgr 2, Drd 3', circulo: 2 }), 3);
  assert.equal(sandbox.getDruidSpellLevel({ nivel: 'Drd 1, Plant 1, Rgr 1', circulo: 1 }), 1);
  assert.equal(sandbox.getDruidSpellLevel({ nivel: null, circulo: 1 }), 1);
  assert.equal(sandbox.getDruidSpellLevel({ nivel: 'Clr 2, Rgr 1', circulo: 1 }), null);
});

test('Druid spellbook and final sheet group spells using the Druid-specific circle', () => {
  assert.match(script, /sort\(\(a,b\)=>\(druidSpellLevel\(a\)\?\?99\)/);
  assert.match(script, /druidSpellLevel\(s\)===g\.n/);
  assert.match(script, /0º círculo · Truques/);
  assert.doesNotMatch(script, /Orisons/);
  assert.match(script, /all\.filter\(s=>druidSpellLevel\(s\)!==null&&druidSpellLevel\(s\)<=1\)/);
  assert.doesNotMatch(script, /all\.filter\(s=>Number\(s\.circulo\)<=1\)/);
});

test('Druid level-one spellcasting uses Wisdom and leaves daily preparation to campaign play', () => {
  assert.match(script, /Conjuração divina por Sabedoria\. No 1º nível: 3 espaços-base de 0º círculo e 1 de 1º/);
  assert.match(script, /A preparação ocorre durante a campanha e não é controlada nesta etapa\./);
  assert.match(script, /a\.SAB\.final>=11\?11\+a\.SAB\.modifier/);
  assert.match(script, /druid_nature_bond:'companion'/);
  assert.match(script, /magias_conhecidas:\[\]/);
});

test('Druid initial wealth is 2d4 x 10 gp and is stored with the roll', () => {
  assert.match(script, /dice=\[1\+Math\.floor\(Math\.random\(\)\*4\),1\+Math\.floor\(Math\.random\(\)\*4\)\]/);
  assert.match(script, /formula:'2d4 × 10'/);
  assert.match(html, /2d4 × 10/);
});

test('Druid page contains its nature, spellbook and review controls', () => {
  for (const id of ['druid-animals-grid', 'druid-selection-summary', 'spellbook-catalog', 'spellbook-search', 'spellbook-status', 'spellbook-effects', 'equipment-roll-gold', 'save-character-button', 'review-sheet-root']) {
    assert.ok(html.includes(`id="${id}"`), `Missing HTML element #${id}`);
  }
});


test('Proficiências do Druida distinguem treinamento de restrição a metal', () => {
  assert.match(script, /armaduras:\['Leves','Médias'\]/);
  assert.match(script, /escudos:\['Todos, exceto escudo de corpo'\]/);
  assert.match(script, /Não pode usar armaduras ou escudos metálicos/);
  assert.match(script, /24 horas após removê-lo/);
  assert.match(script, /proficiente com armaduras leves e médias e escudos/i);
});
