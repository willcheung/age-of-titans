const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(20000);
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
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const click = (q, options) => p.click(q, options);
    const shot = async (n) => {
      await p.waitForTimeout(225);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 91 });
    };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    const { fresh } = await import("../src/sim.mjs");
    const data = fresh();
    data.plots["0,-1"] = "Academy";
    data.science = 60;
    data.wood = 115;
    data.food = 170;
    data.broken["-2,0"] = true;
    data.time = 12;
    await p.evaluate((s) => {
      localStorage["last-wall-rts-0"] = JSON.stringify(s);
    }, data);
    await click('[data-map="0"]');
    await p.keyboard.press("y");
    await shot("trade");
    await click('[data-give="food"][data-get="wood"]');
    const t = await state();
    assert.equal(t.wood, 138);
    assert.equal(t.food, 130);
    await p.keyboard.press("Escape");
    await p.keyboard.press("r");
    await click('[data-t="Handcarts"]');
    await click('[data-t="Irrigation"]');
    await shot("projects");
    await p.keyboard.press("v");
    await click('[data-worker="1"]');
    await click('[data-worker="2"]', { modifiers: ["Shift"] });
    await click('[data-plot="-2,0"]', { button: "right" });
    assert.deepEqual((await state()).tasks.at(-1).builders, [1, 2]);
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).projects.Irrigation);
    await click('[data-id="0"]');
    assert.equal((await state()).broken["-2,0"], undefined);
    await click('[data-worker="3"]');
    await click('[data-site="-3,-1"]', { button: "right" });
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).people[2].load > 0);
    await click('[data-id="0"]');
    assert.equal((await state()).people[2].load, 18);
    await shot("freight");
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).delivered.wood > 0);
    await click('[data-id="0"]');
    await p.reload();
    await click('[data-map="0"]');
    const saved = await state();
    assert.equal(saved.trades, 1);
    assert.ok(saved.projects.Handcarts);
    assert.ok(saved.projects.Irrigation);
    assert.equal(saved.delivered.wood, 18);
    assert.deepEqual(errors, []);
    console.log(
      "Market order, paired crew repair, academy queue, handcart haul and saved upgrades passed.",
    );
  } finally {
    await browser.close();
  }
})();
