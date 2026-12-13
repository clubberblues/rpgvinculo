'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');

test('Mago só vê para aprendizado magias não conhecidas, de círculo acessível e fora das escolas proibidas', () => {
  assert.match(
    ficha,
    /wizardStage==='learn'\?spells\.filter\(function\(sp\)\{return s\.conhecidas\.indexOf\(String\(sp\.id\)\)<0&&dnd35SpellLevel\(sp,avail\.key\)<=avail\.max&&prohibitedSchools\.indexOf\(dnd35SpellSchoolKey\(sp\.escola\)\)<0;\}\)/
  );
});

test('aprendizado por progressão exige as escolhas restantes do nível e persiste o histórico', () => {
  assert.match(ficha, /2-rows\.length/);
  assert.match(ficha, /learned\[currentLevel\]=atLevel/);
  assert.match(ficha, /aprendidas_por_nivel:s\.aprendidasPorNivel/);
});

test('Mago não pode avançar outro nível sem completar duas magias gratuitas em cada nível anterior', () => {
  assert.match(ficha, /function dnd35WizardMissingLearningLevel\(state\)/);
  assert.match(ficha, /entries\.length!==2/);
  assert.match(ficha, /!dnd35WizardMissingLearningLevel\(state\)/);
  assert.match(ficha, /requiredSpells\.length!==2/);
});

test('o aprendizado do grimório exige exatamente todos os pontos de perícia e registra pendências', () => {
  assert.match(ficha, /spent===budget/);
  assert.match(ficha, /Ainda faltam '\+\(budget-spent\)/);
});

test('magias gratuitas pendentes continuam visíveis após fechar ou reabrir a ficha', () => {
  assert.match(ficha, /wizardPendingSpellLevel=!creating\?dnd35WizardMissingLearningLevel\(state\):0/);
  assert.match(ficha, /persistedState=Object\.assign\(\{\},state,\{grimoireState:null\}\)/);
  assert.match(ficha, /Aprendizado pendente/);
  assert.match(ficha, /data-grimoire-open>Abrir grimório/);
});

test('todos os botões de abrir grimório e aprender magia recebem eventos', () => {
  assert.match(ficha, /document\.querySelectorAll\('\[data-grimoire-open\]'\)/);
  assert.match(ficha, /document\.querySelectorAll\('\[data-grimoire-learn-open\]'\)/);
  assert.match(ficha, /opens\.forEach\(function\(open\)/);
  assert.match(ficha, /learnOpens\.forEach\(function\(learnOpen\)/);
});
