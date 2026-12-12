// The palette's pure texts (web/palette-text.js): group titles in each language with the French label as
// the id, names with their fallback, prices, hints of the extra tools, tooltips, and the group ids that
// storage keeps (unchanged by the language).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  TOOL_GROUPS, OTHER_GROUP, PALETTE_TEXT_KEYS, TOOL_KEYS, TOOL_LABELS, groupTitle, toolName, formatCost,
  hintText, costTextOf, buttonTitle, blockedTitle, costLabel,
} from "../palette-text.js";
import { FR } from "../i18n-fr.js";
import { EN } from "../i18n-en.js";

describe("group titles", () => {
  test("the French label is the id: every group keeps its label in the data, only the title changes", () => {
    assert.deepEqual(TOOL_GROUPS.map((g) => g.label), ["Réseaux", "Zones", "Zonage", "Services", "Bâtiments", "Énergie et transport", "Terrain", "Information"]);
    assert.equal(OTHER_GROUP.label, "Autres");
    assert.equal(groupTitle("Réseaux", "en"), "Networks");
    assert.equal(groupTitle("Réseaux", "fr"), "Réseaux");
    assert.equal(groupTitle("Autres", "en"), "Other");
    assert.equal(groupTitle("Inconnu", "en"), "Inconnu", "a group the dictionaries lack keeps its label");
  });
});

describe("tool names", () => {
  test("each engine tool has a French and an English name", () => {
    for (const key of Object.keys(TOOL_LABELS)) {
      assert.ok(Object.hasOwn(EN, `tool.${key}`), `English name of ${key}`);
    }
    assert.equal(toolName({ key: "road", label: "Route" }, "en"), "Road");
    assert.equal(toolName({ key: "road", label: "Route" }, "fr"), "Route");
  });

  test("a tool the dictionaries lack keeps the name of its catalog entry, in any language", () => {
    assert.equal(toolName({ key: "hydro_dam", label: "Barrage" }, "en"), "Barrage");
    assert.equal(toolName({ key: "hydro_dam", label: "hydro_dam" }, "en"), "hydro_dam");
  });

  test("every palette key is in both dictionaries", () => {
    for (const key of PALETTE_TEXT_KEYS) {
      assert.ok(Object.hasOwn(FR, key), `French: ${key}`);
      assert.ok(Object.hasOwn(EN, key), `English: ${key}`);
    }
    assert.equal(new Set(TOOL_KEYS).size, TOOL_KEYS.length, "no tool key twice");
  });
});

describe("prices and hints", () => {
  test("a cost of 0 is free, in English too; the number keeps its format", () => {
    assert.equal(formatCost(0, "en"), "free");
    assert.equal(formatCost(5, "en"), "5 $");
    assert.equal(formatCost(0, "fr"), "gratuit");
  });

  test("the extra tools' hints: known phrases are translated, the upkeep keeps its number", () => {
    assert.equal(hintText("par tuile", "en"), "per tile");
    assert.equal(hintText("selon pente", "en"), "by slope");
    assert.equal(hintText("au survol", "fr"), "au survol");
    assert.equal(hintText("+ 12 $/mois", "en"), "+ 12 $/month");
    assert.equal(hintText("+ 12 $/mois", "fr"), "+ 12 $/mois");
    assert.equal(hintText("glisser pour poser une ligne", "en"), "glisser pour poser une ligne", "other text as it is");
  });

  test("the cost line of an entry: its own text, else its price", () => {
    assert.equal(costTextOf({ costText: "par station", cost: 0 }, "en"), "per station");
    assert.equal(costTextOf({ cost: 0 }, "en"), "free");
    assert.equal(costTextOf({ cost: 250 }, "en"), "250 $");
  });
});

describe("tooltips", () => {
  const road = { key: "road", label: "Route", cost: 10, size: 1, shortcut: "r" };

  test("the French tooltip is the one the palette has always shown", () => {
    assert.equal(buttonTitle({ ...road, costText: undefined }, "fr"), "Route : 10 $, taille 1×1 (raccourci R)");
    assert.equal(buttonTitle({ key: "airport", label: "Aéroport", cost: 0, size: 4, shortcut: null }, "fr"), "Aéroport : gratuit, taille 4×4");
  });

  test("the English tooltip says size and shortcut in English", () => {
    assert.equal(buttonTitle({ ...road }, "en"), "Road : 10 $, size 1×1 (shortcut R)");
  });

  test("a blocked extra tool shows its reason, else its hint, else its cost", () => {
    const relever = { key: "relever", label: "Relever", cost: 0, size: 1, shortcut: "u", idleHint: "coût affiché au survol" };
    assert.equal(blockedTitle(relever, "Fonds insuffisants", "en"), "Raise : Fonds insuffisants (shortcut U)");
    assert.equal(blockedTitle(relever, "", "en"), "Raise : cost shown on hover (shortcut U)");
    assert.equal(blockedTitle({ key: "x", label: "X", cost: 7, size: 1, shortcut: null }, "", "en"), "X : 7 $");
  });

  test("the hover label of a placement is in the language asked", () => {
    assert.equal(costLabel(Int32Array.of(1, 45), 10, "en"), "45 $");
    assert.equal(costLabel(Int32Array.of(1, 0), 10, "en"), "free");
    assert.equal(costLabel(Int32Array.of(1, 0), 10, "fr"), "gratuit", "an Ok placement shows the preview cost");
    assert.equal(costLabel(Int32Array.of(0, 0), 10, "en"), "10 $", "a refused one shows the price");
  });
});
