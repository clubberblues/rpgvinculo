'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'ficha.html'), 'utf8');
function extractFunction(name) {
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
    if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Unclosed ' + name);
}
const sandbox = {
  dnd35SpellClassKey(value) {
    return ['wizard','mago'].includes(String(value || '').toLowerCase()) ? 'wizard' : String(value || '').toLowerCase();
  },
  dnd35SpellSchoolNamePt(value) {
    return ({evocation:'Evocação',abjuration:'Abjuração',conjuration:'Conjuração',illusion:'Ilusão'})[value] || value;
  },
  esc(value) { return String(value); }
};
vm.createContext(sandbox);
vm.runInContext([
  extractFunction('dnd35SkillSynergyInfo'),
  extractFunction('dnd35WizardSpellcraftNote'),
  'globalThis.synergy = dnd35SkillSynergyInfo;',
  'globalThis.specializationNote = dnd35WizardSpellcraftNote;'
].join('\n'), sandbox);

test('Conhecimento (Arcano) com 5 ranks concede +2 em Identificar Magia', () => {
  const result = sandbox.synergy({ conhecimento_arcano: 5 }, 'srd35_skill_spellcraft');
  assert.equal(result.total, 2);
  assert.deepEqual(Array.from(result.universal), ['Conhecimento (Arcano) +2']);
  assert.equal(result.conditional.length, 0);
});

test('sinergias universais de Diplomacia acumulam corretamente', () => {
  const result = sandbox.synergy({ blefe: 5, sentir_motivacao: 5, conhecimento_nobreza: 5 }, 'diplomacia');
  assert.equal(result.total, 6);
  assert.equal(result.universal.length, 3);
});

test('Acrobacia com 5 ranks concede +2 em Equilíbrio e Saltar', () => {
  assert.equal(sandbox.synergy({ acrobacia: 5 }, 'srd35_skill_balance').total, 2);
  assert.equal(sandbox.synergy({ acrobacia: 5 }, 'saltar').total, 2);
});

test('Saltar com 5 ranks concede +2 em Acrobacia', () => {
  assert.equal(sandbox.synergy({ saltar: 5 }, 'acrobacia').total, 2);
});

test('sinergias condicionais não são somadas ao total sem contexto', () => {
  const result = sandbox.synergy({ procurar: 5, conhecimento_natureza: 5 }, 'sobrevivencia');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 2);
  assert.match(result.conditional.join(' '), /rastros/);
  assert.match(result.conditional.join(' '), /ambientes naturais/);
});

test('Identificar Magia e Decifrar Escrita mostram bônus condicional em pergaminhos', () => {
  const result = sandbox.synergy({ decifrar_escrita: 5, srd35_skill_spellcraft: 5 }, 'usar_instrumento_magico');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 2);
  assert.match(result.conditional.join(' '), /pergaminhos/);
});

test('Ofício especializado mostra sinergia condicional em Avaliação de itens relacionados', () => {
  const result = sandbox.synergy({ srd35_skill_oficio_ferreiro: 5 }, 'avaliacao');
  assert.equal(result.total, 0);
  assert.equal(result.conditional.length, 1);
  assert.match(result.conditional[0], /itens relacionados/);
});

test('Mago especialista vê +2 na escola escolhida e -5 nas escolas proibidas em Identificar Magia', () => {
  const result = sandbox.specializationNote({
    classe: { class_key: 'wizard' },
    identidade: { wizard_specialization: 'evocation', wizard_prohibited_schools: ['abjuration','conjuration'] }
  }, 'srd35_skill_spellcraft');
  assert.match(result, /\+2/);
  assert.match(result, /−5/);
  assert.match(result, /Evocação/);
  assert.match(result, /Abjuração/);
});

test('Mago universalista não recebe bônus condicional de especialista', () => {
  assert.equal(sandbox.specializationNote({
    classe: { class_key: 'wizard' },
    identidade: { wizard_specialization: 'universalista', wizard_prohibited_schools: [] }
  }, 'srd35_skill_spellcraft'), '');
});

test('a ficha soma sinergias universais e mostra as condicionais separadamente', () => {
  assert.match(source, /computed=rank\+abilityMod\+classBonus\+racialBonus\+sizeBonus\+familiarSkillBonus\+specializationBonus\+featSkillBonus\+synergyInfo\.total/);
  assert.match(source, /Sinergias aplicadas:/);
  assert.match(source, /Sinergia condicional:/);
});

