'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ficha = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');

test('ficha carrega a progressão especial da classe até o próximo nível', () => {
  assert.match(ficha, /from\('srd_class_level_progressions'\)\.select\('class_id,class_level,special_tracks'\)/);
  assert.match(ficha, /classLevelProgressions:classProgressionResult\.data\|\|\[\]/);
});

test('progressão do familiar do Mago é consultada pelo nível e exibida na ficha', () => {
  assert.match(ficha, /function dnd35FamiliarTrackForLevel\(state,level\)/);
  assert.match(ficha, /dnd35FamiliarProgressionHtml\(state,level,false\)/);
  assert.match(ficha, /Armadura natural adicional:/);
  assert.match(ficha, /Inteligência:/);
  assert.match(ficha, /Prontidão \(\+2 em Ouvir e Observar/);
});

test('avanço de nível antecipa os benefícios do familiar no nível seguinte', () => {
  assert.match(ficha, /dnd35FamiliarProgressionHtml\(state,nextLevel,true\)/);
  assert.match(ficha, /Number\(level\)\+5/);
  assert.match(ficha, /observar através dos sentidos do familiar/i);
});

test('Escrever Pergaminho concedido pela classe continua registrado como talento automático', () => {
  assert.match(ficha, /talentos_automaticos_classe/);
  assert.match(ficha, /automaticRecords=Array\.isArray\(identity\.talentos_automaticos_classe\)/);
  assert.match(ficha, /srd35_feat_scribe_scroll/);
});

test('a progressão do familiar também usa os dados da classe Feiticeiro', () => {
  assert.match(ficha, /classId!=='mago'&&classId!=='feiticeiro'/);
  assert.match(ficha, /familiarLevelNote=dnd35FamiliarProgressionHtml\(state,nextLevel,true\)/);
});

test('as habilidades cumulativas do familiar são derivadas da trilha SRD por nível', () => {
  assert.match(ficha, /function dnd35FamiliarAbilityLabels\(state,level\)/);
  assert.match(ficha, /Number\(row\.class_level\)<=Number\(level\)/);
  assert.match(ficha, /Pode falar com animais de sua espécie/);
  assert.match(ficha, /Familiar: recebe resistência à magia/);
});
