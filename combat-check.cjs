const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(18000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    const click = (q) => p.click(q);
    const shot = async (n) => {
      await p.waitForTimeout(430);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg" });
    };
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto("file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    // Place directly in the northern clearing without claiming any land.
    await p.mouse.click(760, 128);
    await click('[data-t="Farm"]');
    const site = (await state()).tasks[0].key;
    assert.ok(Number(site.split(",")[1]) <= -6);
    await click('[data-id="1"]');
    await p.mouse.move(760, 128);
    await p.mouse.wheel(0, -1020);
    await shot("workers");
    await p.keyboard.press("Home");
    await click('[data-id="0"]');
    await click('[data-pure="1"]');
    await p.keyboard.press("c");
    await click('[data-id="1"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).squad.target > 0);
    await click('[data-id="0"]');
    await shot("engage");
    await p.keyboard.press("e");
    assert.ok((await state()).squad.evade > 0);
    await click('[data-id="order"]');
    await click('[data-id="1"]');
    await shot("rush");
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).kills > 0);
    await p.keyboard.press("Home");
    await click('[data-id="0"]');
    await shot("after");
    assert.deepEqual(errors, []);
    console.log("Direct outside construction, scout follow, combat, rush and kill passed");
  } finally {
    await browser.close();
  }
})();
