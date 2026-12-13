// Reproduce real combat phases using the same campaign and positioning functions as a save.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  const { fresh, startWave, command, tick } = await import("../src/sim.mjs");
  const { boss, giants } = await import("../src/frontier.mjs");
  const { strength } = await import("../src/campaign.mjs");
  const fixtures = [
    [0, -5.94, 0],
    [1, -3.48, 0],
    [2, -2, 0],
    [3, -0.142, 0],
    [4, -1.66, 0],
    [5, -4.89, 0],
    [6, -5.43, 0],
    [7, -4.61, 0],
    [2, -11.6, 1, "Raid"],
    [4, -5.6, 1, "Raid"],
    [7, -9.9, 1, "Cage"],
    [7, -14.9, 2, "Shield"],
    [7, -19.88, 3, "Crash"],
  ];
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    let errors = [];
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
    await p.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    for (const [wave, until, strikes, suffix = ""] of fixtures) {
      if (process.env.FORMS && !process.env.FORMS.split(",").includes(String(wave))) continue;
      const s = fresh();
      s.wave = wave;
      s.time = 52;
      s.hp = s.max = strength(s);
      s.plots["-8,-7"] = s.plots["6,6"] = s.plots["0,-9"] = "Outpost";
      startWave(s);
      s.until = until;
      s.strikes = strikes;
      command(s, "boss");
      tick(s, 0);
      const pos = boss(s);
      Object.assign(s.squad, { x: pos.x, z: pos.z });
      tick(s, 0.001);
      await p.reload();
      await p.evaluate((obj) => {
        localStorage["last-wall-rts-0"] = JSON.stringify(obj);
      }, s);
      await p.click('[data-map="0"]');
      if (process.env.CLOSE) {
        await p.click("#lens");
        if (process.env.CLEAR) await p.keyboard.press("h");
      } else await p.click("#battle");
      await p.waitForTimeout(330);
      await p.screenshot({
        path: "/private/tmp/" + (process.env.CLOSE ? "lens" : "pose") + wave + suffix + ".jpg",
        quality: 93,
      });
    }
    assert.deepEqual(errors, []);
    console.log("Rendered all 8 combat formations, both raids and the four base constructs");
  } finally {
    await b.close();
  }
})();
