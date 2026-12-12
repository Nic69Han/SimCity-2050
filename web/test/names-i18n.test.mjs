// The names of the zones, the buildings and the headlines in each language (docs/game-design-v1.md,
// "Traduction étendue"): every named genre has a French and an English name, the zones read in both
// languages, the default is the page's language, and a language change relabels the palette and the ticker.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { applyLanguage } from "../i18n.js";
import { FR } from "../i18n-fr.js";
import { EN } from "../i18n-en.js";
import * as structures from "../structures-model.js";
import * as zoning from "../zoning-model.js";
import { plantName } from "../energy-model.js";
import { toolName } from "../palette-text.js";
import { buildPalette } from "../palette-dom.js";
import * as newsUi from "../news-ui.js";
import { MockCity } from "./mock-engine.mjs";
import { fakeDocument, fakePalette, findIn } from "./mock-palette-dom.mjs";

// applyLanguage needs only the document's lang and the marked elements (none here): a fake root is enough.
const fakeRoot = () => ({ querySelectorAll: () => [], ownerDocument: { documentElement: { lang: "fr" } } });
// Runs fn with the page in `lang`, then back in French (applyLanguage keeps the last language).
function inLanguage(lang, fn) {
  applyLanguage(fakeRoot(), lang);
  try {
    return fn();
  } finally {
    applyLanguage(fakeRoot(), "fr");
  }
}

// Every named genre with its French name, from the five tables of structures-model.js.
const NAMED = [
  structures.NAMES, structures.SERVICE_NAMES, structures.ENERGY_NAMES, structures.REWARD_NAMES, structures.SPECIAL_NAMES,
].flatMap((table) => Object.entries(table).map(([genre, name]) => ({ genre: Number(genre), name })));

describe("every named building genre has a French and an English name", () => {
  test("the five tables give 34 genres, each one a key of the building names", () => {
    assert.equal(NAMED.length, 34);
    assert.equal(new Set(NAMED.map((g) => g.genre)).size, NAMED.length, "no genre twice");
    assert.deepEqual(
      [...structures.BUILDING_TEXT_KEYS].sort(),
      [...NAMED.map((g) => `building.${g.genre}`), "building.unknown"].sort(),
    );
  });

  test("the French dictionary has each table's name, the English one a non-empty name of its own", () => {
    for (const { genre, name } of NAMED) {
      assert.equal(FR[`building.${genre}`], name, `French name of genre ${genre}`);
      assert.ok(typeof EN[`building.${genre}`] === "string" && EN[`building.${genre}`].trim() !== "", `English name of ${genre}`);
    }
  });

  test("nameOf gives each genre's name in the language asked", () => {
    for (const { genre, name } of NAMED) {
      assert.equal(structures.nameOf(genre, "fr"), name, `fr ${genre}`);
      assert.equal(structures.nameOf(genre, "en"), EN[`building.${genre}`], `en ${genre}`);
    }
    assert.equal(structures.nameOf(13, "en"), "Railway station");
    assert.equal(structures.nameOf(51, "en"), "City hall");
    assert.equal(structures.nameOf(61, "en"), "State prison");
  });

  test("an unknown genre keeps its number, in each language", () => {
    assert.equal(structures.nameOf(99, "fr"), "Bâtiment n° 99");
    assert.equal(structures.nameOf(99, "en"), "Building no. 99");
  });

  test("nameOf with no language gives the page's language", () => {
    assert.equal(inLanguage("en", () => structures.nameOf(1)), "Urban park");
    assert.equal(structures.nameOf(1), "Parc urbain", "back in French after the test");
  });
});

describe("the zones in both languages", () => {
  const ZONES = [1, 2, 3].flatMap((genre) => [1, 2, 3].map((density) => ({ genre, density })));

  test("the nine zones have a French and an English name, and their dictionary keys", () => {
    assert.equal(ZONES.length, 9);
    assert.equal(zoning.ZONE_TEXT_KEYS.length, 9);
    for (const { genre, density } of ZONES) {
      const key = zoning.zoneTextKey(genre, density);
      assert.ok(Object.hasOwn(FR, key), `French: ${key}`);
      assert.ok(Object.hasOwn(EN, key), `English: ${key}`);
    }
  });

  test("the labels in French (the default) and in English", () => {
    assert.equal(zoning.zoneLabel(1, 1), "Résidentiel léger");
    assert.equal(zoning.zoneLabel(1, 2, "fr"), "Résidentiel moyen");
    assert.equal(zoning.zoneLabel(2, 3, "fr"), "Commercial dense");
    assert.equal(zoning.zoneLabel(3, 1, "fr"), "Industriel léger");
    assert.equal(zoning.zoneLabel(1, 1, "en"), "Light residential");
    assert.equal(zoning.zoneLabel(1, 2, "en"), "Medium residential");
    assert.equal(zoning.zoneLabel(2, 3, "en"), "Dense commercial");
    assert.equal(zoning.zoneLabel(3, 1, "en"), "Light industrial");
    assert.equal(zoning.zoneLabel(3, 3, "en"), "Dense industrial");
  });

  test("zoneLabel with no language gives the page's language", () => {
    assert.equal(inLanguage("en", () => zoning.zoneLabel(2, 2)), "Medium commercial");
    assert.equal(zoning.zoneLabel(2, 2), "Commercial moyen");
  });
});

