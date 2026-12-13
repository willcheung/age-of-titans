const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(20000);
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
    const snap = async (n) => {
      await p.waitForTimeout(245);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 95 });
    };
    const home = process.env.GAME_URL || "file://" + process.cwd() + "/index.html";
    await p.goto(home);
    for (const [phase, name, marker] of [
      [4, "Crystal bridge", "Bridge ·"],
      [5, "Root crown", "Tower bound"],
    ]) {
      await p.click(".openGuide");
      await p.click('[data-entry="7"]');
      await p.click('[data-forge="' + phase + '"]');
      assert.ok((await p.innerText(".drillHint")).includes(name));
      await p.click('[data-drill="7"]');
      await p.click('[data-id="3"]');
      await p.waitForFunction(
        (name) => document.querySelector("#objective").textContent.includes(name),
        name,
      );
      await p.waitForFunction(
        (mark) =>
          [...document.querySelectorAll(".raidTarget")].some(
            (el) => !el.hidden && el.textContent.includes(mark),
          ),
        marker,
      );
      if (phase === 4)
        await p.waitForFunction(() =>
          [...document.querySelectorAll(".raidTarget")].some((el) =>
            /Bridge · [56]s/.test(el.textContent),
          ),
        );
      await p.keyboard.press("Space");
      await snap("cast" + phase);
      await p.keyboard.press("h");
      await snap("cinema" + phase);
      await p.keyboard.press("h");
      await p.click('[data-id="drillExit"]');
    }
    const { fresh, tick, startWave, command } = await import("../src/sim.mjs");
    const { planConstruct } = await import("../src/hardening.mjs");
    const west = fresh();
    west.time = 54;
    west.sequence = [7, 0, 1, 2, 3, 4, 5, 6];
    west.pures = west.pures.slice(0, 3);
    west.pures.forEach((v, i) => Object.assign(v, { x: -18 - i * 3, z: -41 - i * 2 }));
    west.hp = west.max = 760;
    startWave(west);
    west.strikes = 1;
    west.until = -7.11;
    planConstruct(west);
    command(west, "boss");
    tick(west, 0.01);
    assert.equal(west.tactic.plan.side, -1);
    await p.evaluate((s) => localStorage.setItem("last-wall-rts-0", JSON.stringify(s)), west);
    await p.click('[data-map="0"]');
    await p.click("#battle");
    await p.waitForTimeout(898);
    await p.waitForSelector('.raidTarget:has-text("Northwest bridge")');
    await snap("westGrowing");
    await p.click('[data-id="1"]');
    await p.waitForFunction(() =>
      JSON.parse(localStorage["last-wall-rts-0"]).pures.some((a) => a.crossing > 0.387),
    );
    await p.keyboard.press("Space");
    await snap("westBridge");
    const state = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    assert.ok(state.bridge.side === -1 && state.pures.some((a) => a.x < 0 && a.y > 11));
    await p.reload();
    await p.click('[data-map="0"]');
    await p.click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).breaches > 0);
    await p.click('[data-id="0"]');
    // Station a villager at the proposed landing and use the actual map order.
    Object.assign(west.people[0], { x: -15, z: -18 });
    const replace = (state) => localStorage.setItem("last-wall-rts-0", JSON.stringify(state));
    await p.reload();
    await p.evaluate(replace, west);
    await p.click('[data-map="0"]');
    await p.click("#battle");
    await p.click(".bridgeTag[data-response]");
    const queued = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    assert.ok(queued.tasks.some((j) => j.key === "-3,-3" && j.type === "Wall" && j.builder === 1));
    assert.equal(queued.wood, west.wood - 10);
    await p.click('[data-id="1"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).strikes >= 2);
    await p.click('[data-id="0"]');
    const prevented = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    assert.equal(prevented.plots["-3,-3"], "Wall");
    assert.ok(!prevented.bridge && !prevented.breaches);
    assert.deepEqual(errors, []);
    console.log(
      "War Hammer drills, tower suppression, a live western arch, reload, street landing and one-click wall denial passed.",
    );
  } finally {
    await browser.close();
  }
})();
