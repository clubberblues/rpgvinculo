'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const mageSource = fs.readFileSync(path.join(__dirname, '..', 'mage-creation-v2.js'), 'utf8');
const raceSource = fs.readFileSync(path.join(__dirname, '..', 'race-rules.js'), 'utf8');
const sorcererSource = fs.readFileSync(path.join(__dirname, '..', 'sorcerer-creation-v1.js'), 'utf8');
const fichaSource = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');

function extractFunction(source, name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Missing ' + name);
  const open = source.indexOf('{', start);
  let depth = 0, quote = null, escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === String.fromCharCode(96)) { quote = char; continue; }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed ' + name);
}
function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const spellSandbox = {
  normalizeSkillName: normalize,
  spellSchoolName(id) {
    return ({abjuration:'Abjuração',conjuration:'Conjuração',divination:'Adivinhação',enchantment:'Encantamento',evocation:'Evocação',illusion:'Ilusão',necromancy:'Necromancia',transmutation:'Transmutação'})[id] || 'Universal';
  },
  spellSchoolId(spell) {
    const value = normalize(spell && spell.escola);
    if (value.startsWith('ilusao') || value.startsWith('illusion')) return 'illusion';
    if (value.startsWith('evocacao') || value.startsWith('evocation')) return 'evocation';
    if (value.startsWith('abjuracao') || value.startsWith('abjuration')) return 'abjuration';
    return 'universal';
  },
  featSelections: [],
  race: { id: 'humano' },
  result: () => ({ abilities: { INT: { modifier: 3 } } }),
  window: { DND35RaceRules: { get(race) { return { conditional: { illusionDc: race && race.id === 'gnomo' ? 1 : 0 } }; } } }
};
vm.createContext(spellSandbox);
const dcCode = [
  extractFunction(mageSource, 'wizardSpellDcBonuses'),
  extractFunction(mageSource, 'wizardSpellDc')
].join('\n');
vm.runInContext(dcCode + '\nglobalThis.calcDc = wizardSpellDc;', spellSandbox);

test('CD da magia considera círculo e modificador de Inteligência', () => {
  spellSandbox.featSelections = [];
  spellSandbox.race = { id: 'humano' };
  const result = spellSandbox.calcDc({ circulo: 1, escola: 'Evocation' });
  assert.equal(result.value, 14);
});

test('Foco em Magia só beneficia a escola escolhida', () => {
  spellSandbox.featSelections = [{ id: 'srd35_feat_spell_focus', parameter: 'Ilusão' }];
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Evocation' }).value, 14);
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Illusion' }).value, 15);
});

test('Foco em Magia Maior soma apenas com Foco em Magia na mesma escola', () => {
  spellSandbox.race = { id: 'humano' };
  spellSandbox.featSelections = [{ id: 'srd35_feat_greater_spell_focus', parameter: 'Ilusão' }];
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Illusion' }).value, 14);
  spellSandbox.featSelections = [
    { id: 'srd35_feat_spell_focus', parameter: 'Ilusão' },
    { id: 'srd35_feat_greater_spell_focus', parameter: 'Ilusão' }
  ];
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Illusion' }).value, 16);
});

test('Gnomo recebe +1 adicional somente na CD de Ilusão', () => {
  spellSandbox.featSelections = [];
  spellSandbox.race = { id: 'gnomo' };
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Illusion' }).value, 15);
  assert.equal(spellSandbox.calcDc({ circulo: 1, escola: 'Evocation' }).value, 14);
});

const metadataSandbox = { normalizeSkillName: normalize, spellCatalog: [], spellMetadataCatalog: [] };
vm.createContext(metadataSandbox);
const metadataFunctions = [
  'spellMetadataLabel',
  'spellDescriptionParts',
  'findSpellBaseReference',
  'resolveSpellDescriptionParts',
  'spellHasSavingThrow'
].map(name => extractFunction(mageSource, name)).join('\n');
vm.runInContext(metadataFunctions + '\nglobalThis.resolve = resolveSpellDescriptionParts; globalThis.hasSave = spellHasSavingThrow;', metadataSandbox);
const baseSpell = {
  id: 'protection-evil',
  nome_pt: 'Proteção contra o Mal',
  descricao_pt: [
    'Abjuração [Bem]',
    '',
    'Nível: Clérigo 1, Feiticeiro/Mago 1',
    'Componentes: V, S, M/FD',
    'Tempo de Execução: 1 ação padrão',
    'Alcance: Toque',
    'Alvo: Criatura tocada',
    'Duração: 1 min./nível (D)',
    'Teste de Resistência: Vontade anula (inofensiva)',
    'Resistência à Magia: Não; veja texto',
    '',
    'Descrição-base da proteção.'
  ].join('\n')
};
const derivedSpell = {
  id: 'protection-chaos',
  nome_pt: 'Proteção contra o Caos',
  descricao_pt: [
    'Abjuração [Ordeiro]',
    '',
    'Nível: Clérigo 1, Feiticeiro/Mago 1',
    '',
    'Esta magia funciona como proteção contra o mal, exceto que os bônus se aplicam contra criaturas caóticas.'
  ].join('\n')
};
metadataSandbox.spellCatalog = [derivedSpell];
metadataSandbox.spellMetadataCatalog = [baseSpell, derivedSpell];

test('magia derivada herda metadados técnicos traduzidos e mantém campos próprios', () => {
  const parts = metadataSandbox.resolve(derivedSpell);
  const byLabel = Object.fromEntries(parts.metadata.map(field => [field.label, field.value]));
  assert.equal(byLabel['Nível'], 'Clérigo 1, Feiticeiro/Mago 1');
  assert.equal(byLabel['Alcance'], 'Toque');
  assert.equal(byLabel['Alvo'], 'Criatura tocada');
  assert.equal(byLabel['Duração'], '1 min./nível (D)');
  assert.equal(byLabel['Componentes'], 'V, S, M/FD');
  assert.deepEqual(Array.from(parts.inheritedFrom), ['Proteção contra o Mal']);
  assert.match(parts.body.join(' '), /criaturas caóticas/);
});

test('CD só aparece quando a descrição tem teste de resistência', () => {
  const baseParts = metadataSandbox.resolve(baseSpell);
  assert.equal(metadataSandbox.hasSave(baseParts), true);
  assert.equal(metadataSandbox.hasSave({ metadata: [{ label: 'Teste de Resistência', value: 'Nenhum' }] }), false);
  assert.equal(metadataSandbox.hasSave({ metadata: [{ label: 'Teste de Resistência', value: 'Nenhum; veja texto' }] }), false);
});

const identitySandbox = {};
vm.createContext(identitySandbox);
vm.runInContext(extractFunction(mageSource, 'wizardFichaIdentity') + '\nglobalThis.identity = wizardFichaIdentity;', identitySandbox);

test('idioma do Corvo é salvo separadamente e não contamina outros familiares', () => {
  assert.equal(identitySandbox.identity({ familiar: 'raven', familiarLanguage: 'Dracônico' }, {}).familiar_idioma, 'Dracônico');
  assert.equal(identitySandbox.identity({ familiar: 'toad', familiarLanguage: 'Dracônico' }, {}).familiar_idioma, '');
  assert.match(mageSource, /familiarLanguage:typeof parsed\.wizardFeatures\.familiarLanguage==='string'/);
  assert.match(mageSource, /Escolha um idioma do catálogo para o Corvo familiar/);
  assert.match(mageSource, /languageCatalog\.forEach\(item=>\{/);
});

const raceSandbox = {};
vm.createContext(raceSandbox);
vm.runInContext(raceSource, raceSandbox);
const raceRules = raceSandbox.DND35RaceRules;

test('Anão recebe notas de perícia condicionais sem somá-las ao bônus racial geral', () => {
  assert.deepEqual(Array.from(raceRules.conditionalSkillNotes({ id: 'anao' }, 'Procurar').map(item => item.bonus)), [2]);
  assert.deepEqual(Array.from(raceRules.conditionalSkillNotes({ id: 'anao' }, 'Avaliação').map(item => item.bonus)), [2]);
  assert.deepEqual(Array.from(raceRules.conditionalSkillNotes({ id: 'anao' }, 'Ofício (Ferreiro)').map(item => item.bonus)), [2]);
  assert.deepEqual(Array.from(raceRules.conditionalSkillNotes({ id: 'elfo' }, 'Procurar')), []);
  assert.equal(raceRules.skill({ id: 'anao' }, 'Procurar'), 0);
});

test('bônus condicionais de resistência são expostos por raça e condição', () => {
  const dwarf = raceRules.conditionalSaveNotes({ id: 'anao' });
  assert.ok(dwarf.some(item => item.bonus === 2 && item.condition === 'contra veneno' && item.kind === 'fortitude'));
  assert.match(mageSource, /item\.kind==='fortitude'\?' em Fortitude'/);
  assert.ok(dwarf.some(item => item.bonus === 2 && /magias/.test(item.condition)));
  assert.ok(raceRules.conditionalSaveNotes({ id: 'elfo' }).some(item => /encantamentos/.test(item.condition)));
  assert.ok(raceRules.conditionalSaveNotes({ id: 'gnomo' }).some(item => /ilusões/.test(item.condition)));
  assert.ok(raceRules.conditionalSaveNotes({ id: 'halfling' }).some(item => /medo/.test(item.condition)));
  assert.deepEqual(Array.from(raceRules.conditionalSaveNotes({ id: 'humano' })), []);
  assert.equal(raceRules.save({ id: 'anao' }, 'fortitude', ''), 0);
});

test('bônus raciais condicionais de perícia, combate e detecção aparecem sem virar bônus permanentes', () => {
  const gnomeHide = raceRules.conditionalSkillNotes({ id: 'gnomo' }, 'Esconder-se');
  assert.ok(gnomeHide.some(item => item.bonus === 4 && /vegetação/.test(item.condition)));
  assert.equal(raceRules.skill({ id: 'gnomo' }, 'Esconder-se'), 0);

  const dwarfCombat = raceRules.conditionalCombatNotes({ id: 'anao' });
  assert.ok(dwarfCombat.some(item => item.bonus === 1 && /orcs e goblinoides/.test(item.condition)));
  assert.ok(dwarfCombat.some(item => item.bonus === 4 && item.kind === 'ac'));
  assert.ok(dwarfCombat.some(item => item.bonus === 4 && /encontrão ou rasteira/.test(item.condition)));
  assert.equal(raceRules.attack({ id: 'anao' }, 'orcs', ''), 1);
  assert.equal(raceRules.ac({ id: 'anao' }, 'giant'), 4);

  const gnomeCombat = raceRules.conditionalCombatNotes({ id: 'gnomo' });
  assert.ok(gnomeCombat.some(item => item.bonus === 1 && /kobolds e goblinoides/.test(item.condition)));
  assert.ok(gnomeCombat.some(item => item.bonus === 4 && item.kind === 'ac'));

  const halflingCombat = raceRules.conditionalCombatNotes({ id: 'halfling' });
  assert.ok(halflingCombat.some(item => item.bonus === 1 && /arremessadas e fundas/.test(item.condition)));

  assert.ok(raceRules.conditionalTraitNotes({ id: 'elfo' }).some(item => /portas secretas/.test(item.condition)));
  assert.ok(raceRules.conditionalTraitNotes({ id: 'anao' }).some(item => /construção incomum de pedra/.test(item.condition)));
  assert.ok(raceRules.conditionalTraitNotes({ id: 'anao' }).some(item => /armadura ou carga/.test(item.condition)));
  assert.ok(raceRules.conditionalTraitNotes({ id: 'gnomo' }).some(item => /mamíferos escavadores/.test(item.condition)));
  assert.match(mageSource, /conditionalCombatNotes/);
  assert.match(mageSource, /conditionalTraitNotes/);
  assert.match(mageSource, /Benefícios raciais condicionais/);
});

function normalizeCreationName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}
const familiarSandbox = {
  normalizeSkillName: normalizeCreationName,
  wizardFeatures: { familiar: 'bat' },
  familiarConditions: { withinMile: true, withinArmReach: true, lighting: 'normal' }
};
vm.createContext(familiarSandbox);
const familiarFunctions = ['familiarSkillBonus','familiarSaveBonus','familiarHitPointBonus']
  .map(name => extractFunction(mageSource, name)).join('\n');
vm.runInContext(familiarFunctions +
  '\nglobalThis.skillBonus = familiarSkillBonus; globalThis.saveBonus = familiarSaveBonus; globalThis.hpBonus = familiarHitPointBonus;',
  familiarSandbox);

test('os dez familiares aplicam os benefícios corretos e respeitam distância e iluminação', () => {
  const skillBonus = (familiar, skill, lighting = 'normal', withinMile = true) => {
    familiarSandbox.wizardFeatures.familiar = familiar;
    familiarSandbox.familiarConditions = { withinMile, withinArmReach: true, lighting };
    return familiarSandbox.skillBonus({ nome: skill });
  };
  assert.equal(skillBonus('bat', 'Ouvir'), 3);
  assert.equal(skillBonus('cat', 'Mover-se Silenciosamente'), 3);
  assert.equal(skillBonus('hawk', 'Observar', 'bright'), 3);
  assert.equal(skillBonus('hawk', 'Observar', 'normal'), 0);
  assert.equal(skillBonus('lizard', 'Escalar'), 3);
  assert.equal(skillBonus('owl', 'Observar', 'shadows'), 3);
  assert.equal(skillBonus('owl', 'Observar', 'bright'), 0);
  assert.equal(skillBonus('raven', 'Avaliação'), 3);
  assert.equal(skillBonus('snake_small_viper', 'Blefe'), 3);
  familiarSandbox.wizardFeatures.familiar = 'rat';
  assert.equal(familiarSandbox.saveBonus('fortitude'), 2);
  familiarSandbox.wizardFeatures.familiar = 'weasel';
  assert.equal(familiarSandbox.saveBonus('reflexos'), 2);
  familiarSandbox.wizardFeatures.familiar = 'toad';
  assert.equal(familiarSandbox.hpBonus(), 3);
  assert.equal(skillBonus('bat', 'Ouvir', 'normal', false), 0);
  familiarSandbox.wizardFeatures.familiar = 'rat';
  familiarSandbox.familiarConditions.withinMile = false;
  assert.equal(familiarSandbox.saveBonus('fortitude'), 0);
  familiarSandbox.wizardFeatures.familiar = 'toad';
  assert.equal(familiarSandbox.hpBonus(), 0);
});


test('descrições e condições do familiar arcano exibem a distância em metros no Mago, Feiticeiro e ficha', () => {
  for (const source of [mageSource, sorcererSource]) {
    assert.match(source, /até 1\.609 m/);
    assert.doesNotMatch(source, /1 milha/i);
    assert.match(source, /Familiar a até 1\.609 m/);
  }
  const familiarStart = fichaSource.indexOf('function dnd35FamiliarChoiceMarkup');
  const familiarEnd = fichaSource.indexOf('function dnd35ClassChoiceMarkup', familiarStart);
  assert.ok(familiarStart >= 0 && familiarEnd > familiarStart);
  const familiarMarkup = fichaSource.slice(familiarStart, familiarEnd);
  assert.match(familiarMarkup, /1\.609 m/);
  assert.doesNotMatch(familiarMarkup, /1 milha|1,6 km/i);
  assert.match(fichaSource, /Familiar: o benefício especial exige que esteja a até aproximadamente 1\.609 m/);
});

test('a confirmação revalida cada talento usando o parâmetro que o jogador escolheu', () => {
  const sandbox = {
    featSelections: [
      { id: 'srd35_feat_spell_focus', parameter: 'conjuration' },
      { id: 'srd35_feat_greater_spell_focus', parameter: 'conjuration' }
    ],
    featCatalog: [
      { id: 'srd35_feat_spell_focus', nome_pt: 'Foco em Magia' },
      { id: 'srd35_feat_greater_spell_focus', nome_pt: 'Foco em Magia Maior' }
    ],
    featEligibility(feat, parameter) {
      if (feat.id === 'srd35_feat_greater_spell_focus' && parameter !== 'conjuration') {
        return { eligible: false, reasons: ['A escola escolhida não corresponde ao pré-requisito.'] };
      }
      return { eligible: true, reasons: [] };
    }
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource, 'selectedFeatEligibilityErrors') +
    '\nglobalThis.validate = selectedFeatEligibilityErrors;', sandbox);
  assert.equal(sandbox.validate().length, 0);
  sandbox.featSelections[1].parameter = 'illusion';
  assert.equal(sandbox.validate().length, 1);
  assert.match(sandbox.validate()[0].reasons[0], /escola escolhida/);
  assert.match(mageSource, /const invalid=selectedFeatEligibilityErrors\(\)/);
  assert.match(mageSource, /featEligibility\(feat,entry\.item\.parameter\|\|''\s*,entry\.item\)/);
});


test('um talento selecionado não se invalida por contar a própria escolha como duplicata', () => {
  const feat = { id: 'srd35_feat_power_attack', nome_pt: 'Ataque Poderoso', requisitos: { type: 'General', raw: '' } };
  const sandbox = {
    featSelections: [{ id: feat.id, parameter: '' }],
    featCatalog: [feat],
    klass: { class_key: 'wizard', bab_progression: 'poor' },
    result: () => ({ abilities: { FOR: { final: 10 }, DES: { final: 10 }, INT: { final: 14 }, SAB: { final: 10 }, CON: { final: 10 }, CAR: { final: 10 } } }),
    automaticClassFeatRecords: () => [],
    featParameterPrerequisiteErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    skillRankForRequirement: () => 0,
    specialAbilityRequirementMissing: () => '',
    featParameterTypeErrors: () => [],
    normalizeSkillName: normalize
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'featParameterKey'),
    extractFunction(mageSource, 'featEligibility'),
    extractFunction(mageSource, 'selectedFeatEligibilityErrors')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.validate = selectedFeatEligibilityErrors;', sandbox);
  assert.equal(sandbox.validate().length, 0);
  sandbox.featSelections.push({ id: feat.id, parameter: '' });
  assert.equal(sandbox.validate().length, 2);
  assert.ok(sandbox.validate().every(item => item.reasons.includes('Este talento já foi escolhido.')));
  assert.match(mageSource, /featEligibility\(feat,selection\.parameter\|\|''\s*,selection\)/);
  assert.match(mageSource, /invalidSelections=existingSelections\.filter\(entry=>!featEligibility\(feat,entry\.item\.parameter\|\|''\s*,entry\.item\)\.eligible\)/);
});

