// Palette texts, pure (docs/game-design-v1.md, "Traduction"): the names of the building tools, their
// group titles, the shortcuts, the prices and the tooltips, in the language asked ("fr" by default,
// "en"). The words come from the dictionaries (keys tool.*, group.*, palette.*, help.* in i18n-fr.js
// and i18n-en.js). The group titles keep their French label as their id (palette-groups.js stores
// the open groups under it), so a translated title never resets a stored state. A tool the
// dictionaries lack keeps its engine key or the name of its catalog entry. No DOM here: the palette
// DOM is in palette-dom.js and the game's tool calls in tools.js.
import { FR } from "./i18n-fr.js";
import { translateOr, currentLanguage } from "./i18n.js";
import { ZONE_TEXT_KEYS, zoneLabel } from "./zoning-model.js";
import { BUILDING_TEXT_KEYS, nameOf } from "./structures-model.js";
import { KIND as ZONING_KIND } from "./tools-zoning.js";
import { KIND as STRUCTURES_KIND } from "./tools-structures.js";

// Engine tools with a name (the engine's tool keys), then the extra tools with a fixed name
// (extra-tools.js: relief, water, transit, highways).
const ENGINE_TOOL_KEYS = Object.freeze([
  "road", "railroad", "rail", "wire", "network", "residential", "commercial", "industrial",
  "fire_station", "police_station", "stadium", "park", "coal_power", "nuclear_power", "seaport",
  "airport", "bulldozer", "water", "land", "forest", "query",
]);
const EXTRA_TOOL_KEYS = Object.freeze([
  "relever", "abaisser", "highway", "canalisation", "pompe", "retrait-eau", "metro_tunnel", "metro_station",
]);
export const TOOL_KEYS = Object.freeze([...ENGINE_TOOL_KEYS, ...EXTRA_TOOL_KEYS]);

// The French name of each engine tool (presentation only). A key not listed here is shown as its key.
export const TOOL_LABELS = Object.freeze(
  Object.fromEntries(ENGINE_TOOL_KEYS.map((key) => [key, FR[`tool.${key}`]])),
);

// Palette groups, in display order. Keys not listed fall into "Autres".
export const TOOL_GROUPS = Object.freeze([
  { id: "reseaux", label: "Réseaux", keys: ["road", "railroad", "rail", "wire", "network"] },
  { id: "zones", label: "Zones", keys: ["residential", "commercial", "industrial"] },
  // Zoning by density (extra-tools.js): its entries carry this group id, not engine keys.
  { id: "zonage", label: "Zonage", keys: [] },
  { id: "services", label: "Services", keys: ["fire_station", "police_station", "stadium", "park"] },
  // Extended buildings (extra-tools.js): their entries carry this group id, not engine keys.
  { id: "batiments", label: "Bâtiments", keys: [] },
  { id: "energie", label: "Énergie et transport", keys: ["coal_power", "nuclear_power", "seaport", "airport"] },
  { id: "terrain", label: "Terrain", keys: ["bulldozer", "water", "land", "forest"] },
  { id: "requete", label: "Information", keys: ["query"] },
]);
export const OTHER_GROUP = Object.freeze({ id: "autres", label: "Autres" });

// Every key of the dictionaries the palette reads (the test i18n-dict.test.mjs checks them).
export const PALETTE_TEXT_KEYS = Object.freeze([
  ...TOOL_KEYS.map((k) => `tool.${k}`),
  ...ZONE_TEXT_KEYS, // the zones and the buildings are named by their modules (toolName)
  ...BUILDING_TEXT_KEYS,
  ...[...TOOL_GROUPS, OTHER_GROUP].map((g) => `group.${g.id}`),
  "palette.size", "palette.shortcut", "palette.free", "palette.monthly", "palette.onHover",
  "palette.bySlope", "palette.perTile", "palette.perStation", "palette.hoverCost",
  "help.escape", "help.cancel",
]);

export function groupOf(key) {
  return TOOL_GROUPS.find((g) => g.keys.includes(key)) ?? OTHER_GROUP;
}

// Keyboard shortcuts, presentation only. Each letter/digit is used once (tested).
export const SHORTCUTS = Object.freeze({
  bulldozer: "b",
  road: "r",
  railroad: "t",
  wire: "e",
  residential: "1",
  commercial: "2",
  industrial: "3",
  fire_station: "f",
  police_station: "p",
  stadium: "s",
  park: "g",
  seaport: "m",
  coal_power: "c",
  nuclear_power: "n",
  airport: "a",
  water: "w",
  land: "l",
  forest: "v",
  query: "q",
});

export function shortcutFor(key) {
  return Object.hasOwn(SHORTCUTS, key) ? SHORTCUTS[key] : null;
}

// The group title shown for a group's French label (its id in storage), in `lang`.
export function groupTitle(label, lang = "fr") {
  const group = [...TOOL_GROUPS, OTHER_GROUP].find((g) => g.label === label);
  return group ? translateOr(lang, `group.${group.id}`, label) : label;
}

// The name of an entry of a tool module, in `lang`, from the module's own name function (a zone's
// name, a building's name); undefined for the other entries.
function moduleName(entry, lang) {
  if (entry.kind === ZONING_KIND) return zoneLabel(entry.genre, entry.density, lang);
  if (entry.kind === STRUCTURES_KIND) return nameOf(entry.genre, lang);
  return undefined;
}

