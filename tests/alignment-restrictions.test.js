import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const barbarian=read('barbarian-creation-v1.js');
const bard=read('bard-creation-v1.js');
const cleric=read('cleric-creation-v1.js');
const druid=read('druid-creation-v1.js');
const monk=read('monk-creation-v1.js');
const paladin=read('paladin-creation-v1.js');

test('Bárbaro e Bardo não podem escolher tendência Leal',()=>{
 assert.match(barbarian,/function updateBarbarianAlignmentOptions/);
 assert.match(barbarian,/Escolha uma tendência não leal para o Bárbaro/);
 assert.match(bard,/function updateBardAlignmentOptions/);
 assert.match(bard,/Escolha uma tendência não leal para o Bardo/);
 assert.match(bard,/if\(!identity\.alignment\|\|isLawfulAlignment\(identity\.alignment\)\)return reject/);
});

test('Clérigo respeita a tendência da divindade e os domínios compatíveis',()=>{
 assert.match(cleric,/function clericAlignmentAllowed/);
 assert.match(cleric,/clericAlignmentAllowed\(identity\.alignment,deityById\(selectedDeityId\)\?\.alignment\)/);
 assert.match(cleric,/function domainAllowedByAlignment/);
});

test('Druida deve manter tendência parcialmente neutra',()=>{
 assert.match(druid,/O Druida precisa ter uma tendência parcialmente neutra/);
 assert.match(druid,/neutro e bom/);
 assert.match(druid,/caótico e neutro/);
});

test('Monge aceita apenas tendências Leais e Paladino fixa Leal e Bom',()=>{
 assert.match(monk,/function isLawfulAlignment/);
 assert.match(monk,/Escolha uma tendência leal para o Monge/);
 assert.match(paladin,/identity\.alignment='Leal e bom'/);
});