test('bônus de Foco em Arma e Especialização em Arma são exibidos para a arma escolhida', () => {
  const sandbox = {
    dnd35SavedFeatRecords: () => [
      {id:'srd35_feat_weapon_focus',parametro:'Espada longa'},
      {id:'srd35_feat_weapon_specialization',parametro:'Espada longa'}
    ],
    dnd35Objeto: value => value || {},
  };
  const state = {
    sheet:{talentos:[{id:'srd35_feat_weapon_focus',parametro:'Espada longa'},{id:'srd35_feat_weapon_specialization',parametro:'Espada longa'}]},
    feats:[
      {id:'srd35_feat_weapon_focus',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'weapon_attack:{parameter}',value:1,bonus_type:'untyped'}]}}},
      {id:'srd35_feat_weapon_specialization',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat_template:'weapon_damage:{parameter}',value:2,bonus_type:'untyped'}]}}}
    ]
  };
  sandbox.dnd35SavedFeatRecords = () => state.sheet.talentos;
  vm.createContext(sandbox);
  const code = [extractFunction('dnd35SkillEffectTargetKey'),extractFunction('dnd35WeaponFeatBonuses')].join('\n');
  vm.runInContext(code+'\nglobalThis.bonuses=dnd35WeaponFeatBonuses;',sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.bonuses(state,'Espada longa'))),{attack:1,damage:2,notes:[]});
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.bonuses(state,'Adaga'))),{attack:0,damage:0,notes:[]});
  state.sheet.talentos.push({id:'srd35_feat_precise_shot'});
  state.feats.push({id:'srd35_feat_precise_shot',mechanics:{engine_status:'needs_review',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'ranged_attack_melee_engagement_penalty',value:4,bonus_type:'untyped',conditions:[{type:'target_engaged_in_melee'}]}]}}});
  assert.match(sandbox.bonuses(state,'').notes.join(' '),/Tiro Preciso/);
});

test('bônus passivos de resistência, iniciativa, PV e penetração mágica são somados', () => {
  const state = {sheet:{talentos:[{id:'iniciativa_aprimorada'},{id:'srd35_feat_great_fortitude'},{id:'srd35_feat_lightning_reflexes'},{id:'srd35_feat_iron_will'},{id:'tenacidade'},{id:'srd35_feat_spell_penetration'},{id:'srd35_feat_greater_spell_penetration'}]},identidade:{},feats:[
    {id:'iniciativa_aprimorada',mechanics:{engine_status:'implemented',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'initiative',value:4,bonus_type:'untyped'}]}}},
    {id:'srd35_feat_great_fortitude',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'fortitude',value:2,bonus_type:'untyped'}]}}},
    {id:'srd35_feat_lightning_reflexes',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'reflex',value:2,bonus_type:'untyped'}]}}},
    {id:'srd35_feat_iron_will',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'will',value:2,bonus_type:'untyped'}]}}},
    {id:'tenacidade',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'hit_points',value:3,bonus_type:'untyped'}]}}},
    {id:'srd35_feat_spell_penetration',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'spell_penetration',value:2,bonus_type:'untyped'}]}}},
    {id:'srd35_feat_greater_spell_penetration',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'spell_penetration',value:2,bonus_type:'untyped'}]}}}]
  };
  const sandbox={dnd35SavedFeatRecords:state=>state.sheet.talentos,dnd35Objeto:value=>value||{}};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35PassiveFeatStatBonus')+'\nglobalThis.bonus=dnd35PassiveFeatStatBonus;',sandbox);
  for(const [stat,value] of [['initiative',4],['fortitude',2],['reflex',2],['will',2],['hit_points',3],['spell_penetration',4]])assert.equal(sandbox.bonus(state,stat),value);
});