test('os dez familiares usam identificadores aceitos pela ficha salva', () => {
  const ids = Array.from(mageSource.matchAll(/\{id:'([^']+)',name:'/g), match => match[1]);
  const expected = ['bat','cat','hawk','lizard','owl','rat','raven','snake_small_viper','toad','weasel'];
  assert.deepEqual(ids.filter(id => expected.includes(id)).sort(), expected.slice().sort());
  assert.match(mageSource, /snake_small_viper:\['blefe',3\]/);
  assert.doesNotMatch(mageSource, /\{id:'viper',name:'Víbora/);
});

test('a criação apresenta a seleção do idioma do Corvo e a CD final dentro de cada magia', () => {
  assert.match(mageSource, /wizard-raven-language-select/);
  assert.match(mageSource, /Campos técnicos herdados de/);
  assert.match(mageSource, /CD para o teste de resistência/);
  assert.match(mageSource, /CD base de 1º círculo/);
});

test('proficiência com arma é conferida a partir dos dados da classe e dos talentos selecionados', () => {
  const sandbox = {
    normalizeSkillName: normalize,
    featSelections: [],
    klass: { class_key: 'wizard', dados_tecnicos: { proficiencias: { armas: ['Clava', 'Adaga', 'Besta leve', 'Besta pesada', 'Bordão'] } } },
    rules: { isExoticWeapon(value) { return normalize(value) === 'besta de mao'; } }
  };
  vm.createContext(sandbox);
  const code = [extractFunction(mageSource, 'featParameterKey'), extractFunction(mageSource, 'weaponProficiencyRequirementMissing')].join('\n');
  vm.runInContext(code + '\nglobalThis.check = weaponProficiencyRequirementMissing;', sandbox);
  assert.equal(sandbox.check('Besta leve'), '');
  assert.equal(sandbox.check('Clava'), '');
  assert.match(sandbox.check('Espada longa'), /Proficiência/);
  assert.match(sandbox.check('Besta de mão'), /Proficiência/);
  sandbox.featSelections = [{ id: 'srd35_feat_exotic_weapon_proficiency', parameter: 'Besta de mão' }];
  assert.equal(sandbox.check('Besta de mão'), '');
  sandbox.featSelections = [{ id: 'srd35_feat_martial_weapon_proficiency', parameter: 'Espada longa' }];
  assert.equal(sandbox.check('Espada longa'), '');
});

test('o resumo de pré-requisitos não oculta exigência de proficiência com arma', () => {
  const sandbox = {
    featCatalog: [],
    visibleSkillCatalog: () => [],
    normalizeSkillName: normalize,
    featParameterKey(value) { return normalize(value); },
    featTextSections: () => [],
    specialAbilityRequirementLabel: value => value
  };
  vm.createContext(sandbox);
  const code = extractFunction(mageSource, 'featRequirementSummary');
  vm.runInContext(code + '\nglobalThis.summary = featRequirementSummary;', sandbox);
  assert.match(sandbox.summary({ requisitos: { weapon_proficiency_required: true, parameter_type: 'weapon', raw: '' } }), /Proficiência com a arma escolhida/);
  assert.match(sandbox.summary({ requisitos: { weapon_proficiency_required: true, parameter_type: 'crossbow', raw: '' } }), /tipo de besta escolhido/);
});

test('a criação carrega dados técnicos da classe para validar suas proficiências', () => {
  assert.match(mageSource, /srd_classes'\)\.select\('id,nome,class_key,pericias_por_nivel,pericias_classe,bab_progression,dados_tecnicos'\)/);
  assert.match(mageSource, /req\.weapon_proficiency_required&&parameter/);
});


test('talento sem pré-requisitos não exibe uma exigência inventada', () => {
  const sandbox = {
    featCatalog: [],
    visibleSkillCatalog: () => [],
    normalizeSkillName: normalize,
    specialAbilityRequirementLabel: value => value
  };
  vm.createContext(sandbox);
  const code = [extractFunction(mageSource, 'featParameterKey'), extractFunction(mageSource, 'featTextSections'), extractFunction(mageSource, 'featRequirementSummary')].join('\n');
  vm.runInContext(code + '\nglobalThis.summary = featRequirementSummary;', sandbox);
  assert.equal(sandbox.summary({ requisitos: { raw: '', type: 'General' }, descricao_pt: 'Benefício: Você recebe +2.' }), '');
  assert.equal(sandbox.summary({ requisitos: { raw: 'Nenhum.', type: 'General' }, descricao_pt: 'Benefício: Você recebe +2.' }), '');
});

test('o resumo mostra o talento pré-requisito pelo nome e une a exigência de parâmetro sem duplicá-la', () => {
  const sandbox = {
    featCatalog: [{ id: 'srd35_feat_spell_focus', nome_pt: 'Foco em Magia' }],
    visibleSkillCatalog: () => [],
    normalizeSkillName: normalize,
    specialAbilityRequirementLabel: value => value
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'featParameterKey'),
    extractFunction(mageSource, 'featTextSections'),
    extractFunction(mageSource, 'featRequirementSummary')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.summary = featRequirementSummary;', sandbox);
  const result = sandbox.summary({
    requisitos: {
      feat_ids: ['srd35_feat_spell_focus'],
      feat_parameter_matches: ['srd35_feat_spell_focus'],
      parameter_type: 'spell_school'
    },
    descricao_pt: 'Escolha uma escola de magia à qual você já tenha aplicado Foco em Magia.'
  });
  assert.equal(result, 'Foco em Magia (mesma escola escolhida)');
});

test('Aprimorar Invocação apresenta o talento e a escola exigida de forma única', () => {
  const sandbox = {
    featCatalog: [{ id: 'srd35_feat_spell_focus', nome_pt: 'Foco em Magia' }],
    visibleSkillCatalog: () => [],
    normalizeSkillName: normalize,
    specialAbilityRequirementLabel: value => value
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'featParameterKey'),
    extractFunction(mageSource, 'featTextSections'),
    extractFunction(mageSource, 'featRequirementSummary')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.summary = featRequirementSummary;', sandbox);
  const result = sandbox.summary({
    requisitos: {
      feat_ids: ['srd35_feat_spell_focus'],
      feat_parameters: { srd35_feat_spell_focus: 'conjuration' }
    },
    descricao_pt: ''
  });
  assert.equal(result, 'Foco em Magia (Conjuração)');
});

test('o talento só fica elegível quando os atributos e o BBA do Mago de 1º nível cumprem o requisito', () => {
  const sandbox = {
    featSelections: [],
    featCatalog: [],
    klass: { class_key: 'wizard', bab_progression: 'poor' },
    result: () => ({ abilities: { FOR: { final: 12 }, DES: { final: 12 }, INT: { final: 14 }, SAB: { final: 10 }, CON: { final: 10 }, CAR: { final: 10 } } }),
    automaticClassFeatRecords: () => [],
    featParameterPrerequisiteErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    skillRankForRequirement: () => 0,
    specialAbilityRequirementMissing: () => '',
    featParameterTypeErrors: () => [],
    featParameterKey: normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource, 'featEligibility') + '\nglobalThis.eligible = featEligibility;', sandbox);
  assert.equal(sandbox.eligible({ requisitos: { for_min: 13 } }).eligible, false);
  assert.equal(sandbox.eligible({ requisitos: { des_min: 13 } }).eligible, false);
  assert.equal(sandbox.eligible({ requisitos: { bab_min: 1 } }).eligible, false);
  sandbox.result = () => ({ abilities: { FOR: { final: 13 }, DES: { final: 13 }, INT: { final: 14 }, SAB: { final: 10 }, CON: { final: 10 }, CAR: { final: 10 } } });
  assert.equal(sandbox.eligible({ requisitos: { for_min: 13 } }).eligible, true);
  assert.equal(sandbox.eligible({ requisitos: { des_min: 13 } }).eligible, true);
  sandbox.klass.bab_progression = 'good';
  assert.equal(sandbox.eligible({ requisitos: { bab_min: 1 } }).eligible, true);
});

test('o cartão omite a linha Pré-requisito quando não existe requisito real e bloqueia seleção inválida', () => {
  assert.ok(mageSource.includes('const requirementSummary=featRequirementSummary(feat);if(requirementSummary){'));
  assert.ok(mageSource.includes('action.disabled=canRemove?false:!canAdd;'));
  assert.ok(mageSource.includes("parameterInput.addEventListener('input',updateTalentChoiceState)"));
  assert.equal(mageSource.includes('Nenhum pré-requisito adicional.'), false);
});

test('bônus passivos de talentos alteram perícias da ficha sem duplicar Prontidão do familiar', () => {
  const sandbox = {
    dnd35SavedFeatRecords: () => [
      {id:'srd35_feat_acrobatic'},
      {id:'srd35_feat_skill_focus',parametro:'Acrobacia'},
      {id:'srd35_feat_alertness'}
    ],
    dnd35Objeto: value => value || {},
    dnd35Norm: normalize,
    feats: [],
    ident: {}
  };
  const state = {
    sheet:{talentos:[{id:'srd35_feat_acrobatic'},{id:'srd35_feat_skill_focus',parametro:'Acrobacia'},{id:'srd35_feat_alertness'}]},
    identidade:{familiar_id:'cat',familiar_alertness:true},
    feats:[
      {id:'srd35_feat_acrobatic',nome_pt:'Acrobático',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'skill:acrobacia',value:2,bonus_type:'untyped'}]}}},
      {id:'srd35_feat_skill_focus',nome_pt:'Foco em Perícia',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'skill:{parameter}',value:3,bonus_type:'untyped'}]}}},
      {id:'srd35_feat_alertness',nome_pt:'Prontidão',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'skill:observar',value:2,bonus_type:'untyped'}]}}}
    ]
  };
  sandbox.dnd35SavedFeatRecords = stateRecords => stateRecords.sheet.talentos;
  sandbox.dnd35Objeto = value => value || {};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35SkillEffectTargetKey') + '\n' + extractFunction(fichaSource, 'dnd35PassiveFeatSkillBonus') + '\nglobalThis.bonus = dnd35PassiveFeatSkillBonus;', sandbox);
  assert.equal(sandbox.bonus(state,{id:'srd35_skill_tumble',nome:'Acrobacia'}),5);
  assert.equal(sandbox.bonus(state,{id:'srd35_skill_spot',nome:'Observar'}),0);
  state.identidade.familiar_alertness=false;
  assert.equal(sandbox.bonus(state,{id:'srd35_skill_spot',nome:'Observar'}),2);
});

test('criação do Mago soma efeitos passivos estruturados de talentos às perícias', () => {
  const sandbox = {
    featSelections:[{id:'srd35_feat_acrobatic'},{id:'srd35_feat_skill_focus',parameter:'Acrobacia'}],
    featCatalog:[
      {id:'srd35_feat_acrobatic',nome_pt:'Acrobático',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'skill:acrobacia',value:2,bonus_type:'untyped'}]}}},
      {id:'srd35_feat_skill_focus',nome_pt:'Foco em Perícia',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'skill:{parameter}',value:3,bonus_type:'untyped'}]}}}
    ],
    normalizeSkillName: normalize
  };
  vm.createContext(sandbox);
  const code = extractFunction(mageSource,'skillEffectTargetKey') + '\n' + extractFunction(mageSource,'passiveFeatSkillBonus');
  vm.runInContext(code+'\nglobalThis.bonus=passiveFeatSkillBonus;',sandbox);
  assert.equal(sandbox.bonus({id:'srd35_skill_tumble',nome:'Acrobacia'}),5);
});


test('idade mínima do Mago segue a tabela racial de idade inicial do D&D 3.5', () => {
  const sandbox = {
    race: { nome: 'Anão' },
    AGE_THRESHOLDS: {
      'Humano':[15,35,53,70],
      'Anão':[40,125,188,250],
      'Elfo':[110,175,263,350],
      'Gnomo':[40,100,150,200],
      'Halfling':[20,50,75,100],
      'Meio-elfo':[20,62,93,125],
      'Meio-orc':[14,30,45,60]
    },
    WIZARD_STARTING_AGE_DICE: {
      'Humano':2,'Anão':7,'Elfo':10,'Gnomo':9,'Halfling':4,'Meio-elfo':3,'Meio-orc':2
    }
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'raceAgeThresholds'),
    extractFunction(mageSource, 'minimumStartingAge'),
    extractFunction(mageSource, 'ageRange')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.range = ageRange;', sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.range('Adulto'))), {min:47,max:124});
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.range('Meia-idade'))), {min:125,max:187});
  sandbox.race = { nome:'Humano' };
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.range('Adulto'))), {min:17,max:34});
  sandbox.race = { nome:'Elfo' };
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.range('Adulto'))), {min:120,max:174});
});


test('a criação do Mago persiste as chaves normalizadas de Ofício e Profissão', () => {
  const sandbox = {
    skillSpecializations: {oficio:['Ferreiro'],profissao:['Herbalista','Astrônomo']},
    normalizeSkillName: normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource, 'wizardSkillSpecializationRecords') + '\nglobalThis.records = wizardSkillSpecializationRecords;', sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.records())), [
    {type:'oficio',key:'srd35_skill_oficio_ferreiro',name:'Ferreiro'},
    {type:'profissao',key:'srd35_skill_profissao_herbalista',name:'Herbalista'},
    {type:'profissao',key:'srd35_skill_profissao_astronomo',name:'Astrônomo'}
  ]);
});

test('confirmar talentos avança quando um talento sem pré-requisitos foi selecionado', () => {
  const feat = {
    id: 'srd35_feat_acrobatic',
    nome_pt: 'Acrobático',
    requisitos: { type: 'General', raw: '' },
    exige_parametro: false
  };
  const sandbox = {
    featSelections: [{ id: feat.id, parameter: '' }],
    featCatalog: [feat],
    klass: { class_key: 'wizard', bab_progression: 'poor' },
    result: () => ({ abilities: {
      FOR:{final:10}, DES:{final:10}, CON:{final:10},
      INT:{final:14}, SAB:{final:10}, CAR:{final:10}
    }}),
    automaticClassFeatRecords: () => [],
    featParameterPrerequisiteErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    skillRankForRequirement: () => 0,
    specialAbilityRequirementMissing: () => '',
    featParameterTypeErrors: () => [],
    normalizeSkillName: normalize,
    featSlotCount: () => 1,
    clearError() {},
    saveDraft() {},
    showWizardFeaturesStage: () => { sandbox.stage = 'wizard'; },
    showError: message => { sandbox.error = message; }
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'featParameterKey'),
    extractFunction(mageSource, 'featEligibility'),
    extractFunction(mageSource, 'selectedFeatEligibilityErrors'),
    extractFunction(mageSource, 'confirmTalents')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.confirm = confirmTalents;', sandbox);
  sandbox.confirm();
  assert.equal(sandbox.stage, 'wizard');
  assert.equal(sandbox.error, undefined);
});

test('confirmar talentos bloqueia seleção cujo pré-requisito deixou de ser atendido', () => {
  const feat = {
    id: 'ataque_poderoso',
    nome_pt: 'Ataque Poderoso',
    requisitos: { type: 'General', raw: 'For 13', for_min: 13 },
    exige_parametro: false
  };
  const sandbox = {
    featSelections: [{ id: feat.id, parameter: '' }],
    featCatalog: [feat],
    klass: { class_key: 'wizard', bab_progression: 'poor' },
    result: () => ({ abilities: {
      FOR:{final:10}, DES:{final:10}, CON:{final:10},
      INT:{final:14}, SAB:{final:10}, CAR:{final:10}
    }}),
    automaticClassFeatRecords: () => [],
    featParameterPrerequisiteErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    skillRankForRequirement: () => 0,
    specialAbilityRequirementMissing: () => '',
    featParameterTypeErrors: () => [],
    normalizeSkillName: normalize,
    featSlotCount: () => 1,
    clearError() {},
    saveDraft() {},
    renderTalents() {},
    showWizardFeaturesStage: () => { sandbox.stage = 'wizard'; },
    showError: message => { sandbox.error = message; }
  };
  vm.createContext(sandbox);
  const code = [
    extractFunction(mageSource, 'featParameterKey'),
    extractFunction(mageSource, 'featEligibility'),
    extractFunction(mageSource, 'selectedFeatEligibilityErrors'),
    extractFunction(mageSource, 'confirmTalents')
  ].join('\n');
  vm.runInContext(code + '\nglobalThis.confirm = confirmTalents;', sandbox);
  sandbox.confirm();
  assert.equal(sandbox.stage, undefined);
  assert.match(sandbox.error, /Ataque Poderoso: Força 13/);
});

