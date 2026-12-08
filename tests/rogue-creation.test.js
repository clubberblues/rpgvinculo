import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../criacao-ladino.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../rogue-creation-v1.js',import.meta.url),'utf8');
const lobby=readFileSync(new URL('../lobby.html',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../scripts/prepare-mobile.mjs',import.meta.url),'utf8');

test('Ladino tem página própria e está roteado para web e APK',()=>{
 assert.match(html,/rogue-creation-v1\.js\?v=/);
 assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
 assert.match(mobile,/'criacao-ladino\.html'/);
 assert.match(mobile,/'rogue-creation-v1\.js'/);
});

test('Ladino usa os valores de nível 1 do D&D 3.5',()=>{
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.match(script,/const currentBab=0,currentCasterLevel=0/);
 assert.match(script,/Math\.max\(1,6\+a\.CON\.modifier\)/);
 assert.match(script,/modifierLabel\(a\.CON\.modifier\+racialSaveBonus\('fortitude'\)\)/);
 assert.match(script,/modifierLabel\(2\+a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
 assert.match(script,/modifierLabel\(a\.SAB\.modifier\+racialSaveBonus\('vontade'\)\)/);
 assert.match(script,/8 \+ modificador de Inteligência/);
 assert.match(script,/formula:'4d4 × 10'/);
});

test('Ataque Furtivo e Encontrar Armadilhas são características automáticas, sem bônus de classe inventado',()=>{
 assert.match(script,/Ataque Furtivo \+1d6/);
 assert.match(script,/Encontrar Armadilhas/);
 assert.match(script,/alcance_maximo_ataques_distancia:'9 m'/);
 assert.match(script,/nao_multiplicado_em_acertos_criticos:true/);
 assert.match(script,/localizar_armadilhas_cd_maior_20:true/);
 assert.match(script,/desarmar_armadilhas_magicas_com:'Operar Mecanismo'/);
 assert.doesNotMatch(script,/rogueBonusFeat|rogueBonusCatalog|srd_spells|spellsResult/);
});

test('Proficiências e riqueza inicial são específicas do Ladino',()=>{
 assert.match(script,/Todas as armas simples/);
 assert.match(script,/Armaduras leves/);
 assert.match(script,/Rapieira/);
 assert.match(script,/Porrete/);
 assert.match(script,/Array\.from\(\{length:4\}/);
 assert.match(script,/formula:'4d4 × 10'/);
 assert.match(html,/rogue-features-grid/);
 assert.match(html,/4d4 × 10/);
});
