const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(17000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    const shot = async (n) => {
      await p.waitForTimeout(155);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 94 });
    };
    const click = (q, options) => p.click(q, options);
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await click('[data-id="settings"]');
    await click('[data-id="hazards"]');
    assert.equal((await state()).hazards.enabled, true);
    await shot("wallRules");
    await click('dialog [data-id="close"]');
    await click('[data-id="sound"]');
    await click('[data-id="3"]');
    await p.waitForSelector(".fireCall");
    await p.keyboard.press("Space");
    await shot("fireTown");
    const fire = (await state()).hazards.active;
    assert.equal(fire.key, "2,-1");
    await click("#coach");
    await shot("fireRoof");
    await p.keyboard.press("v");
    await click('[data-worker="1"]');
    await click('[data-worker="2"]', { modifiers: ["Shift"] });
    await click(".fireCall", { button: "right" });
    assert.deepEqual((await state()).tasks[0].builders, [1, 2]);
    await click('[data-id="1"]');
    await p.waitForFunction(() =>
      JSON.parse(localStorage["last-wall-rts-0"]).tasks.some((j) => j.labor === 2 && j.left < 6.9),
    );
    await p.keyboard.press("Space");
    await shot("bucket");
    await p.reload();
    await click('[data-map="0"]');
    await p.waitForSelector(".fireCall.responding");
    assert.equal((await state()).hazards.active.end, fire.end);
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).hazards.saved === 1);
    await click('[data-id="0"]');
    assert.ok(!(await state()).broken[fire.key]);
    assert.equal((await state()).tasks.length, 0);
    await click("#title");
    const { fresh, tick } = await import("../src/sim.mjs");
    const { setHazards } = await import("../src/hazards.mjs");
    const frost = fresh(1);
    setHazards(frost, true);
    for (let i = 0; i < 281; i++) tick(frost, 0.1);
    await p.evaluate((s) => {
      localStorage["last-wall-rts-1"] = JSON.stringify(s);
    }, frost);
    await click('[data-map="1"]');
    await click("#coach");
    await shot("bolt");
    await click(".fireCall");
    await p.waitForSelector(".fireCall.responding");
    await click('[data-id="settings"]');
    await click('[data-id="hazards"]');
    await click('dialog [data-id="close"]');
    await p.waitForSelector(".fireCall", { state: "hidden" });
    const result = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-1"]));
    assert.equal(result.tasks.length, 0);
    assert.ok(!result.hazards.enabled);
    assert.ok((await state()).hazards.enabled);
    assert.deepEqual(errors, []);
    console.log(
      "Fire call, group dispatch, active reload, recovery, lightning strike and map-specific options passed.",
    );
  } finally {
    await browser.close();
  }
})();
