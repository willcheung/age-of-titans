const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 816 } }),
      errors = [];
    page.setDefaultTimeout(18000);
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
    const click = (q) => page.click(q);
    await page.goto(process.env.GAME_URL || "file://" + process.cwd() + "/index.html");
    await click(".openGuide");
    await page.waitForSelector(".viewer canvas");
    const { x, y, width, height } = await page.locator(".viewer").boundingBox();
    const center = x + width / 2,
      axis = y + height * 0.5;
    const shot = async (name, w = 492, h = 505) => {
      await page.waitForTimeout(178);
      await page.screenshot({
        path: "/private/tmp/" + name + ".jpg",
        clip: { x: center - w / 2, y: axis - h / 2, width: w, height: h },
        quality: 96,
      });
    };
    const rotate = async (theta) => {
      const offset = theta / 0.012;
      await page.mouse.move(center + offset / 2, axis);
      await page.mouse.down();
      await page.mouse.move(center - offset / 2, axis, { steps: 4 });
      await page.mouse.up();
    };
    const list = process.argv.slice(2).length ? process.argv.slice(2) : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const i of list) {
      await click('[data-entry="' + i + '"]');
      await click('[data-view="pause"]');
      await click('[data-view="closeup"]');
      await shot("front" + i);
      await rotate(1.35);
      await shot("side" + i);
      await click('[data-view="home"]');
      await rotate(2.68);
      await shot("back" + i, 560, 602);
    }
    assert.deepEqual(errors, []);
    console.log("Close-up, profile and rear study captured for", list.length, "forms");
  } finally {
    await browser.close();
  }
})();