test('talentos condicionais de manobra e ataques adicionais aparecem sem executar ações', () => {
  const state={sheet:{talentos:[{id:'srd35_feat_two_weapon_fighting'},{id:'srd35_feat_improved_two_weapon_fighting'},{id:'srd35_feat_rapid_shot'},{id:'srd35_feat_improved_grapple'},{id:'esquiva'},{id:'srd35_feat_mobility'},{id:'srd35_feat_improved_trip'},{id:'ataque_poderoso'},{id:'srd35_feat_stunning_fist'}]}};
  const sandbox={dnd35SavedFeatRecords:state=>state.sheet.talentos};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35FeatConditionalCombatNotes')+'\nglobalThis.notes=dnd35FeatConditionalCombatNotes;',sandbox);
  const notes=sandbox.notes(state).join(' ');
  assert.match(notes,/penalidade da mão principal/);
  assert.match(notes,/ataque adicional com a mão secundária/);
  assert.match(notes,/Tiro Rápido/);
  assert.match(notes,/Agarrar Aprimorado/);
  assert.match(notes,/Esquiva/);
  assert.match(notes,/Mobilidade/);
  assert.match(notes,/Derrubar Aprimorado/);
  assert.match(notes,/Ataque Poderoso/);
  assert.match(notes,/Punho Atordoante/);
});

test('IDs de perícias SRD em inglês são associados ao nome PT-BR da perícia', () => {
  const state={sheet:{talentos:[{id:'srd35_feat_acrobatic'}]},identidade:{},feats:[
    {id:'srd35_feat_acrobatic',nome_pt:'Acrobático',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'skill:srd35_skill_jump',value:2,bonus_type:'untyped'}]}}}
  ]};
  const sandbox={dnd35SavedFeatRecords:state=>state.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:value=>String(value||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()};
  vm.createContext(sandbox);
  vm.runInContext([extractFunction('dnd35SkillEffectTargetKey'),extractFunction('dnd35PassiveFeatSkillBonus')].join('\n')+'\nglobalThis.bonus=dnd35PassiveFeatSkillBonus;',sandbox);
  assert.equal(sandbox.bonus(state,{id:'jump',nome:'Saltar'}),2);
});

test('Tenacidade entra no preview inicial, mas não duplica PV já persistidos pelo gatilho SQL', () => {
  assert.match(source,/hpCalc=Math\.max\(1,dadoVida\+conMod\+familiarHpBonus\+featHpBonus\)/);
  assert.match(source,/hpMax=Math\.max\(1,storedHpMax\+\(familiarIsToad/);
  assert.match(source,/var hpAtual=state\.sheet\.pv_atual==null\?hpMax:Number\(state\.sheet\.pv_atual\)/);
  assert.doesNotMatch(source,/storedHpMax\+\(state\.criacao\?0:featHpBonus\)/);
});


test('a ficha de consulta converte o registro detalhado de perícias do criador de Mago', () => {
  const sandbox = { dnd35Objeto: value => value && typeof value === 'object' ? value : {} };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35NormalizePersistedSkillData') + '\nglobalThis.normalize = dnd35NormalizePersistedSkillData;', sandbox);
  const saved = {
    pericias: {
      versao: 1,
      pontos_gastos: 12,
      pontos_disponiveis: 12,
      lista: [
        {id:'acrobacia',nome:'Acrobacia',graduacoes:2,total:3},
        {id:'srd35_skill_open_lock',nome:'Abrir Fechaduras',graduacoes:2,total:3},
        {id:'special:oficio:ferreiro',nome:'Ofício (Ferreiro)',graduacoes:2,total:6},
        {id:'special:profissao:herbalista',nome:'Profissão (Herbalista)',graduacoes:1,total:2}
      ]
    },
    identidade: {wizard_specialization:'universalista'}
  };
  const result = sandbox.normalize(saved);
  assert.equal(result.pericias.acrobacia, 2);
  assert.equal(result.pericias.srd35_skill_open_lock, 2);
  assert.equal(result.pericias.srd35_skill_oficio_ferreiro, 2);
  assert.equal(result.pericias.srd35_skill_profissao_herbalista, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(result.identidade.skill_specializations)), [
    {type:'oficio',key:'srd35_skill_oficio_ferreiro',name:'Ferreiro'},
    {type:'profissao',key:'srd35_skill_profissao_herbalista',name:'Herbalista'}
  ]);
  assert.equal(saved.pericias.lista.length, 4);
});

test('a normalização mantém fichas que já usam o mapa antigo de graduações', () => {
  const sandbox = { dnd35Objeto: value => value && typeof value === 'object' ? value : {} };
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35NormalizePersistedSkillData') + '\nglobalThis.normalize = dnd35NormalizePersistedSkillData;', sandbox);
  const saved = {pericias:{acrobacia:2,concentracao:4},identidade:{}};
  assert.equal(sandbox.normalize(saved), saved);
});


test('Afinidade com Animais e Aptidão Mágica aplicam seus bônus nas perícias corretas', () => {
  const state = {
    sheet:{talentos:[{id:'srd35_feat_animal_affinity'},{id:'srd35_feat_magical_aptitude'}]},
    identidade:{},
    feats:[
      {id:'srd35_feat_animal_affinity',nome_pt:'Afinidade com Animais',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
        {kind:'modifier',stat:'skill:adestrar_animais',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:cavalgar',value:2,bonus_type:'untyped'}
      ]}}},
      {id:'srd35_feat_magical_aptitude',nome_pt:'Aptidão Mágica',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
        {kind:'modifier',stat:'skill:srd35_skill_spellcraft',value:2,bonus_type:'untyped'},
        {kind:'modifier',stat:'skill:usar_instrumento_magico',value:2,bonus_type:'untyped'}
      ]}}}
    ]
  };
  const sandbox = {
    dnd35SavedFeatRecords: value => value.sheet.talentos,
    dnd35Objeto: value => value || {},
    dnd35Norm: value => String(value || '').toLowerCase()
  };
  vm.createContext(sandbox);
  vm.runInContext([
    extractFunction('dnd35SkillEffectTargetKey'),
    extractFunction('dnd35PassiveFeatSkillBonus'),
    'globalThis.bonus = dnd35PassiveFeatSkillBonus;'
  ].join('\n'), sandbox);
  assert.equal(sandbox.bonus(state,{id:'adestrar_animais',nome:'Adestrar Animais'}),2);
  assert.equal(sandbox.bonus(state,{id:'cavalgar',nome:'Cavalgar'}),2);
  assert.equal(sandbox.bonus(state,{id:'srd35_skill_spellcraft',nome:'Identificar Magia'}),2);
  assert.equal(sandbox.bonus(state,{id:'usar_instrumento_magico',nome:'Usar Instrumento Mágico'}),2);
});

