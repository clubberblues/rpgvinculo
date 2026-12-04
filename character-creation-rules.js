(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DND35CharacterCreationRules = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const ABILITY_KEYS = Object.freeze(['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR']);
  const DEFAULT_POINT_BUY_BUDGET = 25;
  const MIN_BASE_SCORE = 8;
  const MAX_BASE_SCORE = 18;
  const POINT_BUY_COSTS = Object.freeze({
    8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5,
    14: 6, 15: 8, 16: 10, 17: 13, 18: 16
  });
  const DEFAULT_BASE_SCORES = Object.freeze({
    FOR: 8, DES: 8, CON: 8, INT: 8, SAB: 8, CAR: 8
  });

  function abilityModifier(score) {
    const value = Number(score);
    if (!Number.isFinite(value)) throw new TypeError('Atributo precisa ser numérico.');
    return Math.floor((value - 10) / 2);
  }

  function pointBuyCost(score) {
    const value = Number(score);
    if (!Number.isInteger(value) || !Object.prototype.hasOwnProperty.call(POINT_BUY_COSTS, value)) {
      throw new RangeError('Atributo comprado deve ser um inteiro entre 8 e 18.');
    }
    return POINT_BUY_COSTS[value];
  }

  function pointBuyTotal(baseScores) {
    return ABILITY_KEYS.reduce((total, key) => total + pointBuyCost(baseScores[key]), 0);
  }

  function calculateAbilityDistribution(baseScores, racialAdjustments, budget) {
    const limit = budget === undefined ? DEFAULT_POINT_BUY_BUDGET : Number(budget);
    if (!Number.isInteger(limit) || limit < 0) throw new RangeError('Orçamento de compra inválido.');
    const base = baseScores || DEFAULT_BASE_SCORES;
    const racial = racialAdjustments || {};
    const abilities = {};
    const errors = [];
    let spent = 0;

    ABILITY_KEYS.forEach((key) => {
      const score = Number(base[key]);
      if (!Number.isInteger(score) || score < MIN_BASE_SCORE || score > MAX_BASE_SCORE) {
        errors.push(key + ': valor comprado deve ficar entre 8 e 18.');
        return;
      }
      const adjustment = racial[key] === undefined || racial[key] === null ? 0 : Number(racial[key]);
      if (!Number.isInteger(adjustment)) {
        errors.push(key + ': ajuste racial inválido.');
        return;
      }
      const cost = pointBuyCost(score);
      const finalScore = score + adjustment;
      spent += cost;
      abilities[key] = Object.freeze({
        base: score,
        racialAdjustment: adjustment,
        final: finalScore,
        modifier: abilityModifier(finalScore),
        cost
      });
    });

    if (Object.keys(abilities).length !== ABILITY_KEYS.length && errors.length === 0) {
      errors.push('Os seis atributos precisam estar preenchidos.');
    }
    if (spent > limit) errors.push('A distribuição ultrapassa o orçamento de ' + limit + ' pontos.');

    return Object.freeze({
      abilities: Object.freeze(abilities),
      spent,
      remaining: limit - spent,
      budget: limit,
      valid: errors.length === 0,
      complete: errors.length === 0 && spent === limit,
      errors: Object.freeze(errors)
    });
  }

  function wizardInitialFirstLevelSpellCount(finalIntelligence) {
    return 3 + Math.max(0, abilityModifier(finalIntelligence));
  }

  function firstLevelSkillPoints(classSkillPoints, finalIntelligence, racialBonus) {
    const base = Number(classSkillPoints);
    const bonus = racialBonus === undefined ? 0 : Number(racialBonus);
    if (!Number.isInteger(base) || base < 0 || !Number.isInteger(bonus) || bonus < 0) {
      throw new RangeError('Pontos de perícia ou bônus racial inválido.');
    }
    return Math.max(1, base + abilityModifier(finalIntelligence)) * 4 + bonus;
  }

  return Object.freeze({
    ABILITY_KEYS,
    DEFAULT_POINT_BUY_BUDGET,
    MIN_BASE_SCORE,
    MAX_BASE_SCORE,
    POINT_BUY_COSTS,
    DEFAULT_BASE_SCORES,
    abilityModifier,
    pointBuyCost,
    pointBuyTotal,
    calculateAbilityDistribution,
    wizardInitialFirstLevelSpellCount,
    firstLevelSkillPoints
  });
});
