'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('../character-creation-rules.js');

test('compra padrão começa os seis atributos em 8 sem custo', () => {
  assert.deepEqual(rules.DEFAULT_BASE_SCORES, { FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8 });
  assert.equal(rules.pointBuyTotal(rules.DEFAULT_BASE_SCORES), 0);
});

test('custos seguem a tabela de compra do D&D 3.5', () => {
  assert.deepEqual(Object.values(rules.POINT_BUY_COSTS), [0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 16]);
});

test('uma distribuição que consome 25 pontos é concluída', () => {
  const scores = { FOR: 15, DES: 14, CON: 13, INT: 10, SAB: 10, CAR: 10 };
  const result = rules.calculateAbilityDistribution(scores, {});
  assert.equal(result.spent, 25);
  assert.equal(result.remaining, 0);
  assert.equal(result.valid, true);
  assert.equal(result.complete, true);
});

test('ajustes raciais são aplicados depois da compra e não alteram seu custo', () => {
  const scores = { FOR: 8, DES: 14, CON: 12, INT: 16, SAB: 10, CAR: 11 };
  const before = rules.pointBuyTotal(scores);
  const result = rules.calculateAbilityDistribution(scores, { DES: 2, CON: -2 });
  assert.equal(result.abilities.DES.final, 16);
  assert.equal(result.abilities.DES.modifier, 3);
  assert.equal(result.abilities.CON.final, 10);
  assert.equal(result.spent, before);
});

test('modificadores usam arredondamento para baixo também em valores negativos', () => {
  assert.equal(rules.abilityModifier(8), -1);
  assert.equal(rules.abilityModifier(9), -1);
  assert.equal(rules.abilityModifier(10), 0);
  assert.equal(rules.abilityModifier(11), 0);
  assert.equal(rules.abilityModifier(12), 1);
});

test('Mago só aprende magias de 1º círculo com Inteligência 11 ou maior', () => {
  assert.equal(rules.wizardInitialFirstLevelSpellCount(8), 0);
  assert.equal(rules.wizardInitialFirstLevelSpellCount(10), 0);
  assert.equal(rules.wizardInitialFirstLevelSpellCount(11), 3);
  assert.equal(rules.wizardInitialFirstLevelSpellCount(12), 4);
  assert.equal(rules.wizardInitialFirstLevelSpellCount(16), 6);
});

test('pontos de perícia de Mago respeitam mínimo e bônus humano', () => {
  assert.equal(rules.firstLevelSkillPoints(2, 8), 4);
  assert.equal(rules.firstLevelSkillPoints(2, 14), 16);
  assert.equal(rules.firstLevelSkillPoints(2, 14, 4), 20);
});

test('atributos fora da faixa e orçamento excedido são inválidos', () => {
  const invalidScore = rules.calculateAbilityDistribution({ FOR: 7, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8 }, {});
  assert.equal(invalidScore.valid, false);
  const overBudget = rules.calculateAbilityDistribution({ FOR: 18, DES: 18, CON: 8, INT: 8, SAB: 8, CAR: 8 }, {});
  assert.equal(overBudget.valid, false);
});


test('tamanho racial aplica os modificadores oficiais de combate e perícias', () => {
  const small = rules.sizeEffects('Pequeno');
  assert.equal(small.ac, 1);
  assert.equal(small.attack, 1);
  assert.equal(small.grapple, -4);
  assert.equal(small.hide, 4);
  assert.equal(small.space, '5 pés');
  assert.equal(small.reach, '5 pés');
  const large = rules.sizeEffects('Grande');
  assert.equal(large.ac, -1);
  assert.equal(large.attack, -1);
  assert.equal(large.grapple, 4);
  assert.equal(large.hide, -4);
});

test('categorias de tamanho extremas também são reconhecidas', () => {
  assert.equal(rules.sizeEffects('Ínfimo').ac, 8);
  assert.equal(rules.sizeEffects('Minúsculo').ac, 8);
  assert.equal(rules.sizeEffects('Pequena').ac, 1);
  assert.equal(rules.sizeEffects('Diminuto').grapple, -12);
  assert.equal(rules.sizeEffects('Miúdo').hide, 8);
  assert.equal(rules.sizeEffects('Colossal').grapple, 16);
  assert.equal(rules.sizeEffects('Enorme').carryingCapacity, '4×');
});

test('tamanho desconhecido não é convertido silenciosamente em tamanho médio', () => {
  assert.throws(() => rules.sizeEffects('Gigantesco'), /não reconhecida/);
  assert.throws(() => rules.sizeEffects(null), /não reconhecida/);
});


test('catálogo comum reconhece as armas exóticas do SRD 3.5 e rejeita armas marciais', () => {
  assert.equal(rules.isExoticWeapon('Espada bastarda'), true);
  assert.equal(rules.isExoticWeapon('Martelo-gancho gnomo'), true);
  assert.equal(rules.isExoticWeapon('Bolas'), true);
  assert.equal(rules.isExoticWeapon('Besta de repetição pesada'), true);
  assert.equal(rules.isExoticWeapon('Kukri'), false);
  assert.equal(rules.isExoticWeapon('Espada longa'), false);
});
