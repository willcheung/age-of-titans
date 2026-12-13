const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text());
        errors.push(m.text());
      }
    });
    p.setDefaultTimeout(11000);
    const shot = async (n) => {
        await p.waitForTimeout(600);
        await p.screenshot({ path: "/private/tmp/" + n + ".jpg" });
      },
      click = (q) => p.click(q),
      state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto("file://" + process.cwd() + "/index.html");
    await shot("landing");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await shot("rts");
    assert.equal(await p.isVisible("aside"), false);
    await p.keyboard.press("m");
    await shot("wide");
    await p.keyboard.press("m");
    await click('[data-tab="Build"]');
    await shot("build");
    await click('[data-t="Mill"]');
    await shot("place");
    await click('[data-plot="-1,1"]');
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).plots["-1,1"] === "Mill");
    await click('[data-id="0"]');
    await click('[data-tab="Build"]');
    await click('[data-t="Wall"]');
    await p.mouse.move(581, 139);
    await p.mouse.down();
    await p.mouse.move(806, 139, { steps: 5 });
    await shot("dragline");
    await p.mouse.up();
    const line = (await state()).tasks[0]?.line;
    assert.ok(line.length >= 2);
    await shot("walljob");
    await click('[data-id="3"]');
    await p.waitForFunction(
      (keys) => keys.every((k) => JSON.parse(localStorage["last-wall-rts-0"]).plots[k] === "Wall"),
      line,
      { timeout: 30000 },
    );
    await click('[data-id="0"]');
    await shot("newwall");
    await click('[data-gate="3"]');
    assert.ok((await state()).gates[3]);
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).breaches > 0, null, {
      timeout: 35000,
    });
    await shot("raid");
    await click('[data-id="0"]');
    await click("#title");
    await click('[data-map="1"]');
    await shot("frost");
    await click("#title");
    await click('[data-map="2"]');
    await shot("amber");
    await click("#title");
    await click('[data-map="0"]');
    assert.ok((await state()).gates[3]);
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("phone");
    await click("#title");
    await shot("phoneSelect");
    assert.deepEqual(errors, []);
    console.log("Map select, building, gate and map saves passed");
  } finally {
    await b.close();
  }
})();
