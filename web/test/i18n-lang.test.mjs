// The language API of web/i18n.js on a fake page: translateOr (a key the language lacks keeps the
// fallback), currentLanguage (the language last applied), onLanguageChange (called by applyLanguage,
// a throwing listener is logged and the others still run, and unsubscribing stops the calls).
import { test, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import { applyLanguage, translateOr, currentLanguage, onLanguageChange } from "../i18n.js";

// applyLanguage only reads the page's elements and its document: an empty page is enough.
const emptyPage = () => ({ querySelectorAll: () => [] });

afterEach(() => {
  applyLanguage(emptyPage(), "fr");
});

test("translateOr: the text of the key in the language; the fallback when the language lacks it", () => {
  assert.equal(translateOr("en", "tool.road", "Route"), "Road");
  assert.equal(translateOr("fr", "tool.road", "Route"), "Route");
  assert.equal(translateOr("en", "tool.hydro_dam", "hydro_dam"), "hydro_dam", "unknown key: the fallback");
  assert.equal(translateOr("de", "tool.road", "Route"), "Route", "an unknown language is French");
  assert.equal(translateOr("en", "constructor", "x"), "x", "inherited properties are not keys");
});

test("currentLanguage is the language last applied", () => {
  applyLanguage(emptyPage(), "en");
  assert.equal(currentLanguage(), "en");
  applyLanguage(emptyPage(), "fr");
  assert.equal(currentLanguage(), "fr");
});

test("onLanguageChange: called with the language after each applyLanguage", () => {
  const seen = [];
  const off = onLanguageChange((lang) => seen.push(lang));
  try {
    applyLanguage(emptyPage(), "en");
    applyLanguage(emptyPage(), "fr");
    assert.deepEqual(seen, ["en", "fr"]);
  } finally {
    off();
  }
});

test("a listener that throws is logged, and the other listeners still run", () => {
  const log = mock.method(console, "error", () => {});
  const seen = [];
  const offBad = onLanguageChange(() => {
    throw new Error("boom");
  });
  const offGood = onLanguageChange((lang) => seen.push(lang));
  try {
    assert.equal(applyLanguage(emptyPage(), "en"), "en", "applyLanguage itself does not fail");
    assert.deepEqual(seen, ["en"]);
    assert.equal(log.mock.callCount(), 1);
  } finally {
    offBad();
    offGood();
    log.mock.restore();
  }
});

test("the unsubscribe function stops the calls", () => {
  const seen = [];
  const off = onLanguageChange((lang) => seen.push(lang));
  off();
  applyLanguage(emptyPage(), "en");
  assert.deepEqual(seen, []);
});
