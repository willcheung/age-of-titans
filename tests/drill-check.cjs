const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    const shot = async (n) => {
      await p.waitForTimeout(220);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 94 });
    };
    const click = (q) => p.click(q);
    const progress = () => p.evaluate(() => localStorage["last-wall-rts-0"]);
    const home = process.env.GAME_URL || "file://" + process.cwd() + "/index.html";
    await p.goto(home);
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await click('[data-resource="wood"]');
    await click("#title");
    const snapshot = await progress();
    await click(".openGuide");
    await click('[data-entry="7"]');
    await shot("warPractice");
    await click('[data-drill="7"]');
    await click('[data-id="0"]');
    await shot("drillStart");
    assert.equal(await progress(), snapshot);
    await click('[data-id="3"]');
    await p.waitForSelector("#tactic.ready");
    await p.keyboard.press("Space");
    await shot("drillReady");
    await p.keyboard.press("q");
    await p.waitForSelector("#tactic.exposed");
    await shot("drillCounter");
    await click('[data-id="launch"]');
    await click('[data-id="3"]');
    // Drive only visible battle controls. The War Hammer punishes a single counter followed by idling.
    const started = Date.now();
    while (Date.now() - started < 51000) {
      const a = await p.evaluate(() => ({
        done: !!document.querySelector('[data-id="drillAgain"]'),
        opening: !!document.querySelector("#tactic.ready"),
        dodge: document.querySelector("#duel").textContent.includes("Incoming!"),
        rush: document.querySelector("#launch").textContent === "ODM rush",
      }));
      if (a.done) break;
      if (a.dodge) await p.keyboard.press("e");
      if (a.opening) await p.keyboard.press("q");
      if (a.rush) await p.locator("#launch").dispatchEvent("click");
      await p.waitForTimeout(70);
    }
    await p.waitForSelector('[data-id="drillAgain"]', { timeout: 8000 });
    await shot("drillResult");
    assert.match(await p.locator("dialog h2").textContent(), /Drill cleared/);
    assert.ok(await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-drills"])[7] >= 2));
    await click('[data-id="drillRoster"]');
    await click('[data-entry="4"]');
    await click('[data-drill="4"]');
    await p.waitForSelector("#wave");
    assert.match(await p.locator("#foe").textContent(), /Jaw/);
    await click('[data-id="drillExit"]');
    assert.equal(await progress(), snapshot);
    await click('[data-map="0"]');
    const data = JSON.parse(await progress());
    assert.equal(data.drill, undefined);
    assert.equal(data.time, JSON.parse(snapshot).time);
    assert.deepEqual(data.people, JSON.parse(snapshot).people);
    await p.reload();
    await click(".openGuide");
    await click('[data-entry="7"]');
    assert.match(await p.locator('[data-drill="7"]').textContent(), /★★/);
    assert.deepEqual(errors, []);
    console.log(
      "Played War Hammer practice through Q, rush, results, saved stars and a Jaw rematch. The campaign stayed untouched.",
    );
  } finally {
    await browser.close();
  }
})();
