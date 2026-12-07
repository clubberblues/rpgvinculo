import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const classes=[
 ['Bárbaro','criacao-barbaro.html','barbarian-creation-v1.js',6],
 ['Bardo','criacao-bardo.html','bard-creation-v1.js',8],
 ['Clérigo','criacao-clerigo.html','cleric-creation-v1.js',8],
 ['Druida','criacao-druida.html','druid-creation-v1.js',8],
 ['Guerreiro','criacao-guerreiro.html','fighter-creation-v1.js',6],
 ['Monge','criacao-monge.html','monk-creation-v1.js',6],
 ['Paladino','criacao-paladino.html','paladin-creation-v1.js',8],
 ['Patrulheiro','criacao-patrulheiro.html','ranger-creation-v1.js',8],
 ['Ladino','criacao-ladino.html','rogue-creation-v1.js',6],
 ['Feiticeiro','criacao-feiticeiro.html','sorcerer-creation-v1.js',8],
 ['Mago','criacao-mago.html','mage-creation-v2.js',8]
];

test('Indicador de progresso inicial e script coincidem nas onze fichas',()=>{
 for(const [name,pagePath,scriptPath,total] of classes){
  const html=readFileSync(new URL('../'+pagePath,import.meta.url),'utf8');
  const script=readFileSync(new URL('../'+scriptPath,import.meta.url),'utf8');
  const initial=Math.round(100/total).toString().padStart(2,'0')+'%';
  assert.ok(html.includes('ETAPA 1 DE '+total),name+': etapa inicial incorreta');
  assert.ok(html.includes('id="progress-percent">'+initial),name+': percentual inicial incorreto');
  const start=script.indexOf('function setProgress');
  assert.notEqual(start,-1,name+': função de progresso ausente');
  assert.ok(script.slice(start,start+1800).includes('DE '+total),name+': total do script divergente');
 }
});
