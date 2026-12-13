const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (selector, options) => p.click(selector, options);
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const speed = (v) => click('[data-id="' + v + '"]');
    const site = async (x, z, key) => {
      await p.keyboard.press("Home");
      const box = await p.locator("#map canvas").boundingBox();
      await p.mouse.click(box.x + box.width * (x / 164 + 0.5), box.y + box.height * (z / 164 + 0.5));
      await p.mouse.move(720, 450);
      await p.waitForTimeout(180);
      await p.mouse.wheel(0, -1610);
      await p.waitForTimeout(430);
      await p.keyboard.press("h");
      await p.waitForTimeout(200);
      await p.screenshot({
        path: "/private/tmp/" + key + ".jpg",
        clip: { x: 246, y: 74, width: 948, height: 662 },
        quality: 95,
      });
      await p.keyboard.press("h");
    };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await speed(0);
    await site(-12, 6, "wheatField");
    await site(-18, 12, "berryPatch");
    await site(12, -12, "fullMine");
    await p.keyboard.press("Home");
    await p.keyboard.press("Control+Period");
    assert.equal(await p.locator('[data-chore="idle"][aria-pressed="true"] span').textContent(), "×6");
    await p.waitForFunction(() => document.querySelectorAll(".workerPin.chosen").length === 6);
    await click('[data-site="2,-2"]', { button: "right" });
    assert.ok((await state()).people.every((w) => w.site === "2,-2"));
    await speed(3);
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).veins["2,-2"] <= 164);
    await speed(0);
    const carry = await state();
    assert.ok(
      carry.veins["2,-2"] &&
        carry.veins["2,-2"] + carry.delivered.gold + carry.people.reduce((sum, w) => sum + w.load, 0) ===
          480,
    );
    await p.reload();
    await click('[data-map="0"]');
    assert.equal((await state()).veins["2,-2"], carry.veins["2,-2"]);
    await site(12, -12, "lowMine");
    await p.keyboard.press("Home");
    await speed(3);
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).delivered.gold >= 480);
    await speed(0);
    const done = await state();
    assert.equal(done.plots["2,-2"], undefined);
    assert.ok(done.people.every((w) => w.load === 0 && w.state === "idle"));
    assert.equal(await p.locator('[data-site="2,-2"]:visible').count(), 0);
    await p.keyboard.press("b");
    await click('[data-t="Homes"]');
    await click('[data-plot="2,-2"]');
    assert.ok((await state()).tasks.some((j) => j.key === "2,-2" && j.type === "Homes"));
    // View the same farm with the production research active.
    await p.reload();
    await p.evaluate(() => {
      const s = JSON.parse(localStorage["last-wall-rts-0"]);
      s.projects.Irrigation = true;
      localStorage["last-wall-rts-0"] = JSON.stringify(s);
    });
    await click('[data-map="0"]');
    await site(-12, 6, "channels");
    assert.deepEqual(errors, []);
    console.log(
      "Six miners returned all 480 gold through a reload. Site cleared and reused for housing.",
    );
  } finally {
    await browser.close();
  }
})();
