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
  assert.match(ficha, /var imageUrl=item\.imagem_url/, "inventory items must read their image from the equipment catalog record");
  assert.match(ficha, /dnd35-inventory-item-image/, "the catalog image must render in the inventory cell");
  assert.match(ficha, /dnd35-equipped-item-image/, "the same catalog image must render in the occupied equipment slot");
  assert.match(ficha, /from\('srd_equipment'\)\.select\('\*'\)/, "the ficha must load the catalog image fields with the equipment data");
  assert.match(ficha, /function dnd35EquipmentSlotPosition\(slot\)/, "each equipment slot must calculate its atlas cell");
  assert.match(ficha, /var atlas=\{arma:0,escudo:1,armadura:2/, "atlas must map the equipment types to their individual images");
  assert.match(ficha, /escudo:1/, "secondary hand must use the shield image");
  assert.match(ficha, /background-image:url\(\.\/assets\/equipment-slots\.webp\)/, "the approved generated bitmap atlas must load from assets");
  assert.match(ficha, /background-size:500% 300%/, "each of the 15 images must be cropped from the atlas");
  assert.ok(ficha.includes("var tileStyle=item?'':' style=\"background-image:url(./assets/equipment-slots.webp);background-repeat:no-repeat;background-size:500% 300%;background-position:'"), "the illustration must be painted directly on the equipment slot");
  assert.ok(ficha.includes("dnd35-equip-slot") && ficha.includes("'+tileStyle+'"), "the image style must be applied to the slot element itself");
  assert.ok(!ficha.includes("dnd35-slot-placeholder-wrap"), "there must be no second inner square");
  assert.ok(ficha.includes(".dnd35-equip-slot{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-width:0;min-height:0;aspect-ratio:1/1;padding:0!important;border:0!important;border-radius:0!important;background-color:transparent!important;box-shadow:none!important;outline:0!important;overflow:hidden;text-align:center}"), "the illustration itself must be the slot, with no frame, backing square, padding or shadow");
  assert.ok(ficha.includes(".dnd35-equip-slot-wrap.is-empty .dnd35-equip-slot{background-color:transparent!important;background-size:500% 300%;background-repeat:no-repeat;filter:grayscale(1);opacity:1}"), "empty artwork must fill the slot without a frame or backing square");
  assert.ok(ficha.includes(".dnd35-slot-empty{display:none}"), "no extra empty-state text should sit beneath the slot artwork");
  assert.ok(ficha.includes(".dnd35-equip-slot-wrap.is-filled .dnd35-equip-slot{background-image:none!important;background-color:transparent!important;filter:none;opacity:1}"), "equipped item replaces the empty slot artwork in the same unframed space");
});


test("Adaga possui asset WebP versionado e campos de catálogo para a ficha", () => {
  const asset = readFileSync(new URL("../assets/equipamentos/adaga.webp", import.meta.url));
  assert.equal(asset.toString("ascii", 0, 4), "RIFF", "the dagger asset must be a valid RIFF container");
  assert.equal(asset.toString("ascii", 8, 12), "WEBP", "the dagger asset must be WebP");
  assert.match(ficha, /imagem_url/, "the equipment catalog image URL must be available to the ficha");
  assert.match(ficha, /imagem_alt/, "the equipment catalog alternative text must be available to the ficha");
  assert.match(ficha, /var imageUrl=item\.imagem_url/, "inventory must use the image associated with the item record");
  assert.match(ficha, /var imageUrl=item&&\(item\.imagem_url/, "equipped slots must use the same item image");
});
