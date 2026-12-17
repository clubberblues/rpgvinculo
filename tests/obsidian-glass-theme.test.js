import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ficha = readFileSync(new URL("../ficha.html", import.meta.url), "utf8");
const theme = readFileSync(new URL("../vinculo-theme-obsidian-glass.css", import.meta.url), "utf8");
const mobilePrepare = readFileSync(new URL("../scripts/prepare-mobile.mjs", import.meta.url), "utf8");

test("Obsidian Glass is an optional presentation layer with persistent rollback", () => {
  const themeLink = ficha.indexOf('href="vinculo-theme-obsidian-glass.css?v=3"');
  assert.notEqual(themeLink, -1, "the independent theme stylesheet must load");
  const headEnd = ficha.indexOf("</head>");
  const lastHeadStyle = ficha.lastIndexOf("</style>", headEnd);
  assert.ok(themeLink > lastHeadStyle && themeLink < headEnd, "the new theme must load after the styles in the document head");
  assert.match(ficha, /localStorage\.getItem\('vinculo\.ficha\.theme'\)/, "the saved theme must be restored on page load");
  assert.match(ficha, /localStorage\.setItem\(key,next\)/, "the selection must persist between visits");
  assert.match(ficha, /data-vinculo-theme/, "the root document must expose the selected theme");
  assert.match(ficha, /id="vx-theme-toggle"/, "the ficha must expose a theme switch");
  assert.ok(mobilePrepare.includes("'vinculo-theme-obsidian-glass.css'"), "Android must package the theme stylesheet with ficha.html");
  assert.match(ficha, /'Obsidian Glass':'Original'/, "the switch must identify the active theme");
});

test("Obsidian Glass is scoped and keeps the character sheet structure untouched", () => {
  assert.match(theme, /html\[data-vinculo-theme="obsidian-glass"\]/, "visual overrides must be opt-in by theme attribute");
  assert.match(theme, /backdrop-filter:\s*blur\(/, "glass surfaces must use controlled background blur");
  assert.match(theme, /\.vx-topic-equipment/, "equipment must use the shared surface treatment");
  assert.match(theme, /\.vx-topic-magic/, "magic must use the shared surface treatment");
  assert.match(theme, /\.vx-reference-vitals/, "the vital information surface must use the same palette");
  assert.doesNotMatch(theme, /grid-template|grid-area|flex-direction|(?<!max-)width:\s*min\(|height:\s*clamp\(/, "the optional theme must not redefine information grids or their proportions");
  assert.match(ficha, /<section class="vx-reference-vitals">/, "the original information order and section remain in the ficha template");
  assert.match(ficha, /<section class="vx-topic vx-topic-equipment">/, "the equipment section remains in the same topic structure");
  assert.match(ficha, /<section class="vx-topic vx-topic-magic">/, "the magic section remains in the same topic structure");
});


test("Obsidian Glass revision 2 uses transparent square window panes and wraps overflowing text", () => {
  const revision = theme.slice(theme.indexOf("OBSIDIAN GLASS · revisão 2"));
  assert.ok(revision.length > 1000, "the revised visual layer must be present");
  assert.match(revision, /background-color:\s*rgba\(218, 228, 238, \.035\)/, "panels must use a very transparent neutral tint");
  assert.match(revision, /backdrop-filter:\s*blur\(24px\)/, "panels must blur the real background behind them");
  assert.match(revision, /border-radius:\s*0\s*!important/, "panels must use square corners");
  assert.doesNotMatch(revision, /linear-gradient\(/, "the revised glass panels and controls must not use gradients");
  assert.match(revision, /overflow-wrap:\s*anywhere/, "long text must wrap within the available box width");
  assert.match(revision, /min-width:\s*0\s*!important/, "nested grid and flex contents must be allowed to shrink");
  assert.match(revision, /\.inv-theme/, "inventory overlay must use the same glass language");
  assert.match(revision, /\.mochila-lista/, "inventory overlay text must be constrained to its container");
});
