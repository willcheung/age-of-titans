const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");

(async () => {
  const { fresh, startWave, nextHit } = await import("../src/sim.mjs");
  const { direct } = await import("../src/village.mjs");
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const shots = process.env.VILLAGER_SHOTS || "/private/tmp";
    const url = process.env.GAME_URL || "file://" + process.cwd() + "/index.html";
    const click = (selector) => p.click(selector);
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const repair = '[data-id="repair"]',
      site = '[data-id="repairSite"]';
    const open = async (s) => {
      await p.goto(url);
      await p.evaluate((s) => {
        localStorage["last-wall-rts-0"] = JSON.stringify(s);
      }, s);
      await click('[data-map="0"]');
    };
    const snap = async (name) => {
      await p.mouse.move(540, 124);
      await p.waitForTimeout(360);
      await p.screenshot({ path: path.join(shots, name + ".jpg"), quality: 94 });
    };
    const paused = async () => click('[data-id="0"]');
    const s = fresh();
    Object.assign(s, {
      time: 31,
      wall: 6,
      wood: 140,
      nextPack: 150,
      nextSiege: 210,
      scars: [
        { x: 2.31, y: 5.13, gate: true, damage: 69, time: 25 },
        { x: -8.7, y: 8.63, gate: false, damage: 25, time: 21 },
      ],
    });
    direct(s, [1, 3, 4], "2,2");
    await open(s);
    await p.keyboard.press("v");
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("#wall").getAttribute("data-health"), "critical");
    assert.match(await p.locator(repair).getAttribute("title"), /North gate .*30% for 25 wood/);
    await snap("wall-critical");
    // Compare the actual parapet at the same clock, viewpoint and seed.
    const north = async () => {
      await p.keyboard.press("h");
      await p.waitForTimeout(320);
      const png = await p.screenshot({ clip: { x: 464, y: 134, width: 512, height: 146 } });
      await p.keyboard.press("h");
      return "data:image/png;base64," + png.toString("base64");
    };
    const ruined = await north();
    await click(repair);
    const reserved = await state();
    assert.equal(reserved.wood, 115);
    assert.equal(reserved.wall, 6);
    assert.equal(reserved.tasks.length, 1);
    assert.equal(reserved.tasks[0].zone.name, "North gate");
    assert.equal(reserved.tasks[0].builders.length, 1);
    assert.ok([2, 5, 6].includes(reserved.tasks[0].builder));
    assert.equal(await p.locator(site).textContent(), "Resume");
    assert.equal(await p.locator("#wall .track span").evaluate((el) => el.style.width), "30%");
    assert.equal(await p.locator("#instructions").isVisible(), false);
    await click("[data-cancel]");
    assert.equal((await state()).wood, 140);
    assert.equal((await state()).tasks.length, 0);
    await p.keyboard.press("v");
    await click('[data-chore="wood"]');
    await click(repair);
    const job = (await state()).tasks[0];
    assert.deepEqual(job.builders, [1, 3, 4]);
    assert.equal(await p.locator('[data-chore="repair"] span').textContent(), "×3");
    assert.equal(await p.locator('[data-resource="wood"] em').textContent(), "0");
    assert.equal(await p.locator(repair).count(), 0);
    await p.reload();
    await click('[data-map="0"]');
    assert.deepEqual((await state()).tasks[0], job);
    await click(site);
    await p.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).tasks[0]?.labor === 3,
    );
    await paused();
    assert.equal((await state()).wall, 6);
    await snap("wall-crew");
    const badge = await p.locator("#flag").boundingBox();
    const task = await p.locator(".task").boundingBox();
    assert.ok(
      Math.abs(task.y - badge.y) >= Math.min(task.height, badge.height) ||
        task.x >= badge.x + badge.width ||
        badge.x >= task.x + task.width,
      "Crew progress should not cover the scout command",
    );
    for (const value of [36, 66, 96, 100]) {
      if (value !== 36) {
        const wood = (await state()).wood;
        await click(repair);
        assert.equal((await state()).wood, wood - 25);
        assert.equal((await state()).tasks.length, 1);
      }
      await click('[data-id="3"]');
      await p.waitForFunction(
        (value) => JSON.parse(localStorage["last-wall-rts-0"]).wall === value,
        value,
      );
      await paused();
      const saved = await state();
      assert.equal(saved.tasks.length, 0);
      assert.equal(
        saved.scars.reduce((n, item) => n + item.damage, 0),
        100 - value,
      );
      assert.equal(
        await p.locator("#wall").getAttribute("data-health"),
        value < 61 ? "damaged" : "sound",
      );
      if (value === 36) {
        assert.equal(await p.locator('[data-resource="wood"] em').textContent(), "3");
        assert.ok(saved.people.filter((w) => w.site === "2,2").every((w) => w.state !== "build"));
      }
    }
    assert.equal(await p.locator(repair).count(), 0);
    await snap("wall-restored");
    await open({ ...s, wall: 100, scars: [] });
    const healthy = await north();
    const changed = await p.evaluate(
      async (urls) => {
        const pixels = async (url) => {
          const picture = new Image();
          picture.src = url;
          await picture.decode();
          const ctx = document.createElement("canvas").getContext("2d");
          ctx.canvas.width = picture.width;
          ctx.canvas.height = picture.height;
          ctx.drawImage(picture, 0, 0);
          return ctx.getImageData(0, 0, picture.width, picture.height).data;
        };
        const [a, b] = await Promise.all(urls.map(pixels));
        let n = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (
            Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
            45
          )
            n++;
        }
        return (n * 4) / a.length;
      },
      [ruined, healthy],
    );
    assert.ok(changed > 0.1, "At 6% the city camera should see pieces missing from the north wall");
    console.log(
      "Single-click repair, refund, selected builders, pause, resume, reload and 6 → 36 → 66 → 96 → 100 passed. North wall pixels changed",
      (100 * changed).toFixed(1) + "%.",
    );
    // A legacy save with no impact history and an imminent Colossal strike.
    // Right-click the near curtain, just west of the south gate, in the city view.
    const siege = fresh();
    Object.assign(siege, { time: 31, wall: 6, wood: 140, nextPack: 300 });
    startWave(siege);
    siege.until += 10 - nextHit(siege);
    await open(siege);
    await p.keyboard.press("v");
    await click('[data-chore="idle"]');
    await p.mouse.click(558, 698, { button: "right" });
    const rescue = await state();
    assert.equal(rescue.wood, 115);
    assert.equal(rescue.tasks[0].type, "Repair");
    assert.deepEqual(rescue.tasks[0].builders, [1, 2, 3, 4]);
    await click('[data-id="3"]');
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).wall === 36);
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).strikes >= 1);
    await paused();
    const afterHit = await state();
    assert.equal(afterHit.wall, 22);
    assert.ok(!afterHit.end);
    assert.equal(afterHit.tasks.length, 0);
    assert.equal(await p.locator("#wall").getAttribute("data-health"), "critical");
    console.log("Right-click assigned four builders. The wall survived the strike at 22%.");
    for (const width of [390, 320]) {
      await p.setViewportSize({ width, height: 844 });
      await open({ ...s, wood: 7 });
      await p.tap(repair);
      assert.match(await p.locator("#notice").textContent(), /Need 18 (timber|wood)/);
      assert.equal((await state()).tasks.length, 0);
      assert.equal((await state()).wood, 7);
      await open({ ...s, wall: 99, scars: [], stun: 4 });
      await p.tap(repair);
      assert.equal(await p.locator("#wall .track span").evaluate((el) => el.style.width), "1%");
      await p.tap(site);
      await p.waitForFunction(() => document.querySelector("#wall").textContent.includes("Stun"));
      assert.ok(await p.locator("#wall").evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      assert.equal((await state()).tasks[0].left, 12);
      await paused();
      await p.tap("[data-cancel]");
      assert.equal((await state()).wood, 140);
    }
    assert.deepEqual(errors, []);
    console.log(
      "Touch repairs, insufficient wood, crew stun, cap at 100%, and narrow screens passed.",
    );
  } finally {
    await browser.close();
  }
})();
