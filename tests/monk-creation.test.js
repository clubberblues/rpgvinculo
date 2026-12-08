import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../criacao-monge.html',import.meta.url),'utf8');
const script=readFileSync(new URL('../monk-creation-v1.js',import.meta.url),'utf8');
const lobby=readFileSync(new URL('../lobby.html',import.meta.url),'utf8');
const mobile=readFileSync(new URL('../scripts/prepare-mobile.mjs',import.meta.url),'utf8');

test('Monge tem página própria e está roteado para web e APK',()=>{
 assert.match(html,/monk-creation-v1\.js\?v=/);
 assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
 assert.match(mobile,/'criacao-monge\.html'/);
 assert.match(mobile,/'monk-creation-v1\.js'/);
});

test('Monge usa os valores de nível 1 do D&D 3.5',()=>{
 assert.doesNotThrow(()=>new vm.Script(script));
 assert.match(script,/klass\.class_key==='monk'\?0:0/);
 assert.match(script,/Math\.max\(1,8\+a\.CON\.modifier\)/);
 assert.match(script,/modifierLabel\(2\+a\.CON\.modifier\+racialSaveBonus\('fortitude'\)\)/);
 assert.match(script,/modifierLabel\(2\+a\.DES\.modifier\+racialSaveBonus\('reflexos'\)\)/);
 assert.match(script,/modifierLabel\(2\+a\.SAB\.modifier\+racialSaveBonus\('vontade'\)\)/);
 assert.match(script,/formula:'5d4'/);
 assert.match(script,/function isLawfulAlignment/);
});

test('Monge recebe Ataque Desarmado Aprimorado e escolhe apenas um talento adicional específico',()=>{
 assert.match(script,/MONK_AUTO_FEAT_ID='srd35_feat_improved_unarmed_strike'/);
 assert.match(script,/MONK_BONUS_FEAT_IDS=\['srd35_feat_improved_grapple','srd35_feat_stunning_fist'\]/);
 assert.match(script,/dispensa_pre_requisitos:true/);
 assert.match(html,/monk-bonus-feats-grid/);
 assert.match(script,/Escolha permitida ao Monge no 1º nível/);
 assert.match(script,/monkBonusFeat\.id/);
});

test('Bônus de CA, rajada, ataque desarmado e riqueza são específicos do Monge',()=>{
 assert.match(script,/10\+a\.DES\.modifier\+a\.SAB\.modifier\+size\.ac/);
 assert.match(script,/penalidade_por_ataque:-2/);
 assert.match(script,/monkUnarmedDamage\(\)/);
 assert.match(script,/Array\.from\(\{length:5\}/);
 assert.match(script,/formula:'5d4'/);
 assert.match(script,/sem armadura, escudo e carga média ou pesada/);
 assert.doesNotMatch(script,/srd_spells|spellsResult|favoredEnemy/);
 assert.doesNotMatch(html,/monk-spell-detail-modal|Inimigo Predileto|monk-spell-catalog/);
});
