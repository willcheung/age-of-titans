const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const { fresh, startWave, tick, command, nextHit } = await import("../src/sim.mjs");
  const { boss } = await import("../src/frontier.mjs");
  const { strength } = await import("../src/campaign.mjs");
  try {
    const page = await b.newPage({ viewport: { width: 1360, height: 820 } }),
      errors = [];
    page.setDefaultTimeout(16000);
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text());
      }
    });
    const key = "last-wall-rts-0";
    const launch = async (s) => {
      await page.reload();
      await page.evaluate(
        ({ key, s }) => {
          localStorage[key] = JSON.stringify(s);
        },
        { key, s },
      );
      await page.click('[data-map="0"]');
    };
    const state = () => page.evaluate((k) => JSON.parse(localStorage[k]), key);
    const shot = async (n) => {
      await page.waitForTimeout(350);
      await page.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 93 });
    };
    await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await page.click(".openGuide");
    await page.click('[data-entry="7"]');
    for (let i = 0; i < 6; i++) {
      await page.click('[data-forge="' + i + '"]');
      assert.ok((await page.locator(".forging").textContent()).length > 23);
      await page.waitForTimeout(2100);
      await shot("spell" + i);
    }
    await page.click('[data-entry="1"]');
    await page.click('[data-demo="walk"]');
    await page.locator(".viewer canvas").hover();
    await page.mouse.down();
    await page.mouse.move(295, 429, { steps: 6 });
    await page.mouse.up();
    await shot("walkStudy");
    await page.click("[data-back]");
    const s = fresh();
    s.wave = 7;
    s.time = 24;
    Object.assign(s.plots, { "-6,0": "Outpost", "0,6": "Outpost", "6,0": "Outpost" });
    s.hp = s.max = strength(s);
    startWave(s);
    s.until = -3.1;
    command(s, "boss");
    Object.assign(s.squad, boss(s));
    tick(s, 0.03);
    await launch(s);
    await page.click("#battle");
    await shot("crystal");
    assert.ok((await page.locator("#tactic").textContent()).includes("Sever"));
    await page.keyboard.press("q");
    assert.equal((await state()).squad.gas, 92);
    await shot("severed");
    await page.keyboard.press("l");
    await shot("rank");
    await page.click('[data-promotion="Rescue"]');
    await page.reload();
    await page.click('[data-map="0"]');
    assert.deepEqual((await state()).perks, ["Rescue"]);
    assert.ok((await state()).tactic.exposed > 5);
    await page.keyboard.press("Space");
    await page.waitForFunction((k) => JSON.parse(localStorage[k]).strikes === 1, key);
    await page.click('[data-id="0"]');
    assert.equal((await state()).wall, 100);
    assert.equal((await state()).stun, 0);
    s.hp = 0.1;
    await launch(s);
    await page.keyboard.press("Space");
    await page.click('[data-id="tour"]');
    const t = await state();
    assert.equal(t.tour, 1);
    assert.equal(t.wave, 0);
    assert.equal(t.hp, 244);
    assert.equal(t.sequence[0], 1);
    assert.deepEqual(errors, []);
    console.log(
      "Construct previews, campaign shortcuts, saved perks, live sever, victory and new tour passed",
    );
  } finally {
    await b.close();
  }
})();
