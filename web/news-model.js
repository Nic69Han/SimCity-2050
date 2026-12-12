// News ticker, the words (docs/game-design-v12.md): the headlines that a change of the city's state makes, and the short
// queue the ticker shows. Pure: no DOM and no engine call, so node:test can check it. news-ui.js reads the snapshots.
//
// A snapshot (one per update, read by news-ui.js): { year, month, population, funds, rewardsUnlocked: [genre],
// offersProposed: [genre], powerShortage }. The month is read by news-ui.js only (a jump back in time starts again). A number that is missing (null, undefined, NaN) disables the headline that
// needs it. The first snapshot (prev null) only sets the baseline: it makes no headline.
//
// A headline is data, { kind, value } (kind: "year", "population", "reward", "offer", "broke" or "powerOut"):
// its text is made when it is shown (textOf), in the language of the page, so the ticker follows a language
// change at the next redraw. The texts are in the dictionaries (keys news.*, in i18n-fr.js and i18n-en.js).

import { formatInt } from "./budget-text.js";
import { nameOf } from "./structures-model.js";
import { translateOr, currentLanguage } from "./i18n.js";

// The queue keeps at most this many headlines: the oldest go first.
export const MAX_HEADLINES = 8;
// A population headline each time the city passes a multiple of this many inhabitants.
export const POPULATION_STEP = 10000;

// The offers read after «Un pétitionnaire propose» (French, with their article): the fallback of the
// dictionaries' news.phrase.<genre>.
export const OFFER_PHRASES = Object.freeze({
  60: "un casino", 61: "une prison d'État", 62: "une décharge toxique", 63: "une base de missiles",
});

// The keys of the headline words (both dictionaries; the test i18n-dict.test.mjs checks them).
export const NEWS_TEXT_KEYS = Object.freeze([
  "news.year", "news.population", "news.inhabitants", "news.reward", "news.offer", "news.broke", "news.powerOut",
  ...Object.keys(OFFER_PHRASES).map((g) => `news.phrase.${g}`),
]);

// The offer's phrase in `lang`, with its article ("a casino" in English).
function offerPhrase(genre, lang) {
  return translateOr(lang, `news.phrase.${genre}`, OFFER_PHRASES[genre] ?? nameOf(genre, lang));
}

// A word of a headline in `lang`; a word the dictionary lacks keeps its French text.
const word = (key, lang, french) => translateOr(lang, key, french);

// The headline texts, by kind: each takes the headline's value and the language. A year is never grouped
// in French: «1912», not «1 912».
export const TEXT = Object.freeze({
  year: (year, lang = currentLanguage()) => `${word("news.year", lang, "Nouvelle année :")} ${Math.trunc(year)}`,
  population: (n, lang = currentLanguage()) =>
    `${word("news.population", lang, "La ville passe les")} ${formatInt(n)} ${word("news.inhabitants", lang, "habitants !")}`,
  reward: (genre, lang = currentLanguage()) => `${word("news.reward", lang, "Récompense débloquée :")} ${nameOf(genre, lang)}`,
  offer: (genre, lang = currentLanguage()) => `${word("news.offer", lang, "Un pétitionnaire propose")} ${offerPhrase(genre, lang)}`,
  broke: (_value, lang = currentLanguage()) => word("news.broke", lang, "La ville est dans le rouge"),
  powerOut: (_value, lang = currentLanguage()) => word("news.powerOut", lang, "La ville manque d'électricité"),
});

/** The text of a headline (one of headlines' records) in `lang`, default: the page's language. */
export function textOf(headline, lang = currentLanguage()) {
  return TEXT[headline.kind](headline.value, lang);
}

const isNum = (n) => typeof n === "number" && Number.isFinite(n);

// The genres of `after` that `before` does not have (both lists are bounded by the snapshot reader).
const newGenres = (before = [], after = []) => after.filter((g) => !before.includes(g));

// The milestone bucket of a population: 0 below the first step, then 1 from the first step, and so on.
const bucket = (population) => Math.floor(Math.max(0, population) / POPULATION_STEP);

const headline = (kind, value = null) => ({ kind, value });

function yearHeadlines(prev, next) {
  return isNum(prev.year) && isNum(next.year) && prev.year !== next.year ? [headline("year", next.year)] : [];
}

// One headline for the highest milestone passed by this change (a jump over several steps is one headline).
function populationHeadlines(prev, next) {
  if (!isNum(prev.population) || !isNum(next.population)) return [];
  const before = bucket(prev.population);
  const after = bucket(next.population);
  return after > before ? [headline("population", after * POPULATION_STEP)] : [];
}

function rewardHeadlines(prev, next) {
  return newGenres(prev.rewardsUnlocked, next.rewardsUnlocked).map((g) => headline("reward", g));
}

function offerHeadlines(prev, next) {
  return newGenres(prev.offersProposed, next.offersProposed).map((g) => headline("offer", g));
}

// Only the change into the red is news: a city that stays in the red makes no headline each update.
function fundsHeadlines(prev, next) {
  return isNum(prev.funds) && isNum(next.funds) && prev.funds >= 0 && next.funds < 0 ? [headline("broke")] : [];
}

function powerHeadlines(prev, next) {
  return !prev.powerShortage && next.powerShortage ? [headline("powerOut")] : [];
}

/** The headline records of the change from snapshot `prev` to snapshot `next`, in a fixed order; [] without a baseline. */
export function headlines(prev, next) {
  if (!prev || !next) return [];
  return [
    ...yearHeadlines(prev, next),
    ...populationHeadlines(prev, next),
    ...rewardHeadlines(prev, next),
    ...offerHeadlines(prev, next),
    ...fundsHeadlines(prev, next),
    ...powerHeadlines(prev, next),
  ];
}

/** The queue with `texts` added at its end, keeping the last MAX_HEADLINES only. */
export function pushHeadlines(queue, texts) {
  return [...queue, ...texts].slice(-MAX_HEADLINES);
}

/** The text the ticker shows: the newest headline in `lang`, or "" for an empty queue. */
export function latestHeadline(queue, lang = currentLanguage()) {
  return queue.length > 0 ? textOf(queue[queue.length - 1], lang) : "";
}
