// Evaluate the real articulated models in a browser, independent of the UI.
const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path"),
  esbuild = require("esbuild"),
  assert = require("node:assert/strict"),
  os = require("node:os");

async function measurements() {
  const { THREE: T, pureTitan, castMember, strains, nativeHeight, remove } = window.castTools;
  const { glide, sweepPath } = window.castTools;
  const v = new T.Vector3(),
    box = new T.Box3(),
    runs = [];
  const peak = (obj) => box.setFromObject(obj, true).max.y;
  const triangles = (root) => {
    let sum = 0;
    root.traverse((o) => {
      if (o.geometry)
        sum +=
          ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) *
          (o.isInstancedMesh ? o.count : 1);
    });
    return sum;
  };
  for (const t of strains) {
    const p = castMember(t.kind);
    const g = pureTitan(p),
      scale = p.h / nativeHeight(t);
    const samples = 96,
      ends = [null, null];
    let floor = 0,
      slide = 0,
      kneeLift = 0,
      arch = 0,
      angle = 0,
      pointer = -10,
      still = 0,
      dist = 0;
    p.step = (scale * t.stride) / samples;
    for (let n = 0; n < samples * 2; n++) {
      p.z = p.walk = p.step * n;
      const time = p.walk / (3 * t.speed);
      g.animate(time, p);
      g.root.updateMatrixWorld(true);
      const pos = [];
      for (const [j, foot] of g.feet.entries()) {
        foot.getWorldPosition(v);
        pos.push(v.y);
        kneeLift = Math.max(kneeLift, v.y);
        const down = v.y < 0.224 * scale;
        if (down && ends[j]) slide = Math.max(slide, ends[j].distanceTo(v));
        ends[j] = down ? v.clone() : null;
      }
      floor = Math.max(floor, Math.abs(Math.min(...pos) - 0.218 * scale));
      if (n % 11 === 0) {
        let skin = 0;
        g.root.traverse((mesh) => {
          if (mesh.isSkinnedMesh) {
            const vertices = mesh.geometry.getAttribute("position");
            for (let i = 0; i < vertices.count; i += 37) {
              mesh.getVertexPosition(i, v);
              if (!Number.isFinite(v.length())) throw Error(t.name + " nonfinite joint");
            }
            skin++;
          }
        });
        if (skin !== 5) throw Error("Unbound body " + skin);
      }
      if (t.kind === 3) {
        for (const elbow of g.elbows) {
          const wrist = elbow.children.find(
            (c) => c.position.y < -1 && Math.abs(c.position.x) > 0.001,
          );
          pointer = Math.max(
            pointer,
            wrist.getWorldPosition(v).y - elbow.getWorldPosition(new T.Vector3()).y,
          );
        }
        angle = Math.min(angle, g.head.rotation.x);
      }
    }
    const saved = g.nape();
    const age = p.walk / (3 * t.speed);
    p.dir = 2;
    g.animate(age, p);
    still = saved.distanceTo(g.nape());
    p.dir = 0;
    const near = triangles(g.root);
    // Traverse several phases of the low arch at full detail.
    for (let n = 0; n <= 44; n++) {
      p.walk += 0.107;
      p.z = -29.26 + n * 0.103;
      g.animate(8 + n / 30, p, [true, false, false, false]);
      g.root.updateMatrixWorld(true);
      arch = Math.max(arch, peak(g.head));
    }
    g.detail(true);
    g.animate(10, p);
    g.root.updateMatrixWorld(true);
    const far = triangles(g.root);
    const nape = g.nape();
    g.detail(false);
    g.animate(10, p);
    dist = nape.distanceTo(g.nape());
    // Check a full close orbit on each exterior wall, with the target
    // looking into the city, across the gate and away from the wall.
    const scout = new T.Group();
    const q = { target: p.id, air: 1, recoil: 0, evade: 0 };
    const s = { time: 1, gates: [false, false, false, false] };
    for (let j = 0; j < 4; j++) {
      const angle = (j * Math.PI) / 2;
      const axis = j % 2 ? "x" : "z";
      p.x = -Math.sin(angle) * 30;
      p.z = -Math.cos(angle) * 30;
      for (const offset of [0, Math.PI / 2, Math.PI]) {
        p.dir = angle + offset;
        p.step = 0;
        g.animate(s.time, p, s.gates);
        g.root.rotation.y = p.dir;
        const clock = { phase: 0, w: 3.3, since: 0, next: 1.7 };
        const arc = sweepPath(g, g.nape(), p.h, j, 1, clock, q, 0.89, null);
        for (let n = 0; n < 96; n++) {
          const dest = arc.pass((n / 96) * Math.PI * 2);
          s.time += 1 / 60;
          glide(scout, s, q, p, dest, 1 / 60, j);
          const v = scout.position;
          if (!Number.isFinite(v.length()) || (Math.abs(v[axis]) < 29.8 && v.y < 12.4))
            throw Error(t.name + " intersects a sealed gate " + v.toArray().join(","));
        }
      }
    }
    const round = (x) => +x.toFixed(5);
    runs.push({
      name: t.name,
      floor: round(floor),
      slide: round(slide),
      kneeLift: round(kneeLift),
      arch: round(arch),
      paused: round(still),
      lod: dist,
      near,
      far,
      ...(t.kind === 3 ? { angle, pointer } : {}),
    });
    remove(g.root);
  }
  return runs;
}
(async () => {
  const pageFile = path.join(os.tmpdir(), "last-wall-pures-" + process.pid + ".html");
  const source = esbuild.buildSync({
    stdin: {
      contents:
        'import * as THREE from "three";import {pureTitan} from "./actors.js";import {strains,nativeHeight,castMember} from "./swarm.mjs";import {remove} from "./world.js";import {glide,sweepPath} from "./sortie.js";window.castTools={THREE,pureTitan,castMember,strains,nativeHeight,remove,glide,sweepPath};',
      resolveDir: require("node:path").resolve(__dirname, "../src"),
    },
    bundle: true,
    write: false,
    loader: { ".png": "dataurl", ".jpg": "dataurl" },
    minify: true,
  }).outputFiles[0].text;
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    fs.writeFileSync(pageFile, "<!doctype html><body><script>" + source + "</script>");
    const page = await b.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("file://" + pageFile);
    assert.deepEqual(errors, []);
    const runs = await page.evaluate(measurements);
    console.table(runs);
    assert.equal(runs.length, 9);
    for (const r of runs) {
      assert.ok(r.arch < 8, r.name + " hits gate");
      assert.ok(r.floor < 0.04, r.name + " needs a planted foot");
      assert.ok(r.slide < 0.035, r.name + " skates " + r.slide);
      assert.ok(r.kneeLift > 0.55, r.name + " shuffles in place");
      assert.ok(r.paused === 0 && r.lod < 1e-6, r.name + " jumps between poses");
      assert.ok(r.near < 76500 && r.far < r.near * 0.7, r.name + " geometry budget");
      if (r.name === "Heavy Titan")
        assert.ok(r.pointer > 0.77 && r.angle < -0.3, "Heavy should prance");
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
    fs.unlinkSync(pageFile);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