// The name of a catalog entry in `lang`: the module's name for a zone or a building, else its dictionary
// name, else the name the catalog gave it. Zones and buildings are renamed on a language change.
export function toolName(entry, lang = "fr") {
  const named = moduleName(entry, lang);
  if (named !== undefined) return named;
  return translateOr(lang, `tool.${entry.key}`, entry.label ?? entry.key);
}

// Prices, presentation only: a cost of 0 is "gratuit" (free); the number keeps its French format.
export function formatCost(cost, lang = "fr") {
  return cost > 0 ? `${cost.toLocaleString("fr-FR")} $` : translateOr(lang, "palette.free", "gratuit");
}

const HINT_KEYS = Object.freeze({
  "au survol": "palette.onHover",
  "selon pente": "palette.bySlope",
  "par tuile": "palette.perTile",
  "par station": "palette.perStation",
  "coût affiché au survol": "palette.hoverCost",
});

// A short French hint of the extra tools ("au survol", "+ 12 $/mois") in `lang`; other text as it is.
export function hintText(text, lang = "fr") {
  if (Object.hasOwn(HINT_KEYS, text)) return translateOr(lang, HINT_KEYS[text], text);
  const upkeep = /^\+ (.+) \$\/mois$/u.exec(text);
  if (upkeep) return `+ ${upkeep[1]} ${translateOr(lang, "palette.monthly", "$/mois")}`;
  return text;
}

// The cost line of a button: the entry's own text (extra tools), else its price.
export function costTextOf(entry, lang = "fr") {
  return entry.costText != null ? hintText(entry.costText, lang) : formatCost(entry.cost, lang);
}

// " (raccourci B)" for an entry with a shortcut, "" otherwise.
function shortcutSuffix(entry, lang) {
  if (!entry.shortcut) return "";
  return ` (${translateOr(lang, "palette.shortcut", "raccourci")} ${entry.shortcut.toUpperCase()})`;
}

// The tooltip of a palette button: "Route : 10 $, taille 1×1 (raccourci R)".
export function buttonTitle(entry, lang = "fr") {
  const size = translateOr(lang, "palette.size", "taille");
  return `${toolName(entry, lang)} : ${costTextOf(entry, lang)}, ${size} ${entry.size}×${entry.size}` +
    shortcutSuffix(entry, lang);
}

// The tooltip of an extra tool's button: why it is off (`reason`, French, from its module), else its
// hint or its cost.
export function blockedTitle(entry, reason, lang = "fr") {
  const hint = reason || hintText(entry.idleHint || entry.costText || "", lang) || formatCost(entry.cost, lang);
  return `${toolName(entry, lang)} : ${hint}` + shortcutSuffix(entry, lang);
}

// The catalog's names (engine tools): [{ id, key, label, ... }] with the French label.
export function readCatalog(city) {
  const n = city.tool_count();
  const out = [];
  for (let i = 0; i < n; i++) {
    const [id, cost, size] = city.tool_info(i);
    const key = String(city.tool_key(i));
    const group = groupOf(key);
    out.push({
      id,
      key,
      label: Object.hasOwn(TOOL_LABELS, key) ? TOOL_LABELS[key] : key,
      group: group.id,
      groupLabel: group.label,
      cost,
      size,
      shortcut: shortcutFor(key),
    });
  }
  return out;
}

// Catalog grouped in display order; empty groups are dropped. A group keeps its French label.
export function groupCatalog(catalog) {
  const groups = [...TOOL_GROUPS, OTHER_GROUP];
  return groups
    .map((g) => ({ id: g.id, label: g.label, tools: catalog.filter((t) => t.group === g.id) }))
    .filter((g) => g.tools.length > 0);
}

// Keyboard help rows: [{ key: "B", label: "Bulldozer" }, ...] sorted by key, for the tools the engine
// reports, then the fixed key (Échap cancels the tool), in `lang`.
export function shortcutRows(catalog, lang = currentLanguage()) {
  const rows = catalog
    .filter((t) => t.shortcut)
    .map((t) => ({ key: t.shortcut.toUpperCase(), label: toolName(t, lang) }))
    .sort((a, b) => a.key.localeCompare(b.key, "fr"));
  rows.push({
    key: translateOr(lang, "help.escape", "Échap"),
    label: translateOr(lang, "help.cancel", "Abandonner l'outil choisi"),
  });
  return rows;
}

// Tool id bound to a typed character, among the tools the engine actually reports.
export function toolIdForShortcut(char, catalog) {
  if (typeof char !== "string" || char.length !== 1) return null;
  const k = char.toLowerCase();
  const hit = catalog.find((t) => t.shortcut === k);
  return hit ? hit.id : null;
}

// The hover label's cost: the preview's cost when placement is Ok, else the preview's cost if it has
// one, else the catalog price (so the label always tells a cost). Written in `lang`.
const RESULT_OK = 1; // the ToolResult code of a placement that is Ok (tools.js RESULT.OK)
export function costLabel(preview, price, lang = currentLanguage()) {
  if (preview[0] === RESULT_OK) return formatCost(preview[1], lang);
  return formatCost(preview[1] > 0 ? preview[1] : price, lang);
}