test('o salvamento final revalida os pré-requisitos de cada talento selecionado', () => {
  assert.match(
    mageSource,
    /const invalidFeats=selectedFeatEligibilityErrors\(\);if\(invalidFeats\.length\)return reject\('Revise os pré-requisitos dos talentos:/
  );
});

test('a ficha lista efeitos condicionais dos talentos sem convertê-los em bônus permanentes', () => {
  const ids = [
    'srd35_feat_combat_casting','srd35_feat_endurance','srd35_feat_run',
    'srd35_feat_two_weapon_defense','srd35_feat_improved_overrun',
    'srd35_feat_improved_sunder','srd35_feat_improved_shield_bash',
    'srd35_feat_blind_fight','srd35_feat_deflect_arrows','srd35_feat_snatch_arrows',
    'srd35_feat_mounted_archery','srd35_feat_ride_by_attack','srd35_feat_trample',
    'srd35_feat_spirited_charge','srd35_feat_far_shot','srd35_feat_improved_critical',
    'srd35_feat_improved_precise_shot','srd35_feat_quick_draw','srd35_feat_rapid_reload',
    'srd35_feat_improved_feint','srd35_feat_improved_counterspell','srd35_feat_track'
  ];
  const sandbox = {
    dnd35SavedFeatRecords: () => ids.map(id => ({ id }))
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
    '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes = Array.from(sandbox.notes);
  assert.ok(notes.length >= ids.length);
  for (const phrase of [
    '+4 em testes de Concentração',
    '+4 no teste resistido de Força',
    '+1 de bônus de escudo na CA',
    'dobra a margem de ameaça',
    'reduz pela metade as penalidades',
    'dobra o incremento'
  ]) assert.ok(notes.some(note => note.includes(phrase)), phrase);
});

const sheetMetadataSandbox = {};
vm.createContext(sheetMetadataSandbox);
vm.runInContext(
  extractFunction(fichaSource, 'dnd35SpellDescriptionMetadata') +
  '\nglobalThis.read = dnd35SpellDescriptionMetadata;',
  sheetMetadataSandbox
);

test('ficha de consulta herda metadados técnicos de magias derivadas', () => {
  const base = {
    id: 'protection-evil',
    nome_pt: 'Proteção contra o Mal',
    descricao_pt: [
      'Abjuração [Bem]',
      'Nível: Clérigo 1, Feiticeiro/Mago 1',
      'Componentes: V, S, M/FD',
      'Tempo de Execução: 1 ação padrão',
      'Alcance: Toque',
      'Alvo: Criatura tocada',
      'Duração: 1 min./nível (D)',
      'Teste de Resistência: Vontade anula (inofensiva)',
      'Resistência à Magia: Não; veja texto',
      '',
      'Descrição-base.'
    ].join('\n')
  };
  const derived = {
    id: 'protection-chaos',
    nome_pt: 'Proteção contra o Caos',
    descricao_pt: [
      'Abjuração [Ordeiro]',
      'Nível: Clérigo 1, Feiticeiro/Mago 1',
      'Esta magia funciona como proteção contra o mal, exceto que os bônus se aplicam contra criaturas caóticas.'
    ].join('\n')
  };
  const parts = sheetMetadataSandbox.read(derived, [base, derived]);
  assert.equal(parts.metadata['Alcance'], 'Toque');
  assert.equal(parts.metadata['Duração'], '1 min./nível (D)');
  assert.equal(parts.metadata['Componentes'], 'V, S, M/FD');
  assert.equal(parts.metadata['Teste de resistência'], 'Vontade anula (inofensiva)');
  assert.equal(parts.metadata['Resistência à magia'], 'Não; veja texto');
  assert.deepEqual(Array.from(parts.inheritedFrom), ['Proteção contra o Mal']);
  assert.match(parts.body.join(' '), /criaturas caóticas/);
});

test('o rótulo técnico de componente singular é reconhecido como Componentes', () => {
  const parts = sheetMetadataSandbox.read({
    id: 'hold-portal',
    nome_pt: 'Trancar Portal',
    descricao_pt: 'Abjuração\nComponente: V\nAlcance: Médio (30 m + 3 m/nível)'
  }, []);
  assert.equal(parts.metadata['Componentes'], 'V');
});

const masterySandbox = {
  featSelections: [],
  result: () => ({ abilities: { INT: { modifier: 2 } } }),
  availableWizardSpells: () => [
    { id: 'cantrip-a', nome_pt: 'Ler Magias', circulo: 0 },
    { id: 'spell-one', nome_pt: 'Armadura Arcana', circulo: 1 },
    { id: 'spell-two', nome_pt: 'Mísseis Mágicos', circulo: 1 }
  ],
  selectedFirstLevelSpells: () => ['spell-one', 'spell-two'],
  requiredFirstLevelSpells: () => 2
};
vm.createContext(masterySandbox);
const masteryFunctions = [
  'spellMasteryRecords',
  'spellMasterySpellIds',
  'pruneSpellMasterySelections',
  'spellMasteryValidationErrors',
  'spellbookIsValid'
].map(name => extractFunction(mageSource, name)).join('\n');
vm.runInContext(masteryFunctions + '\nglobalThis.validate = spellMasteryValidationErrors; globalThis.prune = pruneSpellMasterySelections; globalThis.isValid = spellbookIsValid;', masterySandbox);

test('Maestria em Magia exige uma quantidade igual ao modificador de Inteligência', () => {
  masterySandbox.featSelections = [{ id: 'srd35_feat_spell_mastery', parameter: 'cantrip-a,spell-one' }];
  assert.deepEqual(Array.from(masterySandbox.validate()), []);
  assert.equal(masterySandbox.isValid(), true);
  masterySandbox.featSelections[0].parameter = 'spell-one';
  assert.ok(masterySandbox.validate().some(error => /exatamente 2 magia/.test(error)));
  assert.equal(masterySandbox.isValid(), false);
});

test('cada ocorrência de Maestria em Magia mantém sua própria escolha de magias', () => {
  masterySandbox.featSelections = [
    { id: 'srd35_feat_spell_mastery', parameter: 'cantrip-a,spell-one' },
    { id: 'srd35_feat_spell_mastery', parameter: 'spell-one,spell-two' }
  ];
  assert.deepEqual(Array.from(masterySandbox.validate()), []);
});

test('Maestria em Magia rejeita duplicatas e magias fora do grimório', () => {
  masterySandbox.featSelections = [{ id: 'srd35_feat_spell_mastery', parameter: 'spell-one,spell-one' }];
  assert.ok(masterySandbox.validate().some(error => /Não repita/.test(error)));
  masterySandbox.featSelections = [{ id: 'srd35_feat_spell_mastery', parameter: 'spell-one,unknown-spell' }];
  assert.ok(masterySandbox.validate().some(error => /já registrados no grimório/.test(error)));
});

test('Maestria em Magia remove escolhas que deixaram de pertencer ao grimório', () => {
  masterySandbox.featSelections = [{ id: 'srd35_feat_spell_mastery', parameter: 'cantrip-a,spell-one' }];
  masterySandbox.selectedFirstLevelSpells = () => [];
  assert.equal(masterySandbox.prune(), true);
  assert.equal(masterySandbox.featSelections[0].parameter, 'cantrip-a');
  masterySandbox.selectedFirstLevelSpells = () => ['spell-one', 'spell-two'];
});

test('a etapa do grimório apresenta a seleção individual de cada Maestria em Magia', () => {
  assert.match(mageSource, /Para cada ocorrência do talento, escolha/);
  assert.match(mageSource, /spellbook-mastery-choice/);
  assert.match(mageSource, /selection\.parameter=next\.join\(','\)/);
});

const masteryNotesSandbox = {
  dnd35SavedFeatRecords: () => [
    { id: 'srd35_feat_spell_mastery', parametro: 'spell-one,spell-two' },
    { id: 'srd35_feat_spell_mastery', parametro: 'cantrip-a' }
  ],
  srdSpells: [
    { id: 'spell-one', nome_pt: 'Armadura Arcana' },
    { id: 'spell-two', nome_pt: 'Mísseis Mágicos' },
    { id: 'cantrip-a', nome_pt: 'Ler Magias' }
  ],
  dnd35SpellNamePt: spell => spell.nome_pt,
  dnd35FeatParamNorm: normalize
};
vm.createContext(masteryNotesSandbox);
vm.runInContext(
  extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
  '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({ srdSpells: srdSpells });',
  masteryNotesSandbox
);

test('a ficha reaberta identifica as magias escolhidas em cada Maestria em Magia', () => {
  const notes = Array.from(masteryNotesSandbox.notes);
  assert.equal(notes.length, 2);
  assert.match(notes[0], /Armadura Arcana, Mísseis Mágicos/);
  assert.match(notes[1], /Ler Magias/);
});

test('Maestria em Magia sem parâmetros não afirma que a seleção está indisponível', () => {
  const sandbox = { dnd35SavedFeatRecords: () => [{ id: 'srd35_feat_spell_mastery', parametro: null }] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') + '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});', sandbox);
  assert.match(sandbox.notes[0], /Nenhuma magia dominada foi registrada/);
  assert.match(sandbox.notes[0], /não prepara magias automaticamente/);
  assert.doesNotMatch(sandbox.notes[0], /seleção.*não está disponível/);
});

test('ficha reaberta apresenta efeitos de invocação, materiais e talentos metamágicos', () => {
  const ids = [
    'srd35_feat_augment_summoning','srd35_feat_eschew_materials','srd35_feat_diehard',
    'srd35_feat_leadership','srd35_feat_quicken_spell','srd35_feat_widen_spell',
    'srd35_feat_enlarge_spell','srd35_feat_heighten_spell','srd35_feat_extend_spell',
    'srd35_feat_still_spell','srd35_feat_silent_spell','srd35_feat_maximize_spell',
    'srd35_feat_empower_spell'
  ];
  const sandbox = { dnd35SavedFeatRecords: () => ids.map(id => ({ id })) };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
    '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes = Array.from(sandbox.notes);
  assert.ok(notes.length >= ids.length);
  for (const phrase of [
    '+4 de bônus de aprimoramento em Força e Constituição',
    'até 1 PO',
    'se estabiliza automaticamente',
    'ação livre',
    'dobra todas as medidas',
    'círculo efetivo',
    'aumenta em 50%'
  ]) assert.ok(notes.some(note => note.includes(phrase)), phrase);
});

test('Maestria em Magia não exibe IDs internos como campo de texto na ficha', () => {
  const sandbox = { dnd35Objeto: value => value && typeof value === 'object' ? value : {} };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatParameterType') +
    '\nglobalThis.paramType = dnd35FeatParameterType;',
    sandbox
  );
  assert.equal(
    sandbox.paramType({ id: 'srd35_feat_spell_mastery', requisitos: {} }),
    ''
  );
});

test('a prévia do Mago aplica bônus passivos de PV, resistências, iniciativa e penetração', () => {
  const catalog = [
    ['tenacidade','hit_points',3],
    ['fortitude-maior','fortitude',2],
    ['reflexos-rapidos','reflex',2],
    ['vontade-de-ferro','will',2],
    ['iniciativa-aprimorada','initiative',4],
    ['penetracao-magica','spell_penetration',2],
    ['tiro-queima-roupa','attack_ranged',1]
  ].map(([id,stat,value]) => ({
    id,
    mechanics: {
      engine_status: 'ready',
      activation: { mode: 'passive' },
      resolution: { effects: [{
        kind: 'modifier', stat, value, bonus_type: 'untyped',
        ...(id === 'tiro-queima-roupa' ? { conditions: [{ type: 'target_distance_max_m', value: 9 }] } : {})
      }] }
    }
  }));
  const sandbox = {
    featSelections: catalog.map(feat => ({ id: feat.id })),
    featCatalog: catalog
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource, 'passiveFeatModifier') +
    '\nglobalThis.bonus = passiveFeatModifier;',
    sandbox
  );
  for (const [stat,value] of [
    ['hit_points',3],['fortitude',2],['reflex',2],['will',2],
    ['initiative',4],['spell_penetration',2]
  ]) assert.equal(sandbox.bonus(stat), value, stat);
  assert.equal(sandbox.bonus('attack_ranged'), 0, 'bônus condicionado não deve entrar no total permanente');
});

test('o salvamento inicial do Mago grava PV com bônus de Tenacidade', () => {
  assert.match(
    mageSource,
    /const hp=Math\.max\(1,4\+calc\.abilities\.CON\.modifier\)\+familiarHitPointBonus\(\)\+passiveFeatModifier\('hit_points'\);/
  );
});

test('talentos de proficiência do Mago são salvos em armas, armaduras e escudos', () => {
  const selections = [
    { id: 'srd35_feat_simple_weapon_proficiency' },
    { id: 'srd35_feat_martial_weapon_proficiency', parameter: 'Arco longo' },
    { id: 'srd35_feat_exotic_weapon_proficiency', parameter: 'Corrente com cravos' },
    { id: 'srd35_feat_armor_proficiency_medium' },
    { id: 'srd35_feat_tower_shield_proficiency' }
  ];
  const sandbox = {
    featSelections: selections,
    normalizeSkillName: value => String(value || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource, 'wizardFeatProficiencies') +
    '\nglobalThis.proficiencies = wizardFeatProficiencies;',
    sandbox
  );
  const prof = sandbox.proficiencies();
  assert.ok(prof.armas.includes('Armas simples'));
  assert.ok(prof.armas.includes('Arco longo'));
  assert.ok(prof.armas.includes('Corrente com cravos'));
  assert.ok(prof.armaduras.includes('Armaduras leves'));
  assert.ok(prof.armaduras.includes('Armaduras médias'));
  assert.ok(prof.escudos.includes('Escudos'));
  assert.ok(prof.escudos.includes('Escudo de corpo'));
});

test('a ficha consultada combina proficiências da classe, identidade salva e talentos', () => {
  const sandbox = {
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35FeatParamNorm: value => String(value || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(),
    dnd35SavedFeatRecords: state => state.identidade.talentos_detalhados
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35ProficienciesForSheet') +
    '\nglobalThis.merge = dnd35ProficienciesForSheet;',
    sandbox
  );
  const state = {
    classe: { dados_tecnicos: { proficiencias: {
      armas: ['Clava', 'Adaga'],
      armaduras: [],
      escudos: []
    } } },
    identidade: {
      proficiencias: { armas: ['Bordão'], armaduras: [], escudos: [] },
      talentos_detalhados: [
        { id: 'srd35_feat_simple_weapon_proficiency' },
        { id: 'srd35_feat_martial_weapon_proficiency', parametro: 'Arco longo' },
        { id: 'srd35_feat_armor_proficiency_medium' },
        { id: 'srd35_feat_shield_proficiency' }
      ]
    }
  };
  const prof = sandbox.merge(state);
  assert.deepEqual(Array.from(prof.armas), ['Clava', 'Adaga', 'Bordão', 'Armas simples', 'Arco longo']);
  assert.deepEqual(Array.from(prof.armaduras), ['Armaduras leves', 'Armaduras médias']);
  assert.deepEqual(Array.from(prof.escudos), ['Escudos']);
});

test('a ficha usa proficiências combinadas na validação de armas', () => {
  assert.match(
    fichaSource,
    /var category=dnd35WeaponProficiencyType\(weapon,state\),weapons=dnd35ProficienciesForSheet\(state\)\.armas/
  );
  assert.match(fichaSource, /var profs=dnd35ProficienciesForSheet\(state\);/);
});


test('pré-requisitos dos dez primeiros talentos são avaliados com os valores do personagem', () => {
  const skillRanks = {cavalgar:1};
  const sandbox = {
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:13},DES:{final:15},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'srd35_feat_improved_unarmed_strike',nome_pt:'Ataque Desarmado Aprimorado'},
      {id:'srd35_feat_deflect_arrows',nome_pt:'Desviar Flechas'},
      {id:'srd35_feat_mounted_combat',nome_pt:'Combate Montado'},
      {id:'srd35_feat_spell_focus',nome_pt:'Foco em Magia'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:key=>Number(skillRanks[key]||0)
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);

  const weaponFinesse={id:'srd35_feat_weapon_finesse',requisitos:{bab_min:1}};
  assert.equal(sandbox.check(weaponFinesse,'').eligible,false);
  sandbox.klass.bab_progression='good';
  assert.equal(sandbox.check(weaponFinesse,'').eligible,true);

  const improvedGrapple={id:'srd35_feat_improved_grapple',requisitos:{des_min:13,feat_ids:['srd35_feat_improved_unarmed_strike']}};
  assert.equal(sandbox.check(improvedGrapple,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_improved_unarmed_strike'});
  assert.equal(sandbox.check(improvedGrapple,'').eligible,true);

  const snatchArrows={id:'srd35_feat_snatch_arrows',requisitos:{des_min:15,feat_ids:['srd35_feat_deflect_arrows','srd35_feat_improved_unarmed_strike']}};
  assert.equal(sandbox.check(snatchArrows,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_deflect_arrows'});
  assert.equal(sandbox.check(snatchArrows,'').eligible,true);

  const mountedArchery={id:'srd35_feat_mounted_archery',requisitos:{skill_ranks:{cavalgar:1},feat_ids:['srd35_feat_mounted_combat']}};
  assert.equal(sandbox.check(mountedArchery,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_mounted_combat'});
  assert.equal(sandbox.check(mountedArchery,'').eligible,true);
  skillRanks.cavalgar=0;
  assert.ok(sandbox.check(mountedArchery,'').reasons.includes('Graduações em Cavalgar 1'));
});


test('Aprimorar Invocação exige Foco em Magia especificamente em Conjuração', () => {
  const sandbox = {
    normalizeSkillName: normalize,
    featCatalog: [{id:'srd35_feat_spell_focus',nome_pt:'Foco em Magia'}]
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(mageSource,'featParameterKey'),
    extractFunction(mageSource,'featParameterPrerequisiteErrors'),
    'globalThis.check = featParameterPrerequisiteErrors;'
  ].join('\n'),sandbox);
  const requirement={feat_parameters:{srd35_feat_spell_focus:'conjuration'}};
  const wrong=sandbox.check(requirement,'',[
    {id:'srd35_feat_spell_focus',parameter:'Ilusão'}
  ]);
  const correct=sandbox.check(requirement,'',[
    {id:'srd35_feat_spell_focus',parameter:'Conjuração'}
  ]);
  assert.deepEqual(Array.from(wrong),['Escolha Foco em Magia com a opção Conjuração.']);
  assert.deepEqual(Array.from(correct),[]);
});

test('pré-requisitos do lote 2 verificam os talentos encadeados e BBA', () => {
  const sandbox={
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:13},DES:{final:13},INT:{final:13},CON:{final:12},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'ataque_poderoso',nome_pt:'Ataque Poderoso'},
      {id:'srd35_feat_combat_expertise',nome_pt:'Especialização em Combate'},
      {id:'esquiva',nome_pt:'Esquiva'},
      {id:'srd35_feat_mobility',nome_pt:'Mobilidade'},
      {id:'srd35_feat_spring_attack',nome_pt:'Ataque em Movimento'},
      {id:'srd35_feat_mounted_combat',nome_pt:'Combate Montado'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:key=>key==='cavalgar'?1:0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const powerAttack={id:'ataque_poderoso',requisitos:{for_min:13}};
  assert.equal(sandbox.check(powerAttack,'').eligible,true);
  const whirlwind={id:'srd35_feat_whirlwind_attack',requisitos:{bab_min:4,des_min:13,int_min:13,feat_ids:['srd35_feat_combat_expertise','esquiva','srd35_feat_mobility','srd35_feat_spring_attack']}};
  assert.equal(sandbox.check(whirlwind,'').eligible,false);
  sandbox.klass.bab_progression='good';
  sandbox.featSelections.push({id:'srd35_feat_combat_expertise'},{id:'esquiva'},{id:'srd35_feat_mobility'},{id:'srd35_feat_spring_attack'});
  assert.equal(sandbox.check(whirlwind,'').eligible,false);
  assert.ok(sandbox.check(whirlwind,'').reasons.includes('Bônus Base de Ataque +4'));
  const improvedOverrun={id:'srd35_feat_improved_overrun',requisitos:{for_min:13,feat_ids:['ataque_poderoso']}};
  assert.equal(sandbox.check(improvedOverrun,'').eligible,false);
  sandbox.featSelections.push({id:'ataque_poderoso'});
  assert.equal(sandbox.check(improvedOverrun,'').eligible,true);
  const mountedMove={id:'srd35_feat_ride_by_attack',requisitos:{skill_ranks:{cavalgar:1},feat_ids:['srd35_feat_mounted_combat']}};
  assert.equal(sandbox.check(mountedMove,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_mounted_combat'});
  assert.equal(sandbox.check(mountedMove,'').eligible,true);
});

test('criação do Mago aplica Atlético e Autossuficiente nos totais das quatro perícias', () => {
  const sandbox={
    featSelections:[{id:'srd35_feat_athletic'},{id:'srd35_feat_self_sufficient'}],
    featCatalog:[
      {id:'srd35_feat_athletic',nome_pt:'Atlético',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
        {kind:'modifier',stat:'skill:escalar',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:natacao',value:2,bonus_type:'untyped'}
      ]}}},
      {id:'srd35_feat_self_sufficient',nome_pt:'Autossuficiente',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
        {kind:'modifier',stat:'skill:cura',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:sobrevivencia',value:2,bonus_type:'untyped'}
      ]}}}
    ],
    normalizeSkillName:normalize
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(mageSource,'skillEffectTargetKey'),
    extractFunction(mageSource,'passiveFeatSkillBonus'),
    'globalThis.bonus=passiveFeatSkillBonus;'
  ].join('\n'),sandbox);
  assert.equal(sandbox.bonus({id:'escalar',nome:'Escalar'}),2);
  assert.equal(sandbox.bonus({id:'natacao',nome:'Natação'}),2);
  assert.equal(sandbox.bonus({id:'cura',nome:'Cura'}),2);
  assert.equal(sandbox.bonus({id:'sobrevivencia',nome:'Sobrevivência'}),2);
});


test('pré-requisitos dos talentos do lote 3 distinguem aquisição de condição de uso', () => {
  const skillRanks={};
  const sandbox={
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:13},DES:{final:14},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'srd35_feat_shield_proficiency',nome_pt:'Usar Escudos'},
      {id:'srd35_feat_two_weapon_fighting',nome_pt:'Combater com Duas Armas'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:key=>Number(skillRanks[key]||0)
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);

  const shieldBash={id:'srd35_feat_improved_shield_bash',requisitos:{feat_ids:['srd35_feat_shield_proficiency']}};
  assert.equal(sandbox.check(shieldBash,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_shield_proficiency'});
  assert.equal(sandbox.check(shieldBash,'').eligible,true);

  const mounted={id:'srd35_feat_mounted_combat',requisitos:{skill_ranks:{cavalgar:1}}};
  assert.equal(sandbox.check(mounted,'').eligible,false);
  skillRanks.cavalgar=1;
  assert.equal(sandbox.check(mounted,'').eligible,true);

  const blindFight={id:'srd35_feat_blind_fight',requisitos:{}};
  assert.equal(sandbox.check(blindFight,'').eligible,true);

  const twoWeapons={id:'srd35_feat_two_weapon_fighting',requisitos:{des_min:15}};
  assert.equal(sandbox.check(twoWeapons,'').eligible,false);
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:15},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}});
  assert.equal(sandbox.check(twoWeapons,'').eligible,true);
  assert.equal(Object.hasOwn(twoWeapons.requisitos,'equipment'),false);
  assert.equal(Object.hasOwn(twoWeapons.requisitos,'conditions'),false);

  const improvedTwoWeapons={id:'srd35_feat_improved_two_weapon_fighting',requisitos:{des_min:17,bab_min:6,feat_ids:['srd35_feat_two_weapon_fighting']}};
  sandbox.featSelections.push({id:'srd35_feat_two_weapon_fighting'});
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:17},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}});
  const blocked=sandbox.check(improvedTwoWeapons,'');
  assert.equal(blocked.eligible,false);
  assert.ok(blocked.reasons.includes('Bônus Base de Ataque +6'));
});


