// A fake DOM for the palette tests (palette-dom.js, palette-groups.js): elements with classes, data and
// attributes, children, text (textContent of the children when none is set), listeners and the
// properties the palette sets (title, disabled, hidden, type). No layout, no events but click().
export function fakeDocument() {
  const doc = {
    createElement(tag) {
      const listeners = new Map();
      const attrs = new Map();
      const classes = new Set();
      const node = {
        tagName: tag.toUpperCase(), id: "", title: "", type: "", disabled: false, hidden: false,
        children: [], parent: null, dataset: {}, ownerDocument: doc, _text: undefined,
        get className() { return [...classes].join(" "); },
        set className(v) { classes.clear(); for (const c of String(v).split(" ").filter(Boolean)) classes.add(c); },
        classList: {
          contains: (c) => classes.has(c),
          toggle(c, on) { if (on) classes.add(c); else classes.delete(c); },
        },
        get textContent() {
          if (node._text !== undefined) return node._text;
          return node.children.map((c) => c.textContent).join("");
        },
        set textContent(v) { node._text = String(v); node.children = []; },
        append(...nodes) {
          for (const n of nodes) {
            if (typeof n === "string") { node._text = (node._text ?? "") + n; continue; }
            n.parent = node;
            node.children.push(n);
          }
        },
        replaceChildren(...nodes) {
          for (const c of node.children) c.parent = null;
          node.children = [];
          node._text = undefined;
          node.append(...nodes);
        },
        setAttribute(k, v) { attrs.set(k, String(v)); },
        getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
        addEventListener(type, fn) { listeners.set(type, fn); },
        click() { listeners.get("click")?.(); },
      };
      return node;
    },
  };
  return doc;
}

// A container (the palette element) with the given document.
export function fakePalette(doc = fakeDocument()) {
  const container = doc.createElement("nav");
  container.ownerDocument = doc;
  return container;
}

// The first descendant (depth first) that satisfies `test`, or null.
export function findIn(node, test) {
  for (const c of node.children) {
    if (test(c)) return c;
    const inner = findIn(c, test);
    if (inner) return inner;
  }
  return null;
}
