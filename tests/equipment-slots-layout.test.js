  assert.ok(ficha.includes(".dnd35-slot-art{display:block;width:72%"), "generated bitmap illustrations are centered inside each square");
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
  assert.ok(ficha.includes("esc(name)") && ficha.includes("dnd35-equip-slot"), "equipped item names should render in equipment squares");
  assert.ok(ficha.includes('dnd35-slot-empty') && ficha.includes('Vazio'), 'empty status should appear below the square');
  assert.match(ficha, /function dnd35InventoryFootprint\(item\)/, "inventory items must expose a footprint calculator");
  assert.match(ficha, /return \{width:1,height:1\}/, "single-cell items such as rings must occupy one grid cell");
  assert.match(ficha, /return \{width:2,height:1\}/, "eyewear and similar items can occupy two horizontal cells");
  assert.match(ficha, /return \{width:2,height:2\}/, "large equipment can occupy four grid cells");
  assert.match(ficha, /grid-template-columns:repeat\(10,minmax\(0,1fr\)\);grid-auto-rows:42px;grid-auto-flow:row dense/, "inventory must use an auto-packed 10-column spatial grid");
  assert.match(ficha, /grid-column:span var\(--item-w,1\);grid-row:span var\(--item-h,1\)/, "each inventory item must reserve its calculated cell footprint");
  assert.match(ficha, /data-grid-width="\x27\+size\.width\+\x27" data-grid-height="\x27\+size\.height/, "rendered inventory items must expose their occupied grid dimensions");
  assert.match(ficha, /dnd35EquipmentSlotPlaceholder\(sketchSlot\)/, "inventory items reuse the monochrome equipment sketch language until individual item art is created");
  assert.doesNotMatch(ficha.slice(ficha.indexOf("function dnd35EquipmentMarkup"), ficha.indexOf("async function dnd35ToggleCampaignEquipment")), /dnd35ManualEquipmentMarkup|dnd35ManualEquipmentState|dnd35-delivered-list/, "the equipment topic must not append manual lists or the old list-style inventory");
  assert.match(ficha, /function dnd35EquipmentSlotPlaceholder\(slot\)/, "each empty slot should have a representative silhouette renderer");
  assert.match(ficha, /var positions=\{arma:0,escudo:1,armadura:2,cabeca:3,olhos:4,pescoco:5,ombros:6,torso:7,bracos:8,maos:9,luvas:10,cintura:11,pes:12,anel_1:13,anel_2:14,inventario:0\}/, "original illustration sprite maps each slot to its own tile");
  assert.match(ficha, /data:image\\/jpeg;base64,/, "slots display generated bitmap artwork rather than hand-redrawn vector placeholders");
  assert.match(ficha, /background-size:240px 144px/, "the 5-by-3 artwork sprite retains its tile dimensions");
  assert.match(ficha, /dnd35-slot-art/, "empty slots render the generated artwork component");
  assert.match(ficha, /var inventoryHtml=\x27<div class="dnd35-inventory-grid">/, "the spatial inventory grid remains visible even when empty");
  assert.match(ficha, /dnd35EquipmentSlotPlaceholder\(key\)/, "empty equipment squares should render their own silhouette");
  assert.match(ficha, /is-filled \.dnd35-slot-placeholder-wrap\{display:none\}/, "equipped items should replace the empty-slot silhouette");
});
