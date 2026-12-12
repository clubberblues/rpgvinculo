'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const creationScripts = [
  'barbarian-creation-v1.js',
  'bard-creation-v1.js',
  'cleric-creation-v1.js',
  'druid-creation-v1.js',
  'fighter-creation-v1.js',
  'mage-creation-v2.js',
  'monk-creation-v1.js',
  'paladin-creation-v1.js',
  'ranger-creation-v1.js',
  'rogue-creation-v1.js',
  'sorcerer-creation-v1.js'
];

test('each new creation attempt receives an isolated draft key for all 11 classes', () => {
  for (const filename of creationScripts) {
    const source = fs.readFileSync(path.join(root, filename), 'utf8');
    assert.match(source, /params\.get\('draft'\)/, filename + ' must read the creation attempt ID');
    assert.match(source, /vinculo:dnd35:creation:v4:/, filename + ' must use the isolated draft namespace');
    assert.match(source, /\+draftId;/, filename + ' must include the attempt ID in its draft key');
    assert.match(source, /if\(!createdCharacterId\)/, filename + ' must create a new database character for a new draft');
  }
});

test('the Lobby generates a fresh draft ID whenever a class creation is opened', () => {
  const lobby = fs.readFileSync(path.join(root, 'lobby.html'), 'utf8');
  assert.match(lobby, /randomUUID\(\)/);
  assert.match(lobby, /searchParams\.set\('draft', draftId\)/);
  assert.match(lobby, /searchParams\.set\('raca'/);
  assert.match(lobby, /searchParams\.set\('classe'/);
});

test('all class creation pages load the isolated-draft script version', () => {
  const pages = [
    'criacao-barbaro.html', 'criacao-bardo.html', 'criacao-clerigo.html',
    'criacao-druida.html', 'criacao-feiticeiro.html', 'criacao-guerreiro.html',
    'criacao-ladino.html', 'criacao-mago.html', 'criacao-monge.html',
    'criacao-paladino.html', 'criacao-patrulheiro.html'
  ];
  for (const filename of pages) {
    const source = fs.readFileSync(path.join(root, filename), 'utf8');
    assert.match(source, /creation-(?:v1|v2)\.js\?v=(?:20261208-independent-drafts-01|20261209-mage-finalization-03|20261209-age-rules-01|20261209-mage-feat-rules-04|20261209-mage-spell-gates-05|20261209-mage-corrections-01|20261210-mage-corrections-02|20261210-mage-corrections-03|20261210-mage-corrections-04|20261210-mage-corrections-06|20261210-mage-corrections-07|20261210-feat-skill-bonus-01|20261210-feat-passives-02|20261210-familiar-metric-01|20261209-feat-school-02|20261212-rule-validation-01|20261212-feat-final-validation-02|20261212-spell-mastery-03|20261212-spell-mastery-04|20261212-passive-feat-modifiers-05|20261212-proficiency-feats-06)/, filename);
  }
});
