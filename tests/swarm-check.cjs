// Exercise the release bundle using the same controls and storage as the player.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path"),
  os = require("node:os"),
  fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { strains } = require("../src/swarm.mjs");
const start = process.env.GAME_URL || pathToFileURL(path.resolve("index.html")).href;
const dir = process.env.SWARM_SHOTS || path.join(os.tmpdir(), "aot-swarm-check");
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, hasTouch: true });
    p.setDefaultTimeout(22000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (q) => p.click(q);
    const shot = async (name) => {
      await p.mouse.move(3, 3);
      await p.waitForTimeout(245);
      await p.screenshot({ path: path.join(dir, name + ".jpg"), quality: 96 });
    };
    const menu = () => p.waitForSelector("dialog.atlas[open] .packLink");
    const pack = () => p.waitForSelector("dialog.packView[open] canvas");
    const save = () => p.evaluate(() => localStorage["last-wall-rts-0"]);
    const caption = async (i) =>
      assert.equal(await p.textContent(".packTitle h2"), strains[i].name);
    const visibleControls = async (name) => {
      const errors = await p.locator(".packView").evaluate((el) => {
        const items = [...el.querySelectorAll("button, .packTitle h2")];
        const name = (e) => e?.dataset?.pack || e?.dataset?.shot || e?.tagName;
        const fail = [];
        for (const a of items) {
          const r = a.getBoundingClientRect();
          if (
            !r.width ||
            !r.height ||
            r.right > innerWidth + 1 ||
            r.left < -1 ||
            r.bottom > innerHeight + 1 ||
            r.top < -1
          )
            fail.push(name(a) + " clipped " + JSON.stringify(r));
          for (const b of items) {
            if (a === b) continue;
            const s = b.getBoundingClientRect();
            if (
              Math.min(s.right, r.right) - Math.max(s.left, r.left) > 1 &&
              Math.min(s.bottom, r.bottom) - Math.max(s.top, r.top) > 1
            )
              fail.push(name(a) + " over " + name(b));
          }
        }
        return fail;
      });
      assert.deepEqual(errors, [], name + " controls " + errors.join(","));
    };
    await p.goto(start);
    await menu();
    assert.equal(await p.title(), "Age of Titans");
    assert.equal(await p.textContent(".atlas h1"), "Age of Titans");
    assert.equal(await p.locator("[data-map]").count(), 3);
    await p.evaluate(() => document.fonts.ready);
    await shot("atlas");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await click('[data-resource="wood"]');
    await click("#title");
    await menu();
    const before = await save();
    assert.ok(before);
    await click(".packLink");
    await pack();
    await caption(3);
    await visibleControls("desktop");
    await shot("group");
    await p.keyboard.press("Space");
    assert.equal(await p.getAttribute("[data-pack=pause]", "aria-label"), "Play");
    const canvas = p.locator(".packView canvas");
    const a = await canvas.screenshot({ type: "jpeg", quality: 82 });
    await p.waitForTimeout(151);
    const b = await canvas.screenshot({ type: "jpeg", quality: 82 });
    assert.ok(a.equals(b), "model moves while paused");
    await p.mouse.move(696, 395);
    await p.mouse.down();
    await p.mouse.move(774, 459, { steps: 8 });
    await p.mouse.up();
    const c = await canvas.screenshot({ type: "jpeg", quality: 82 });
    assert.ok(!a.equals(c), "drag rotates");
    await p.mouse.wheel(0, -160);
    await p.waitForTimeout(197);
    assert.ok(!c.equals(await canvas.screenshot({ type: "jpeg", quality: 82 })), "wheel zooms");
    await click("[data-shot=group]");
    await p.waitForTimeout(155);
    await p.mouse.move(790, 419);
    await p.mouse.down();
    await p.mouse.move(811, 419, { steps: 21 });
    await p.mouse.up();
    assert.equal(await p.getAttribute("[data-shot=group]", "aria-pressed"), "true", "slow drag");
    await click("[data-shot=group]");
    await p.waitForTimeout(120);
    await p.mouse.click(811, 419);
    assert.equal(await p.getAttribute("[data-shot=body]", "aria-pressed"), "true");
    await caption(3);
    await click("[data-shot=face]");
    for (let n = 0; n < 9; n++) {
      await caption((n + 3) % 9);
      if ([0, 2, 4].includes(n)) await shot("face-" + ((n + 3) % 9));
      await p.keyboard.press("ArrowRight");
    }
    await click("[data-pack=previous]");
    await caption(2);
    await click("[data-shot=run]");
    await click("[data-pack=next]");
    await caption(3);
    await p.keyboard.press("Space");
    await shot("prance");
    await click("[data-shot=group]");
    for (const [width, height] of [
      [1024, 768],
      [844, 390],
      [684, 705],
      [640, 360],
      [390, 844],
      [320, 568],
    ]) {
      await p.setViewportSize({ width, height });
      await shot("swarm-" + width);
      await visibleControls(width + "x" + height);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.tap("[data-pack=pause]");
    await p.waitForSelector('[data-pack="pause"][aria-label="Play"]');
    const portrait = () => canvas.screenshot({ type: "jpeg", quality: 81 });
    const normal = await portrait();
    const cdp = await p.context().newCDPSession(p);
    const fingers = (type, gap) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: gap
          ? [
              { x: 195 - gap, y: 422, id: 1 },
              { x: 195 + gap, y: 422, id: 2 },
            ]
          : [],
      });
    await fingers("touchStart", 33);
    for (const gap of [41, 52, 61, 73, 86]) await fingers("touchMove", gap);
    await fingers("touchEnd", 0);
    await p.waitForTimeout(155);
    assert.equal(
      await p.getAttribute("[data-shot=group]", "aria-pressed"),
      "true",
      "pinch selects no Titan",
    );
    assert.ok(!normal.equals(await portrait()), "pinch zoom");
    await cdp.detach();
    await click("[data-pack=back]");
    await menu();
    await shot("mobile-map");
    await click(".packLink");
    await pack();
    await click("[data-pack=bosses]");
    await p.waitForSelector("[data-entry='7']");
    await p.setViewportSize({ width: 1440, height: 810 });
    await click("[data-part='1']");
    await click("[data-entry=Pure]");
    assert.equal(await p.locator("[data-variant]").count(), 9);
    await click("[data-variant='8']");
    await shot("units");
    await click(".entry [data-pack-open]");
    await pack();
    await caption(8);
    await p.keyboard.press("Escape");
    await menu();
    await click(".packLink");
    await pack();
    await click("[data-pack=fight]");
    await p.waitForSelector("[data-step=drillAction]");
    await click('[data-id="0"]');
    assert.equal(await save(), before);
    assert.equal(await p.locator("[data-pure]").count(), 9);
    assert.equal(await p.locator("[data-pure].mini").count(), 9);
    assert.match(await p.innerText("#agenda"), /Seal north gate/i);
    await shot("north");
    await click("[data-step=drillAction]");
    await p.waitForFunction(() => document.querySelector("#status").textContent.includes("Sealed"));
    await p.locator("[data-pure]").first().click();
    await click('[data-id="3"]');
    const status = () =>
      p.evaluate(() => ({
        ended: !!document.querySelector("dialog[open] [data-id=drillAgain]"),
        wave: document.querySelector("#agenda").textContent,
        hint: document.querySelector("[data-step=drillAction]")?.textContent ?? "",
        count: document.querySelectorAll("[data-pure]").length,
      }));
    const started = Date.now();
    let second = false,
      regroup = false,
      seen = false;
    while (Date.now() - started < 115000) {
      const v = await status();
      if (v.ended) break;
      if (/Wave 2/i.test(v.wave)) second = true;
      if (v.hint.startsWith("Regroup")) regroup = true;
      if (/^(ODM|Hunt|Dodge|Regroup)/.test(v.hint))
        await p.evaluate(() => document.querySelector("[data-step=drillAction]")?.click());
      if (!seen && v.count < 9) {
        seen = true;
        await shot("engaged");
      }
      await p.waitForTimeout(85);
    }
    await p.waitForSelector("dialog[open] [data-id=drillAgain]", { timeout: 5000 });
    await shot("report");
    console.log(await p.locator(".drilling").innerText());
    assert.ok(second && regroup && seen, "played both waves");
    assert.match(await p.textContent("dialog h2"), /Drill cleared/);
    assert.match(await p.textContent(".drilling"), /18 \/ 18 Titans down/);
    assert.ok((await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-drills"])[8])) >= 2);
    assert.equal(await save(), before);
    await click("dialog [data-id=drillAgain]");
    await click('[data-id="0"]');
    assert.match(await p.innerText("#agenda"), /Seal north gate/i);
    await click("#agenda [data-id=drillReport]");
    await click("dialog [data-id=drillRoster]");
    await pack();
    await click("[data-pack=back]");
    await click("dialog [data-id=drillExit]");
    await menu();
    assert.equal(await save(), before);
    await p.goto(start + "#swarm");
    await pack();
    await caption(3);
    await p.reload();
    await pack();
    await caption(3);
    await click("[data-pack=back]");
    await menu();
    await click('[data-map="0"]');
    await p.waitForSelector("#resources");
    const result = JSON.parse(await save());
    assert.equal(result.drill, undefined);
    assert.deepEqual(result.people, JSON.parse(before).people);
    assert.deepEqual(errors, []);
    console.log(
      "Age of Titans title, nine variants, paused poses, mouse, keyboard, touch gestures, phone layouts, two played waves, stars, retries, #swarm and untouched campaign passed.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