test('pré-requisitos dos talentos do lote 3 distinguem aquisição de condição de uso', () => {
  const skillRanks={};
  const sandbox={
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:13},DES:{final:14},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'srd35_feat_shield_proficiency',nome_pt:'Usar Escudos'},
      {id:'srd35_feat_two_weapon_fighting',nome_pt:'Combater com Duas Armas'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:key=>Number(skillRanks[key]||0)
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);

  const shieldBash={id:'srd35_feat_improved_shield_bash',requisitos:{feat_ids:['srd35_feat_shield_proficiency']}};
  assert.equal(sandbox.check(shieldBash,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_shield_proficiency'});
  assert.equal(sandbox.check(shieldBash,'').eligible,true);

  const mounted={id:'srd35_feat_mounted_combat',requisitos:{skill_ranks:{cavalgar:1}}};
  assert.equal(sandbox.check(mounted,'').eligible,false);
  skillRanks.cavalgar=1;
  assert.equal(sandbox.check(mounted,'').eligible,true);

  const blindFight={id:'srd35_feat_blind_fight',requisitos:{}};
  assert.equal(sandbox.check(blindFight,'').eligible,true);

  const twoWeapons={id:'srd35_feat_two_weapon_fighting',requisitos:{des_min:15}};
  assert.equal(sandbox.check(twoWeapons,'').eligible,false);
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:15},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}});
  assert.equal(sandbox.check(twoWeapons,'').eligible,true);
  assert.equal(Object.hasOwn(twoWeapons.requisitos,'equipment'),false);
  assert.equal(Object.hasOwn(twoWeapons.requisitos,'conditions'),false);

  const improvedTwoWeapons={id:'srd35_feat_improved_two_weapon_fighting',requisitos:{des_min:17,bab_min:6,feat_ids:['srd35_feat_two_weapon_fighting']}};
  sandbox.featSelections.push({id:'srd35_feat_two_weapon_fighting'});
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:17},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}});
  const blocked=sandbox.check(improvedTwoWeapons,'');
  assert.equal(blocked.eligible,false);
  assert.ok(blocked.reasons.includes('Bônus Base de Ataque +6'));
});


test('pré-requisitos e efeitos condicionais do lote 4 são distintos de bônus permanentes', () => {
  const sandbox = {
    klass: { bab_progression: 'poor', class_key: 'wizard' },
    result: () => ({ abilities: { FOR:{final:10}, DES:{final:19}, CON:{final:12}, INT:{final:13}, SAB:{final:12}, CAR:{final:10} } }),
    featSelections: [],
    featCatalog: [
      {id:'srd35_feat_two_weapon_fighting',nome_pt:'Combater com Duas Armas'},
      {id:'srd35_feat_improved_two_weapon_fighting',nome_pt:'Combater com Duas Armas Aprimorado'}
    ],
    automaticClassFeatRecords: () => [],
    featParameterKey: normalize,
    featParameterPrerequisiteErrors: () => [],
    featParameterTypeErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    specialAbilityRequirementMissing: () => '',
    skillRankForRequirement: () => 0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource, 'featEligibility') + '\nglobalThis.check=featEligibility;', sandbox);

  const greaterTwoWeapons = {id:'srd35_feat_greater_two_weapon_fighting', requisitos:{
    des_min:19, bab_min:11,
    feat_ids:['srd35_feat_two_weapon_fighting','srd35_feat_improved_two_weapon_fighting']
  }};
  const blocked = sandbox.check(greaterTwoWeapons, '');
  assert.equal(blocked.eligible, false);
  assert.ok(blocked.reasons.includes('Bônus Base de Ataque +11'));
  assert.ok(blocked.reasons.includes('Combater com Duas Armas'));
  sandbox.featSelections.push(
    {id:'srd35_feat_two_weapon_fighting'},
    {id:'srd35_feat_improved_two_weapon_fighting'}
  );
  assert.equal(sandbox.check(greaterTwoWeapons, '').eligible, false);
  assert.ok(sandbox.check(greaterTwoWeapons, '').reasons.includes('Bônus Base de Ataque +11'));

  const combatCasting = {id:'srd35_feat_combat_casting', requisitos:{}};
  const improvedCounterspell = {id:'srd35_feat_improved_counterspell', requisitos:{}};
  const run = {id:'srd35_feat_run', requisitos:{}};
  assert.equal(sandbox.check(combatCasting, '').eligible, true);
  assert.equal(sandbox.check(improvedCounterspell, '').eligible, true);
  assert.equal(sandbox.check(run, '').eligible, true);

  const craftMagicArms = {id:'srd35_feat_craft_magic_arms_and_armor', requisitos:{caster_level_min:5}};
  const wizardLevelOne = sandbox.check(craftMagicArms, '');
  assert.equal(wizardLevelOne.eligible, false);
  assert.ok(wizardLevelOne.reasons.includes('Nível de conjurador 5'));
  assert.equal(Object.hasOwn(greaterTwoWeapons.requisitos, 'equipment'), false);
  assert.equal(Object.hasOwn(greaterTwoWeapons.requisitos, 'conditions'), false);
});

test('notas da ficha explicam os cinco talentos do lote 4 sem automatizar ações', () => {
  assert.match(fichaSource, /terceiro ataque com a mão secundária a −10/);
  assert.match(fichaSource, /Contramágica Aprimorada: permite usar qualquer magia da mesma escola/);
  assert.match(fichaSource, /conjurar uma magia ou usar habilidade similar à magia enquanto conjura defensivamente, agarrado ou imobilizado/);
  assert.match(fichaSource, /Saltar após corrida recebe \+4/);
  assert.match(fichaSource, /Criar Armas e Armaduras Mágicas: permite criar ou aprimorar/);
});


test('pré-requisitos dos cinco talentos de criação de itens são níveis de conjurador', () => {
  const sandbox = {
    klass: { bab_progression: 'poor', class_key: 'wizard' },
    result: () => ({ abilities: { FOR:{final:10}, DES:{final:14}, CON:{final:12}, INT:{final:16}, SAB:{final:12}, CAR:{final:10} } }),
    featSelections: [],
    featCatalog: [],
    automaticClassFeatRecords: () => [],
    featParameterKey: normalize,
    featParameterPrerequisiteErrors: () => [],
    featParameterTypeErrors: () => [],
    weaponProficiencyRequirementMissing: () => '',
    specialAbilityRequirementMissing: () => '',
    skillRankForRequirement: () => 0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource, 'featEligibility') + '\nglobalThis.check=featEligibility;', sandbox);

  const craftingFeats = [
    {id:'srd35_feat_craft_rod', nome:'Criar Bastão', casterLevel:9},
    {id:'srd35_feat_craft_staff', nome:'Criar Cajado', casterLevel:12},
    {id:'srd35_feat_craft_wondrous_item', nome:'Criar Item Maravilhoso', casterLevel:3},
    {id:'srd35_feat_brew_potion', nome:'Criar Poção', casterLevel:3},
    {id:'srd35_feat_craft_wand', nome:'Criar Varinha', casterLevel:5}
  ];

  for (const feat of craftingFeats) {
    const status = sandbox.check({id:feat.id, requisitos:{caster_level_min:feat.casterLevel}}, '');
    assert.equal(status.eligible, false, feat.nome + ' não deve ser elegível para Mago de 1º nível');
    assert.ok(status.reasons.includes('Nível de conjurador ' + feat.casterLevel), feat.nome + ' deve informar o nível de conjurador exigido');
  }
});

test('ficha descreve os cinco talentos de criação sem automatizar fabricação ou cargas', () => {
  assert.match(fichaSource, /Criar Bastão: permite criar bastões/);
  assert.match(fichaSource, /Criar Cajado: permite criar cajados/);
  assert.match(fichaSource, /Criar Item Maravilhoso: permite criar itens maravilhosos/);
  assert.match(fichaSource, /Criar Poção: permite preparar, em 1 dia/);
  assert.match(fichaSource, /Criar Varinha: permite criar varinhas/);
  assert.match(fichaSource, /A ficha não fabrica varinhas nem controla cargas/);
  assert.match(fichaSource, /Magias de 0º nível contam como 1\/2 nível no cálculo do preço/);
  assert.match(fichaSource, /Regra geral de criação de itens mágicos: exige acesso a laboratório ou oficina mágica/);
});


test('Dedos Ágeis aplica +2 passivo somente em Operar Mecanismo e Abrir Fechaduras', () => {
  const feat = {
    id:'srd35_feat_nimble_fingers',
    nome_pt:'Dedos Ágeis',
    mechanics:{
      engine_status:'ready',
      activation:{mode:'passive'},
      resolution:{effects:[
        {kind:'modifier',stat:'skill:srd35_skill_disable_device',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:srd35_skill_open_lock',value:2,bonus_type:'untyped'}
      ]}
    }
  };

  const sheetSandbox = {
    dnd35SavedFeatRecords: state => state.sheet.talentos,
    dnd35Objeto: value => value || {},
    dnd35Norm: normalize
  };
  const state = {
    sheet:{talentos:[{id:feat.id}]},
    identidade:{},
    feats:[feat]
  };
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey') + '\n' +
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus') +
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_disable_device',nome:'Operar Mecanismo'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_open_lock',nome:'Abrir Fechaduras'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_tumble',nome:'Acrobacia'}),0);

  const mageSandbox = {
    featSelections:[{id:feat.id}],
    featCatalog:[feat],
    normalizeSkillName:normalize
  };
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey') + '\n' +
    extractFunction(mageSource,'passiveFeatSkillBonus') +
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  assert.equal(mageSandbox.bonus({id:'srd35_skill_disable_device',nome:'Operar Mecanismo'}),2);
  assert.equal(mageSandbox.bonus({id:'srd35_skill_open_lock',nome:'Abrir Fechaduras'}),2);
  assert.equal(mageSandbox.bonus({id:'srd35_skill_tumble',nome:'Acrobacia'}),0);
});

test('pré-requisitos dos talentos 37-40 verificam atributos e talentos anteriores, não equipamento ou BBA', () => {
  const sandbox = {
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:13},DES:{final:15},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'srd35_feat_two_weapon_fighting',nome_pt:'Combater com Duas Armas'},
      {id:'srd35_feat_combat_expertise',nome_pt:'Especialização em Combate'},
      {id:'ataque_poderoso',nome_pt:'Ataque Poderoso'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);

  const nimbleFingers={id:'srd35_feat_nimble_fingers',requisitos:{}};
  assert.equal(sandbox.check(nimbleFingers,'').eligible,true);

  const twoWeaponDefense={id:'srd35_feat_two_weapon_defense',requisitos:{des_min:15,feat_ids:['srd35_feat_two_weapon_fighting']}};
  assert.equal(sandbox.check(twoWeaponDefense,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_two_weapon_fighting'});
  assert.equal(sandbox.check(twoWeaponDefense,'').eligible,true);
  assert.equal(Object.hasOwn(twoWeaponDefense.requisitos,'equipment'),false);
  assert.equal(Object.hasOwn(twoWeaponDefense.requisitos,'conditions'),false);

  const improvedTrip={id:'srd35_feat_improved_trip',requisitos:{int_min:13,feat_ids:['srd35_feat_combat_expertise']}};
  const improvedDisarm={id:'srd35_feat_improved_disarm',requisitos:{int_min:13,feat_ids:['srd35_feat_combat_expertise']}};
  assert.equal(sandbox.check(improvedTrip,'').eligible,false);
  assert.equal(sandbox.check(improvedDisarm,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_combat_expertise'});
  assert.equal(sandbox.check(improvedTrip,'').eligible,true);
  assert.equal(sandbox.check(improvedDisarm,'').eligible,true);

  const improvedSunder={id:'srd35_feat_improved_sunder',requisitos:{for_min:13,feat_ids:['ataque_poderoso']}};
  assert.equal(sandbox.check(improvedSunder,'').eligible,false);
  sandbox.featSelections.push({id:'ataque_poderoso'});
  assert.equal(sandbox.check(improvedSunder,'').eligible,true);
  for(const feat of [twoWeaponDefense,improvedTrip,improvedDisarm,improvedSunder]) {
    assert.equal(Object.hasOwn(feat.requisitos,'bab_min'),false);
  }
});

test('notas da ficha distinguem o bônus passivo de Dedos Ágeis dos benefícios condicionais do lote 06', () => {
  assert.match(fichaSource,/Dedos Ágeis: \+2 de bônus não tipado em Operar Mecanismo e Abrir Fechaduras/);
  assert.match(fichaSource,/não inclui armas naturais nem ataques desarmados/);
  assert.match(fichaSource,/Um monge de 6º nível pode escolhê-lo como talento adicional mesmo sem cumprir os pré-requisitos/);
});


test('Diligente aplica +2 passivo em Avaliação e Decifrar Escrita na ficha e na criação', () => {
  const feat = {
    id:'srd35_feat_diligent',
    nome_pt:'Diligente',
    mechanics:{
      engine_status:'ready',
      activation:{mode:'passive'},
      resolution:{effects:[
        {kind:'modifier',stat:'skill:avaliacao',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:decifrar_escrita',value:2,bonus_type:'untyped'}
      ]}
    }
  };

  const sheetSandbox = {
    dnd35SavedFeatRecords: state => state.sheet.talentos,
    dnd35Objeto: value => value || {},
    dnd35Norm: normalize
  };
  const state = {sheet:{talentos:[{id:feat.id}]},identidade:{},feats:[feat]};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey') + '\n' +
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus') +
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  assert.equal(sheetSandbox.bonus(state,{id:'avaliacao',nome:'Avaliação'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'decifrar_escrita',nome:'Decifrar Escrita'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_tumble',nome:'Acrobacia'}),0);

  const mageSandbox = {featSelections:[{id:feat.id}],featCatalog:[feat],normalizeSkillName:normalize};
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey') + '\n' +
    extractFunction(mageSource,'passiveFeatSkillBonus') +
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  assert.equal(mageSandbox.bonus({id:'avaliacao',nome:'Avaliação'}),2);
  assert.equal(mageSandbox.bonus({id:'decifrar_escrita',nome:'Decifrar Escrita'}),2);
  assert.equal(mageSandbox.bonus({id:'srd35_skill_tumble',nome:'Acrobacia'}),0);
});

test('pré-requisitos dos talentos 41-45 respeitam atributos e dependências do SRD', () => {
  const sandbox = {
    klass:{bab_progression:'poor',class_key:'wizard'},
    result:()=>({abilities:{FOR:{final:10},DES:{final:17},CON:{final:12},INT:{final:13},SAB:{final:12},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[
      {id:'srd35_feat_improved_unarmed_strike',nome_pt:'Ataque Desarmado Aprimorado'},
      {id:'srd35_feat_point_blank_shot',nome_pt:'Tiro Certeiro'},
      {id:'srd35_feat_rapid_shot',nome_pt:'Tiro Rápido'},
      {id:'srd35_feat_endurance',nome_pt:'Resistência'}
    ],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);

  assert.equal(sandbox.check({id:'srd35_feat_diligent',requisitos:{}},'').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_eschew_materials',requisitos:{}},'').eligible,true);

  const deflectArrows={id:'srd35_feat_deflect_arrows',requisitos:{des_min:13,feat_ids:['srd35_feat_improved_unarmed_strike']}};
  assert.equal(sandbox.check(deflectArrows,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_improved_unarmed_strike'});
  assert.equal(sandbox.check(deflectArrows,'').eligible,true);

  const manyshot={id:'srd35_feat_manyshot',requisitos:{des_min:17,bab_min:6,feat_ids:['srd35_feat_point_blank_shot','srd35_feat_rapid_shot']}};
  assert.equal(sandbox.check(manyshot,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_point_blank_shot'},{id:'srd35_feat_rapid_shot'});
  const blockedByBab=sandbox.check(manyshot,'');
  assert.equal(blockedByBab.eligible,false);
  assert.ok(blockedByBab.reasons.includes('Bônus Base de Ataque +6'));

  const diehard={id:'srd35_feat_diehard',requisitos:{feat_ids:['srd35_feat_endurance']}};
  assert.equal(sandbox.check(diehard,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_endurance'});
  assert.equal(sandbox.check(diehard,'').eligible,true);
});

test('notas da ficha cobrem condições reativas, múltiplas flechas e estado negativo de Duro de Matar', () => {
  assert.match(fichaSource,/Desviar Flechas: uma vez por rodada, sem gastar ação/);
  assert.match(fichaSource,/Disparo Múltiplo: como ação padrão, dispara 2 flechas/);
  assert.match(fichaSource,/Diligente: \+2 de bônus não tipado em Avaliação e Decifrar Escrita/);
  assert.match(fichaSource,/Dispensar Materiais: permite conjurar sem componente material/);
  assert.match(fichaSource,/Duro de Matar: entre −1 e −9 PV, você se estabiliza automaticamente/);
});


test('Enganador aplica +2 passivo em Disfarce e Falsificação na ficha e na criação', () => {
  const feat = {
    id:'srd35_feat_deceitful',
    nome_pt:'Enganador',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:disfarce',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:srd35_skill_forgery',value:2,bonus_type:'untyped'}
    ]}}
  };
  const state={sheet:{talentos:[{id:feat.id}]},identidade:{},feats:[feat]};
  const sheetSandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:normalize};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey')+'\n'+
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus')+
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  assert.equal(sheetSandbox.bonus(state,{id:'disfarce',nome:'Disfarce'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_forgery',nome:'Falsificação'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'avaliacao',nome:'Avaliação'}),0);

  const mageSandbox={featSelections:[{id:feat.id}],featCatalog:[feat],normalizeSkillName:normalize};
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey')+'\n'+
    extractFunction(mageSource,'passiveFeatSkillBonus')+
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  assert.equal(mageSandbox.bonus({id:'disfarce',nome:'Disfarce'}),2);
  assert.equal(mageSandbox.bonus({id:'srd35_skill_forgery',nome:'Falsificação'}),2);
  assert.equal(mageSandbox.bonus({id:'avaliacao',nome:'Avaliação'}),0);
});

test('Especialização em Arma exibe +2 de dano apenas na arma escolhida', () => {
  const feat={
    id:'srd35_feat_weapon_specialization',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',value:2,bonus_type:'untyped',stat_template:'weapon_damage:{parameter}',parameter_source:'feat_parameter'}
    ]}}
  };
  const state={
    sheet:{talentos:[{id:feat.id,parametro:'Espada Longa'}]},
    feats:[feat]
  };
  const sandbox={
    dnd35SavedFeatRecords:value=>value.sheet.talentos,
    dnd35Objeto:value=>value||{},
    dnd35SkillEffectTargetKey:normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35WeaponFeatBonuses')+'\nglobalThis.bonus=dnd35WeaponFeatBonuses;',sandbox);
  assert.equal(sandbox.bonus(state,'Espada Longa').damage,2);
  assert.equal(sandbox.bonus(state,'Machado de Batalha').damage,0);
  assert.equal(sandbox.bonus(state,'Espada Longa').attack,0);
});

test('Escrever Pergaminho é concedido automaticamente ao Mago e não consome escolha normal', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:16},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[{id:'srd35_feat_scribe_scroll',nome_pt:'Escrever Pergaminho'}],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'automaticClassFeatRecords')+'\n'+extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const granted=sandbox.automaticClassFeatRecords();
  assert.deepEqual(Array.from(granted,x=>x.id),['srd35_feat_scribe_scroll']);
  const blocked=sandbox.check({id:'srd35_feat_scribe_scroll',requisitos:{caster_level_min:1}},'');
  assert.equal(blocked.eligible,false);
  assert.ok(blocked.reasons.includes('Este talento é concedido automaticamente pela classe e não precisa ser escolhido.'));
  sandbox.klass={class_key:'cleric',bab_progression:'poor'};
  assert.deepEqual(Array.from(sandbox.automaticClassFeatRecords()),[]);
  assert.equal(sandbox.check({id:'srd35_feat_scribe_scroll',requisitos:{caster_level_min:1}},'').eligible,true);
});

test('pré-requisitos de Encontrão Aprimorado e Especialização em Arma são respeitados', () => {
  const sandbox={
    klass:{class_key:'fighter',bab_progression:'good',dados_tecnicos:{proficiencias:{armas:['todas as armas simples e marciais']}}},
    result:()=>({abilities:{FOR:{final:13},DES:{final:14},CON:{final:12},INT:{final:10},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[{id:'ataque_poderoso'}],
    featCatalog:[{id:'foco_em_arma',nome_pt:'Foco em Arma'}],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterTypeErrors:()=>[],
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource,'featParameterPrerequisiteErrors')+'\n'+
    extractFunction(mageSource,'weaponProficiencyRequirementMissing')+'\n'+
    extractFunction(mageSource,'featEligibility')+
    '\nglobalThis.check=featEligibility;',
    sandbox
  );
  assert.equal(sandbox.check({id:'srd35_feat_heighten_spell',requisitos:{}},'').eligible,true);
  const bullRush={id:'srd35_feat_improved_bull_rush',requisitos:{for_min:13,feat_ids:['ataque_poderoso']}};
  assert.equal(sandbox.check(bullRush,'').eligible,true);

  sandbox.featSelections.push({id:'foco_em_arma',parameter:'Espada Longa'});
  const specialization={id:'srd35_feat_weapon_specialization',requisitos:{
    class_key_required:'fighter',class_level_min:4,feat_ids:['foco_em_arma'],
    parameter_type:'weapon',feat_parameter_matches:['foco_em_arma'],weapon_proficiency_required:true,repeatable:true,repeatable_mode:'different_parameter'
  }};
  const atLevelOne=sandbox.check(specialization,'Espada Longa');
  assert.equal(atLevelOne.eligible,false);
  assert.ok(atLevelOne.reasons.includes('Nível de classe 4'));
  specialization.requisitos.class_level_min=1;
  assert.equal(sandbox.check(specialization,'Espada Longa').eligible,true);
  assert.equal(sandbox.check(specialization,'Machado de Batalha').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_weapon_specialization',parameter:'Espada Longa'});
  assert.equal(sandbox.check(specialization,'Espada Longa').eligible,false);
  sandbox.featSelections.push({id:'foco_em_arma',parameter:'Machado de Batalha'});
  assert.equal(sandbox.check(specialization,'Machado de Batalha').eligible,true);

  sandbox.klass.dados_tecnicos.proficiencias.armas=[];
  assert.ok(sandbox.check(specialization,'Espada Longa').reasons.some(reason=>reason.includes('Proficiência com Espada Longa')));
});

test('notas da ficha explicam Enganador, Elevar Magia, Escrever Pergaminho e Especialização em Arma', () => {
  assert.match(fichaSource,/Enganador: \+2 de bônus não tipado em Disfarce e Falsificação/);
  assert.match(fichaSource,/Elevar Magia: aumenta o círculo efetivo da magia até o máximo de 9º/);
  assert.match(fichaSource,/Escrever Pergaminho: permite criar pergaminhos de magias conhecidas/);
  assert.match(fichaSource,/Especialização em Arma: \+2 no dano com a arma escolhida/);
});


test('Especialização em Arma Maior soma +2 ao bônus de Especialização em Arma para a mesma arma', () => {
  const weaponSpecialization={
    id:'srd35_feat_weapon_specialization',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',value:2,bonus_type:'untyped',stat_template:'weapon_damage:{parameter}',parameter_source:'feat_parameter'}
    ]}}
  };
  const greaterWeaponSpecialization={
    id:'srd35_feat_greater_weapon_specialization',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',value:2,bonus_type:'untyped',stat_template:'weapon_damage:{parameter}',parameter_source:'feat_parameter'}
    ]}}
  };
  const state={
    sheet:{talentos:[
      {id:weaponSpecialization.id,parametro:'Espada Longa'},
      {id:greaterWeaponSpecialization.id,parametro:'Espada Longa'}
    ]},
    feats:[weaponSpecialization,greaterWeaponSpecialization]
  };
  const sandbox={
    dnd35SavedFeatRecords:value=>value.sheet.talentos,
    dnd35Objeto:value=>value||{},
    dnd35SkillEffectTargetKey:normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35WeaponFeatBonuses')+'\nglobalThis.bonus=dnd35WeaponFeatBonuses;',sandbox);
  assert.equal(sandbox.bonus(state,'Espada Longa').damage,4);
  assert.equal(sandbox.bonus(state,'Machado de Batalha').damage,0);
  assert.equal(sandbox.bonus(state,'Espada Longa').attack,0);
});

test('pré-requisitos dos talentos 51-55 verificam classe, arma, atributo e habilidade especial', () => {
  const sandbox={
    klass:{class_key:'fighter',bab_progression:'good',dados_tecnicos:{proficiencias:{armas:['todas as armas simples e marciais']}}},
    result:()=>({abilities:{FOR:{final:13},DES:{final:13},CON:{final:12},INT:{final:13},SAB:{final:10},CAR:{final:12}}}),
    featSelections:[
      {id:'foco_em_arma',parameter:'Espada Longa'},
      {id:'srd35_feat_greater_weapon_focus',parameter:'Espada Longa'},
      {id:'srd35_feat_weapon_specialization',parameter:'Espada Longa'}
    ],
    featCatalog:[
      {id:'foco_em_arma',nome_pt:'Foco em Arma'},
      {id:'srd35_feat_greater_weapon_focus',nome_pt:'Foco em Arma Maior'},
      {id:'srd35_feat_weapon_specialization',nome_pt:'Especialização em Arma'}
    ],
    featParameterKey:normalize,
    featParameterTypeErrors:()=>[],
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource,'featParameterPrerequisiteErrors')+'\n'+
    extractFunction(mageSource,'weaponProficiencyRequirementMissing')+'\n'+
    extractFunction(mageSource,'specialAbilityRequirementLabel')+'\n'+
    extractFunction(mageSource,'specialAbilityRequirementMissing')+'\n'+
    extractFunction(mageSource,'featEligibility')+
    '\nglobalThis.check=featEligibility;',
    sandbox
  );

  const greaterSpec={id:'srd35_feat_greater_weapon_specialization',requisitos:{
    class_key_required:'fighter',class_level_min:12,feat_ids:['foco_em_arma','srd35_feat_greater_weapon_focus','srd35_feat_weapon_specialization'],
    parameter_type:'weapon',feat_parameter_matches:['foco_em_arma','srd35_feat_greater_weapon_focus','srd35_feat_weapon_specialization'],
    weapon_proficiency_required:true,repeatable:true,repeatable_mode:'different_parameter'
  }};
  const atLevelOne=sandbox.check(greaterSpec,'Espada Longa');
  assert.equal(atLevelOne.eligible,false);
  assert.ok(atLevelOne.reasons.includes('Nível de classe 12'));
  greaterSpec.requisitos.class_level_min=1;
  assert.equal(sandbox.check(greaterSpec,'Espada Longa').eligible,true);
  assert.equal(sandbox.check(greaterSpec,'Machado de Batalha').eligible,false);
  sandbox.klass.dados_tecnicos.proficiencias.armas=[];
  assert.ok(sandbox.check(greaterSpec,'Espada Longa').reasons.some(reason=>reason.includes('Proficiência com Espada Longa')));

  sandbox.klass={class_key:'fighter',bab_progression:'good'};
  assert.equal(sandbox.check({id:'srd35_feat_combat_expertise',requisitos:{int_min:13}},'').eligible,true);
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:12},CON:{final:12},INT:{final:12},SAB:{final:10},CAR:{final:12}}});
  assert.equal(sandbox.check({id:'srd35_feat_combat_expertise',requisitos:{int_min:13}},'').eligible,false);
  assert.equal(sandbox.check({id:'esquiva',requisitos:{des_min:13}},'').eligible,false);
  sandbox.result=()=>({abilities:{FOR:{final:13},DES:{final:13},CON:{final:12},INT:{final:13},SAB:{final:10},CAR:{final:12}}});
  assert.equal(sandbox.check({id:'esquiva',requisitos:{des_min:13}},'').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_extend_spell',requisitos:{}},'').eligible,true);

  const extraTurning={id:'srd35_feat_extra_turning',requisitos:{special_ability_required:'turn_or_rebuke_creatures',repeatable:true,repeatable_mode:'stacking'}};
  sandbox.klass={class_key:'cleric',bab_progression:'poor'};
  assert.equal(sandbox.check(extraTurning,'').eligible,true);
  sandbox.featSelections.push({id:'srd35_feat_extra_turning'});
  assert.equal(sandbox.check(extraTurning,'').eligible,true);
  sandbox.klass={class_key:'wizard',bab_progression:'poor'};
  assert.equal(sandbox.check(extraTurning,'').eligible,false);
});

test('notas da ficha explicam Especialização em Arma Maior, Esquiva e Expulsão Adicional', () => {
  assert.match(fichaSource,/Especialização em Arma Maior: \+2 adicional no dano/);
  assert.match(fichaSource,/Esquiva: \+1 de bônus de esquiva na CA contra um oponente escolhido/);
  assert.match(fichaSource,/Expulsão Adicional: cada escolha concede \+4 usos por dia/);
});


test('Foco em Arma e Foco em Arma Maior somam +2 no ataque somente com a arma escolhida', () => {
  const weaponFocus={
    id:'foco_em_arma',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',value:1,bonus_type:'untyped',stat_template:'weapon_attack:{parameter}',parameter_source:'feat_parameter'}
    ]}}
  };
  const greaterWeaponFocus={
    id:'srd35_feat_greater_weapon_focus',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',value:1,bonus_type:'untyped',stat_template:'weapon_attack:{parameter}',parameter_source:'feat_parameter'}
    ]}}
  };
  const state={
    sheet:{talentos:[
      {id:weaponFocus.id,parametro:'Espada Longa'},
      {id:greaterWeaponFocus.id,parametro:'Espada Longa'}
    ]},
    feats:[weaponFocus,greaterWeaponFocus]
  };
  const sandbox={
    dnd35SavedFeatRecords:value=>value.sheet.talentos,
    dnd35Objeto:value=>value||{},
    dnd35SkillEffectTargetKey:normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35WeaponFeatBonuses')+'\nglobalThis.bonus=dnd35WeaponFeatBonuses;',sandbox);
  assert.equal(sandbox.bonus(state,'Espada Longa').attack,2);
  assert.equal(sandbox.bonus(state,'Machado de Batalha').attack,0);
  assert.equal(sandbox.bonus(state,'Espada Longa').damage,0);
});

