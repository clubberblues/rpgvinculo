'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing ' + name);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed ' + name);
}
const sandbox = {
  dnd35SpellClassKey(value) {
    return ['wizard','mago'].includes(String(value || '').toLowerCase()) ? 'wizard' : String(value || '').toLowerCase();
  },
  dnd35SpellSchoolNamePt(value) {
    return ({evocation:'Evocação',abjuration:'Abjuração',conjuration:'Conjuração',illusion:'Ilusão'})[value] || value;
  },
  esc(value) { return String(value); }
};
vm.createContext(sandbox);
vm.runInContext([
  extractFunction('dnd35SkillSynergyInfo'),
  extractFunction('dnd35WizardSpellcraftNote'),
  'globalThis.synergy = dnd35SkillSynergyInfo;',
  'globalThis.specializationNote = dnd35WizardSpellcraftNote;'
].join('\n'), sandbox);

test('Conhecimento (Arcano) com 5 ranks concede +2 em Identificar Magia', () => {
  const result = sandbox.synergy({ conhecimento_arcano: 5 }, 'srd35_skill_spellcraft');
  assert.equal(result.total, 2);
  assert.deepEqual(Array.from(result.universal), ['Conhecimento (Arcano) +2']);
  assert.equal(result.conditional.length, 0);
});

test('sinergias universais de Diplomacia acumulam corretamente', () => {
  const result = sandbox.synergy({ blefe: 5, sentir_motivacao: 5, conhecimento_nobreza: 5 }, 'diplomacia');
  assert.equal(result.total, 6);
  assert.equal(result.universal.length, 3);
});

test('Acrobacia com 5 ranks concede +2 em Equilíbrio e Saltar', () => {
  assert.equal(sandbox.synergy({ acrobacia: 5 }, 'srd35_skill_balance').total, 2);
  assert.equal(sandbox.synergy({ acrobacia: 5 }, 'saltar').total, 2);
});

test('Saltar com 5 ranks concede +2 em Acrobacia', () => {
  assert.equal(sandbox.synergy({ saltar: 5 }, 'acrobacia').total, 2);
});

test('sinergias condicionais não são somadas ao total sem contexto', () => {
  const result = sandbox.synergy({ procurar: 5, conhecimento_natureza: 5 }, 'sobrevivencia');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 2);
  assert.match(result.conditional.join(' '), /rastros/);
  assert.match(result.conditional.join(' '), /ambientes naturais/);
});

test('Identificar Magia e Decifrar Escrita mostram bônus condicional em pergaminhos', () => {
  const result = sandbox.synergy({ decifrar_escrita: 5, srd35_skill_spellcraft: 5 }, 'usar_instrumento_magico');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 2);
  assert.match(result.conditional.join(' '), /pergaminhos/);
});

test('Ofício especializado mostra sinergia condicional em Avaliação de itens relacionados', () => {
  const result = sandbox.synergy({ srd35_skill_oficio_ferreiro: 5 }, 'avaliacao');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 1);
  assert.match(result.conditional[0], /itens relacionados/);
});

test('Mago especialista vê +2 na escola escolhida e -5 nas escolas proibidas em Identificar Magia', () => {
  const result = sandbox.specializationNote({
    classe: { class_key: 'wizard' },
    identidade: { wizard_specialization: 'evocation', wizard_prohibited_schools: ['abjuration','conjuration'] }
  }, 'srd35_skill_spellcraft');
  assert.match(result, /\+2/);
  assert.match(result, /−5/);
  assert.match(result, /Evocação/);
  assert.match(result, /Abjuração/);
});

test('Mago universalista não recebe bônus condicional de especialista', () => {
  assert.equal(sandbox.specializationNote({
    classe: { class_key: 'wizard' },
    identidade: { wizard_specialization: 'universalista', wizard_prohibited_schools: [] }
  }, 'srd35_skill_spellcraft'), '');
});

test('a ficha soma sinergias universais e mostra as condicionais separadamente', () => {
  assert.match(source, /computed=rank\+abilityMod\+classBonus\+racialBonus\+sizeBonus\+familiarSkillBonus\+specializationBonus\+featSkillBonus\+synergyInfo\.total/);
  assert.match(source, /Sinergias aplicadas:/);
  assert.match(source, /Sinergia condicional:/);
});

test('bônus de Foco em Arma e Especialização em Arma são exibidos para a arma escolhida', () => {
  const sandbox = {
    dnd35SavedFeatRecords: () => [
      {id:'srd35_feat_weapon_focus',parametro:'Espada longa'},
      {id:'srd35_feat_weapon_specialization',parametro:'Espada longa'}
    ],
    dnd35Objeto: value => value || {},
    dnd35SkillEffectTargetKey: value => normalize(value).replace(/ /g,'_')
  };
  const state = {
    sheet:{talentos:[{id:'srd35_feat_weapon_focus',parametro:'Espada longa'},{id:'srd35_feat_weapon_specialization',parametro:'Espada longa'}]},
    feats:[
      {id:'srd35_feat_weapon_focus',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'weapon_attack:{parameter}',value:1,bonus_type:'untyped'}]}}},
      {id:'srd35_feat_weapon_specialization',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'weapon_damage:{parameter}',value:2,bonus_type:'untyped'}]}}}
    ]
  };
  sandbox.dnd35SavedFeatRecords = () => state.sheet.talentos;
  vm.createContext(sandbox);
  const code = extractFunction(fichaSource,'dnd35WeaponFeatBonuses');
  vm.runInContext(code+'\\nglobalThis.bonuses=dnd35WeaponFeatBonuses;',sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.bonuses(state,'Espada longa'))),{attack:1,damage:2,notes:[]});
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.bonuses(state,'Adaga'))),{attack:0,damage:0,notes:[]});
});
