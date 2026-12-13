const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    const click = (q) => p.click(q),
      press = (k) => p.keyboard.press(k),
      shot = async (name) => {
        await p.waitForTimeout(243);
        await p.screenshot({ path: "/private/tmp/" + name + ".jpg", quality: 94 });
      };
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await press("1");
    await click('[data-formation="divide"]');
    assert.equal((await state()).wing.count, 2);
    assert.equal((await state()).lead, "B");
    await click('[data-pure="1"]');
    await press("1");
    await click('[data-pure="3"]');
    const s = await state();
    assert.equal(s.squad.focus, 3);
    assert.equal(s.wing.focus, 1);
    await click('[data-id="3"]');
    await p.waitForFunction(() => {
      const s = JSON.parse(localStorage["last-wall-rts-0"]);
      return s.squad.x < -25 && s.wing.x > 25;
    });
    await click('[data-id="0"]');
    await press("m");
    await shot("twoSquads");
    await press("z");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("teamPhone");
    const rect = await p.locator("button[data-formation=merge]").boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= 390);
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.reload();
    await click('[data-map="0"]');
    assert.equal((await state()).lead, "B");
    assert.ok((await state()).wing.x > 25);
    await press("z");
    await p.click("#map canvas", { button: "right", position: { x: 76, y: 44 } });
    const moved = await state();
    assert.equal(moved.wing.mode, "move");
    assert.equal(moved.squad.mode, "focus");
    await press("1");
    await press("g");
    await press("Shift+z");
    assert.equal((await state()).wing.mode, "join");
    await click('[data-id="3"]');
    await p.waitForFunction(() => !JSON.parse(localStorage["last-wall-rts-0"]).wing);
    await click('[data-id="0"]');
    assert.equal((await state()).scouts, 4);
    assert.deepEqual(errors, []);
    console.log(
      "Two squad attacks, active squad persistence, minimap command, return to HQ and regroup passed.",
    );
  } finally {
    await b.close();
  }
})();
