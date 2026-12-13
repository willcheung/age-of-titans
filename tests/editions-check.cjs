// Launch on ephemeral loopback ports to leave running games untouched.
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const { once } = require("node:events");
const { createHash } = require("node:crypto");
const start = require("../scripts/compare.cjs");
const digest = (data) => createHash("sha256").update(data).digest("hex");
const base = (server) => "http://127.0.0.1:" + server.address().port;
(async () => {
  const app = start(0, { main: 0, before: 0, solo: 0 });
  try {
    await once(app, "listening");
    assert.equal(app.editions.size, 3);
    const hashes = new Set();
    for (const [name, page] of app.editions) {
      if (!page.listening) await once(page, "listening");
      assert.equal(page.address().address, "127.0.0.1");
      const url = base(page);
      const expected = fs.readFileSync(name === "main" ? "index.html" : name + "/index.html");
      const response = await fetch(url + "/");
      const hash = digest(Buffer.from(await response.arrayBuffer()));
      assert.equal(hash, digest(expected));
      if (name === "before")
        assert.equal(hash, "505581466697c4760e29c97e1c6d93ad80c791a7d2ae951f10483a6028cbf410");
      hashes.add(hash);
      assert.equal((await fetch(url + "/main.js")).status, 404);
      assert.equal((await fetch(url + "/", { method: "POST" })).status, 405);
    }
    assert.equal(hashes.size, 3);
    assert.equal(app.address().address, "127.0.0.1");
    assert.match(await (await fetch(base(app))).text(), /Watch dodge/);
    for (const path of ["/after", "/before", "/compare.js"]) {
      const res = await fetch(base(app) + path, { method: "HEAD" });
      assert.equal(res.status, 200);
    }
    for (const path of ["/before/source.tar.gz", "/README.md", "/index.html"]) {
      assert.equal((await fetch(base(app) + path)).status, 404);
    }
    console.log(
      "Four local servers, distinct builds, archive checksum, compressed bytes and restricted file lists passed.",
    );
  } finally {
    await new Promise((resolve) => app.close(resolve));
    for (const server of app.editions.values()) assert.equal(server.listening, false);
  }
})();
