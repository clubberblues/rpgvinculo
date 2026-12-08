import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../criacao-guerreiro.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../fighter-creation-v1.js',import.meta.url),'utf8');
const lobby=readFileSync(new URL('../lobby.html',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../scripts/prepare-mobile.mjs',import.meta.url),'utf8');

test('Guerreiro tem página própria e está roteado para web e APK',()=>{
 assert.match(html,/fighter-creation-v1\.js\?v=/);
 assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
 assert.match(mobile,/'criacao-guerreiro\.html'/);
 assert.match(mobile,/'fighter-creation-v1\.js'/);
});

test('Guerreiro usa os valores de nível 1 do D&D 3.5',()=>{
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.match(script,/klass\.class_key==='fighter'\?1:0/);
 assert.match(script,/Math\.max\(1,10\+a\.CON\.modifier\)/);
 assert.match(script,/modifierLabel\(2\+a\.CON\.modifier\+racialSaveBonus\('fortitude'\)\)/);
 assert.match(script,/modifierLabel\(a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
 assert.match(script,/modifierLabel\(a\.SAB\.modifier\+racialSaveBonus\('vontade'\)\)/);
 assert.match(script,/formula:'6d4 × 10'/);
});

test('Talento adicional de Guerreiro é separado dos talentos normais e respeita pré-requisitos',()=>{
 assert.match(html,/fighter-bonus-feats-grid/);
 assert.match(script,/function fighterBonusCatalog\(\)/);
 assert.match(script,/guerreiro pode escolher/i);
 assert.match(script,/fighterBonusFeat/);
 assert.match(script,/talento_adicional_de_classe/);
 assert.match(script,/function confirmTalents\(/);
});

test('Guerreiro registra proficiências completas e não possui conjuração',()=>{
 assert.match(script,/Armas simples e marciais/);
 assert.match(script,/Todos, inclusive escudo de corpo/);
 assert.match(script,/tipo_conjuracao:'nenhuma'/);
 assert.doesNotMatch(script,/srd_spells|spellsResult/);
});