describe("a language change relabels the names", () => {
  test("the palette names a zone and a building in the language asked (toolName)", () => {
    const zone = { kind: "zoning", key: "zone_r_leger", genre: 1, density: 1, label: "Résidentiel léger" };
    const building = { kind: "structures", key: "structure_13", genre: 13, label: "Gare" };
    assert.equal(toolName(zone, "en"), "Light residential");
    assert.equal(toolName(zone, "fr"), "Résidentiel léger");
    assert.equal(toolName(building, "en"), "Railway station");
    assert.equal(toolName(building, "fr"), "Gare");
  });

  test("an entry the dictionaries lack keeps its catalog name in any language", () => {
    assert.equal(toolName({ key: "hydro_dam", label: "Barrage" }, "en"), "Barrage");
  });

  test("the palette buttons of the zones and the buildings are relabelled, and back", () => {
    const CATALOG = [
      {
        id: "zoning:r:leger", key: "zone_r_leger", label: "Résidentiel léger", group: "zonage", groupLabel: "Zonage",
        cost: 0, size: 3, shortcut: null, kind: "zoning", genre: 1, density: 1,
        costText: "au survol", idleHint: "coût affiché au survol",
      },
      {
        id: "structures:13", key: "structure_13", label: "Gare", group: "batiments", groupLabel: "Bâtiments",
        cost: 500, size: 2, shortcut: null, kind: "structures", genre: 13, width: 2, height: 2, costText: "+ 12 $/mois",
      },
    ];
    const doc = fakeDocument();
    const container = fakePalette(doc);
    const ui = buildPalette(container, CATALOG, () => {}, "fr");
    const nameOfButton = (key) => findIn(container, (n) => n.dataset?.tool === key).children[0].textContent;
    assert.equal(nameOfButton("zone_r_leger"), "Résidentiel léger");
    assert.equal(nameOfButton("structure_13"), "Gare");
    ui.relabel("en");
    assert.equal(nameOfButton("zone_r_leger"), "Light residential");
    assert.equal(nameOfButton("structure_13"), "Railway station");
    ui.relabel("fr");
    assert.equal(nameOfButton("zone_r_leger"), "Résidentiel léger");
    assert.equal(nameOfButton("structure_13"), "Gare");
  });

  test("the energy plants: the classic two are the palette's names, the others the buildings'", () => {
    assert.equal(plantName(0, "fr"), "Centrale à charbon");
    assert.equal(plantName(0, "en"), "Coal power plant");
    assert.equal(plantName(1, "en"), "Nuclear power plant");
    assert.equal(plantName(40, "en"), "Gas power plant");
    assert.equal(inLanguage("en", () => plantName(40)), "Gas power plant");
    assert.equal(plantName(40), "Centrale au gaz");
  });

  test("the ticker shows its newest headline in the new language at the next update", () => {
    const city = new MockCity(1, { rewards: true });
    city.set_reward_rules(true);
    const ticker = { hidden: false, textContent: "" };
    const api = { city: () => city, $: (id) => (id === "news-ticker" ? ticker : null), isReady: () => true,
      describe: () => ({ label: "Ville A", seed: null }) };
    newsUi.setup(api);
    newsUi.update(api);
    city.mock_unlock_reward(51);
    newsUi.update(api);
    assert.equal(ticker.textContent, "Récompense débloquée : Hôtel de ville");
    inLanguage("en", () => newsUi.update(api));
    assert.equal(ticker.textContent, "Reward unlocked: City hall");
    newsUi.update(api);
    assert.equal(ticker.textContent, "Récompense débloquée : Hôtel de ville", "the page is back in French");
  });
});