test('pré-requisitos dos talentos 56-60 verificam habilidade especial, classe, arma e manobra', () => {
  const sandbox={
    klass:{class_key:'fighter',bab_progression:'good',dados_tecnicos:{proficiencias:{armas:['todas as armas simples e marciais']}}},
    result:()=>({abilities:{FOR:{final:10},DES:{final:14},CON:{final:12},INT:{final:13},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[{id:'foco_em_arma',nome_pt:'Foco em Arma'}],
    featParameterKey:normalize,
    featParameterTypeErrors:()=>[],
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource,'featParameterPrerequisiteErrors')+'\n'+
    extractFunction(mageSource,'weaponProficiencyRequirementMissing')+'\n'+
    extractFunction(mageSource,'specialAbilityRequirementLabel')+'\n'+
    extractFunction(mageSource,'specialAbilityRequirementMissing')+'\n'+
    extractFunction(mageSource,'featEligibility')+
    '\nglobalThis.check=featEligibility;',
    sandbox
  );

  const weaponFocus={id:'foco_em_arma',requisitos:{bab_min:1,parameter_type:'weapon',weapon_proficiency_required:true,repeatable:true,repeatable_mode:'different_parameter'}};
  assert.equal(sandbox.check(weaponFocus,'Espada Longa').eligible,true);
  assert.equal(sandbox.check(weaponFocus,'Machado de Batalha').eligible,true);
  assert.notEqual(sandbox.weaponProficiencyRequirementMissing('Raio'),'');
  sandbox.klass={class_key:'wizard',bab_progression:'poor'};
  assert.equal(sandbox.weaponProficiencyRequirementMissing('Raio'),'');
  sandbox.klass={class_key:'fighter',bab_progression:'good',dados_tecnicos:{proficiencias:{armas:['todas as armas simples e marciais']}}};
  sandbox.featSelections.push({id:'foco_em_arma',parameter:'Espada Longa'});

  const greaterFocus={id:'srd35_feat_greater_weapon_focus',requisitos:{
    class_key_required:'fighter',class_level_min:8,feat_ids:['foco_em_arma'],parameter_type:'weapon',
    feat_parameter_matches:['foco_em_arma'],weapon_proficiency_required:true,repeatable:true,repeatable_mode:'different_parameter'
  }};
  const atLevelOne=sandbox.check(greaterFocus,'Espada Longa');
  assert.equal(atLevelOne.eligible,false);
  assert.ok(atLevelOne.reasons.includes('Nível de classe 8'));
  greaterFocus.requisitos.class_level_min=1;
  assert.equal(sandbox.check(greaterFocus,'Espada Longa').eligible,true);
  assert.equal(sandbox.check(greaterFocus,'Machado de Batalha').eligible,false);

  const improvedFeint={id:'srd35_feat_improved_feint',requisitos:{int_min:13,feat_ids:['srd35_feat_combat_expertise']}};
  assert.equal(sandbox.check(improvedFeint,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_combat_expertise'});
  assert.equal(sandbox.check(improvedFeint,'').eligible,true);

  const improvedTurning={id:'srd35_feat_improved_turning',requisitos:{special_ability_required:'turn_or_rebuke_creatures'}};
  sandbox.klass={class_key:'cleric',bab_progression:'poor'};
  assert.equal(sandbox.check(improvedTurning,'').eligible,true);
  sandbox.klass={class_key:'wizard',bab_progression:'poor'};
  assert.equal(sandbox.check(improvedTurning,'').eligible,false);

  const improvedFamiliar={id:'srd35_feat_improved_familiar',requisitos:{caster_level_min:3,special_ability_required:'familiar',dynamic_prerequisites:'Alinhamento e catálogo ainda não validados.'}};
  const familiarStatus=sandbox.check(improvedFamiliar,'');
  assert.equal(familiarStatus.eligible,false);
  assert.ok(familiarStatus.reasons.includes('Nível de conjurador 3'));
  assert.ok(familiarStatus.reasons.includes('Alinhamento e catálogo ainda não validados.'));
});

test('notas da ficha descrevem Expulsão Aprimorada, Familiar Aprimorado, Fintar e foco em arma', () => {
  assert.match(fichaSource,/Expulsão Aprimorada: ao expulsar ou repreender criaturas/);
  assert.match(fichaSource,/Familiar Aprimorado: permite escolher familiares de listas não padrão/);
  assert.match(fichaSource,/Fintar Aprimorado: permite fintar em combate usando uma ação de movimento/);
  assert.match(fichaSource,/Foco em Arma: \+1 nas jogadas de ataque com a arma escolhida/);
  assert.match(fichaSource,/Foco em Arma Maior: \+1 adicional nas jogadas de ataque/);
});


test('Foco em Perícia aumenta de +3 para +6 ao alcançar 10 graduações na ficha e na criação', () => {
  const feat={
    id:'srd35_feat_skill_focus',
    mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat_template:'skill:{parameter}',parameter_source:'feat_parameter',value:3,bonus_type:'untyped',rank_thresholds:[{minimum_ranks:10,value:6}]}
    ]}}
  };
  const state={
    sheet:{talentos:[{id:feat.id,parametro:'Avaliação'}],pericias:{avaliacao:9}},
    identidade:{},feats:[feat]
  };
  const sheetSandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:normalize};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey')+'\n'+
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus')+
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  const skill={id:'avaliacao',nome:'Avaliação'};
  assert.equal(sheetSandbox.bonus(state,skill),3);
  state.sheet.pericias.avaliacao=10;
  assert.equal(sheetSandbox.bonus(state,skill),6);

  let ranks=9;
  const mageSandbox={
    featSelections:[{id:feat.id,parameter:'Avaliação'}],
    featCatalog:[feat],
    normalizeSkillName:normalize,
    skillRankForRequirement:()=>ranks
  };
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey')+'\n'+
    extractFunction(mageSource,'passiveFeatSkillBonus')+
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  assert.equal(mageSandbox.bonus(skill),3);
  ranks=10;
  assert.equal(mageSandbox.bonus(skill),6);
});

test('Foco em Magia e Foco em Magia Maior somam CD somente na escola selecionada', () => {
  const state={
    sheet:{talentos:[
      {id:'srd35_feat_spell_focus',parametro:'Ilusão'},
      {id:'srd35_feat_greater_spell_focus',parametro:'Ilusão'},
      {id:'srd35_feat_spell_focus',parametro:'Conjuração'},
      {id:'srd35_feat_greater_spell_focus',parametro:'Necromancia'}
    ]},
    featPicks:[],raca:{id:'humano'}
  };
  const sandbox={
    dnd35SavedFeatRecords:value=>value.sheet.talentos,
    dnd35FeatParamNorm:normalize,
    dnd35SpellSchoolNamePt:key=>({illusion:'Ilusão',conjuration:'Conjuração',necromancy:'Necromancia'}[key]||key),
    window:{DND35RaceRules:{get:()=>null}}
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35SpellDcBonuses')+'\nglobalThis.bonus=dnd35SpellDcBonuses;',sandbox);
  assert.equal(sandbox.bonus(state,'illusion').total,2);
  assert.equal(sandbox.bonus(state,'conjuration').total,1);
  assert.equal(sandbox.bonus(state,'necromancy').total,0);
});

test('Fortitude Maior acrescenta +2 somente ao teste de Fortitude', () => {
  const feat={id:'srd35_feat_great_fortitude',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
    {kind:'modifier',stat:'fortitude',value:2,bonus_type:'untyped'}
  ]}}};
  const state={sheet:{talentos:[{id:feat.id}]},feats:[feat]};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{}};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35PassiveFeatStatBonus')+'\nglobalThis.bonus=dnd35PassiveFeatStatBonus;',sandbox);
  assert.equal(sandbox.bonus(state,'fortitude'),2);
  assert.equal(sandbox.bonus(state,'reflex'),0);
});

test('pré-requisitos dos talentos 61-65 respeitam escola, graduações e nível de conjurador', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:16},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[{id:'srd35_feat_spell_focus',parameter:'Ilusão'}],
    featCatalog:[{id:'srd35_feat_spell_focus',nome_pt:'Foco em Magia'}],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:undefined,
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(mageSource,'featParameterPrerequisiteErrors')+'\n'+
    extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',
    sandbox
  );
  const greaterFocus={id:'srd35_feat_greater_spell_focus',requisitos:{feat_ids:['srd35_feat_spell_focus'],parameter_type:'spell_school',feat_parameter_matches:['srd35_feat_spell_focus'],repeatable:true,repeatable_mode:'different_parameter'}};
  assert.equal(sandbox.check(greaterFocus,'Ilusão').eligible,true);
  assert.equal(sandbox.check(greaterFocus,'Evocação').eligible,false);
  assert.equal(sandbox.check({id:'srd35_feat_spell_focus',requisitos:{parameter_type:'spell_school',repeatable:true,repeatable_mode:'different_parameter'}},'Evocação').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_skill_focus',requisitos:{}},'Avaliação').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_great_fortitude',requisitos:{}},'').eligible,true);
  const forgeRing={id:'srd35_feat_forge_ring',requisitos:{caster_level_min:12}};
  const forgeStatus=sandbox.check(forgeRing,'');
  assert.equal(forgeStatus.eligible,false);
  assert.ok(forgeStatus.reasons.includes('Nível de conjurador 12'));
});

test('notas da ficha explicam os cinco talentos 61-65', () => {
  assert.match(fichaSource,/Foco em Magia: \+1 na CD de resistência/);
  assert.match(fichaSource,/Foco em Magia Maior: \+1 adicional na CD/);
  assert.match(fichaSource,/Foco em Perícia: \+3 nos testes da perícia escolhida/);
  assert.match(fichaSource,/Forjar Anel: permite criar ou reparar anéis mágicos/);
  assert.match(fichaSource,/Fortitude Maior: \+2 em todos os testes de resistência de Fortitude/);
});


