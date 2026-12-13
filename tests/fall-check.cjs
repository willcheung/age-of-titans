const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1176, height: 726 } });
    p.setDefaultTimeout(16000);
    const errors = [];
    p.on("pageerror", (e) => {
      if (!errors.length) console.log(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        if (!errors.length) console.log(m.text());
        errors.push(m.text());
      }
    });
    const { fresh, startWave, command, tick } = await import("../src/sim.mjs");
    const { boss } = await import("../src/frontier.mjs");
    const click = (q) => p.click(q),
      shot = async (n, delay) => {
        await p.waitForTimeout(delay);
        await p.screenshot({ path: "/private/tmp/" + n + ".jpg", quality: 92 });
      };
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    const list = process.argv.slice(2).length
      ? process.argv.slice(2).map(Number)
      : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const i of list) {
      const s = fresh();
      s.sequence = [i, ...s.sequence.filter((n) => n !== i)];
      startWave(s);
      s.until = i === 4 ? -1.76 : i === 2 ? -3.46 : -1.78;
      s.time = 22;
      s.hp = 0.6;
      s.pures = [];
      command(s, "boss");
      tick(s, 0);
      Object.assign(s.squad, boss(s));
      tick(s, 0.001);
      await p.reload();
      await p.evaluate((state) => {
        localStorage["last-wall-rts-0"] = JSON.stringify(state);
      }, s);
      await click('[data-map="0"]');
      await click("#battle");
      await p.waitForTimeout(320);
      await p.keyboard.press("Space");
      await p.waitForFunction(() => JSON.parse(localStorage["last-wall-rts-0"]).wave === 1);
      await shot("down" + i, i === 0 ? 1229 : i === 4 || i === 5 ? 762 : 981);
      await shot("vapour" + i, i === 0 ? 893 : i === 4 || i === 5 ? 481 : 682);
      await p.waitForTimeout(1230);
      assert.equal(errors.length, 0);
      assert.equal(await p.isVisible("aside"), false);
      const s2 = await p.evaluate(() => JSON.parse(localStorage["last-wall-rts-0"]));
      assert.ok(s2.peace && s2.wave === 1 && s2.hp > 0);
      console.log(i, "defeated, returning to the campaign");
    }
  } finally {
    await b.close();
  }
})();
