const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const shots = process.env.VILLAGER_SHOTS || "/private/tmp";

(async () => {
  const { fresh, tick, act } = await import("../src/sim.mjs");
  const { direct, addPerson } = await import("../src/village.mjs");
  const { mount } = await import("../src/expedition.mjs");
  const { divide } = await import("../src/squads.mjs");
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.setDefaultTimeout(16000);
    const click = (q, add = false) => page.click(q, { modifiers: add ? ["Shift"] : [] });
    const state = () => page.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const crew = (name) => '[data-chore="' + name + '"]';
    const checkCommands = async () => {
      assert.equal(await page.locator('#items :is([data-id="roster"], #peopleList, [data-person])').count(), 0);
      assert.deepEqual(
        await page.locator("#items button:not([data-chore])").evaluateAll((buttons) =>
          buttons.map((b) => b.dataset.id || b.dataset.t),
        ),
        ["stop", "Worker", "cancel"],
      );
    };
    const selected = async (ids) => {
      await page.waitForFunction((ids) => {
        const pins = [...document.querySelectorAll('.workerPin.chosen[aria-pressed="true"]')];
        return pins.length === ids.length && pins.every((b) => ids.includes(+b.dataset.worker));
      }, ids);
      assert.equal(await page.locator('[data-id="stop"]').isEnabled(), !!ids.length);
    };
    const counts = () =>
      page
        .locator("[data-chore]")
        .evaluateAll((nodes) => nodes.map((b) => b.textContent.trim().replace(/\s+/g, " ")));
    async function load(s) {
      await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
      await page.evaluate((s) => {
        localStorage["last-wall-rts-0"] = JSON.stringify(s);
      }, s);
      await click('[data-map="0"]');
      await page.keyboard.press("v");
    }
    async function fits(width) {
      await page.setViewportSize({ width, height: Math.max(760, Math.round(width * 0.625)) });
      const failures = await page.evaluate(() => {
        const items = document.querySelector("#items");
        const box = items.getBoundingClientRect();
        const errors = [];
        for (const el of document.querySelectorAll("#items, .chores, .crewOrders, nav")) {
          if (el.scrollWidth > el.clientWidth + 1)
            errors.push("horizontal overflow " + (el.id || el.className || el.tagName));
        }
        for (const el of document.querySelectorAll("#map, #zoom, #coach, #queue")) {
          const r = el.getBoundingClientRect();
          if (
            r.width &&
            r.height &&
            r.left < box.right &&
            r.right > box.left &&
            r.bottom > box.top &&
            r.top < box.bottom
          )
            errors.push("overlap " + el.id);
        }
        for (const b of items.querySelectorAll("button")) {
          const r = b.getBoundingClientRect();
          if (
            r.width &&
            !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
          )
            errors.push("blocked " + b.textContent);
        }
        return errors;
      });
      assert.deepEqual(failures, [], "Villager panel at " + width + "px · " + failures.join(", "));
    }
    const s = fresh();
    addPerson(s);
    s.workers++;
    direct(s, [1], "-3,-1");
    direct(s, [4], "2,2");
    direct(s, [2, 3], "-2,1");
    direct(s, [5], "-3,2");
    direct(s, [6], "2,-2");
    for (let frame = 0; frame < 270; frame++) tick(s, 1 / 30);
    assert.ok(s.people.slice(0, 6).every((w) => w.load > 0));
    await load(s);
    const original = ["Idle ×1", "Wood ×2", "Food ×3", "Gold ×1"];
    assert.deepEqual(await counts(), original);
    await checkCommands();
    assert.equal(await page.locator("#instructions").isVisible(), false);
    const rect = await page.locator("#items").boundingBox();
    assert.ok(rect.width < 520 && rect.height <= 45);
    assert.equal(await page.locator('[data-resource="wood"] em').textContent(), "2");
    await selected([]);
    await click(crew("food"));
    await selected([2, 3, 5]);
    await checkCommands();
    assert.equal((await page.locator("#items").boundingBox()).width, rect.width);
    await page.mouse.move(450, 112);
    await page.waitForTimeout(340);
    await page.screenshot({ path: path.join(shots, "crew-town.jpg"), quality: 94 });
    await page.locator("#items").screenshot({ path: path.join(shots, "crew-row.png") });
    // The food gatherers walk back together. Both map numbers must remain readable.
    const a = await page.locator('[data-worker="2"]').boundingBox();
    const b = await page.locator('[data-worker="3"]').boundingBox();
    assert.ok(
      Math.abs(a.x - b.x) >= a.width || Math.abs(a.y - b.y) >= a.height,
      "Adjacent villagers have overlapping map numbers",
    );
    await click(crew("wood"), true);
    await selected([1, 2, 3, 4, 5]);
    await click(crew("food"), true);
    await selected([1, 4]);
    await page.tap('[data-worker="2"]');
    await selected([2]);
    await page.getByRole("button", { name: "Villager 3 · Food", exact: true }).click();
    await selected([3]);
    assert.equal(await page.locator(crew("food")).getAttribute("aria-pressed"), "mixed");
    assert.deepEqual(await counts(), ["Idle ×1", "Wood ×2", "Food 1/3", "Gold ×1"]);
    await click(crew("food"), true);
    await selected([2, 3, 5]);
    await click(crew("food"));
    await selected([]);
    await page.locator(crew("wood")).focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.chore), "wood");
    await selected([1, 4]);
    await click('[data-resource="food"]');
    await selected([]);
    assert.deepEqual(await counts(), ["Idle ×1", "Food ×5", "Gold ×1"]);
    assert.deepEqual(
      (await state()).people.filter((w) => w.kind === "wood").map((w) => w.site),
      ["-2,1", "-2,1"],
    );
    await click(crew("gold"));
    await click('[data-id="stop"]');
    assert.equal((await state()).people[5].site, null);
    assert.equal((await state()).people[5].state, "return");
    await click('[data-t="Worker"]');
    await click('[data-id="3"]');
    await page.waitForFunction(
      () => JSON.parse(localStorage["last-wall-rts-0"]).people.length === 8,
    );
    await click('[data-id="0"]');
    await page.reload();
    await click('[data-map="0"]');
    await page.keyboard.press("v");
    assert.deepEqual(await counts(), ["Idle ×3", "Food ×5"]);
    await click(crew("idle"));
    await selected([6, 7, 8]);
    await click('[data-site="-3,-1"]');
    assert.deepEqual(await counts(), ["Wood ×3", "Food ×5"]);
    assert.ok((await state()).people.slice(-3).every((w) => w.site === "-3,-1"));
    console.log(
      "Seven villagers grouped across sites and unloads. Crew selection, reassignment, stop, training and reload passed.",
    );

    // Exercise a late-game village with active construction and repairs.
    const city = fresh();
    city.time = 10;
    city.wall = 48;
    city.era = 2;
    city.scouts = 20;
    divide(city);
    city.plots["1,1"] = "Stable";
    mount(city, "1,1");
    while (city.people.length < 36) {
      addPerson(city);
      city.workers++;
    }
    city.plots["0,-1"] = "Academy";
    direct(
      city,
      city.people.slice(12).map((w) => w.id),
      "2,2",
    );
    direct(city, [1, 2, 3], "-2,1");
    direct(city, [4, 5], "2,-2");
    direct(city, [6], "0,-1");
    direct(city, [7], { x: 0, z: 7 });
    assert.equal(act(city, "Mill", "-1,2", undefined, [8, 9]), undefined);
    assert.equal(act(city, "Repair", undefined, undefined, [10]), undefined);
    Object.assign(city.people[10], { state: "flee", destination: { x: 0, z: 3 } });
    await load(city);
    assert.equal((await counts()).length, 9);
    await click(crew("repair"));
    assert.match(await page.locator("#notice").textContent(), /Builder 10 · Repair/);
    await selected([]);
    await click(crew("wood"));
    await selected(city.people.slice(12).map((w) => w.id));
    assert.ok((await page.locator("#items").boundingBox()).height <= 80);
    const widths = [1440, 1081, 960, 891, 845, 768, 701, 620, 430, 390, 360, 320];
    for (const width of widths) await fits(width);
    await checkCommands();
    // The repair shortcut took us to the north gate. Return to the keep by touch.
    await page.tap("#map canvas");
    await selected(city.people.slice(12).map((w) => w.id));
    await page.tap('[data-worker="36"]');
    await selected([36]);
    assert.equal(await page.locator(crew("wood")).getAttribute("aria-pressed"), "mixed");
    await page.tap(crew("food"));
    await selected([1, 2, 3]);
    await checkCommands();
    for (const width of widths.slice().reverse()) await fits(width);
    await page.keyboard.press("Escape");
    await page.keyboard.press("v");
    await checkCommands();
    await click(crew("wood"));
    await click('[data-id="stop"]');
    await fits(320);
    assert.match(await page.locator('nav [data-tab="Villagers"]').textContent(), /2\d idle/);
    await page.tap('nav [data-tab="Rider"]');
    assert.ok(await page.locator('[data-horse="recall"]').isVisible());
    assert.deepEqual(errors, []);
    console.log(
      "36 villagers, nine chores, map selection, touch input and compact toolbar passed at 12 viewport widths.",
    );
  } finally {
    await browser.close();
  }
})();
