// End-to-end: a real game with every extended rule of the SimCity 3000 plan on at once (docs/plan-sc3000.md), on
// the real wasm engine and the sample city. The test switches every rule on through the page, plays two game
// years at full speed, then checks that time went by, that the panels of the rules report live numbers, that
// the 3D view still draws the city, and that no error showed. Each feature has its own detailed test; this one
// checks that they work together.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { launchBrowser, openPage, assertNoErrors, readStatus, pollUntil, shot } from "./helpers.mjs";

const TIMEOUT = 300000;
const YEARS = 2;
// Software WebGL in headless Chromium (no GPU in CI); same switches as view3d.test.mjs.
const GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
// Every rule switch of the plan, «Bâtiments étendus» first (most rules act only with it).
const RULES = [
  "structures-rules", "relief", "water-rules", "transit", "deals-rules", "agents-rules", "zoning-rules",
  "waste-rules", "services-rules", "energy-rules", "economy-rules", "rewards-rules", "disasters2-rules",
  "highways-rules",
];

let browser;
before(async () => {
  browser = await launchBrowser({ args: GL_ARGS });
});
after(async () => {
  await browser?.close();
});

const monthsOf = (s) => s.year * 12 + s.monthIndex;

describe("a full game with every rule on", () => {
  test(`every rule on, ${YEARS} game years played: time goes by, the panels report, no error`, { timeout: TIMEOUT }, async () => {
    const { page, errors, close } = await openPage(browser, { query: "?lite=1" });
    try {
      for (const id of RULES) {
        const box = page.locator(`#${id}`);
        await pollUntil(async () => (await box.count()) === 1, `the switch #${id}`);
        await box.check();
        assert.equal(await box.isChecked(), true, `#${id} stays on`);
      }
      const start = await readStatus(page);
      await page.locator("#speed").fill("3");
      await page.locator("#play").click();
      await pollUntil(async () => monthsOf(await readStatus(page)) - monthsOf(start) >= YEARS * 12,
        `${YEARS} game years`, TIMEOUT - 60000);
      await page.locator("#play").click();

      // the panels of the rules report live numbers from the engine
      const text = (id) => page.locator(id).textContent();
      assert.match(await text("#waste-stats"), /Produits par mois : [1-9]/u, "the city makes waste");
      assert.match(await text("#services-stats"), /Niveau d'éducation \(EQ\)/u);
      assert.match(await text("#energy-stats"), /Production : [1-9]/u, "the plants make power");
      assert.match(await text("#economy-goods"), /Marchandises produites/u);
      assert.match(await text("#rewards-list"), /Résidence du maire \(Débloquée/u, "a reward is unlocked");

      // the 3D view still draws the city with every layer on
      await page.locator("#view3d").click();
      await page.waitForFunction(() => document.getElementById("map3d").classList !== undefined
        && document.getElementById("map-frame").classList.contains("is-3d"));
      await page.waitForFunction(() => typeof document.getElementById("map3d").nightStats === "function");
      assert.ok((await page.evaluate(() => document.getElementById("map3d").nightStats().windows)) > 0);
      await shot(page, "full-game");
      assertNoErrors(errors);
    } finally {
      await close();
    }
  });
});
