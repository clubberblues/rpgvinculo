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
