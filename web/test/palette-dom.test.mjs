// The palette on a fake DOM (web/palette-dom.js with web/palette-groups.js): the buttons and group titles
// relabel in place when the language changes, the buttons keep their selection, the extra tools keep
// their disabled state and reason, and the groups' stored ids are the French labels in every language.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { buildPalette, buildHelp } from "../palette-dom.js";
import { foldPaletteGroups } from "../palette-groups.js";
import { groupTitle, shortcutRows } from "../palette-text.js";
import { KIND as RELIEF } from "../tools-relief.js";
import { fakeDocument, fakePalette, findIn } from "./mock-palette-dom.mjs";

// A small catalog: two engine tools in two groups, one extra tool (relief) in the terrain group.
const CATALOG = [
  { id: 0, key: "road", label: "Route", group: "reseaux", groupLabel: "Réseaux", cost: 10, size: 1, shortcut: "r" },
  { id: 1, key: "residential", label: "Zone résidentielle", group: "zones", groupLabel: "Zones", cost: 100, size: 3, shortcut: "1" },
  {
    id: "relief:relever", key: "relever", label: "Relever", group: "terrain", groupLabel: "Terrain", cost: 0,
    size: 1, shortcut: "u", kind: RELIEF, costText: "selon pente", idleHint: "coût affiché au survol",
  },
];

// A fake storage that keeps what the palette writes (the same contract as localStorage).
function fakeStorage() {
  const items = new Map();
  return {
    getItem: (k) => (items.has(k) ? items.get(k) : null),
    setItem: (k, v) => items.set(k, String(v)),
    items,
  };
}

function build(lang = "fr") {
  const doc = fakeDocument();
  const container = fakePalette(doc);
  const picked = [];
  const ui = buildPalette(container, CATALOG, (id) => picked.push(id), lang);
  const storage = fakeStorage();
  const folds = foldPaletteGroups(container, storage);
  const button = (key) => findIn(container, (n) => n.dataset.tool === key);
  const groupTitleOf = (label) => findIn(container, (n) => n.tagName === "BUTTON" && n.getAttribute("data-group-key") === null
    && n.className === "tool-group-title" && n.children[0]?.textContent === label);
  return { container, ui, folds, storage, picked, button, groupTitleOf };
}

describe("palette in French", () => {
  test("each group is a fieldset keyed by its French label, and the buttons carry name, cost and tooltip", () => {
    const { container, button } = build("fr");
    const fieldsets = container.children.filter((c) => c.className === "tool-group");
    assert.deepEqual(fieldsets.map((f) => f.getAttribute("data-group-key")), ["Réseaux", "Zones", "Terrain"]);
    assert.equal(button("road").children[0].textContent, "Route");
    assert.equal(button("road").children[1].textContent, "10 $");
    assert.equal(button("road").title, "Route : 10 $, taille 1×1 (raccourci R)");
  });

  test("a button press reports the tool id, and select marks one pressed button", () => {
    const { ui, button, picked } = build("fr");
    button("road").click();
    assert.deepEqual(picked, [0]);
    ui.select(0);
    assert.equal(button("road").getAttribute("aria-pressed"), "true");
    assert.equal(button("residential").getAttribute("aria-pressed"), "false");
    assert.equal(button("road").classList.contains("active"), true);
  });
});

describe("the palette relabels in place on a language change", () => {
  test("names, costs, tooltips and group titles follow the language; the selection stays", () => {
    const { ui, folds, button, groupTitleOf } = build("fr");
    ui.select(1);
    ui.relabel("en");
    folds.titles((key) => groupTitle(key, "en"));
    ui.setBlocked(() => "");
    assert.equal(button("road").children[0].textContent, "Road");
    assert.equal(button("road").children[1].textContent, "10 $");
    assert.equal(button("road").title, "Road : 10 $, size 1×1 (shortcut R)");
    assert.equal(button("residential").children[0].textContent, "Residential zone");
    assert.equal(button("residential").getAttribute("aria-pressed"), "true", "the selection is kept");
    assert.ok(groupTitleOf("Networks"), "the group title is translated");
    assert.equal(groupTitleOf("Réseaux"), null);
  });

  test("the extra tool keeps its disabled state and its reason in its tooltip, in English", () => {
    const { ui, folds, button } = build("fr");
    ui.relabel("en");
    folds.titles((key) => groupTitle(key, "en"));
    ui.setBlocked((entry) => (entry.key === "relever" ? "Terrain à dégager" : ""));
    assert.equal(button("relever").disabled, true);
    assert.equal(button("relever").title, "Raise : Terrain à dégager (shortcut U)");
    ui.setBlocked(() => "");
    assert.equal(button("relever").disabled, false);
    assert.equal(button("relever").title, "Raise : cost shown on hover (shortcut U)");
  });

  test("the stored group state is the same in both languages (the ids are the French labels)", () => {
    const fr = build("fr");
    fr.groupTitleOf("Zones").click();
    const en = build("fr");
    en.ui.relabel("en");
    en.folds.titles((key) => groupTitle(key, "en"));
    en.groupTitleOf("Zones").click();
    assert.equal(en.storage.items.size, 1);
    assert.equal([...en.storage.items.values()][0], [...fr.storage.items.values()][0]);
    assert.match([...en.storage.items.values()][0], /Zones/);
  });
});

describe("keyboard help", () => {
  test("the rows are in English, sorted by key, with Esc last", () => {
    const dl = fakeDocument().createElement("dl");
    buildHelp(dl, shortcutRows(CATALOG, "en"));
    const labels = dl.children.filter((c) => c.tagName === "DD").map((c) => c.textContent);
    assert.deepEqual(labels, ["Residential zone", "Road", "Raise", "Cancel the selected tool"]);
    const keys = dl.children.filter((c) => c.tagName === "DT").map((c) => c.children[0].textContent);
    assert.deepEqual(keys, ["1", "R", "U", "Esc"], "sorted by key, Esc last");
  });
});
