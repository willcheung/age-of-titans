const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    const open = async (q) => page.click(q, { timeout: 12000 });
    const shot = async (name, part) => {
      await page.waitForTimeout(420);
      await (part ? page.locator(part) : page).screenshot({
        path: "/private/tmp/" + name + ".jpg",
        quality: 91,
      });
    };
    await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await shot("startAtlas");
    await open(".openGuide");
    await shot("allForms");
    await open("[data-ratio]");
    await shot("sizes");
    for (let i of [0, 1, 2, 3, 4, 5, 6, 7]) {
      await open('[data-entry="' + i + '"]');
      await shot("fig" + i, ".viewer");
      if (i === 3) await shot("formDetails");
    }
    await open('[data-part="1"]');
    for (const key of await page
      .locator("[data-entry]")
      .evaluateAll((els) => els.map((el) => el.dataset.entry))) {
      await open('[data-entry="' + key + '"]');
      await shot("guide" + key);
      if (key === "Pure")
        for (let i = 0; i < 9; i++) {
          await open('[data-variant="' + i + '"]');
          await shot("pure" + i, ".viewer");
        }
    }
    await open('[data-part="2"]');
    await shot("guideKeep");
    for (const key of ["Mill", "Market", "Stable", "Homes"]) {
      await open('[data-entry="' + key + '"]');
      await shot("guide" + key, ".viewer");
    }
    await open('[data-variant="2"]');
    await shot("homesFolio");
    await page.setViewportSize({ width: 390, height: 844 });
    await open('[data-part="0"]');
    await shot("folioPhone");
    await open("[data-back]");
    await shot("atlasPhone");
    await page.setViewportSize({ width: 1440, height: 900 });
    await open('[data-map="1"]');
    await open('[data-id="0"]');
    await open('[data-id="campaign"]');
    await shot("campReport");
    await open('[data-folio="3"]');
    await page.keyboard.press("Escape");
    await page.waitForSelector(".campaign");
    await open('[data-id="close"]');
    await page.keyboard.press("i");
    await open("[data-back]");
    await page.waitForSelector("dialog", { state: "hidden" });
    assert.deepEqual(errors, []);
    console.log(
      "Titan scale, animated guide, units, buildings, age variants, mobile and campaign return passed",
    );
  } finally {
    await browser.close();
  }
})();
