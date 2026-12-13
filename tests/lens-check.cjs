const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const { fresh, startWave, command, tick } = await import("../src/sim.mjs");
  const { boss } = await import("../src/frontier.mjs");
  const game = process.env.GAME_URL || pathToFileURL(path.resolve("index.html")).href;
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 820 } }),
      errors = [];
    p.setDefaultTimeout(22000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(0, 256));
      }
    });
    const key = (k) => p.keyboard.press(k);
    const shot = async (n) => {
      await p.waitForTimeout(169);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 95 });
    };
    const speed = async (n) =>
      assert.equal(await p.getAttribute("#clock .active", "data-id"), String(n));
    const lens = async (v) => assert.equal(await p.getAttribute("#lens", "aria-pressed"), String(v));
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem("last-wall-rts-0")));

    await p.goto(game);
    await p.click(".openGuide");
    await p.click('[data-entry="5"]');
    await p.click('[data-drill="5"]');
    await p.click('[data-id="0"]');
    await key("j");
    await lens(true);
    await speed(0);
    await p.mouse.move(690, 460);
    await p.keyboard.down("Alt");
    await p.mouse.down();
    await p.mouse.move(848, 506, { steps: 6 });
    await p.mouse.up();
    await p.keyboard.up("Alt");
    await p.mouse.wheel(0, -219);
    await lens(true);
    await shot("cartLook");
    await key("m");
    await lens(false);
    await key("m");
    await lens(true);
    await key("h");
    await key("j");
    await lens(false);
    await key("j");
    await lens(true);
    await key("h");
    await lens(true);
    await key("k");
    await speed(0);
    await key("Space");
    await speed(0.25);
    await key("Space");
    await speed(0);
    await key("Space");
    await speed(0.25);
    await key("k");
    await speed(1);
    await key("Space");
    await key("c");
    await lens(false);
    await key("c");
    await lens(false);
    assert.equal(await state(), null, "Drill didn't alter the campaign");
    await p.reload();
    const s = fresh();
    s.sequence = [1, 0, 2, 3, 4, 5, 6, 7];
    s.time = 14.061;
    s.pures = [];
    startWave(s);
    s.until = 3.34;
    Object.assign(s.squad, { ...boss(s), air: 1 });
    command(s, "boss");
    tick(s, 0.001);
    s.squad.counter = 0.561;
    await p.evaluate((t) => localStorage.setItem("last-wall-rts-0", JSON.stringify(t)), s);
    await p.click('[data-map="0"]');
    await speed(0);
    await p.click("#lens");
    await lens(true);
    await p.waitForSelector("#duel.warn");
    // Step only the game's frame callbacks. Keep the actual DOM and pointer
    // events live so a button replacement can be caught between down and up.
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          const raf = requestAnimationFrame.bind(window);
          raf(() => {
            let handlers = [];
            window.requestAnimationFrame = (fn) => handlers.push(fn);
            raf((t) => {
              window.advance = (ms) => {
                const list = handlers;
                handlers = [];
                t += ms;
                for (const fn of list) fn(t);
                if (!list.length) throw Error("Lost game frame");
              };
              resolve();
            });
          });
        }),
    );
    const advance = (ms) => p.evaluate((ms) => window.advance(ms), ms);
    const evade = p.locator("#duel [data-id=evade]");
    const rect = await evade.boundingBox();
    await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await key("Space");
    await p.mouse.down();
    await advance(235);
    assert.match(await evade.innerText(), /Evade now/i);
    await p.mouse.up();
    assert.ok((await state()).squad.evade > 1.48, "A held click reached the new dodge window");
    await advance(182);
    await advance(163);
    await advance(79);
    assert.match(await evade.innerText(), /Riposte/i);
    await key("Space");
    await speed(0);
    assert.equal((await state()).squad.wounds, 0);
    await shot("riposte");
    for (const [w, h] of [
      [320, 806],
      [390, 806],
      [650, 806],
      [844, 390],
      [1180, 806],
    ]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(121);
      await advance(20);
      const r = await p.locator("#duel").boundingBox();
      assert.ok(r.x >= 0 && r.x + r.width <= w, "Dodge UI in bounds at " + w);
      if (w <= 760 || h < 520) {
        assert.equal(await p.locator("#agenda").isVisible(), false);
        for (const sel of [
          "#lens",
          "#launch",
          "#tactic",
          "#title",
          "#duel [data-id=evade]",
          '#clock [data-id="0"]',
        ]) {
          assert.ok(
            await p.locator(sel).evaluate((node) => {
              const r = node.getBoundingClientRect();
              return node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
            }),
            sel + " uncovered at " + w,
          );
        }
        if (w === 320 || w === 844) {
          await advance(20);
          await shot(w === 320 ? "ripostePhone" : "riposteWide");
        }
      }
    }
    await key("Space");
    for (let i = 0; i < 14; i++) await advance(150);
    await key("Space");
    assert.ok(
      (await state()).squad.run.slots.some((x) => x.returned),
      "A scout completed its enhanced pass",
    );
    await key("h");
    await advance(16);
    await shot("returnCut");
    assert.deepEqual(errors, []);
    console.log(
      "Close view, orbit, map and follow restore, quarter speed, pause, held evade click, 1.5× return pass and compact HUD passed.",
    );
  } finally {
    await b.close();
  }
})();
