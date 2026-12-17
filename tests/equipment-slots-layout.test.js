import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ficha = readFileSync(new URL("../ficha.html", import.meta.url), "utf8");

test("15 equipment slots render inside the central equipment topic in a 3x5 grid", () => {
  const slotsStart = ficha.indexOf("var defs=[", ficha.indexOf("function dnd35EquipmentSlotsMarkup"));
  assert.notEqual(slotsStart, -1, "slot definitions should exist");
  const slotsEnd = ficha.indexOf("];", slotsStart);
  assert.notEqual(slotsEnd, -1, "slot definitions should close");
  const slotDefinitions = ficha.slice(slotsStart, slotsEnd);
  assert.equal((slotDefinitions.match(/\['[^']+'/g) || []).length, 15, "exactly 15 persistent slots should be defined");

  assert.match(ficha, /\['escudo','Mão secundária'\]/, "the secondary-hand slot must not be restricted to shields");
  assert.match(ficha, /key==='escudo'\?\(occupied\.arma_off\|\|occupied\.maos_off\)/, "off-hand weapons and hand-held items should render in the secondary-hand slot");
  assert.match(
    ficha,
    /\['equipment','Equipamento',dnd35EquipmentMarkup\(state\)\]/,
    "the actual central Equipment topic must render the slot and inventory markup"
  );
  assert.match(
    ficha,
    /\.dnd35-slot-grid\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\);grid-template-rows:repeat\(3,/,
    "the slot grid must use exactly five columns and three rows"
  );
  assert.match(ficha, /var inventory=delivered\.filter\(function\(item\)\{return !item\.equipado;\}\)/, "only unequipped items should appear in the inventory");
  assert.match(ficha, /\.dnd35-inventory-grid\{display:grid;/, "the inventory should be displayed as a grid below the slots");
  assert.match(ficha, /\.dnd35-equip-slot\{[^}]*aspect-ratio:1\/1/, "equipment slots must be square");
  assert.match(ficha, /\(item\?\x27<strong>\x27\+esc\(name\)\+\x27<\\/strong>\x27:\x27\x27\)/, "only equipped item names should appear inside a slot");
  assert.match(ficha, /\(item\?\x27\x27:\x27<small class="dnd35-slot-empty">Vazio<\\/small>\x27\)/, "empty status should appear below the square");
  assert.match(ficha, /\.dnd35-inventory-item\{[^}]*aspect-ratio:1\/1/, "inventory cells must be square");
  assert.doesNotMatch(ficha.slice(ficha.indexOf("function dnd35EquipmentMarkup"), ficha.indexOf("async function dnd35ToggleCampaignEquipment")), /dnd35ManualEquipmentMarkup|dnd35ManualEquipmentState|dnd35-delivered-list/, "the equipment topic must not append manual lists or the old list-style inventory");
  assert.match(ficha, /function dnd35EquipmentSlotPlaceholder\(slot\)/, "each empty slot should have a representative silhouette renderer");
  assert.match(ficha, /drawings\[slot\]/, "placeholder silhouettes should be selected by the actual slot type");
  assert.match(ficha, /dnd35EquipmentSlotPlaceholder\(key\)/, "empty equipment squares should render their own silhouette");
  assert.match(ficha, /dnd35-slot-placeholder\{display:block;width:48%/, "placeholder silhouettes should remain subtle and centered inside the square");
  assert.match(ficha, /is-filled \.dnd35-slot-placeholder-wrap\{display:none\}/, "equipped items should replace the empty-slot silhouette");
});