test('Agarrar Aprimorado aplica +4 por meio do resolvedor genérico de efeitos passivos', () => {
  const state={sheet:{talentos:[{id:'srd35_feat_improved_grapple'}]},identidade:{},feats:[
    {id:'srd35_feat_improved_grapple',nome_pt:'Agarrar Aprimorado',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[{kind:'modifier',stat:'grapple',value:4,bonus_type:'untyped'}]}}}
  ]};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{}};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35PassiveFeatStatBonus')+'\nglobalThis.bonus=dnd35PassiveFeatStatBonus;',sandbox);
  assert.equal(sandbox.bonus(state,'grapple'),4);
  assert.equal(sandbox.bonus({sheet:{talentos:[]},feats:[]},'grapple'),0);
});

test('notas do primeiro lote explicam todas as condições especiais de combate e magia', () => {
  const state={sheet:{talentos:[
    {id:'srd35_feat_weapon_finesse'},
    {id:'srd35_feat_snatch_arrows'},
    {id:'srd35_feat_quicken_spell'},
    {id:'srd35_feat_widen_spell'},
    {id:'srd35_feat_augment_summoning'},
    {id:'srd35_feat_mounted_archery'}
  ]}};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35FeatConditionalCombatNotes')+'\nglobalThis.notes=dnd35FeatConditionalCombatNotes;',sandbox);
  const notes=sandbox.notes(state).join(' ');
  assert.match(notes,/Armas naturais sempre contam como leves/);
  assert.match(notes,/penalidade de armadura do escudo/);
  assert.match(notes,/pelo menos uma mão livre/);
  assert.match(notes,/magias lançadas espontaneamente/);
  assert.match(notes,/quatro círculos acima/);
  assert.match(notes,/dobra.*medidas|dobra todas as medidas/i);
  assert.match(notes,/Força e Constituição/);
  assert.match(notes,/−2 em vez de −4/);
});

