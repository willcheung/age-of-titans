const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.setDefaultTimeout(12000);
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
    const shot = async (n) => {
      await p.waitForTimeout(220);
      await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 92 });
    };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await p.click('[data-map="0"]');
    await p.keyboard.press("Space");
    const press = (key) => p.keyboard.press(key);
    const msg = () => p.innerText("#placement");
    await press("b");
    await p.click('[data-t="Farm"]');
    const plot = p.locator('[data-plot="-1,1"]');
    await plot.waitFor();
    assert.ok((await plot.getAttribute("class")).includes("favored"));
    await p.hover('[data-plot="1,0"]');
    assert.equal(await msg(), "Farm · +4 Food / day");
    await plot.hover();
    await shot("farmForecast");
    assert.equal(await msg(), "Farm · +12 Food / day");
    await press("Escape");
    await press("b");
    await p.click('[data-t="Tower"]');
    await plot.hover();
    await shot("towerRings");
    assert.equal(await msg(), "Tower · Pure Titans 20 m · Siege 40 m");
    await plot.click();
    const job = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]).tasks.at(-1));
    assert.equal(job.type, "Tower");
    assert.equal(job.key, "-1,1");
    await press("b");
    await p.click('[data-t="Outpost"]');
    await press("m");
    for (let y = 430; y >= 90; y -= 10) {
      await p.mouse.move(739, y);
      if ((await msg()).includes("New beacon")) break;
    }
    await shot("outpostRings");
    assert.match(await msg(), /New beacon · 21 m · \+10 Gold/);
    await press("Escape");
    assert.deepEqual(errors, []);
    console.log(
      "Hover, output differences, tower ranges, point placement and northern outpost preview passed.",
    );
  } finally {
    await browser.close();
  }
})();
