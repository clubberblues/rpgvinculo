import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const files = [
  '../barbarian-creation-v1.js',
  '../bard-creation-v1.js',
  '../cleric-creation-v1.js',
  '../druid-creation-v1.js',
  '../fighter-creation-v1.js',
  '../monk-creation-v1.js',
  '../paladin-creation-v1.js',
  '../ranger-creation-v1.js',
  '../rogue-creation-v1.js',
  '../sorcerer-creation-v1.js',
  '../mage-creation-v2.js',
];

test('Todas as 11 classes respeitam repeatable e repeatable_mode do catálogo SRD', () => {
  for (const file of files) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /priorSelections=featSelections\.filter\(item=>item\.id===feat\.id(?:&&item!==ignoredSelection)?\)/, file);
    assert.match(source, /!req\.repeatable/, file);
    assert.match(source, /req\.repeatable_mode==='different_parameter'/, file);
    assert.match(source, /priorSelections\.some\(item=>featParameterKey\(item\.parameter\)===featParameterKey\(parameter\)\)/, file);
    assert.match(source, /Adicionar outra escolha/, file);
    assert.match(source, /feat-selected-choices/, file);
    assert.match(source, /featSelections=featSelections\.filter\(\(_,i\)=>i!==index\)/, file);
  }
});