test('Furtivo e Investigador aplicam +2 nas quatro perícias corretas na ficha e na criação', () => {
  const feats=[
    {id:'srd35_feat_stealthy',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:esconder_se',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:mover_silenciosamente',value:2,bonus_type:'untyped'}
    ]}}},
    {id:'srd35_feat_investigator',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:srd35_skill_gather_information',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:procurar',value:2,bonus_type:'untyped'}
    ]}}}
  ];
  const records=feats.map(feat=>({id:feat.id}));
  const state={sheet:{talentos:records,pericias:{}},identidade:{},feats};
  const sheetSandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:normalize};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey')+'\n'+
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus')+
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  for(const id of ['esconder_se','mover_silenciosamente','srd35_skill_gather_information','procurar']){
    assert.equal(sheetSandbox.bonus(state,{id,nome:id}),2);
  }
  assert.equal(sheetSandbox.bonus(state,{id:'avaliacao',nome:'Avaliação'}),0);

  const mageSandbox={featSelections:records,featCatalog:feats,normalizeSkillName:normalize,skillRankForRequirement:()=>0};
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey')+'\n'+
    extractFunction(mageSource,'passiveFeatSkillBonus')+
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  for(const id of ['esconder_se','mover_silenciosamente','srd35_skill_gather_information','procurar']){
    assert.equal(mageSandbox.bonus({id,nome:id}),2);
  }
  assert.equal(mageSandbox.bonus({id:'avaliacao',nome:'Avaliação'}),0);
});

test('Iniciativa Aprimorada aplica +4 somente ao total de iniciativa', () => {
  const feat={id:'iniciativa_aprimorada',mechanics:{engine_status:'implemented',activation:{mode:'passive'},resolution:{effects:[
    {kind:'modifier',stat:'initiative',value:4,bonus_type:'untyped'}
  ]}}};
  const state={sheet:{talentos:[{id:feat.id}]},feats:[feat]};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{}};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource,'dnd35PassiveFeatStatBonus')+'\nglobalThis.bonus=dnd35PassiveFeatStatBonus;',sandbox);
  assert.equal(sandbox.bonus(state,'initiative'),4);
  assert.equal(sandbox.bonus(state,'fortitude'),0);
});

test('Investida Montada Poderosa e Liderança respeitam pré-requisitos e não automatizam decisões', () => {
  const sandbox={
    klass:{class_key:'fighter',bab_progression:'good'},
    result:()=>({abilities:{FOR:{final:12},DES:{final:12},CON:{final:12},INT:{final:10},SAB:{final:10},CAR:{final:14}}}),
    featSelections:[],
    featCatalog:[],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:key=>key==='cavalgar'?1:0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const spirited={id:'srd35_feat_spirited_charge',requisitos:{skill_ranks:{cavalgar:1},feat_ids:['combate_montado','ataque_em_movimento_montado']}};
  assert.equal(sandbox.check(spirited,'').eligible,false);
  sandbox.featSelections.push({id:'combate_montado'},{id:'ataque_em_movimento_montado'});
  assert.equal(sandbox.check(spirited,'').eligible,true);
  const leadership={id:'srd35_feat_leadership',requisitos:{character_level_min:6}};
  const status=sandbox.check(leadership,'');
  assert.equal(status.eligible,false);
  assert.ok(status.reasons.includes('Nível de personagem 6'));
});

test('notas da ficha cobrem Furtivo, Iniciativa, Investigador, Investida Montada e Liderança', () => {
  assert.match(fichaSource,/Furtivo: \+2 em Esconder-se e Mover-se Silenciosamente/);
  assert.match(fichaSource,/Iniciativa Aprimorada: \+4 nos testes de iniciativa/);
  assert.match(fichaSource,/Investigador: \+2 em Obter Informação e Procurar/);
  assert.match(fichaSource,/Investida Montada Poderosa: exige Cavalgar 1 graduação/);
  assert.match(fichaSource,/Liderança: exige nível de personagem 6/);
});


test('Maestria em Magia permanece bloqueada até existir seleção de magias dominadas', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:16},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const mastery={id:'srd35_feat_spell_mastery',requisitos:{
    class_key_required:'wizard',class_level_min:1,repeatable:true,
    dynamic_prerequisites:'A criação ainda não oferece seleção e persistência das magias dominadas depois da escolha do grimório.'
  }};
  const status=sandbox.check(mastery,'');
  assert.equal(status.eligible,false);
  assert.ok(status.reasons.includes('A criação ainda não oferece seleção e persistência das magias dominadas depois da escolha do grimório.'));
  sandbox.klass={class_key:'sorcerer',bab_progression:'poor'};
  assert.equal(sandbox.check(mastery,'').eligible,false);
});

test('Magia Natural exige Sabedoria 13 e Forma Selvagem; metamagias mantêm os ajustes corretos', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:13},SAB:{final:13},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:key=>key==='wild_shape'?'Forma Selvagem (Druida a partir do 5º nível)':'',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const natural={id:'srd35_feat_natural_spell',requisitos:{sab_min:13,special_ability_required:'wild_shape'}};
  const naturalStatus=sandbox.check(natural,'');
  assert.equal(naturalStatus.eligible,false);
  assert.ok(naturalStatus.reasons.includes('Forma Selvagem (Druida a partir do 5º nível)'));
  sandbox.result=()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:13},SAB:{final:12},CAR:{final:10}}});
  assert.ok(sandbox.check(natural,'').reasons.includes('Sabedoria 13'));

  assert.equal(sandbox.check({id:'srd35_feat_silent_spell',requisitos:{}},'').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_still_spell',requisitos:{}},'').eligible,true);
  assert.equal(sandbox.check({id:'srd35_feat_maximize_spell',requisitos:{}},'').eligible,true);
});

test('metadados e notas de metamagia preservam exceções e níveis de espaço de magia', () => {
  const silent={activation:{mode:'metamagic'},resolution:{effects:[{spell_slot_level_increment:1,exclusions:[{spell_class:'bard'}]}]}};
  const still={activation:{mode:'metamagic'},resolution:{effects:[{spell_slot_level_increment:1,unaffected_if_spell_has_no_somatic_components:true}]}};
  const maximize={activation:{mode:'metamagic'},resolution:{effects:[{spell_slot_level_increment:3,exclusions:['saving_throws','opposed_rolls','spells_without_random_variables'],combined_with_empower:'maximum_result_plus_half_normal_roll'}]}};
  assert.equal(silent.resolution.effects[0].spell_slot_level_increment,1);
  assert.equal(silent.resolution.effects[0].exclusions[0].spell_class,'bard');
  assert.equal(still.resolution.effects[0].spell_slot_level_increment,1);
  assert.equal(maximize.resolution.effects[0].spell_slot_level_increment,3);
  assert.equal(maximize.resolution.effects[0].combined_with_empower,'maximum_result_plus_half_normal_roll');
  assert.match(fichaSource,/Magia Natural: exige SAB 13 e Forma Selvagem/);
  assert.match(fichaSource,/Magia Silenciosa: remove os componentes verbais/);
  assert.match(fichaSource,/Magia sem Gestos: remove os componentes somáticos/);
  assert.match(fichaSource,/Maximizar Magia: maximiza efeitos variáveis e numéricos/);
});


test('Mãos Leves, Negociador e Persuasivo aplicam +2 nas seis perícias corretas na ficha e na criação', () => {
  const feats=[
    {id:'srd35_feat_deft_hands',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:prestidigitacao',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:srd35_skill_use_rope',value:2,bonus_type:'untyped'}
    ]}}},
    {id:'srd35_feat_negotiator',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:diplomacia',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:sentir_motivacao',value:2,bonus_type:'untyped'}
    ]}}}
,    {id:'srd35_feat_persuasive',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:enganacao',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:intimidacao',value:2,bonus_type:'untyped'}
    ]}}}
  ];
  const records=feats.map(feat=>({id:feat.id}));
  const state={sheet:{talentos:records,pericias:{}},identidade:{},feats};
  const sheetSandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:normalize};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey')+'\n'+
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus')+
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  for(const id of ['prestidigitacao','srd35_skill_use_rope','diplomacia','sentir_motivacao','enganacao','intimidacao']){
    assert.equal(sheetSandbox.bonus(state,{id,nome:id}),2);
  }
  assert.equal(sheetSandbox.bonus(state,{id:'avaliacao',nome:'Avaliação'}),0);

  const mageSandbox={featSelections:records,featCatalog:feats,normalizeSkillName:normalize,skillRankForRequirement:()=>0};
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey')+'\n'+
    extractFunction(mageSource,'passiveFeatSkillBonus')+
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  for(const id of ['prestidigitacao','srd35_skill_use_rope','diplomacia','sentir_motivacao','enganacao','intimidacao']){
    assert.equal(mageSandbox.bonus({id,nome:id}),2);
  }
  assert.equal(mageSandbox.bonus({id:'avaliacao',nome:'Avaliação'}),0);
});

test('Mobilidade exige DES 13 e Esquiva; Penetração de Magia Maior exige Penetração Mágica', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:13},CON:{final:8},INT:{final:16},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],
    featCatalog:[],
    automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],
    featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=> '',
    specialAbilityRequirementMissing:()=> '',
    skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const mobility={id:'srd35_feat_mobility',requisitos:{des_min:13,feat_ids:['esquiva']}};
  assert.equal(sandbox.check(mobility,'').eligible,false);
  sandbox.featSelections.push({id:'esquiva'});
  assert.equal(sandbox.check(mobility,'').eligible,true);

  const spellPenetration={id:'srd35_feat_spell_penetration',requisitos:{}};
  assert.equal(sandbox.check(spellPenetration,'').eligible,true);
  sandbox.featSelections.push({id:'srd35_feat_spell_penetration'});
  const greater={id:'srd35_feat_greater_spell_penetration',requisitos:{feat_ids:['srd35_feat_spell_penetration']}};
  assert.equal(sandbox.check(greater,'').eligible,true);
});

test('Mobilidade permanece bônus condicional e os bônus de penetração são somados pelo resolvedor do servidor', () => {
  assert.match(fichaSource,/Mobilidade: exige DES 13 e Esquiva/);
  assert.match(fichaSource,/Mãos Leves: \+2 em Prestidigitação e Usar Cordas/);
  assert.match(fichaSource,/Negociador: \+2 em Diplomacia e Sentir Motivação/);
  assert.match(fichaSource,/Persuasivo: \+2 em Blefar e Intimidar/);
  assert.match(fichaSource,/Potencializar Magia: aumenta em 50%/);
  assert.match(fichaSource,/Proficiência com Arma Marcial: concede proficiência apenas/);
  assert.match(fichaSource,/Proficiência com Armadura \(Leve\)/);
  assert.match(fichaSource,/Proficiência com Armadura \(Média\)/);
  assert.match(fichaSource,/Penetração Mágica: \+2 nos testes de nível de conjurador/);
  assert.match(fichaSource,/Penetração de Magia Maior: \+2 adicional nos testes/);
});


test('Proficiências com arma marcial e armaduras são registradas corretamente para o Mago', () => {
  const sandbox={featSelections:[],normalizeSkillName:normalize};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'wizardFeatProficiencies')+'\nglobalThis.get=wizardFeatProficiencies;',sandbox);
  assert.equal(sandbox.get().armaduras.length,0);
  sandbox.featSelections=[
    {id:'srd35_feat_martial_weapon_proficiency',parameter:'Machado de batalha'},
    {id:'srd35_feat_armor_proficiency_light'},
    {id:'srd35_feat_armor_proficiency_medium'}
  ];
  const result=sandbox.get();
  assert.ok(result.armas.includes('Machado de batalha'));
  assert.ok(result.armaduras.includes('Armaduras leves'));
  assert.ok(result.armaduras.includes('Armaduras médias'));
  assert.equal(result.armaduras.filter(x=>x==='Armaduras leves').length,1);
});

test('Proficiência com Armadura Média exige Proficiência com Armadura Leve', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:8},DES:{final:8},CON:{final:8},INT:{final:16},SAB:{final:10},CAR:{final:10}}}),
    featSelections:[],featCatalog:[],automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,featParameterPrerequisiteErrors:()=>[],featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=>'',specialAbilityRequirementMissing:()=>'',skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const medium={id:'srd35_feat_armor_proficiency_medium',requisitos:{feat_ids:['srd35_feat_armor_proficiency_light']}};
  assert.equal(sandbox.check(medium,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_armor_proficiency_light'});
  assert.equal(sandbox.check(medium,'').eligible,true);
});


test('Lote 16: Prontidão aplica bônus passivo e benefício condicional do familiar', () => {
  const sandbox={
    featSelections:[],featCatalog:[],normalizeSkillName:normalize,
    wizardFeatures:{familiar:'bat'},familiarConditions:{withinMile:true,withinArmReach:false}
  };
  vm.createContext(sandbox);
  const code=[
    extractFunction(mageSource,'characterHasAlertness'),
    extractFunction(mageSource,'alertnessSkillBonus')
  ].join('\n');
  vm.runInContext(code+'\nglobalThis.bonus=alertnessSkillBonus;',sandbox);
  assert.equal(sandbox.bonus({nome:'Ouvir'}),0);
  sandbox.familiarConditions.withinArmReach=true;
  assert.equal(sandbox.bonus({nome:'Ouvir'}),2);
  assert.equal(sandbox.bonus({nome:'Observar'}),2);
  assert.equal(sandbox.bonus({nome:'Procurar'}),0);
  sandbox.familiarConditions.withinArmReach=false;
  sandbox.featCatalog=[{id:'srd35_feat_alertness',nome_pt:'Prontidão'}];
  sandbox.featSelections=[{id:'srd35_feat_alertness'}];
  assert.equal(sandbox.bonus({nome:'Ouvir'}),2);
  assert.equal(sandbox.bonus({nome:'Observar'}),2);
});

test('Lote 16: Proficiência com Armadura Pesada registra os três graus e exige Leve e Média', () => {
  const sandbox={
    featSelections:[],normalizeSkillName:normalize,
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:10},DES:{final:10},CON:{final:10},INT:{final:14},SAB:{final:10},CAR:{final:10}}}),
    featCatalog:[],automaticClassFeatRecords:()=>[],featParameterKey:normalize,
    featParameterPrerequisiteErrors:()=>[],featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=>'',specialAbilityRequirementMissing:()=>'',skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  const code=[
    extractFunction(mageSource,'wizardFeatProficiencies'),
    extractFunction(mageSource,'featEligibility')
  ].join('\n');
  vm.runInContext(code+'\nglobalThis.proficiencies=wizardFeatProficiencies;globalThis.check=featEligibility;',sandbox);
  const heavy={id:'srd35_feat_armor_proficiency_heavy',requisitos:{feat_ids:['srd35_feat_armor_proficiency_light','srd35_feat_armor_proficiency_medium']}};
  assert.equal(sandbox.check(heavy,'').eligible,false);
  sandbox.featSelections=[{id:'srd35_feat_armor_proficiency_light'},{id:'srd35_feat_armor_proficiency_medium'}];
  assert.equal(sandbox.check(heavy,'').eligible,true);
  sandbox.featSelections.push({id:'srd35_feat_armor_proficiency_heavy'});
  assert.deepEqual(Array.from(sandbox.proficiencies().armaduras),['Armaduras leves','Armaduras médias','Armaduras pesadas']);
});

test('Lote 16: Punho Atordoante respeita pré-requisitos de atributo, talento e BBA', () => {
  const sandbox={
    klass:{class_key:'wizard',bab_progression:'poor'},
    result:()=>({abilities:{FOR:{final:10},DES:{final:13},CON:{final:10},INT:{final:14},SAB:{final:13},CAR:{final:10}}}),
    featSelections:[],featCatalog:[],automaticClassFeatRecords:()=>[],
    featParameterKey:normalize,featParameterPrerequisiteErrors:()=>[],featParameterTypeErrors:()=>[],
    weaponProficiencyRequirementMissing:()=>'',specialAbilityRequirementMissing:()=>'',skillRankForRequirement:()=>0
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featEligibility')+'\nglobalThis.check=featEligibility;',sandbox);
  const stun={id:'srd35_feat_stunning_fist',requisitos:{des_min:13,sab_min:13,bab_min:8,feat_ids:['srd35_feat_improved_unarmed_strike']}};
  assert.equal(sandbox.check(stun,'').eligible,false);
  sandbox.featSelections.push({id:'srd35_feat_improved_unarmed_strike'});
  assert.equal(sandbox.check(stun,'').eligible,false,'BBA +8 continua obrigatório mesmo com atributos e talento');
});

test('Lote 16: Recarga Rápida valida tipo de besta e proficiência escolhida', () => {
  const sandbox={
    klass:{class_key:'wizard'},featSelections:[],
    rules:{isExoticWeapon:()=>false},featParameterKey:normalize,
    weaponProficiencyRequirementMissing:()=> ''
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(mageSource,'featParameterTypeErrors')+'\nglobalThis.check=featParameterTypeErrors;',sandbox);
  assert.deepEqual(Array.from(sandbox.check({parameter_type:'crossbow'},'Besta leve',{})),[]);
  assert.ok(sandbox.check({parameter_type:'crossbow'},'Arco longo',{}).length>0);
  assert.ok(sandbox.check({parameter_type:'crossbow'},'Besta de mão',{}).length>0);
});

test('Lote 17: notas dos talentos distinguem bônus passivos de efeitos condicionais e ações manuais', () => {
  const ids = [
    'reflexos_de_combate',
    'srd35_feat_lightning_reflexes',
    'srd35_feat_endurance',
    'srd35_feat_quick_draw',
    'srd35_feat_improved_critical'
  ];
  const sandbox = { dnd35SavedFeatRecords: () => ids.map(id => ({ id })) };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
    '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes = Array.from(sandbox.notes);
  for (const phrase of [
    'Reflexos de Combate: permite realizar ataques de oportunidade adicionais',
    'Reflexos Rápidos: +2 em todos os testes de resistência de Reflexos',
    'Resistência: +4 somente em testes de Natação',
    'Não concede +4 geral em Fortitude',
    'Saque Rápido: exige BBA +1',
    'Sucesso Decisivo Aprimorado: escolha uma arma proficiente'
  ]) assert.ok(notes.some(note => note.includes(phrase)), phrase);
});

test('Lote 18: Tenacidade e talentos de tiro exibem alcance, requisitos e efeitos condicionais corretos', () => {
  const ids = [
    'tenacidade',
    'srd35_feat_point_blank_shot',
    'srd35_feat_shot_on_the_run',
    'srd35_feat_far_shot',
    'srd35_feat_precise_shot'
  ];
  const sandbox = { dnd35SavedFeatRecords: () => ids.map(id => ({ id })) };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
    '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes = Array.from(sandbox.notes);
  for (const phrase of [
    'Tenacidade: +3 PV máximos por escolha',
    'Tiro à Queima-Roupa: +1 nas jogadas de ataque e dano',
    'Tiro em Movimento: exige DES 13, Esquiva, Mobilidade',
    'Tiro Longo: aumenta o incremento de alcance em 50%',
    'Tiro Preciso: elimina a penalidade padrão de –4'
  ]) assert.ok(notes.some(note => note.includes(phrase)), phrase);
});

test('Lote 19: talentos de tiro, Trespassar e proficiência exótica preservam condições e pré-requisitos', () => {
  const ids = [
    'srd35_feat_improved_precise_shot',
    'srd35_feat_rapid_shot',
    'srd35_feat_cleave',
    'srd35_feat_great_cleave',
    'srd35_feat_exotic_weapon_proficiency'
  ];
  const sandbox = { dnd35SavedFeatRecords: () => ids.map(id => ({ id })) };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes') +
    '\nglobalThis.notes = dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes = Array.from(sandbox.notes);
  for (const phrase of [
    'Tiro Preciso Aprimorado: exige DES 19',
    'Tiro Rápido: exige DES 13 e Tiro à Queima-Roupa',
    'com a mesma arma e o mesmo bônus de ataque',
    'sem limite por rodada',
    'Usar Arma Exótica: exige BBA +1'
  ]) assert.ok(notes.some(note => note.includes(phrase)), phrase);
});

test('Lote 20: Ágil aplica +2 nas duas perícias corretas na ficha salva e na criação', () => {
  const feat = { id:'srd35_feat_agile', nome_pt:'Ágil', mechanics:{
    engine_status:'ready', activation:{mode:'passive'}, resolution:{effects:[
      {kind:'modifier',stat:'skill:fuga',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:srd35_skill_balance',value:2,bonus_type:'untyped'}
    ]}
  }};
  const state={sheet:{talentos:[{id:feat.id}],pericias:{}},identidade:{},feats:[feat]};
  const sheetSandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:normalize};
  vm.createContext(sheetSandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35SkillEffectTargetKey')+'\n'+
    extractFunction(fichaSource,'dnd35PassiveFeatSkillBonus')+
    '\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',
    sheetSandbox
  );
  assert.equal(sheetSandbox.bonus(state,{id:'fuga',nome:'Arte da Fuga'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'srd35_skill_balance',nome:'Equilíbrio'}),2);
  assert.equal(sheetSandbox.bonus(state,{id:'acrobacia',nome:'Acrobacia'}),0);

  const mageSandbox={featSelections:[{id:feat.id}],featCatalog:[feat],normalizeSkillName:normalize};
  vm.createContext(mageSandbox);
  vm.runInContext(
    extractFunction(mageSource,'skillEffectTargetKey')+'\n'+
    extractFunction(mageSource,'passiveFeatSkillBonus')+
    '\nglobalThis.bonus=passiveFeatSkillBonus;',
    mageSandbox
  );
  assert.equal(mageSandbox.bonus({id:'fuga',nome:'Arte da Fuga'}),2);
  assert.equal(mageSandbox.bonus({id:'srd35_skill_balance',nome:'Equilíbrio'}),2);
  assert.equal(mageSandbox.bonus({id:'acrobacia',nome:'Acrobacia'}),0);
});

test('Lote 20: ficha explica proficiências simples, escudos, escudo de corpo e Vontade de Ferro', () => {
  const ids=['srd35_feat_simple_weapon_proficiency','srd35_feat_shield_proficiency','srd35_feat_tower_shield_proficiency','srd35_feat_iron_will'];
  const sandbox={dnd35SavedFeatRecords:()=>ids.map(id=>({id}))};
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35FeatConditionalCombatNotes')+
    '\nglobalThis.notes=dnd35FeatConditionalCombatNotes({});',
    sandbox
  );
  const notes=Array.from(sandbox.notes);
  for(const phrase of [
    'Usar Armas Simples: concede proficiência com todas as armas simples',
    'Usar Escudos: concede proficiência com escudos',
    'Usar Escudo de Corpo: exige Usar Escudos',
    'Vontade de Ferro: +2 em todos os testes de resistência de Vontade'
  ]) assert.ok(notes.some(note=>note.includes(phrase)),phrase);
});