test('talentos do lote 2 descrevem corretamente movimento, ataque total e manobras', () => {
  const state={sheet:{talentos:[
    {id:'srd35_feat_improved_unarmed_strike'},{id:'srd35_feat_whirlwind_attack'},
    {id:'ataque_poderoso'},{id:'srd35_feat_spring_attack'},{id:'srd35_feat_ride_by_attack'},
    {id:'srd35_feat_improved_overrun'},{id:'srd35_feat_trample'},{id:'srd35_feat_enlarge_spell'}
  ]}};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35FeatConditionalCombatNotes')+'\nglobalThis.notes=dnd35FeatConditionalCombatNotes;',sandbox);
  const notes=sandbox.notes(state).join(' ');
  assert.match(notes,/oponentes armados que estiver atacando desarmado/);
  assert.match(notes,/dano letal ou não letal/);
  assert.match(notes,/ação de ataque total.*cada oponente/);
  assert.match(notes,/ataques adicionais ou bônus/);
  assert.match(notes,/até o início do seu próximo turno/);
  assert.match(notes,/arma leve não recebe o bônus de dano/i);
  assert.match(notes,/1,5 m antes e depois/);
  assert.match(notes,/armadura pesada/);
  assert.match(notes,/oponente atacado/);
  assert.match(notes,/ataque de oportunidade inicial da manobra/);
  assert.match(notes,/ataque de casco/);
  assert.match(notes,/Aumentar Magia/);
});

test('Atlético e Autossuficiente aplicam bônus passivos em Escalar, Natação, Cura e Sobrevivência', () => {
  const state={sheet:{talentos:[{id:'srd35_feat_athletic'},{id:'srd35_feat_self_sufficient'}]},identidade:{},feats:[
    {id:'srd35_feat_athletic',nome_pt:'Atlético',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:escalar',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:natacao',value:2,bonus_type:'untyped'}
    ]}}},
    {id:'srd35_feat_self_sufficient',nome_pt:'Autossuficiente',mechanics:{engine_status:'ready',activation:{mode:'passive'},resolution:{effects:[
      {kind:'modifier',stat:'skill:cura',value:2,bonus_type:'untyped'},
      {kind:'modifier',stat:'skill:sobrevivencia',value:2,bonus_type:'untyped'}
    ]}}}
  ]};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos,dnd35Objeto:value=>value||{},dnd35Norm:value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
  vm.createContext(sandbox);
  vm.runInContext([extractFunction('dnd35SkillEffectTargetKey'),extractFunction('dnd35PassiveFeatSkillBonus'),'globalThis.bonus=dnd35PassiveFeatSkillBonus;'].join('\n'),sandbox);
  assert.equal(sandbox.bonus(state,{id:'escalar',nome:'Escalar'}),2);
  assert.equal(sandbox.bonus(state,{id:'natacao',nome:'Natação'}),2);
  assert.equal(sandbox.bonus(state,{id:'cura',nome:'Cura'}),2);
  assert.equal(sandbox.bonus(state,{id:'sobrevivencia',nome:'Sobrevivência'}),2);
});

test('Atropelar Montado usa a Força e o tamanho da montaria para a manobra', () => {
  const state={sheet:{talentos:[{id:'srd35_feat_trample'}]}};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35FeatConditionalCombatNotes')+'\nglobalThis.notes=dnd35FeatConditionalCombatNotes;',sandbox);
  assert.match(sandbox.notes(state).join(' '),/montaria faz o teste de Força.*próprio modificador de tamanho/);
});


test('lote 3 dos talentos descreve integralmente escudo, montaria, visão e duas armas', () => {
  const state={sheet:{talentos:[
    {id:'srd35_feat_improved_shield_bash'},
    {id:'srd35_feat_mounted_combat'},
    {id:'srd35_feat_blind_fight'},
    {id:'srd35_feat_two_weapon_fighting'},
    {id:'srd35_feat_improved_two_weapon_fighting'}
  ]}};
  const sandbox={dnd35SavedFeatRecords:value=>value.sheet.talentos};
  vm.createContext(sandbox);
  vm.runInContext(extractFunction('dnd35FeatConditionalCombatNotes')+'\\nglobalThis.notes=dnd35FeatConditionalCombatNotes;',sandbox);
  const notes=sandbox.notes(state).join(' ');
  assert.match(notes,/Bater com Escudo Aprimorado.*não concede bônus de CA adicional/);
  assert.match(notes,/Combate Montado.*uma vez por rodada.*teste de Cavalgar/);
  assert.match(notes,/Combater às Cegas.*repita uma vez.*Piscar/);
  assert.match(notes,/Combater com Duas Armas.*−6\/−10.*−4\/−8.*−2\/−2/);
  assert.match(notes,/Combater com Duas Armas Aprimorado.*segundo ataque.*mão secundária a −5/);
});
