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


  const SIZE_RULES = Object.freeze({
    fine: Object.freeze({ label: 'Ínfimo', ac: 8, attack: 8, grapple: -16, hide: 16, space: '½ pé', reach: '0 pés', carryingCapacity: '⅛' }),
    diminutive: Object.freeze({ label: 'Diminuto', ac: 4, attack: 4, grapple: -12, hide: 12, space: '1 pé', reach: '0 pés', carryingCapacity: '¼' }),
    tiny: Object.freeze({ label: 'Miúdo', ac: 2, attack: 2, grapple: -8, hide: 8, space: '2½ pés', reach: '0 pés', carryingCapacity: '½' }),
    small: Object.freeze({ label: 'Pequeno', ac: 1, attack: 1, grapple: -4, hide: 4, space: '5 pés', reach: '5 pés', carryingCapacity: '¾' }),
    medium: Object.freeze({ label: 'Médio', ac: 0, attack: 0, grapple: 0, hide: 0, space: '5 pés', reach: '5 pés', carryingCapacity: '1×' }),
    large: Object.freeze({ label: 'Grande', ac: -1, attack: -1, grapple: 4, hide: -4, space: '10 pés', reach: '10 pés', carryingCapacity: '2×' }),
    huge: Object.freeze({ label: 'Enorme', ac: -2, attack: -2, grapple: 8, hide: -8, space: '15 pés', reach: '15 pés', carryingCapacity: '4×' }),
    gargantuan: Object.freeze({ label: 'Imenso', ac: -4, attack: -4, grapple: 12, hide: -12, space: '20 pés', reach: '20 pés', carryingCapacity: '8×' }),
    colossal: Object.freeze({ label: 'Colossal', ac: -8, attack: -8, grapple: 16, hide: -16, space: '30 pés', reach: '30 pés', carryingCapacity: '16×' })
  });

  function normalizeSizeCategory(size) {
    const value = String(size || '').trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!value) return null;
    if (value.includes('colossal')) return 'colossal';
    if (value.includes('gargant') || value.includes('imenso')) return 'gargantuan';
    if (value.includes('enorme') || value.includes('huge')) return 'huge';
    if (value.includes('grande') || value.includes('large')) return 'large';
    if (value.includes('pequen') || value.includes('small')) return 'small';
    if (value.includes('medio') || value.includes('medium')) return 'medium';
    if (value.includes('miud') || value.includes('tiny')) return 'tiny';
    if (value.includes('diminut') || value.includes('diminutive')) return 'diminutive';
    if (value.includes('infimo') || value.includes('minuscul') || value.includes('fine')) return 'fine';
    return null;
  }

  function sizeEffects(size) {
    const category = normalizeSizeCategory(size);
    if (!category) {
      throw new RangeError('Categoria de tamanho não reconhecida: ' + String(size) + '.');
    }
    return Object.freeze({ category, ...SIZE_RULES[category] });
  }

  const EXOTIC_WEAPON_KEYS = new Set([
    'espada bastarda','bastard sword','machado de guerra anao','dwarven waraxe',
    'mangual duplo','dire flail','urgrosh anao','dwarven urgrosh',
    'martelo gancho gnomo','gnome hooked hammer','machado duplo orc','orc double axe',
    'espada de duas laminas','two bladed sword','corrente com cravos','spiked chain',
    'kama','nunchaku','sai','siangham','chicote','whip','bolas',
    'besta de mao','hand crossbow','besta de repeticao pesada','repeating heavy crossbow',
    'besta de repeticao leve','repeating light crossbow','rede','net','shuriken'
  ]);

  function isExoticWeapon(value) {
    const key = String(value || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\\s+/g, ' ');
    return EXOTIC_WEAPON_KEYS.has(key);
  }

  function wizardInitialFirstLevelSpellCount(finalIntelligence) {
    const score = Number(finalIntelligence);
    if (!Number.isFinite(score)) throw new TypeError('Inteligência precisa ser numérica.');
    if (score < 11) return 0;
    return 3 + Math.max(0, abilityModifier(score));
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
    normalizeSizeCategory,
    sizeEffects,
    SIZE_RULES,
    wizardInitialFirstLevelSpellCount,
    isExoticWeapon,
    firstLevelSkillPoints
  });
});
