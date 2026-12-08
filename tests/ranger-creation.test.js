import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../ranger-creation-v1.js", import.meta.url), "utf8");
const htmlSource = readFileSync(new URL("../criacao-patrulheiro.html", import.meta.url), "utf8");
const mobilePrepSource = readFileSync(new URL("../scripts/prepare-mobile.mjs", import.meta.url), "utf8");

function extractFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Missing function ${name}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = open; i < source.length; i += 1) {
    const char = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function ${name}`);
}

const functions = [
  "normalizeSkillName",
  "featParameterKey",
  "rangerWeaponProficient",
  "rangerExoticWeapon",
  "rangerSpellLevel",
  "featParameterTypeErrors",
  "featEligibility",
].map(extractFunction).join("\n");

function eligibility(feat, parameter = "", state = {}) {
  const sandbox = {
    result: () => ({
      abilities: {
        FOR: { final: 14 }, DES: { final: 14 }, CON: { final: 12 },
        INT: { final: 12 }, SAB: { final: 12 }, CAR: { final: 10 },
      },
    }),
    klass: { class_key: "ranger" },
    featSelections: [],
    featCatalog: [],
    skillRankForRequirement: () => 0,
    ...state,
  };
  vm.createContext(sandbox);
  vm.runInContext(`${functions}\nglobalThis.checkEligibility = featEligibility;`, sandbox);
  return sandbox.checkEligibility(feat, parameter);
}

test("Patrulheiro de 1º nível atende BBA +1, mas não BBA +4", () => {
  assert.equal(eligibility({ requisitos: { bab_min: 1, raw: "BBA +1" } }).eligible, true);
  const result = eligibility({ requisitos: { bab_min: 4, raw: "BBA +4" } });
  assert.equal(result.eligible, false);
  assert.match(result.reasons.join(" "), /Bônus Base de Ataque \+4/);
});

test("Patrulheiro de 1º nível não atende requisito de nível de conjurador 1", () => {
  const result = eligibility({ requisitos: { caster_level_min: 1, raw: "Nível de conjurador 1" } });
  assert.equal(result.eligible, false);
});

test("proficiência do Patrulheiro aceita armas simples/marciais e rejeita armas exóticas", () => {
  assert.equal(eligibility({ requisitos: { bab_min: 1, weapon_proficiency_required: true, parameter_type: "weapon" } }, "Espada longa").eligible, true);
  assert.equal(eligibility({ requisitos: { bab_min: 1, weapon_proficiency_required: true, parameter_type: "weapon" } }, "Gadanho").eligible, true);
  assert.equal(eligibility({ requisitos: { bab_min: 1, weapon_proficiency_required: true, parameter_type: "weapon" } }, "Katana").eligible, false);
  assert.equal(eligibility({ requisitos: { weapon_proficiency_required: true, parameter_type: "crossbow" } }, "Besta leve").eligible, true);
  assert.equal(eligibility({ requisitos: { weapon_proficiency_required: true, parameter_type: "crossbow" } }, "Besta de mão").eligible, false);
});

test("parâmetro exigido por talento anterior precisa coincidir", () => {
  const feat = { requisitos: {
    feat_ids: ["srd35_feat_spell_focus"],
    feat_parameters: { srd35_feat_spell_focus: "conjuration" },
    raw: "Spell Focus (conjuration)",
  } };
  const good = eligibility(feat, "", {
    featSelections: [{ id: "srd35_feat_spell_focus", parameter: "Conjuração" }],
    featCatalog: [{ id: "srd35_feat_spell_focus", nome_pt: "Foco em Magia" }],
  });
  const bad = eligibility(feat, "", {
    featSelections: [{ id: "srd35_feat_spell_focus", parameter: "Evocação" }],
    featCatalog: [{ id: "srd35_feat_spell_focus", nome_pt: "Foco em Magia" }],
  });
  assert.equal(good.eligible, true);
  assert.equal(bad.eligible, false);
});

test("requisito de Força condicionado à arma só se aplica às armas indicadas", () => {
  const feat = { requisitos: {
    bab_min: 1,
    conditional_ability_min: { FOR: { minimum: 13, parameters: ["bastard sword", "dwarven waraxe"] } },
    raw: "BBA +1; Força 13 apenas para espada bastarda ou machado de guerra anão",
  } };
  const lowStrength = eligibility(feat, "Espada bastarda", {
    result: () => ({ abilities: { FOR: { final: 12 } } }),
  });
  const ordinaryWeapon = eligibility(feat, "Kukri", {
    result: () => ({ abilities: { FOR: { final: 12 } } }),
  });
  assert.equal(lowStrength.eligible, false);
  assert.equal(ordinaryWeapon.eligible, true);
});

test("catálogo usa o círculo específico do Patrulheiro, não o menor círculo de outra classe", () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(`${functions}\nglobalThis.getRangerSpellLevel = rangerSpellLevel;`, sandbox);
  assert.equal(sandbox.getRangerSpellLevel({ nivel: "Clr 0, Drd 0, Pal 1, Rgr 1, Sor/Wiz 0", circulo: 0 }), 1);
  assert.equal(sandbox.getRangerSpellLevel({ nivel: "Brd 2, Clr 2, Drd 2, Pal 2, Rgr 3", circulo: 2 }), 3);
  assert.equal(sandbox.getRangerSpellLevel({ nivel: null, circulo: 1 }), null);
});

test("salvamento mantém o detalhamento dos bônus de perícia", () => {
  assert.match(source, /bonus_tamanho:p\.sizeBonus/);
  assert.match(source, /bonus_sinergia:p\.synergy/);
  assert.match(source, /bonus_equipamento:p\.equipment/);
});

test("pacote Android inclui a página e o script de criação do Patrulheiro", () => {
  assert.match(mobilePrepSource, /'criacao-patrulheiro\.html'/);
  assert.match(mobilePrepSource, /'ranger-creation-v1\.js'/);
});

test("todos os seletores estáticos do Patrulheiro existem no HTML", () => {
  const ids = new Set([...htmlSource.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const references = new Set([...source.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map(match => match[1]));
  const missing = [...references].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
});

test("talento de proficiência exótica aceita apenas armas exóticas do SRD", () => {
  const feat = { requisitos: { bab_min: 1, parameter_type: "weapon_exotic", raw: "BBA +1; arma exótica" } };
  assert.equal(eligibility(feat, "Espada bastarda").eligible, true);
  assert.equal(eligibility(feat, "Martelo-gancho gnomo").eligible, true);
  assert.equal(eligibility(feat, "Kukri").eligible, false);
});
