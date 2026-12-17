import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ficha = readFileSync(new URL("../ficha.html", import.meta.url), "utf8");

test("15 equipment slots render with the generated bitmap art atlas", () => {
  const slotsStart = ficha.indexOf("var defs=[", ficha.indexOf("function dnd35EquipmentSlotsMarkup"));
  assert.notEqual(slotsStart, -1, "slot definitions should exist");
  const slotsEnd = ficha.indexOf("];", slotsStart);
  assert.notEqual(slotsEnd, -1, "slot definitions should close");
  const slotDefinitions = ficha.slice(slotsStart, slotsEnd);
  assert.equal((slotDefinitions.match(/\['[^']+'/g) || []).length, 15, "exactly 15 persistent slots should be defined");
  assert.match(ficha, /\['escudo','Mão secundária'\]/, "the secondary-hand slot must remain generic");
  assert.match(ficha, /key==='escudo'\?\(occupied\.arma_off\|\|occupied\.maos_off\)/, "off-hand weapons and held items should render in the secondary-hand slot");
  assert.match(ficha, /\['equipment','Equipamento',dnd35EquipmentMarkup\(state\)\]/, "the central Equipment topic must render the slot and inventory markup");
  assert.match(ficha, /\.dnd35-slot-grid\{display:grid;grid-template-columns:repeat\(5,minmax\(0,1fr\)\);grid-template-rows:repeat\(3,/, "the slot grid must use five columns and three rows");
  assert.match(ficha, /var inventory=delivered\.filter\(function\(item\)\{return !item\.equipado;\}\)/, "only unequipped items should appear in inventory");
  assert.match(ficha, /\.dnd35-inventory-grid\{display:grid;/, "inventory should be displayed as a grid below the slots");
  assert.match(ficha, /\.dnd35-equip-slot\{[^}]*aspect-ratio:1\/1/, "equipment slots must be square");
  assert.match(ficha, /function dnd35InventoryFootprint\(item\)/, "inventory items must expose a footprint calculator");
  assert.match(ficha, /return \{width:1,height:1\}/, "rings must occupy one grid cell");
  assert.match(ficha, /return \{width:2,height:1\}/, "eyewear and similar items can occupy two horizontal cells");
  assert.match(ficha, /return \{width:2,height:2\}/, "large equipment can occupy four grid cells");
  assert.match(ficha, /grid-template-columns:repeat\(10,minmax\(0,1fr\)\);grid-auto-rows:42px;grid-auto-flow:row dense/, "inventory must use an auto-packed 10-column grid");
  assert.match(ficha, /grid-column:span var\(--item-w,1\);grid-row:span var\(--item-h,1\)/, "each inventory item must reserve its calculated footprint");
  assert.match(ficha, /data-grid-width=/, "rendered inventory items must expose occupied grid dimensions");
  assert.match(ficha, /function dnd35EquipmentSlotPosition\(slot\)/, "each equipment slot must calculate its atlas cell");
  assert.match(ficha, /var atlas=\{arma:0,escudo:1,armadura:2/, "atlas must map the equipment types to their individual images");
  assert.match(ficha, /escudo:1/, "secondary hand must use the shield image");
  assert.match(ficha, /background-image:url\("\.\/assets\/equipment-slots\.webp"\)/, "the approved generated bitmap atlas must load from assets");
  assert.match(ficha, /background-size:500% 300%/, "each of the 15 images must be cropped from the atlas");
  assert.ok(ficha.includes("var tileStyle=item?'':' style=\"background-image:url(./assets/equipment-slots.webp);background-repeat:no-repeat;background-size:500% 300%;background-position:'"), "the illustration must be painted directly on the equipment slot");
  assert.ok(ficha.includes('class="dnd35-equip-slot"'+tileStyle'), "the image and slot must be the same visual element");
  assert.ok(!ficha.includes("dnd35-slot-placeholder-wrap"), "there must be no second inner square");
  assert.ok(ficha.includes(".dnd35-equip-slot-wrap.is-empty .dnd35-equip-slot{background-color:#1b1c1a;background-size:500% 300%;background-repeat:no-repeat"), "empty slot artwork must fill the slot itself");
  assert.ok(ficha.includes(".dnd35-equip-slot-wrap.is-filled .dnd35-equip-slot{background-image:none;filter:none;opacity:1"), "equipped item replaces the empty slot artwork");
});
