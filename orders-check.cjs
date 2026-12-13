const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(18000);
    const shot = async (name) => {
      await p.waitForTimeout(250);
      await p.screenshot({ path: "/private/tmp/" + name + ".jpg", quality: 94 });
    };
    const data = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await p.click('[data-map="0"]');
    await p.click('[data-id="0"]');
    await p.keyboard.press("v");
    await p.click('[data-worker="1"]');
    await p.click('[data-worker="3"]', { modifiers: ["Shift"] });
    const checkGroup = async () => {
      const members = p.locator('.workerPin[aria-pressed="true"]');
      await members.nth(1).waitFor();
      assert.deepEqual(
        await members.evaluateAll((pins) => pins.map((pin) => Number(pin.dataset.worker))),
        [1, 3],
      );
    };
    await p.keyboard.press("Control+3");
    await p.keyboard.press("Escape");
    assert.deepEqual((await data()).groups[3], [1, 3]);
    await p.keyboard.press("3");
    await checkGroup();
    const point = async (x, z, extra = false) => {
      const box = await p.locator("#map canvas").boundingBox();
      if (extra) await p.keyboard.down("Shift");
      await p.mouse.click(box.x + box.width * (x / 164 + 0.5), box.y + box.height * (z / 164 + 0.5), {
        button: "right",
      });
      if (extra) await p.keyboard.up("Shift");
    };
    await point(9, 15);
    await point(9, -9, true);
    await p.click('[data-site="2,-2"]', { button: "right", modifiers: ["Shift"] });
    let s = await data();
    assert.equal(s.people[0].orders.length, 2);
    assert.equal(s.people[2].orders[1].site, "2,-2");
    await shot("commands");
    await p.reload();
    await p.click('[data-map="0"]');
    await p.keyboard.press("3");
    await checkGroup();
    await p.click('[data-id="3"]');
    await p.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).delivered.gold >= 24,
      null,
      { timeout: 40000 },
    );
    await p.click('[data-id="0"]');
    await p.keyboard.press("Escape");
    await p.keyboard.press("3");
    await p.keyboard.press("b");
    await p.click('[data-t="Academy"]');
    await p.click('[data-plot="-1,1"]');
    s = await data();
    assert.deepEqual(s.tasks[0].builders, [1, 3]);
    await p.locator('.workerPin[aria-label^="Locate builder"]:visible').first().click();
    assert.match(await p.locator("#notice").textContent(), /Builder [13].*Academy/);
    await shot("builders");
    await p.keyboard.press("Home");
    await p.keyboard.press("Escape");
    await p.click('[data-id="guide"]');
    await shot("manual");
    assert.deepEqual(errors, []);
    console.log(
      "Group hotkeys, queued movement and gathering across reload, delivery, multi-worker assignment and builder location passed.",
    );
  } finally {
    await b.close();
  }
})();