test('Proficiência: armaduras e escudos do Mago aplicam penalidades e classes com concessão automática não são penalizadas', () => {
  const sandbox={
    window:{DND35RaceRules:{weaponProficient:()=>false}},
    dnd35Norm:normalize,
    dnd35FeatParamNorm:normalize,
    dnd35ClassRuleKey:value=>({Mago:'wizard',Guerreiro:'fighter',Druida:'druid'}[value]||value),
    dnd35ProficienciesForSheet:state=>state.proficiencies,
    dnd35SavedFeatRecords:state=>state.feats||[],
    dnd35ManualEquipmentState:state=>({protection:state.protection||[]}),
    dnd35FindWeapon:()=>null,
    dnd35WeaponProficiencyType:weapon=>({Adaga:'simple','Espada longa':'martial','Espada bastarda':'exotic'}[weapon.nome]||'')
  };
  vm.createContext(sandbox);
  const source=[
    'dnd35ManualProtectionProficiency','dnd35ManualProtectionPenaltyData',
    'dnd35SkillArmorPenalty','dnd35WeaponProficiencyStatus',
    'dnd35AttackProficiencyPenalty','dnd35AdjustedAttackBonus'
  ].map(name=>extractFunction(fichaSource,name)).join('\n')+
  '\nglobalThis.armor=dnd35ManualProtectionProficiency;globalThis.penalties=dnd35ManualProtectionPenaltyData;globalThis.skillPenalty=dnd35SkillArmorPenalty;globalThis.weapon=dnd35WeaponProficiencyStatus;globalThis.attack=dnd35AttackProficiencyPenalty;globalThis.adjust=dnd35AdjustedAttackBonus;';
  vm.runInContext(source,sandbox);
  const mage={
    classe:{class_key:'wizard',dados_tecnicos:{proficiencias:{armaduras:['Nenhuma'],escudos:['Nenhum'],armas:['Clava','Adaga','Besta leve','Besta pesada','Bordão']}}},
    proficiencies:{armas:['Clava','Adaga','Besta leve','Besta pesada','Bordão'],armaduras:[],escudos:[]},
    feats:[],
    protection:[
      {tipo_protecao:'armadura',categoria_protecao:'leve',material_protecao:'metal',penalidade_armadura:'2',equipado:true},
      {tipo_protecao:'escudo',categoria_protecao:'comum',material_protecao:'metal',penalidade_armadura:'1',equipado:true}
    ]
  };
  assert.equal(sandbox.armor(mage,mage.protection[0]),false);
  assert.equal(sandbox.armor(mage,mage.protection[1]),false);
  assert.equal(sandbox.weapon(mage,'Adaga'),true);
  assert.equal(sandbox.weapon(mage,'Espada longa'),false);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.penalties(mage))),{standard:3,nonproficient:3,unknown:0});
  assert.equal(sandbox.skillPenalty(sandbox.penalties(mage),{nome:'Acrobacia',atributo:'DES',penalidade_armadura:true}),3);
  assert.equal(sandbox.skillPenalty(sandbox.penalties(mage),{nome:'Cavalgar',atributo:'DES',penalidade_armadura:false}),3);
  assert.equal(sandbox.skillPenalty(sandbox.penalties(mage),{nome:'Natação',atributo:'FOR',penalidade_armadura:true}),6);
  assert.equal(sandbox.attack(mage,'Espada longa').total,7);
  assert.equal(sandbox.adjust('+6/+1',7),'-1/-6');

  const fighter={classe:{class_key:'fighter'},proficiencies:{armas:['Todas as armas simples e marciais'],armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, inclusive escudo de corpo']},feats:[],protection:[
    {tipo_protecao:'armadura',categoria_protecao:'pesada',penalidade_armadura:'6',equipado:true},
    {tipo_protecao:'escudo',categoria_protecao:'corpo',penalidade_armadura:'10',equipado:true}
  ]};
  assert.equal(sandbox.armor(fighter,fighter.protection[0]),true);
  assert.equal(sandbox.armor(fighter,fighter.protection[1]),true);
  assert.equal(sandbox.penalties(fighter).nonproficient,0);
  assert.equal(sandbox.attack(fighter,'Espada longa').total,0);

  const druid={classe:{class_key:'druid'},proficiencies:{armas:[],armaduras:['Leves e médias não metálicas'],escudos:['Escudos de madeira, exceto escudo de corpo']},feats:[]};
  assert.equal(sandbox.armor(druid,{tipo_protecao:'armadura',categoria_protecao:'leve',material_protecao:'nao_metalica'}),true);
  assert.equal(sandbox.armor(druid,{tipo_protecao:'armadura',categoria_protecao:'media',material_protecao:'metal'}),false);
  assert.equal(sandbox.armor(druid,{tipo_protecao:'escudo',categoria_protecao:'comum',material_protecao:'madeira'}),true);
  assert.equal(sandbox.armor(druid,{tipo_protecao:'escudo',categoria_protecao:'corpo',material_protecao:'madeira'}),false);
});

test('Proficiência: talentos de armadura e escudo removem apenas as penalidades de não proficiência', () => {
  const sandbox={
    window:{DND35RaceRules:{weaponProficient:()=>false}},
    dnd35Norm:normalize,
    dnd35FeatParamNorm:normalize,
    dnd35ClassRuleKey:()=> 'wizard',
    dnd35ProficienciesForSheet:state=>state.proficiencies,
    dnd35SavedFeatRecords:state=>state.feats||[],
    dnd35ManualEquipmentState:state=>({protection:state.protection||[]}),
    dnd35FindWeapon:()=>null,
    dnd35WeaponProficiencyType:()=> ''
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(fichaSource,'dnd35ManualProtectionProficiency'),
    extractFunction(fichaSource,'dnd35ManualProtectionPenaltyData')
  ].join('\n')+'\nglobalThis.penalties=dnd35ManualProtectionPenaltyData;',sandbox);
  const state={
    classe:{class_key:'wizard'},
    feats:[{id:'srd35_feat_armor_proficiency_light'},{id:'srd35_feat_shield_proficiency'}],
    proficiencies:{armas:[],armaduras:['Armaduras leves'],escudos:['Escudos']},
    protection:[
      {tipo_protecao:'armadura',categoria_protecao:'leve',penalidade_armadura:2,equipado:true},
      {tipo_protecao:'escudo',categoria_protecao:'comum',penalidade_armadura:1,equipado:true}
    ]
  };
  assert.equal(sandbox.penalties(state).standard,3);
  assert.equal(sandbox.penalties(state).nonproficient,0);
});

test('Acuidade com Arma mostra a troca de FOR por DES somente nas armas elegíveis', () => {
  const sandbox = {
    dnd35SavedFeatRecords: state => state.selectedFeats || [],
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35FeatParamNorm: normalize,
    dnd35SkillEffectTargetKey: normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35WeaponFeatBonuses'), sandbox);
  const state = {
    selectedFeats: [{ id: 'srd35_feat_weapon_finesse' }],
    feats: [{ id: 'srd35_feat_weapon_finesse', mechanics: { activation: { mode: 'conditional' }, resolution: { effects: [] } } }]
  };
  for (const weapon of ['Adaga', 'Kukri', 'Machado de arremesso', 'Rapieira', 'Chicote', 'Corrente com cravos', 'Golpe desarmado']) {
    assert.match(sandbox.dnd35WeaponFeatBonuses(state, weapon).notes.join(' '), /use DES em vez de FOR/, weapon);
    assert.match(sandbox.dnd35WeaponFeatBonuses(state, weapon).notes.join(' '), /penalidade de armadura/, weapon);
  }
  for (const weapon of ['Espada longa', 'Arco longo', 'Besta leve', 'Espada bastarda']) {
    assert.equal(sandbox.dnd35WeaponFeatBonuses(state, weapon).notes.length, 0, weapon);
  }
  assert.match(fichaSource, /weaponBonuses\.notes/);
});

test('Ataque Poderoso e Ataque Desarmado Aprimorado exibem condições sem automatizar ações', () => {
  const sandbox = {
    dnd35SavedFeatRecords: state => state.selectedFeats || [],
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35SkillEffectTargetKey: normalize,
    dnd35ClassRuleKey: value => String(value || '')
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35WeaponFeatBonuses'), sandbox);
  const powerAttack = {
    selectedFeats: [{ id: 'ataque_poderoso' }],
    feats: []
  };
  assert.match(sandbox.dnd35WeaponFeatBonuses(powerAttack, 'Espada longa').notes.join(' '), /penalidade até seu BBA/);
  assert.match(sandbox.dnd35WeaponFeatBonuses(powerAttack, 'Espada longa').notes.join(' '), /dobre o bônus de dano/);
  const unarmed = {
    selectedFeats: [{ id: 'srd35_feat_improved_unarmed_strike' }],
    feats: []
  };
  assert.match(sandbox.dnd35WeaponFeatBonuses(unarmed, 'Golpe desarmado').notes.join(' '), /considerado armado/);
  assert.match(sandbox.dnd35WeaponFeatBonuses(unarmed, 'Golpe desarmado').notes.join(' '), /dano letal ou não letal/);
  assert.equal(sandbox.dnd35WeaponFeatBonuses(unarmed, 'Adaga').notes.length, 0);
  const monk = { classe: { class_key: 'monk' }, selectedFeats: [], feats: [] };
  assert.match(sandbox.dnd35WeaponFeatBonuses(monk, 'Golpe desarmado').notes.join(' '), /considerado armado/);
  const wizard = { classe: { class_key: 'wizard' }, selectedFeats: [], feats: [] };
  assert.equal(sandbox.dnd35WeaponFeatBonuses(wizard, 'Golpe desarmado').notes.length, 0);
});

test('Bater com Escudo Aprimorado preserva o bônus de CA sem conceder CA extra', () => {
  const sandbox = {
    dnd35SavedFeatRecords: state => state.selectedFeats || [],
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35SkillEffectTargetKey: normalize
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35WeaponFeatBonuses'), sandbox);
  const state = {
    selectedFeats: [{ id: 'srd35_feat_improved_shield_bash' }],
    feats: []
  };
  const shieldNote = sandbox.dnd35WeaponFeatBonuses(state, 'Escudo leve com cravos').notes.join(' ');
  assert.match(shieldNote, /mantém o bônus de escudo na CA/);
  assert.match(shieldNote, /não concede CA adicional/);
  assert.equal(sandbox.dnd35WeaponFeatBonuses(state, 'Espada longa').notes.length, 0);
});

test('Talentos condicionais de combate exibem regras sem automatizar ações ou sequências', () => {
  const sandbox = {
    dnd35SavedFeatRecords: state => state.selectedFeats || []
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_blind_fight', /repita uma vez a rolagem percentual/, /magia Piscar/],
    ['srd35_feat_two_weapon_fighting', /reduz em 2 a penalidade da mão principal/, /−4\/−4/],
    ['srd35_feat_improved_two_weapon_fighting', /segundo ataque com a mão secundária a −5/, /ataque total/],
    ['srd35_feat_greater_two_weapon_fighting', /terceiro ataque com a mão secundária a −10/, /ataque total/],
    ['srd35_feat_combat_casting', /\+4 em testes de Concentração/, /Não é bônus geral/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
  assert.match(fichaSource, /dnd35FeatConditionalCombatNotes\(state\)/);
});

test('Talentos de contramágica, corrida e criação de itens exibem regras para aplicação manual', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_improved_counterspell', /mesma escola/, /nível pelo menos um acima/],
    ['srd35_feat_run', /5 vezes o deslocamento normal/, /mantém o bônus de DES na CA/],
    ['srd35_feat_craft_magic_arms_and_armor', /Criar Armas e Armaduras Mágicas/, /1 dia por 1\.000 PO/],
    ['srd35_feat_craft_rod', /Criar Bastão/, /metade do preço/],
    ['srd35_feat_craft_staff', /Criar Cajado/, /50 cargas/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
  assert.match(fichaSource, /dnd35FeatConditionalCombatNotes\(state\)/);
});

test('Talentos de criação, Defesa com Duas Armas e Derrubar Aprimorado exibem regras manuais', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_craft_wondrous_item', /Criar Item Maravilhoso/, /1 dia por 1\.000 PO/],
    ['srd35_feat_brew_potion', /Criar Poção/, /magia conhecida de 3º nível ou inferior/],
    ['srd35_feat_craft_wand', /Criar Varinha/, /50 cargas/],
    ['srd35_feat_two_weapon_defense', /Defesa com Duas Armas/, /\+1 de bônus de escudo na CA/],
    ['srd35_feat_improved_trip', /Derrubar Aprimorado/, /\+4 no teste de Força/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Manobras e permissões condicionais exibem regras sem automatizar reações ou ataques', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_improved_disarm', /\+4 na jogada de ataque resistida para desarmar/, /não provoca ataque de oportunidade/],
    ['srd35_feat_improved_sunder', /\+4 na jogada de ataque contra esse objeto/, /não provoca ataque de oportunidade/],
    ['srd35_feat_deflect_arrows', /uma vez por rodada, sem gastar ação/, /uma mão livre/],
    ['srd35_feat_manyshot', /dispara 2 flechas/, /uma única jogada de ataque com –4/],
    ['srd35_feat_eschew_materials', /componente material cujo custo seja de até 1 PO/, /a magia ainda provoca ataques de oportunidade/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de sobrevivência, metamagia, manobra e criação exibem condições manuais', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_diehard', /entre −1 e −9 PV/, /nem toma essa decisão por você/],
    ['srd35_feat_heighten_spell', /Elevar Magia/, /CD e os efeitos que dependem do círculo usam o nível elevado/],
    ['srd35_feat_improved_bull_rush', /Encontrão Aprimorado/, /\+4 no teste resistido de FOR/],
    ['srd35_feat_scribe_scroll', /Escrever Pergaminho/, /Mago recebe este talento automaticamente no 1º nível/],
    ['srd35_feat_combat_expertise', /Especialização em Combate/, /bônus de esquiva na CA/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de esquiva, metamagia e expulsão exibem bônus condicionais sem contadores automáticos', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['esquiva', /\+1 de bônus de esquiva na CA/, /Bônus de esquiva acumulam/],
    ['srd35_feat_extend_spell', /dobra a duração/, /ocupa espaço um círculo acima/],
    ['srd35_feat_extra_turning', /\+4 usos por dia/, /não mantém um contador de usos/],
    ['srd35_feat_improved_turning', /\+1 nível na classe/, /Não aumenta os usos por dia/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de finta, fabricação, investida montada e liderança exibem regras manuais', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_improved_feint', /Fintar Aprimorado/, /ação de movimento/],
    ['srd35_feat_forge_ring', /Forjar Anel/, /não executa fabricação/],
    ['srd35_feat_spirited_charge', /Investida Montada Poderosa/, /triplica o dano da lança/],
    ['srd35_feat_leadership', /Liderança/, /Mestre define os PdMs/],
    ['srd35_feat_spell_mastery', /Maestria em Magia/, /não prepara magias automaticamente/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de metamagia, forma selvagem e mobilidade exibem condições sem automatizar conjuração', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_natural_spell', /Magia Natural/, /não permite falar/],
    ['srd35_feat_still_spell', /Magia sem Gestos/, /ocupa espaço um círculo acima/],
    ['srd35_feat_silent_spell', /Magia Silenciosa/, /Não pode ser aplicada a magias de Bardo/],
    ['srd35_feat_maximize_spell', /Maximizar Magia/, /Ocupa espaço três círculos acima/],
    ['srd35_feat_mobility', /Mobilidade/, /\+4 de bônus de esquiva na CA/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de metamagia, atordoamento, rastreamento e ações condicionais exibem regras manuais', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_empower_spell', /aumenta em 50% os efeitos variáveis e numéricos/, /Ocupa espaço dois círculos acima/],
    ['srd35_feat_stunning_fist', /Deve ser declarado antes do ataque/, /no máximo 1 por rodada/],
    ['srd35_feat_track', /terreno muito macio 5/, /metade da velocidade/],
    ['srd35_feat_rapid_reload', /Recarga passa a ação livre/, /ainda provocando ataque de oportunidade/],
    ['reflexos_de_combate', /ataques de oportunidade adicionais por rodada/, /mesmo quando estiver desprevenido/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de resistência, saque, crítico e alcance exibem regras condicionais manuais', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_endurance', /\+4 somente em testes de Natação/, /Não concede \+4 geral em Fortitude/],
    ['srd35_feat_quick_draw', /Sacar uma arma é ação livre/, /Não cria ataques adicionais/],
    ['srd35_feat_improved_critical', /dobra a margem de ameaça dessa arma/, /não acumula com outros efeitos/],
    ['srd35_feat_shot_on_the_run', /mover antes e depois do ataque/, /ataques de oportunidade continuam sendo resolvidos manualmente/],
    ['srd35_feat_far_shot', /50% para armas de projétil/, /dobra o incremento para armas arremessadas/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de tiro e trespassar exibem limites e condições sem executar ataques', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_precise_shot', /elimina a penalidade padrão de –4/, /proximidade de tokens não basta/],
    ['srd35_feat_improved_precise_shot', /ignoram bônus de CA de cobertura inferior a total/, /Patrulheiro de 11º nível/],
    ['srd35_feat_rapid_shot', /concede um ataque adicional com o maior BBA/, /todos os ataques dessa sequência sofrem −2/],
    ['srd35_feat_cleave', /permite imediatamente um ataque adicional/, /uma vez por rodada/],
    ['srd35_feat_great_cleave', /sem limite por rodada/, /sempre que derrubar outro oponente/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos manuais de metamagia, montaria e manobras exibem as regras sem automatizar ações', () => {
  const sandbox = { dnd35SavedFeatRecords: state => state.selectedFeats || [] };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35FeatConditionalCombatNotes'), sandbox);
  const cases = [
    ['srd35_feat_quicken_spell', /ação livre/, /só uma por rodada/],
    ['srd35_feat_snatch_arrows', /ao usar Desviar Flechas/, /pelo menos uma mão livre/],
    ['srd35_feat_widen_spell', /dobra todas as medidas/, /ocupa espaço três círculos acima/],
    ['srd35_feat_augment_summoning', /\+4 de bônus de aprimoramento em Força e Constituição/, /criatura invocada/],
    ['srd35_feat_mounted_archery', /reduz pela metade/, /movimento duplo/],
    ['srd35_feat_spring_attack', /mover antes e depois do ataque/, /armadura pesada/],
    ['srd35_feat_ride_by_attack', /continuar em linha reta/, /dobro do deslocamento da montaria/],
    ['srd35_feat_whirlwind_attack', /um ataque corpo a corpo com BBA total contra cada oponente/, /abre mão dos ataques normais/],
    ['srd35_feat_improved_overrun', /alvo não pode escolher evitar/, /\+4 no teste resistido de Força/],
    ['srd35_feat_trample', /ataque de casco/, /\+4 contra oponentes caídos/],
    ['srd35_feat_enlarge_spell', /dobra o alcance curto, médio ou longo/, /ocupa espaço um círculo acima/],
    ['srd35_feat_mounted_combat', /uma vez por rodada/, /teste de Cavalgar/]
  ];
  for (const [id, first, second] of cases) {
    const notes = sandbox.dnd35FeatConditionalCombatNotes({ selectedFeats: [{ id }] }).join(' ');
    assert.match(notes, first, id);
    assert.match(notes, second, id);
  }
});

test('Talentos de proficiência de arma aplicam o alcance exato escolhido na ficha', () => {
  const sandbox = {
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35FeatParamNorm: normalize,
    dnd35Norm: normalize,
    dnd35SavedFeatRecords: state => state.identidade.talentos_detalhados || [],
    dnd35ClassRuleKey: value => String(value || ''),
    dnd35ProficienciesForSheet: null,
    dnd35FindWeapon: () => null,
    dnd35WeaponProficiencyType: weapon => ({
      'Besta leve': 'simple',
      'Espada longa': 'martial',
      'Rapieira': 'martial',
      'Corrente com cravos': 'exotic',
      'Rede': 'exotic'
    }[weapon.nome] || ''),
    window: { DND35RaceRules: { weaponProficient: () => false, weaponFamiliarity: () => false } }
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(fichaSource, 'dnd35ProficienciesForSheet'),
    extractFunction(fichaSource, 'dnd35WeaponProficiencyStatus')
  ].join('\n'), sandbox);
  const state = {
    classe: { class_key: 'wizard', dados_tecnicos: { proficiencias: { armas: [], armaduras: [], escudos: [] } } },
    identidade: { proficiencias: { armas: [], armaduras: [], escudos: [] }, talentos_detalhados: [] }
  };
  sandbox.dnd35ProficienciesForSheet = sandbox.dnd35ProficienciesForSheet || sandbox.dnd35ProficienciesForSheet;
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Besta leve'), false);
  state.identidade.talentos_detalhados = [{ id: 'srd35_feat_simple_weapon_proficiency' }];
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Besta leve'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Espada longa'), false);
  state.identidade.talentos_detalhados = [{ id: 'srd35_feat_martial_weapon_proficiency', parametro: 'Espada longa' }];
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Espada longa'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Rapieira'), false);
  state.identidade.talentos_detalhados = [{ id: 'srd35_feat_exotic_weapon_proficiency', parametro: 'Corrente com cravos' }];
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Corrente com cravos'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(state, 'Rede'), false);
});

test('Talentos de proficiência com armaduras e escudos removem as penalidades somente nos graus concedidos', () => {
  const sandbox = {
    dnd35Objeto: value => value && typeof value === 'object' ? value : {},
    dnd35Norm: normalize,
    dnd35FeatParamNorm: normalize,
    dnd35SavedFeatRecords: state => state.identidade.talentos_detalhados || [],
    dnd35ClassRuleKey: value => String(value || ''),
    dnd35ProficienciesForSheet: null
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(fichaSource, 'dnd35ProficienciesForSheet'),
    extractFunction(fichaSource, 'dnd35ManualProtectionProficiency')
  ].join('\n'), sandbox);
  const state = {
    classe: { class_key: 'wizard', dados_tecnicos: { proficiencias: { armas: [], armaduras: [], escudos: [] } } },
    identidade: { proficiencias: { armas: [], armaduras: [], escudos: [] }, talentos_detalhados: [] }
  };
  const armor = category => sandbox.dnd35ManualProtectionProficiency(state, { tipo_protecao: 'armadura', categoria_protecao: category, material_protecao: 'metal' });
  const shield = category => sandbox.dnd35ManualProtectionProficiency(state, { tipo_protecao: 'escudo', categoria_protecao: category, material_protecao: 'metal' });
  assert.equal(armor('leve'), false);
  assert.equal(armor('media'), false);
  assert.equal(armor('pesada'), false);
  assert.equal(shield('comum'), false);
  assert.equal(shield('corpo'), false);
  state.identidade.talentos_detalhados = [{ id: 'srd35_feat_armor_proficiency_medium' }];
  assert.equal(armor('leve'), true);
  assert.equal(armor('media'), true);
  assert.equal(armor('pesada'), false);
  state.identidade.talentos_detalhados.push({ id: 'srd35_feat_armor_proficiency_heavy' });
  assert.equal(armor('pesada'), true);
  state.identidade.talentos_detalhados.push({ id: 'srd35_feat_shield_proficiency' });
  assert.equal(shield('comum'), true);
  assert.equal(shield('corpo'), false);
  state.identidade.talentos_detalhados.push({ id: 'srd35_feat_tower_shield_proficiency' });
  assert.equal(shield('corpo'), true);
});

