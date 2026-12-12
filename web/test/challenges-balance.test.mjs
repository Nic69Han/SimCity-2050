// Balance of the challenges (docs/game-design-v1.md, « Équilibrage des défis ») on the REAL compiled wasm engine: every
// challenge is not won at its start, is lost when the player does nothing, and is won by a simple play (listed below).
// Run it with scripts/test-wasm.sh (WASM_PKG_DIR names a wasm-bindgen --target nodejs build); without it, it is skipped.
// The city is made as the page makes it (a sample through load_cty, a seed through new_sized 120 x 100), the rules the
// challenge enables are switched on after the load, and the verdicts are the model's: a reach challenge is judged every
// REDRAW_TICKS ticks (a redraw), a hold challenge once per game month.
import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHALLENGES, RESULTS, MONTHS_PER_YEAR, readSnapshot, readMonthIndex, evaluate } from "../challenges-model.js";

const PKG_DIR = process.env.WASM_PKG_DIR;
const SKIP = PKG_DIR ? false : "WASM_PKG_DIR not set: build the package for Node (see scripts/test-wasm.sh)";
const sample = (name) => readFileSync(fileURLToPath(new URL(`../../assets/cities/${name}.cty`, import.meta.url)));

const REDRAW_TICKS = 10; // engine ticks between two judgements of a reach challenge
const MAX_TICKS = 5_000_000; // bound of one play (a 50-year challenge takes about 60 000)
const RES = 0, COM = 1, IND = 2, WIRE = 6, ROAD = 9, COAL = 13;
const byId = (id) => CHALLENGES.find((c) => c.id === id);

// The clear land (no water) used by the builder on each seed city: the top-left corner and the width of a strip 12 rows high.
const LAND = { 2050: { x0: 0, y0: 72, w: 50 }, 7: { x0: 23, y0: 0, w: 70 } };

/**
 * A small player for a new city: a road, a coal plant at its left end wired to the first zones, eight zones on both
 * sides of the road, then each month one more zone of the kind the demand asks for, while the funds and the land allow.
 */
function builder(city, land) {
  const { x0, y0, w } = land;
  const yr = y0 + 5;
  let placed = 0;
  const slot = (i) => ({ x: x0 + 8 + 3 * Math.floor(i / 2), y: yr + (i % 2 === 0 ? -2 : 2) });
  const roadTo = (x) => city.tool_drag(ROAD, x0 + 5, yr, x, yr);
  const add = (kind) => {
    const s = slot(placed);
    roadTo(s.x + 3);
    city.tool_down(kind, s.x, s.y);
    placed++;
  };
  city.tool_down(COAL, x0 + 2, yr - 1);
  city.tool_drag(WIRE, x0 + 5, yr - 1, x0 + 6, yr - 1);
  city.tool_drag(WIRE, x0 + 5, yr + 1, x0 + 6, yr + 1);
  for (const kind of [RES, COM, IND, RES, RES, COM, RES, IND]) add(kind);
  return () => {
    const demand = Array.from(city.demand());
    const kind = demand.indexOf(Math.max(...demand));
    if (city.funds() >= 600 && demand[kind] > 0 && slot(placed).x + 2 < x0 + w) add(kind);
  };
}

// The simple play of each challenge: an action run once after the start, which may return a function run each month.
const PLAYS = {
  "first-year": { text: "the three budgets at 50 %", act: (city) => city.set_budget(50, 50, 50) },
  "pop-12000": { text: "the builder on seed 2050", act: (city) => builder(city, LAND[2050]) },
  "treasury-20": { text: "the three budgets at 25 %", act: (city) => city.set_budget(25, 25, 25) },
  "clean-air": {
    text: "the pollution control and recycling ordinances",
    act: (city) => {
      city.set_ordinance(1, true);
      city.set_ordinance(2, true);
    },
  },
  "all-rewards": { text: "tax 3 %", act: (city) => city.set_tax(3) },
  "power-ok": { text: "the builder on seed 7", act: (city) => builder(city, LAND[7]) },
  "new-town": { text: "the builder on seed 2050", act: (city) => builder(city, LAND[2050]) },
  "approval-85": { text: "tax 3 %", act: (city) => city.set_tax(3) },
};

describe("challenges balance on the wasm engine", { skip: SKIP }, () => {
  let City;
  before(() => {
    const require = createRequire(import.meta.url);
    ({ City } = require(join(PKG_DIR, "micropolis_wasm.js")));
  });

  // The city of the challenge, as the page leaves it after the load, with the challenge's rules on.
  function open(c) {
    let city;
    if (c.start.sample !== undefined) {
      city = City.new_sized(120, 100, 1);
      city.load_cty(sample(c.start.sample));
    } else {
      city = City.new_sized(120, 100, c.start.seed);
    }
    city.take_events();
    city.set_speed(3);
    city.enable_disasters(false);
    for (const name of c.enable) city[name](true);
    return city;
  }

  // Plays the challenge with `play` (or nothing) up to its deadline: { result, months, start }.
  function playOut(c, play) {
    const city = open(c);
    const start = readSnapshot(city);
    const month = play?.act(city);
    const hold = c.kind === "hold";
    let last = readMonthIndex(city);
    for (let tick = 1; tick <= MAX_TICKS; tick++) {
      city.tick();
      const now = readMonthIndex(city);
      const newMonth = now !== last;
      if (newMonth && typeof month === "function") month();
      last = now;
      if (hold ? !newMonth : tick % REDRAW_TICKS !== 0 && !newMonth) continue;
      const snapshot = readSnapshot(city);
      const result = evaluate(c, start, snapshot);
      if (result !== RESULTS.RUNNING) return { result, months: now - start.monthIndex, start };
    }
    throw new Error(`${c.id}: no verdict within ${MAX_TICKS} ticks`);
  }

  for (const c of CHALLENGES) {
    describe(c.id, () => {
      test("is not won at its start", () => {
        const city = open(c);
        const start = readSnapshot(city);
        assert.notEqual(evaluate(c, start, start), RESULTS.WON);
      });

      test("is lost when the player does nothing, at the deadline or earlier", () => {
        const { result, months } = playOut(c, null);
        assert.equal(result, RESULTS.LOST);
        assert.ok(months <= c.deadline * MONTHS_PER_YEAR);
      });

      test(`is won by a simple play (${PLAYS[c.id]?.text})`, () => {
        const { result, months } = playOut(c, PLAYS[c.id]);
        assert.equal(result, RESULTS.WON, `lost after ${months} months`);
        assert.ok(months <= c.deadline * MONTHS_PER_YEAR);
      });
    });
  }

  test("every challenge has a simple play, and only challenges of the table", () => {
    assert.deepEqual(Object.keys(PLAYS).sort(), CHALLENGES.map((c) => c.id).sort());
  });

  test("the first-year challenge is also lost by a tax of 10 % alone, and won with the budgets as well", () => {
    const tax = playOut(byId("first-year"), { act: (city) => city.set_tax(10) });
    assert.equal(tax.result, RESULTS.LOST);
    const both = playOut(byId("first-year"), { act: (city) => { city.set_tax(10); city.set_budget(50, 50, 50); } });
    assert.equal(both.result, RESULTS.WON);
  });
});
