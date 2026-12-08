import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lobby = readFileSync(new URL('../lobby.html', import.meta.url), 'utf8');
const sheet = readFileSync(new URL('../ficha.html', import.meta.url), 'utf8');

test('cada classe D&D 3.5 inicia sua página própria com raça e classe escolhidas', () => {
  const routes = {
    wizard: 'criacao-mago.html',
    druid: 'criacao-druida.html',
    sorcerer: 'criacao-feiticeiro.html',
    ranger: 'criacao-patrulheiro.html',
    bard: 'criacao-bardo.html',
    cleric: 'criacao-clerigo.html',
    paladin: 'criacao-paladino.html',
    barbarian: 'criacao-barbaro.html',
    fighter: 'criacao-guerreiro.html',
    rogue: 'criacao-ladino.html',
    monk: 'criacao-monge.html'
  };
  for (const [classKey, page] of Object.entries(routes)) {
    assert.match(lobby, new RegExp(classKey + ":'" + page.replaceAll('.', '\\\\.') + "'"));
  }
  assert.match(lobby, /destino\.searchParams\.set\('raca', String\(racaSelecionadaGrimorio\.id\)\)/);
  assert.match(lobby, /destino\.searchParams\.set\('classe', String\(classeSelecionadaGrimorio\.id\)\)/);
  assert.match(lobby, /var paginaCriacao = paginasCriacao\[classeKey\]/);
  assert.doesNotMatch(lobby, /Todas as classes D&D 3\.5 usam o motor integrado da ficha/);
});

test('cada criação inicia um estado novo e conclui pela RPC de criação', () => {
  assert.match(sheet, /fichaSRD35=\{criacao:true,character:\{\}/);
  assert.match(sheet, /sb\.rpc\('finalizar_criacao_personagem_srd'/);
  assert.match(sheet, /window\.location\.href='ficha\.html\?ruleset=dnd35&char='/);
});

test('a galeria abre cada ficha SRD pelo identificador próprio no motor integrado', () => {
  assert.match(lobby, /var sheetUrl = sheet \? 'ficha\.html\?ruleset=dnd35&char=' : 'ficha\.html\?char='/);
  assert.doesNotMatch(lobby, /ficha-original\.html/);
});
