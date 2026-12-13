// Validate the actual public bundle. Offline tests alone cannot catch treating
// a separate texture URL as an embedded base64 string.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const hosted = process.env.GAME_URL;
const base = hosted || "http://game.localhost/";
const dist = path.join(__dirname, "..", "dist");
const evidence = process.env.WEB_SHOTS;
async function run() {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
    const shot = async (name) => {
      if (evidence)
        await p.screenshot({
          path: path.join(evidence, name + ".jpg"),
          quality: 93,
        });
    };
    if (!hosted) {
      const files = new Map(
        fs
          .readdirSync(dist, { recursive: true })
          .filter((f) => fs.statSync(path.join(dist, f)).isFile())
          .map((f) => ["/" + f.split(path.sep).join("/"), path.join(dist, f)]),
      );
      files.set("/", files.get("/index.html"));
      await p.route("**/*", (route) => {
        const file = files.get(new URL(route.request().url()).pathname);
        return file
          ? route.fulfill({ path: file })
          : route.fulfill({ status: 404 });
      });
    }
    const errors = [],
      assets = new Set(),
      gifs = [];
    p.on("request", (r) => {
      if (new URL(r.url()).pathname.endsWith(".gif")) gifs.push(r.url());
    });
    p.setDefaultTimeout(20000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      const f = new URL(r.url()).pathname;
      if (r.status() >= 400) errors.push(r.status() + " " + f);
      if (f.startsWith("/assets/")) assets.add(f);
    });
    const response = await p.goto(base);
    assert.ok(response.ok());
    assert.equal(await p.title(), "Age of Titans");
    assert.equal(
      await p.locator("#startup").count(),
      0,
      JSON.stringify(errors),
    );
    assert.equal(await p.locator("dialog.atlas[open] [data-map]").count(), 3);
    assert.equal(
      await p.locator("link[rel=canonical]").getAttribute("href"),
      "https://age-of-titans.vibecodingdad.com/",
    );
    assert.equal(
      await p.locator("meta[property='og:image']").getAttribute("content"),
      "https://age-of-titans.vibecodingdad.com/cover.webp",
    );
    await p.evaluate(() => document.fonts.ready);
    await shot("maps");
    await p.click('dialog.atlas [data-id="folio"]');
    await p.waitForSelector(".picks [data-entry] i");
    assert.equal(await p.locator(".picks [data-entry] i").count(), 8);
    await p.evaluate(async () => {
      const style = getComputedStyle(
        document.querySelector(".picks [data-entry] i"),
      );
      const image = new Image();
      image.src = style.backgroundImage.replace(/^url\(["']?|["']?\)$/g, "");
      await image.decode();
      if (!image.naturalWidth) throw Error("Missing Titan portraits");
    });
    await shot("guide");
    await p.click("[data-back]");
    for (let map = 0; map < 3; map++) {
      await p.click('[data-map="' + map + '"]');
      await p.waitForSelector("#title:visible");
      await p.waitForTimeout(740);
      assert.ok(
        await p
          .locator("#world")
          .evaluate(
            (c) => c.width > 300 && c.height > 200 && !!c.getContext("webgl2"),
          ),
      );
      await shot("campaign-" + map);
      await p.click("#title");
      assert.match(
        await p.locator('[data-map="' + map + '"]').textContent(),
        /Resume/,
      );
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    for (let i = 0; i < 3; i++)
      assert.match(
        await p.locator('[data-map="' + i + '"]').textContent(),
        /Resume/,
      );
    await shot("mobile");
    await p.click('[data-map="0"]');
    await p.waitForSelector("#title:visible");
    await shot("mobile-game");
    assert.match(await p.locator("#notice").innerText(), /tap ▶ to resume/i);
    await p.tap('#clock [title="Play"]');
    await p.waitForSelector('#clock [title="Play"].active');
    assert.equal(await p.locator("#notice").innerText(), "");
    assert.deepEqual(errors, []);
    const names = [...assets];
    for (const type of [
      "main",
      "portraits",
      "map0",
      "map1",
      "map2",
      "atlas",
      "meadow",
      "sky",
      "tree",
      "colossal",
      "roving",
    ]) {
      assert.ok(
        names.some((file) => file.startsWith("/assets/" + type + "-")),
        "Missing " + type,
      );
    }
    assert.deepEqual(gifs, [], "The GIF must not slow down game loading");
    // These files have stable public URLs and are independent of the game bundle.
    for (const file of ["cover.webp", "age-of-titans.gif"]) {
      const url = new URL("/" + file, base).href;
      const [download] = await Promise.all([
        p.waitForResponse(url),
        p.evaluate(async (url) => {
          const response = await fetch(url);
          await response.blob();
        }, url),
      ]);
      assert.equal(download.status(), 200, file);
      const expected = fs.readFileSync(path.join(__dirname, "..", "public", file));
      assert.ok((await download.body()).equals(expected), "Stale public file " + file);
    }
    console.log("Cover and GIF match the source files. The game skips the GIF at startup.");
    console.log(
      "Map selection, eight portraits, all three campaigns, persistent saves and mobile resume passed.",
      assets.size,
      "assets loaded",
    );
    if (!hosted) {
      await p.route("**/assets/main-*.js", (r) => r.abort());
      await p.reload();
      assert.match(await p.locator("#startup").textContent(), /Try again/);
      console.log("Missing bundle presents a reload action.");
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