test('Proficiência: classifica nomes de armas do catálogo em português e respeita exceção racial do anão', () => {
  const sandbox={
    dnd35Objeto:value=>value||{},
    dnd35Norm:normalize,
    dnd35FeatParamNorm:normalize,
    window:{DND35RaceRules:{weaponProficient:()=>false,weaponFamiliarity:race=>race&&race.id==='anao'}},
    dnd35ProficienciesForSheet:state=>state.proficiencies,
    dnd35FindWeapon:()=>null,
    dnd35ClassRuleKey:value=>String(value||'')
  };
  vm.createContext(sandbox);
  vm.runInContext(
    extractFunction(fichaSource,'dnd35WeaponProficiencyType')+'\n'+
    extractFunction(fichaSource,'dnd35WeaponProficiencyStatus')+
    '\nglobalThis.type=dnd35WeaponProficiencyType;globalThis.status=dnd35WeaponProficiencyStatus;',
    sandbox
  );
  const medium={raca:{id:'humano'}};
  assert.equal(sandbox.type({nome:'Besta leve',detalhes:{}},medium),'simple');
  assert.equal(sandbox.type({nome:'Espada longa',detalhes:{}},medium),'martial');
  assert.equal(sandbox.type({nome:'Espada bastarda',detalhes:{}},medium),'exotic');
  assert.equal(sandbox.type({nome:'Espada bastarda (duas mãos)',detalhes:{}},medium),'martial');
  assert.equal(sandbox.type({nome:'Machado de guerra anão (duas mãos)',detalhes:{}},medium),'martial');
  assert.equal(sandbox.type({nome:'Foice',detalhes:{}},medium),'simple');
  assert.equal(sandbox.type({nome:'Corrente com cravos',detalhes:{}},medium),'exotic');
  assert.equal(sandbox.type({nome:'Armadura com cravos',detalhes:{}},medium),'martial');
  assert.equal(sandbox.type({nome:'Lança Montaria',detalhes:{}},medium),'martial');
  assert.equal(sandbox.type({nome:'Machado de guerra anão',detalhes:{}},medium),'exotic');
  assert.equal(sandbox.type({nome:'Machado de guerra anão',detalhes:{}},{raca:{id:'anao'}}),'martial');
  const fighter={raca:{id:'humano'},classe:{class_key:'fighter'},proficiencies:{armas:['Todas as armas simples e marciais']}};
  assert.equal(sandbox.status(fighter,'Besta leve'),true);
  assert.equal(sandbox.status(fighter,'Espada longa'),true);
  assert.equal(sandbox.status(fighter,'Espada bastarda'),false);
  assert.equal(sandbox.status(fighter,'Espada bastarda (duas mãos)'),true);
  const wizard={raca:{id:'humano'},classe:{class_key:'wizard'},proficiencies:{armas:['Clava','Adaga','Besta leve','Besta pesada','Bordão']}};
  assert.equal(sandbox.status(wizard,'Espada bastarda (duas mãos)'),false);
  const bastardFeat={raca:{id:'humano'},classe:{class_key:'wizard'},proficiencies:{armas:['Espada bastarda']}};
  assert.equal(sandbox.status(bastardFeat,'Espada bastarda (duas mãos)'),true);
});

test('Proficiência: valida armaduras, escudos e armas nas onze classes do D&D 3.5', () => {
  const sandbox={
    window:{DND35RaceRules:{weaponProficient:()=>false}},
    dnd35Norm:normalize,
    dnd35FeatParamNorm:normalize,
    dnd35Objeto:value=>value||{},
    dnd35ClassRuleKey:value=>String(value||''),
    dnd35ProficienciesForSheet:state=>state.proficiencies,
    dnd35SavedFeatRecords:state=>state.feats||[],
    dnd35ManualEquipmentState:state=>({protection:state.protection||[]}),
    dnd35FindWeapon:()=>null
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(fichaSource,'dnd35ManualProtectionProficiency'),
    extractFunction(fichaSource,'dnd35ManualProtectionPenaltyData'),
    extractFunction(fichaSource,'dnd35WeaponProficiencyType'),
    extractFunction(fichaSource,'dnd35WeaponProficiencyStatus'),
    extractFunction(fichaSource,'dnd35AttackProficiencyPenalty')
  ].join('\n')+'\nglobalThis.armor=dnd35ManualProtectionProficiency;globalThis.weapon=dnd35WeaponProficiencyStatus;globalThis.attack=dnd35AttackProficiencyPenalty;',sandbox);
  const classes={
    barbarian:{armaduras:['Leves','Médias'],escudos:['Todos, exceto escudo de corpo'],armas:['Todas as armas simples e marciais'],armor:[true,true,false],shield:[true,false],weapon:[true,true,false]},
    bard:{armaduras:['Leves'],escudos:['Todos, exceto escudo de corpo'],armas:['Armas simples','Espada longa','Rapieira','Porrete','Espada curta','Arco curto','Chicote'],armor:[true,false,false],shield:[true,false],weapon:[true,true,false]},
    cleric:{armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, inclusive escudo de corpo'],armas:['Armas simples','Arma favorecida'],armor:[true,true,true],shield:[true,true],weapon:[true,false,false]},
    druid:{armaduras:['Leves e médias não metálicas'],escudos:['Escudos de madeira, exceto escudo de corpo'],armas:['Clava','Adaga','Dardo','Bordão','Cimitarra','Foice','Lança curta','Funda','Lança'],armor:[true,true,false],shield:[true,false],weapon:[true,false,false]},
    fighter:{armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, inclusive escudo de corpo'],armas:['Todas as armas simples e marciais'],armor:[true,true,true],shield:[true,true],weapon:[true,true,false]},
    monk:{armaduras:['Nenhuma'],escudos:['Nenhum'],armas:['Clava','Besta leve','Besta pesada','Adaga','Machadinha','Azagaia','Kama','Nunchaku','Bordão','Sai','Shuriken','Siangham','Funda'],armor:[false,false,false],shield:[false,false],weapon:[true,false,false]},
    paladin:{armaduras:['Leves','Médias','Pesadas'],escudos:['Todos, inclusive escudo de corpo'],armas:['Todas as armas simples e marciais'],armor:[true,true,true],shield:[true,true],weapon:[true,true,false]},
    ranger:{armaduras:['Leves'],escudos:['Todos, exceto escudo de corpo'],armas:['Todas as armas simples e marciais'],armor:[true,false,false],shield:[true,false],weapon:[true,true,false]},
    rogue:{armaduras:['Leves'],escudos:['Nenhum'],armas:['Armas simples','Besta de mão','Rapieira','Porrete','Arco curto','Espada curta'],armor:[true,false,false],shield:[false,false],weapon:[true,false,false]},
    sorcerer:{armaduras:['Nenhuma'],escudos:['Nenhum'],armas:['Armas simples'],armor:[false,false,false],shield:[false,false],weapon:[true,false,false]},
    wizard:{armaduras:['Nenhuma'],escudos:['Nenhum'],armas:['Clava','Adaga','Besta leve','Besta pesada','Bordão'],armor:[false,false,false],shield:[false,false],weapon:[true,false,false]}
  };
  Object.entries(classes).forEach(([key,p])=>{
    const state={classe:{class_key:key},proficiencies:p,feats:[]};
    const material=key==='druid'?'nao_metalica':'metal';
    ['leve','media','pesada'].forEach((category,index)=>{
      assert.equal(sandbox.armor(state,{tipo_protecao:'armadura',categoria_protecao:category,material_protecao:material}),p.armor[index],key+' '+category);
    });
    ['comum','corpo'].forEach((category,index)=>{
      const shieldMaterial=key==='druid'?'madeira':'metal';
      assert.equal(sandbox.armor(state,{tipo_protecao:'escudo',categoria_protecao:category,material_protecao:shieldMaterial}),p.shield[index],key+' '+category);
    });
    assert.equal(sandbox.weapon(state,'Adaga'),p.weapon[0],key+' arma simples');
    assert.equal(sandbox.weapon(state,'Espada longa'),p.weapon[1],key+' arma marcial');
    assert.equal(sandbox.weapon(state,'Espada bastarda'),p.weapon[2],key+' arma exótica');
  });
  const rogue={classe:{class_key:'rogue'},proficiencies:classes.rogue,feats:[]};
  assert.equal(sandbox.weapon(rogue,'Rapieira'),true);
  assert.equal(sandbox.weapon(rogue,'Espada curta'),true);
  const fighter={classe:{class_key:'fighter'},proficiencies:classes.fighter,feats:[],protection:[]};
  assert.equal(sandbox.weapon(fighter,'Arma inventada'),null);
  assert.equal(sandbox.attack(fighter,'Arma inventada').unknownWeapon,true);
  const druid={classe:{class_key:'druid'},proficiencies:classes.druid,feats:[]};
  assert.equal(sandbox.armor(druid,{tipo_protecao:'armadura',categoria_protecao:'leve',material_protecao:'metal'}),false);
  assert.equal(sandbox.armor(druid,{tipo_protecao:'escudo',categoria_protecao:'comum',material_protecao:'metal'}),false);
});

test('Proficiência racial: familiaridade de anões e gnomos não concede proficiência automática; elfos recebem suas armas raciais', () => {
  const raceSandbox = {};
  vm.createContext(raceSandbox);
  vm.runInContext(raceSource, raceSandbox);
  const rules = raceSandbox.DND35RaceRules;
  assert.equal(rules.weaponFamiliarity({ id: 'anao' }, 'Machado de guerra anão'), true);
  assert.equal(rules.weaponFamiliarity({ id: 'anao' }, 'Urgrosh anão'), true);
  assert.equal(rules.weaponProficient({ id: 'anao' }, 'Machado de guerra anão'), false);
  assert.equal(rules.weaponFamiliarity({ id: 'gnomo' }, 'Martelo-gancho gnomo'), true);
  assert.equal(rules.weaponProficient({ id: 'gnomo' }, 'Martelo-gancho gnomo'), false);
  assert.equal(rules.weaponProficient({ id: 'elfo' }, 'Arco longo composto'), true);
  assert.equal(rules.weaponProficient({ id: 'elfo' }, 'Rapieira'), true);

  const sandbox = {
    window: { DND35RaceRules: rules },
    dnd35Objeto: value => value || {},
    dnd35Norm: normalize,
    dnd35FeatParamNorm: normalize,
    dnd35ProficienciesForSheet: state => state.proficiencies,
    dnd35FindWeapon: () => null,
    dnd35ClassRuleKey: value => String(value || '')
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction(fichaSource, 'dnd35WeaponProficiencyType'),
    extractFunction(fichaSource, 'dnd35WeaponProficiencyStatus')
  ].join('\n'), sandbox);

  const dwarfWizard = { raca: { id: 'anao' }, classe: { class_key: 'wizard' }, proficiencies: { armas: ['Clava', 'Adaga', 'Besta leve', 'Besta pesada', 'Bordão'] } };
  const dwarfFighter = { raca: { id: 'anao' }, classe: { class_key: 'fighter' }, proficiencies: { armas: ['Todas as armas simples e marciais'] } };
  const gnomeWizard = { raca: { id: 'gnomo' }, classe: { class_key: 'wizard' }, proficiencies: { armas: ['Clava', 'Adaga', 'Besta leve', 'Besta pesada', 'Bordão'] } };
  const gnomeFighter = { raca: { id: 'gnomo' }, classe: { class_key: 'fighter' }, proficiencies: { armas: ['Todas as armas simples e marciais'] } };
  const elfWizard = { raca: { id: 'elfo' }, classe: { class_key: 'wizard' }, proficiencies: { armas: ['Clava', 'Adaga', 'Besta leve', 'Besta pesada', 'Bordão'] } };
  assert.equal(sandbox.dnd35WeaponProficiencyType({ nome: 'Machado de guerra anão', detalhes: {} }, dwarfWizard), 'martial');
  assert.equal(sandbox.dnd35WeaponProficiencyType({ nome: 'Martelo-gancho gnomo', detalhes: {} }, gnomeWizard), 'martial');
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(dwarfWizard, 'Machado de guerra anão'), false);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(dwarfFighter, 'Machado de guerra anão'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(gnomeWizard, 'Martelo-gancho gnomo'), false);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(gnomeFighter, 'Martelo-gancho gnomo'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(elfWizard, 'Arco longo composto'), true);
});

test('Proficiência: domínio da Guerra concede a arma predileta marcial da divindade ao Clérigo, mas não arma exótica', () => {
  const sandbox = {
    window: { DND35RaceRules: { weaponProficient: () => false } },
    dnd35FeatParamNorm: normalize,
    dnd35Norm: normalize,
    dnd35ProficienciesForSheet: state => ({ armas: state.proficiencies.armas || [] }),
    dnd35FindWeapon: () => null,
    dnd35WeaponProficiencyType: weapon => ({
      'Espada longa': 'martial',
      'Espada bastarda': 'exotic'
    }[weapon.nome] || ''),
    dnd35ClassRuleKey: () => 'cleric'
  };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction(fichaSource, 'dnd35WeaponProficiencyStatus'), sandbox);
  const base = {
    classe: { class_key: 'cleric' },
    raca: { id: 'humano' },
    proficiencies: { armas: ['Armas simples'] },
    domainChoices: [{ domain_id: 'war' }],
    identidade: { cleric_deity_id: 'heironeous' },
    deities: [{ deity_id: 'heironeous', favored_weapon: 'Espada longa' }]
  };
  assert.equal(sandbox.dnd35WeaponProficiencyStatus(base, 'Espada longa'), true);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus({ ...base, domainChoices: [{ domain_id: 'good' }] }, 'Espada longa'), false);
  assert.equal(sandbox.dnd35WeaponProficiencyStatus({
    ...base,
    deities: [{ deity_id: 'heironeous', favored_weapon: 'Espada bastarda' }]
  }, 'Espada bastarda'), false, 'o domínio não concede proficiência exótica');
  assert.equal(sandbox.dnd35WeaponProficiencyStatus({
    ...base,
    identidade: { cleric_source: 'cause', cleric_deity_id: '' },
    deities: []
  }, 'Espada longa'), false, 'sem divindade não se presume arma predileta');
});
