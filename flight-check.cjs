const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1296, height: 800 } });
    p.setDefaultTimeout(14000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.log(m.text());
      }
    });
    const click = (q) => p.click(q),
      press = (k) => p.keyboard.press(k);
    const state = () => p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
    const shot = async (name, delay = 450) => {
      await p.waitForTimeout(delay);
      await p.screenshot({ path: "/private/tmp/" + name + ".jpg", quality: 94 });
    };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click('[data-map="0"]');
    await click('[data-id="0"]');
    await press("c");
    await shot("parade", 1155);
    const send = () => p.click("#map canvas", { button: "right", position: { x: 72, y: 11 } });
    await send();
    await press("Space");
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).squad.air > 0.99);
    await shot("takeoff", 60);
    await shot("flyWall", 598);
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).squad.air === 0);
    assert.ok((await state()).squad.z < -40);
    await shot("landed", 845);
    await press("g");
    await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).squad.z >= -19.1);
    await shot("landBack", 1350);
    assert.ok((await state()).squad.air === 0);
    assert.deepEqual(errors, []);
    console.log("Airborne flight, wall clearance, formation on both sides and HQ return passed.");
  } finally {
    await b.close();
  }
})();
