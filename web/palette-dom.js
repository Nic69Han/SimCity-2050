// The palette's DOM (docs/game-design-v1.md, "Traduction"): builds the group fieldsets and the tool
// buttons from the catalog, and relabels them in place when the language changes (the buttons keep
// their selection and their disabled state). The texts come from palette-text.js; the group titles
// are relabelled by palette-groups.js (folds.titles), which wraps the legends. No game rule here.
import { isExtraTool } from "./extra-tools.js";
import { groupCatalog, groupTitle, toolName, costTextOf, buttonTitle, blockedTitle } from "./palette-text.js";

const el = (doc, tag, className, text) => {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Fills the keyboard help list (<dl>) with the shortcut rows.
export function buildHelp(dl, rows) {
  const doc = dl.ownerDocument;
  dl.replaceChildren();
  for (const r of rows) {
    const dt = el(doc, "dt", null);
    dt.append(el(doc, "kbd", "tool-key", r.key));
    dl.append(dt, el(doc, "dd", null, r.label));
  }
}

// The text nodes of one button, painted in a language.
function paintButton(view, lang) {
  view.name.textContent = toolName(view.entry, lang);
  view.cost.textContent = costTextOf(view.entry, lang);
  view.b.title = buttonTitle(view.entry, lang);
}

function toolButton(doc, t, onPick, views, lang) {
  const b = el(doc, "button", "tool");
  b.type = "button";
  b.dataset.tool = t.key;
  b.setAttribute("aria-pressed", "false");
  const shortcut = t.shortcut ? t.shortcut.toUpperCase() : null;
  if (shortcut) b.setAttribute("aria-keyshortcuts", shortcut);
  const view = { entry: t, b, name: el(doc, "span", "tool-name"), cost: el(doc, "span", "tool-cost") };
  b.append(view.name, view.cost);
  if (shortcut) b.append(el(doc, "kbd", "tool-key", shortcut));
  b.addEventListener("click", () => onPick(t.id));
  paintButton(view, lang);
  views.set(t.id, view);
  return b;
}

// Builds the palette buttons into `container`, in `lang`. Returns:
//   select(id | null)      marks the pressed button (aria-pressed, class active);
//   setBlocked(reasonOf)   enables the extra tools whose reason is "" and disables the others, the
//                          reason being their tooltip (reasonOf(entry) gives it);
//   relabel(lang)          paints every name, cost and tooltip in `lang` (setBlocked again after it).
// The fieldsets carry data-group-key = the French group label: the id palette-groups.js stores.
export function buildPalette(container, catalog, onPick, lang = "fr") {
  const doc = container.ownerDocument;
  const views = new Map();
  let shown = lang;
  for (const group of groupCatalog(catalog)) {
    const fieldset = el(doc, "fieldset", "tool-group");
    fieldset.setAttribute("data-group-key", group.label);
    fieldset.append(el(doc, "legend", null, groupTitle(group.label, shown)));
    const row = el(doc, "div", "tool-row");
    for (const t of group.tools) row.append(toolButton(doc, t, onPick, views, shown));
    fieldset.append(row);
    container.append(fieldset);
  }
  const extras = () => [...views.values()].filter((v) => isExtraTool(v.entry));
  return {
    select(id) {
      for (const [tid, view] of views) {
        const on = tid === id;
        view.b.setAttribute("aria-pressed", String(on));
        view.b.classList.toggle("active", on);
      }
    },
    setBlocked(reasonOf) {
      for (const view of extras()) {
        const reason = reasonOf(view.entry);
        view.b.disabled = reason !== "";
        view.b.title = blockedTitle(view.entry, reason, shown);
      }
    },
    relabel(next) {
      shown = next;
      for (const view of views.values()) paintButton(view, next);
    },
  };
}
