import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lobby = readFileSync(new URL('../lobby.html', import.meta.url), 'utf8');
const sheet = readFileSync(new URL('../ficha.html', import.meta.url), 'utf8');

test('toda nova ficha D&D 3.5 começa no motor integrado com raça e classe escolhidas', () => {
  assert.match(lobby, /var destino = new URL\('ficha\.html', window\.location\.href\)/);
  assert.match(lobby, /destino\.searchParams\.set\('mode', 'criar'\)/);
  assert.match(lobby, /destino\.searchParams\.set\('ruleset', 'dnd35'\)/);
  assert.match(lobby, /destino\.searchParams\.set\('raca', String\(racaSelecionadaGrimorio\.id\)\)/);
  assert.match(lobby, /destino\.searchParams\.set\('classe', String\(classeSelecionadaGrimorio\.id\)\)/);
  assert.doesNotMatch(lobby, /criacao-mago\.html|criacao-clerigo\.html|criacao-druida\.html|criacao-bardo\.html/);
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
