const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    page.setDefaultTimeout(18000);
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text());
      }
    });
    const state = () => page.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const click = (q) => page.click(q);
    const tap = (v) => page.keyboard.press(v);
    const shot = async (n) => {
      await page.waitForTimeout(325);
      await page.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 93 });
    };
    await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await tap("b");
    await shot("stableMenu");
    await click('[data-t="Stable"]');
    await click('[data-plot="1,1"]');
    assert.equal((await state()).tasks[0].type, "Stable");
    await click('[data-id="3"]');
    await page.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).plots["1,1"] === "Stable",
    );
    await tap("t");
    await click('[data-t="Rider"]');
    await page.waitForFunction(() => !!JSON.parse(localStorage["last-wall-rts-0"]).rider);
    await click('[data-id="0"]');
    await tap("2");
    await shot("riderReady");
    await click('[data-horse="locate"]');
    await shot("mount");
    await tap("Home");
    await tap("2");
    const m = await page.locator("#map canvas").boundingBox();
    await page.mouse.click(m.x + m.width * 0.79, m.y + m.height * 0.51, { button: "right" });
    assert.equal((await state()).rider.mode, "move");
    await page.keyboard.down("Shift");
    await page.mouse.click(m.x + m.width * 0.77, m.y + m.height * 0.61, { button: "right" });
    await page.keyboard.up("Shift");
    assert.equal((await state()).rider.waypoints.length, 2);
    await click('[data-horse="patrol"]');
    await click('[data-id="3"]');
    await page.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).rider.x > 27);
    await click('[data-id="0"]');
    await tap("x");
    assert.ok((await state()).decoy);
    assert.equal((await state()).rider.mode, "patrol");
    await click('[data-horse="locate"]');
    await shot("decoy");
    await click('[data-horse="recall"]');
    assert.equal((await state()).rider.mode, "recall");
    await click('[data-folio="Rider"]');
    await click('[data-part="2"]');
    await click('[data-entry="Stable"]');
    await shot("stalls");
    await click("[data-back]");
    await page.reload();
    await click('[data-map="0"]');
    assert.equal((await state()).rider.mode, "recall");
    await tap("2");
    await click('[data-horse="escort"]');
    await click('[data-id="3"]');
    await page.waitForFunction(() => {
      let s = JSON.parse(localStorage["last-wall-rts-0"]);
      return Math.hypot(s.rider.x - s.squad.x, s.rider.z - s.squad.z) < 10;
    });
    await click('[data-id="0"]');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("mobileReady");
    await tap("b");
    await shot("compactBuild");
    assert.deepEqual(errors, []);
    console.log(
      "In-game stable placement, recruitment, group 2, minimap waypoints, patrol, lure, reload, escort and small screen passed",
    );
  } finally {
    await b.close();
  }
})();
