const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    p.setDefaultTimeout(14000);
    const shot = async (name) => {
      await p.waitForTimeout(600);
      await p.screenshot({ path: "/private/tmp/" + name + ".jpg" });
    };
    const click = (q) => p.click(q),
      state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    await p.goto("file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-tab="Train"]');
    await click('[data-t="Recruit"]');
    await click('[data-t="Worker"]');
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).scouts === 5);
    await click('[data-id="0"]');
    assert.equal((await state()).workers, 7);
    await click('[data-tab="Build"]');
    await click('[data-t="Academy"]');
    await p.click('[data-plot="-1,1"]', { modifiers: ["Shift"] });
    await click('[data-plot="1,2"]');
    assert.equal((await state()).tasks.length, 2);
    await click('[data-id="3"]');
    await p.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).plots["1,2"] === "Academy",
    );
    await click('[data-id="0"]');
    await p.reload();
    await p.evaluate(() => {
      let s = JSON.parse(localStorage["last-wall-rts-0"]);
      Object.assign(s, { wall: 62, gold: 999, wood: 777, science: 235, broken: { "-1,1": true } });
      s.plots["8,0"] = s.plots["-8,0"] = "Outpost";
      s.pures = s.pures.filter((p) => p.zone === 2);
      localStorage["last-wall-rts-0"] = JSON.stringify(s);
    });
    await click('[data-map="0"]');
    await click('[data-id="repair"]');
    assert.equal((await state()).wall, 62);
    assert.equal((await state()).wood, 752);
    assert.equal(await p.locator('[data-id="repairSite"]').textContent(), "Resume");
    assert.equal((await state()).tasks[0].type, "Repair");
    await shot("crew");
    await p.reload();
    await click('[data-map="0"]');
    await p.waitForSelector("[data-cancel]");
    assert.equal((await state()).tasks[0].type, "Repair");
    assert.equal((await state()).wall, 62);
    await click('[data-plot="-1,1"]');
    await click('[data-t="Restore"]');
    await click('[data-tab="Research"]');
    await click('[data-t="Advance"]');
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).wall === 92);
    assert.equal((await state()).era, 1);
    assert.deepEqual((await state()).broken, {});
    await click('[data-t="Advance"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).era === 2);
    await click('[data-id="0"]');
    await shot("newmetro");
    await p.reload();
    await p.evaluate(() => {
      let s = JSON.parse(localStorage["last-wall-rts-0"]);
      s.nextSiege = s.time + 0.7;
      localStorage["last-wall-rts-0"] = JSON.stringify(s);
    });
    await click('[data-map="0"]');
    await click('[data-id="1"]');
    await click("#battle");
    await shot("newtitan");
    await click('[data-id="3"]');
    await p.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).squad.target === -1,
      null,
      { timeout: 45000 },
    );
    await click("#launch");
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).wave === 1, null, {
      timeout: 30000,
    });
    await click('[data-id="0"]');
    assert.deepEqual(errors, []);
    console.log("Training, shift build, both repairs, both ages, battle and reload passed");
  } finally {
    await b.close();
  }
})();
