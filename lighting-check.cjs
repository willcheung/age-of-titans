const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1344, height: 828 } });
    const errors = [];
    p.setDefaultTimeout(15000);
    const error = (m) => {
      if (errors.length < 5) console.error(m.slice(0, 840));
      errors.push(m);
    };
    p.on("pageerror", (e) => error(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /GL_INVALID|FRAMEBUFFER_INCOMPLETE/.test(m.text())) error(m.text());
    });
    const click = (q) => p.click(q),
      shot = async (name) => {
        await p.waitForTimeout(224);
        await p.screenshot({ path: "/private/tmp/" + name + ".jpg", quality: 96 });
      };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    for (const lit of [true, false, true]) {
      await p.keyboard.press("h");
      await shot("light" + Number(lit));
      await p.keyboard.press("h");
      await p.keyboard.press("i");
      await click('[data-entry="7"]');
      await click('[data-view="pause"]');
      await click('[data-view="closeup"]');
      await shot("litHammer" + Number(lit));
      await p.keyboard.press("Escape");
      await click('[data-id="settings"]');
      const opt = p.locator('[data-option="lighting"]');
      assert.equal(await opt.getAttribute("aria-pressed"), String(lit));
      await opt.click();
      await click('[data-id="close"]');
    }
    await p.reload();
    await click('[data-map="0"]');
    await click('[data-id="settings"]');
    assert.equal(await p.getAttribute('[data-option="lighting"]', "aria-pressed"), "false");
    await click('[data-option="lighting"]');
    await click('[data-id="close"]');
    for (const [width, height] of [
      [900, 1140],
      [1084, 704],
      [1824, 1193],
      [390, 680],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(190);
      const gl = await p.evaluate(() =>
        document.querySelector("#world").getContext("webgl2").getError(),
      );
      assert.equal(gl, 0);
    }
    assert.equal(errors.length, 0);
    console.log("Game and guide lighting on/off, stored setting, resize and framebuffer checks passed.");
  } finally {
    await b.close();
  }
})();
