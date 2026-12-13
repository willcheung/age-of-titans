const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1400, height: 870 }, hasTouch: true }),
      errors = [];
    p.setDefaultTimeout(15000);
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
    // Read the viewport polygon the game draws on its minimap, without exposing game internals.
    await p.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype;
      let path = [];
      for (const name of ["moveTo", "lineTo", "closePath"]) {
        const original = draw[name];
        draw[name] = function (...args) {
          if (this.canvas.parentElement?.id === "map") {
            if (name === "moveTo") path = [];
            if (name === "closePath" && path.length === 8) window.polygon = path.slice();
            else path.push(...args);
          }
          return original.apply(this, args);
        };
      }
    });
    const shot = async (n) => p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 94 });
    const poly = () =>
      p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.polygon))),
          ),
      );
    const key = (k) => p.keyboard.press(k);
    const difference = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const width = (a) => Math.hypot(a[4] - a[6], a[5] - a[7]);
    const parked = async (a) => assert.ok(difference(await poly(), a) < 0.01, "previous view restored");
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await p.click('[data-map="0"]');
    await p.click('[data-id="0"]');
    await key("Control+Period");
    assert.equal(await p.locator('[data-chore="idle"][aria-pressed="true"] span').textContent(), "×6");
    await p.waitForFunction(() => document.querySelectorAll(".workerPin.chosen").length === 6);
    await key("Escape");
    await key("Home");
    const initial = await poly();
    const drag = async () => {
      await p.mouse.move(438, 579);
      await p.mouse.down();
      await p.mouse.move(657, 657, { steps: 7 });
      await p.mouse.up();
    };
    await drag();
    const dragged = await poly();
    assert.ok(difference(initial, dragged) > 15);
    assert.ok(Math.abs(width(initial) - width(dragged)) < 0.1, "drag must not spin or zoom");
    await key("c");
    await key("m");
    await key("m");
    await key("c");
    await parked(dragged);
    await key("m");
    await key("m");
    await parked(dragged);
    await key("c");
    await poly();
    await p.keyboard.down("KeyD");
    await p.waitForTimeout(450);
    await p.keyboard.up("KeyD");
    assert.ok(width(await poly()) < 0.52 * width(initial), "follow breakout did not snap back");
    await key("Home");
    await key("h");
    assert.equal(await p.isVisible("#dock"), false);
    await shot("clearView");
    await key("Escape");
    assert.ok(await p.isVisible("#dock"));
    await p.click('[data-id="settings"]');
    for (const option of ["nature", "edge", "shake"]) await p.click('[data-option="' + option + '"]');
    await shot("options");
    await p.click('[data-id="close"]');
    await p.mouse.move(1397, 320);
    await p.waitForTimeout(600);
    const scrolled = await poly();
    await p.mouse.move(500, 450);
    assert.ok(difference(initial, scrolled) > 2, "optional edge scrolling");
    await p.reload();
    await p.click('[data-map="0"]');
    await p.click('[data-id="settings"]');
    for (const option of ["nature", "edge", "shake"]) {
      const btn = p.locator('[data-option="' + option + '"]');
      assert.equal(await btn.getAttribute("aria-pressed"), String(option === "edge"));
      await btn.click();
    }
    await p.click('[data-id="close"]');
    await key("Home");
    await key("b");
    await p.click('[data-t="Farm"]');
    const cdp = await p.context().newCDPSession(p);
    const fingers = (type, gap) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: gap
          ? [
              { x: 690 - gap, y: 412, id: 1 },
              { x: 690 + gap, y: 412, id: 2 },
            ]
          : [],
      });
    await fingers("touchStart", 63);
    for (const gap of [76, 92, 107, 125, 152]) await fingers("touchMove", gap);
    await fingers("touchEnd", 0);
    assert.ok(width(await poly()) < 0.74 * width(initial), "pinch zoom");
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]).tasks.length),
      0,
      "no unintentional placement",
    );
    await key("Escape");
    await p.click("#title");
    await p.click(".openGuide");
    await p.click('[data-entry="7"]');
    await p.click('[data-drill="7"]');
    await p.click('[data-id="0"]');
    await p.click("#battle");
    await drag();
    const prior = await poly();
    await p.click("#battle");
    await poly();
    await p.click("#battle");
    await parked(prior);
    await p.setViewportSize({ width: 360, height: 820 });
    await key("m");
    await poly();
    await shot("mapPhone");
    assert.deepEqual(errors, []);
    console.log(
      "Drag, follow, map and battle return, idle shortcut, hidden HUD, edge preference and touch zoom passed.",
    );
  } finally {
    await browser.close();
  }
})();
