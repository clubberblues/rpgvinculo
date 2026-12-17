import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const webDir = resolve(root, 'www');
const files = [
  'index.html',
  'lobby.html',
  'ficha.html',
  'criacao-mago.html',
  'mage-creation-v2.js',
  'criacao-feiticeiro.html',
  'sorcerer-creation-v1.js',
  'criacao-druida.html',
  'druid-creation-v1.js',
  'criacao-patrulheiro.html',
  'ranger-creation-v1.js',
  'criacao-bardo.html',
  'bard-creation-v1.js',
  'criacao-clerigo.html',
  'cleric-creation-v1.js',
  'criacao-paladino.html',
  'paladin-creation-v1.js',
  'criacao-barbaro.html',
  'barbarian-creation-v1.js',
  'criacao-guerreiro.html',
  'fighter-creation-v1.js',
  'criacao-monge.html',
  'monk-creation-v1.js',
  'criacao-ladino.html',
  'rogue-creation-v1.js',
  'character-creation-rules.js',
  'race-rules.js',
  'mesa.html',
  'dice.html',
  'vinculo-ui.css',
  'vinculo-theme-obsidian-glass.css',
  'vinculo-ui.js',
  'friends-vtt-ui.js',
  'fundo-livro.png',
  'capa-mestre.png',
  'capa-jogador.png',
  'capa-monstros.png',
  'capa-mundo.png'
];

await rm(webDir, { recursive: true, force: true });
await mkdir(webDir, { recursive: true });
for (const file of files) {
  await cp(resolve(root, file), resolve(webDir, file));
}
console.log('Pacote web Android preparado: ' + files.length + ' arquivos em www/.');
