const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    const click = (q, options) => p.click(q, options),
      read = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const shot = async (key) => {
      await p.waitForTimeout(460);
      await p.screenshot({ path: "/private/tmp/" + key + ".jpg" });
    };
    await p.goto("file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await p.keyboard.down("Shift");
    await p.mouse.move(653, 442);
    await p.mouse.down();
    await p.mouse.move(783, 552, { steps: 4 });
    await p.mouse.up();
    await p.keyboard.up("Shift");
    assert.equal(await p.locator('[data-chore="idle"][aria-pressed="true"] span').textContent(), "×6");
    await p.waitForFunction(() => document.querySelectorAll(".workerPin.chosen").length === 6);
    await p.keyboard.press("Escape");
    await click('[data-step="wood"]');
    assert.equal((await read()).people[0].site, "2,2");
    await click('[data-resource="gold"]');
    assert.equal((await read()).people[1].site, "2,-2");
    await click('[data-worker="3"]');
    await click('[data-worker="4"]', { modifiers: ["Shift"] });
    await click('[data-site="-2,1"]', { button: "right" });
    assert.deepEqual(
      (await read()).people.slice(2, 4).map((w) => w.site),
      ["-2,1", "-2,1"],
    );
    await p.keyboard.press(".");
    await p.mouse.click(760, 594, { button: "right" });
    assert.equal((await read()).people[4].state, "move");
    await shot("villagers");
    await p.keyboard.press("Escape");
    await p.mouse.click(720, 413);
    await click('[data-site="-3,-1"]', { button: "right" });
    assert.equal((await read()).rally, "-3,-1");
    await click('[data-t="Worker"]');
    await click('[data-id="3"]');
    await p.waitForFunction(
      () => {
        let s = JSON.parse(localStorage["last-wall-rts-0"]);
        return s.delivered.wood && s.delivered.gold && s.delivered.food;
      },
      null,
      { timeout: 36000 },
    );
    await click('[data-id="0"]');
    assert.equal((await read()).people[6].site, "-3,-1");
    await click('[data-id="goals"]');
    await shot("goals");
    await click('[data-id="close"]');
    await p.reload();
    await click('[data-map="0"]');
    assert.equal((await read()).people.length, 7);
    await p.mouse.move(720, 449);
    await p.mouse.wheel(0, -1250);
    await shot("keep");
    await p.keyboard.press("Home");
    await click('[data-tab="Villagers"]');
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("laborphone");
    assert.ok(
      await p.evaluate(
        () =>
          document.querySelector("#title").getBoundingClientRect().bottom <
          document.querySelector("#wall").getBoundingClientRect().top,
      ),
    );
    await p.setViewportSize({ width: 1440, height: 900 });
    // Apply the fixture on the atlas, after the resize and pagehide saves.
    await p.reload();
    await p.evaluate(() => {
      let s = JSON.parse(localStorage["last-wall-rts-0"]);
      Object.assign(s, { wave: 2, era: 1, pures: [] });
      for (const k of ["8,0", "-8,0", "0,8"]) s.plots[k] = "Outpost";
      localStorage["last-wall-rts-0"] = JSON.stringify(s);
    });
    await click('[data-map="0"]');
    assert.equal((await read()).wave, 2);
    await p.keyboard.press("m");
    await click('[data-id="goals"]');
    await click('[data-id="beacons"]');
    await p.waitForSelector(".signal.lit");
    assert.equal(await p.locator(".signal.lit").count(), 3);
    assert.equal((await read()).beacons, 120);
    await shot("beacons");
    assert.deepEqual(errors, []);
    console.log("Villager selection, group orders, rally, movement, deliveries, goals and save passed");
  } finally {
    await browser.close();
  }
})();
