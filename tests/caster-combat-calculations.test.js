import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const bard=read('bard-creation-v1.js');
const cleric=read('cleric-creation-v1.js');
const druid=read('druid-creation-v1.js');
const sorcerer=read('sorcerer-creation-v1.js');
const wizard=read('mage-creation-v2.js');

test('Bardo: PV d6, resistências corretas, BBA +0 e agarrar inclui Força',()=>{
 assert.doesNotThrow(()=>new vm.Script(bard));
 assert.match(bard,/Math\.max\(1,6\+a\.CON\.modifier\)/);
 assert.match(bard,/2\+a\.DES\.modifier\+racialSaveBonus\('reflexos'\)/);
 assert.match(bard,/2\+a\.SAB\.modifier\+racialSaveBonus\('vontade'\)/);
 assert.match(bard,/modifierLabel\(a\.FOR\.modifier\+size\.grapple\)/);
});

test('Clérigo: PV d8, Fortitude +2, Reflexos +0 e CD baseada em Sabedoria',()=>{
 assert.doesNotThrow(()=>new vm.Script(cleric));
 assert.match(cleric,/Math\.max\(1,8\+a\.CON\.modifier\)/);
 assert.match(cleric,/2\+a\.CON\.modifier\+racialSaveBonus\('fortitude'\)/);
 assert.match(cleric,/modifierLabel\(a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
 assert.match(cleric,/10 \+ círculo da magia \+ Sabedoria/);
 assert.match(cleric,/modifierLabel\(a\.FOR\.modifier\+size\.grapple\)/);
});

test('Druida: Fortitude +2, CD por Sabedoria, agarrar inclui Força e companheiro não concede bônus de familiar',()=>{
 assert.doesNotThrow(()=>new vm.Script(druid));
 assert.match(druid,/modifierLabel\(2\+a\.CON\.modifier\+racialSaveBonus\('fortitude'\)\)/);
 assert.match(druid,/a\.SAB\.final>=11\?11\+a\.SAB\.modifier/);
 assert.match(druid,/modifierLabel\(a\.FOR\.modifier\+size\.grapple\)/);
 assert.match(druid,/other=\(isDruid\?0:familiarSkillBonus\(skill\)\)/);
 assert.match(druid,/if\(isDruid\|\|!id\|\|!familiarConditions\.withinMile\)return 0/);
});

test('Feiticeiro e Mago: PV d4, BBA +0 e agarrar inclui Força',()=>{
 for(const script of [sorcerer,wizard]){
  assert.doesNotThrow(()=>new vm.Script(script));
  assert.match(script,/Math\.max\(1,4\+a\.CON\.modifier\)/);
  assert.match(script,/\['Bônus Base de Ataque','\+0','Progressão média'\]/);
  assert.match(script,/modifierLabel\(a\.FOR\.modifier\+size\.grapple\)/);
 }
});
