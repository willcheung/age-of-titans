const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.setDefaultTimeout(13000);
    const click = (q) => p.click(q),
      state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto("file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await p.keyboard.press("1");
    await p.mouse.click(660, 590);
    assert.equal((await state()).squad.mode, "move");
    await click('[data-id="0"]');
    await p.keyboard.down("Shift");
    await p.mouse.click(911, 572);
    await p.keyboard.up("Shift");
    assert.equal((await state()).squad.queue.length, 1);
    await p.keyboard.press("g");
    assert.equal((await state()).squad.mode, "guard");
    await p.mouse.click(850, 580, { button: "right" });
    let point = (await state()).squad.point;
    await p.mouse.move(630, 510);
    await p.mouse.down();
    await p.mouse.move(900, 530, { steps: 8 });
    await p.mouse.up();
    await p.mouse.click(850, 580, { button: "right" });
    assert.notDeepEqual((await state()).squad.point, point);
    await click('[data-id="rotate"]');
    await click('[data-id="view"]');
    if (!(await p.isVisible('[data-id="sweep"]'))) await click('[data-tab="Scouts"]');
    await click('[data-id="sweep"]');
    assert.ok((await state()).squad.zone >= 0);
    await click('[data-id="reset"]');
    await p.setViewportSize({ width: 390, height: 844 });
    await click('[data-tab="Build"]');
    await click('[data-t="Homes"]');
    await click('[data-plot="-1,1"]');
    assert.equal((await state()).tasks[0].type, "Homes");
    await click("[data-cancel]");
    assert.equal((await state()).tasks.length, 0);
    assert.deepEqual(errors, []);
    console.log("Move, queue, return, camera, sweep, mobile build and refund passed");
  } finally {
    await b.close();
  }
})();
