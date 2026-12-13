const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(24000);
    const errors = [];
    p.on("response", (r) => {
      if (r.status() >= 400) console.log("bad", r.url().substring(0, 90));
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.error(m.text().slice(0, 230));
      }
    });
    const shot = async (name) => {
      await p.waitForTimeout(340);
      await p.screenshot({ path: "/private/tmp/pair" + name + ".jpg", quality: 94 });
    };
    await p.goto("http://127.0.0.1:4176/");
    await p.locator("#loading").waitFor({ state: "hidden" });
    assert.equal(await p.inputValue("#form"), "5");
    assert.equal(await p.getAttribute("#closeup", "aria-pressed"), "true");
    assert.match(await p.textContent("section:nth-child(2) aside small"), /six barrels/);
    await shot("Guide");
    await p.click("#play");
    await p.click("#wipe");
    const divider = p.locator("#divider");
    assert.equal(await divider.getAttribute("aria-valuenow"), "50");
    const handle = await divider.boundingBox();
    await p.mouse.move(handle.x + handle.width / 2, handle.y + handle.height * 0.76);
    await p.mouse.down();
    await p.mouse.move(360, 400, { steps: 5 });
    await p.mouse.up();
    assert.equal(await divider.getAttribute("aria-valuenow"), "25");
    await divider.focus();
    await p.keyboard.press("ArrowRight");
    assert.equal(await divider.getAttribute("aria-valuenow"), "30");
    await p.keyboard.press("End");
    assert.equal(await divider.getAttribute("aria-valuenow"), "100");
    await p.keyboard.press("Home");
    assert.equal(await divider.getAttribute("aria-valuenow"), "0");
    await p.dblclick("#divider", { position: { x: 37, y: 110 } });
    assert.equal(await divider.getAttribute("aria-valuenow"), "50");
    await shot("Slider");
    await p.click("#wipe");
    assert.ok(await divider.isHidden());
    await p.click("#demonstrate");
    await p.waitForFunction(
      () => document.querySelector("#help").textContent.includes("30 food"),
      null,
      { timeout: 50000 },
    );
    assert.equal(await p.textContent("#play"), "Play");
    assert.match(await p.textContent("section:nth-child(1) aside small"), /disappears/);
    await shot("Cargo");
    await p.click("#play");
    assert.doesNotMatch(await p.textContent("#help"), /30 food/);
    assert.match(await p.textContent("section:nth-child(2) aside small"), /on contact/);
    await p.click("#late");
    await p.waitForFunction(
      () => document.querySelector("#help").textContent.includes("Same dodge timing"),
      null,
      { timeout: 50000 },
    );
    assert.match(await p.textContent("section:nth-child(2) aside small"), /1.5×/);
    for (const panel of await p.locator("article em").allInnerTexts())
      assert.match(panel, /^[1-9]\d* Titan HP lost since E/);
    await shot("Dodge");
    await p.click("#walk");
    await p.keyboard.press("ArrowLeft");
    assert.equal(await p.inputValue("#form"), "4");
    await p.selectOption("#form", "1");
    await p.keyboard.press("ArrowRight");
    assert.equal(await p.inputValue("#form"), "2");
    await p.selectOption("#form", "1");
    await p.click("#attack");
    await p.click("#closeup");
    await p.mouse.move(500, 400);
    await p.mouse.down();
    await p.mouse.move(640, 477, { steps: 5 });
    await p.mouse.up();
    await p.mouse.wheel(0, 100);
    await p.click("#step");
    assert.equal(await p.textContent("#play"), "Play");
    await shot("Orbit");
    await p.keyboard.press("Space");
    await p.click("#full");
    await p.click("#walk");
    await p.selectOption("#form", "2");
    await p.click("#closeup");
    await shot("Face");
    await p.click("#fight");
    await p.click('[data-rate="2"]');
    await p.waitForTimeout(2500);
    await shot("Fight");
    await p.waitForFunction(
      () => document.querySelector("#counter.ready") || document.querySelector("#dodge.ready"),
    );
    await p.keyboard.press("q");
    await p.keyboard.press("e");
    await p.keyboard.press("r");
    await shot("Hit");
    await p.click("#replay");
    await p.selectOption("#form", "7");
    await p.selectOption("#spell", "5");
    await p.click("#stance");
    for (const n of [3, 5, 7, 6, 0, 1, 2, 4]) {
      await p.selectOption("#form", String(n));
      await p.click("#attack");
      await p.waitForTimeout(251);
      assert.equal(
        await p.evaluate(
          () =>
            Array.from(document.querySelectorAll("iframe")).filter(
              (f) => f.contentDocument.querySelector(".viewer canvas")?.width > 80,
            ).length,
        ),
        2,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("Tall");
    await p.goto("http://127.0.0.1:4176/#titan=1&mode=stance&face=1&slide=1");
    await p.waitForFunction(
      () => document.querySelector("#form").value === "1" && !document.querySelector("#divider").hidden,
    );
    await p.mouse.move(77, 388);
    await p.mouse.wheel(0, -15);
    await shot("TallSlider");
    const canvases = await p.evaluate(() =>
      Array.from(document.querySelectorAll("iframe"), (frame) => {
        const c = frame.contentDocument.querySelector(".viewer canvas");
        return [c.width, c.height];
      }),
    );
    assert.deepEqual(canvases[0], canvases[1]);
    assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
    assert.equal(await p.evaluate(() => window.localStorage.length), 0);
    assert.deepEqual(errors, []);
    await p.goto("http://127.0.0.1:4175/");
    await p.click('[data-map="0"]');
    await p.click('[data-id="0"]');
    const solo = await p.evaluate(() => JSON.parse(localStorage["last-wall-solo-0"]));
    assert.equal(solo.pures.length, 0);
    assert.equal(await p.locator("[data-pure]").count(), 0);
    await p.click('[data-tab="Scouts"]');
    assert.equal(await p.locator('[data-id="sweep"]').count(), 0);
    await p.click("#title");
    await shot("Solo");
    assert.deepEqual(errors, []);
    console.log(
      "Paired view, pause and step, rotation, control mirroring, restart, 8 models, mobile, isolated storage and Solo Siege launch passed.",
    );
  } finally {
    await b.close();
  }
})();
