// A short cut made entirely from the gate drill. The portraits are tracking
// shots of live walkers at different points along the north approach.
const scenes = [
  ["prance", 42, 3],
  ["smile", 21, 1],
  ["gnash", 21, 5],
  ["stampede", 72],
  ["shutter", 57],
  ["call", 60],
  ["sortie", 48],
  ["pass", 66],
  ["escape", 42],
  ["verdict", 30],
  ["title", 96],
];
function list(_phone, selected = []) {
  let first = 0;
  const takes = selected.includes("approach") ? [...scenes, ["approach", 48]] : scenes;
  return takes.map(([name, n, kind]) => {
    const c = { name, n, first, kind, swarm: true, phone: false };
    if (name === "call") c.ui = "hunt";
    first += n;
    return c;
  });
}
function save(shot) {
  const { swarmPractice } = require("../src/drill.mjs");
  const { tick, command, rush } = require("../src/sim.mjs");
  const { toggleGate } = require("../src/routes.mjs");
  const s = swarmPractice(0);
  s.time = 1;
  const roll = (n) => {
    for (let i = 0; i < n; i++) tick(s, 1 / 30);
  };
  if (shot.kind != null || ["stampede", "approach", "verdict", "title"].includes(shot.name)) {
    toggleGate(s, 0);
    const rank = [0, 1, 5, 2, 3, 4, 6, 7, 8];
    if (shot.kind != null) {
      const index = rank.indexOf(shot.kind);
      rank[index] = 3;
      rank[4] = shot.kind;
    }
    for (const p of s.pures) {
      const col = rank.indexOf(p.kind) - 4;
      const x = col * 3.15,
        z = -54.2 - Math.abs(col) * 1.13 - (col === 0 && shot.kind != null ? -3 : 0)
          + (shot.name === "approach" ? 3 : 0);
      Object.assign(p, { x, x0: x, z, z0: z, dir: 0 });
    }
    roll(12 + (shot.name === "title" ? 30 : 0));
    return s;
  }
  // The same march, at 30 fixed simulation steps per second, connects the closing
  // doors to the launch of the scouts. Playback clicks the matching controls.
  roll(29);
  if (shot.name === "shutter") return s;
  roll(39);
  toggleGate(s, 0);
  roll(18);
  if (shot.name === "call") return s;
  roll(29);
  const distance = (p) => Math.hypot(p.x - s.squad.x, p.z - s.squad.z);
  command(s, "focus", s.pures.toSorted((a, b) => distance(a) - distance(b))[0].id);
  roll(31);
  if (shot.name === "sortie") return s;
  roll(48);
  if (s.squad.target) rush(s);
  if (shot.name === "pass") return s;
  roll(66);
  return s;
}
// Injected solely into the recorder. All world positions, including a moving
// scout's cable and the nape of a Pure Titan, come from the game's renderer.
function lens(o) {
  const { s, packs, scouts, pt, move, orbit, L, K, t, frame, name } = o;
  const { kind } = window.take.clip;
  const actor = (id) => packs.get(id)?.g;
  const member = (kind) => actor(s.pures.find((p) => p.kind === kind)?.id);
  const point = (model, y = 0.412) => model.head.localToWorld(pt(0, y, 0.04));
  if (kind != null) {
    const m = member(kind),
      p = point(m);
    if (kind === 3) {
      orbit(p.clone().add(pt(0.06, -0.203, 0.17)), L(6.44, 3.84), L(-0.541, 0.279), L(0.116, 0.329));
    } else {
      orbit(
        p.clone().add(pt(0, -0.07, 0.15)),
        kind === 1 ? L(4.87, 3.32) : L(3.67, 3.1),
        kind === 1 ? L(0.477, 0.08) : L(-0.314, 0.082),
        kind === 1 ? 0.095 : -0.039,
      );
    }
    return true;
  }
  switch (name) {
    case "stampede": {
      const h = member(3);
      const z = h.root.position.z;
      move(pt(L(-2.8, 0.2), L(1.1, 4.46), z + L(14.64, 20.7)), pt(0, L(4.85, 3.84), z - 1.96));
      break;
    }
    case "approach":
      move(pt(L(-27, -23), L(7.6, 8.9), L(-60, -61)), pt(0, 5.4, -44));
      break;
    case "shutter":
      move(pt(0.09, L(2.77, 2.09), L(-14.51, -17.78)), pt(0.17, 4.28, -32.3));
      break;
    case "sortie": {
      // Ease with the squad as a whole. Tracking one scout as it banks
      // around the nape makes the lens whip past the gate mid-dive.
      const p = pt(s.squad.x - 0.81, L(7.08, 6.74), s.squad.z - 3.22);
      orbit(p, L(14.5, 11.92), L(-1.52, -2.41), L(0.348, 0.116));
      break;
    }
    case "pass": {
      const mass = s.pures
        .reduce((p, b) => p.add(pt(b.x, b.h * 0.696, b.z)), pt(0, 0, 0))
        .multiplyScalar(1 / s.pures.length);
      const target = pt(s.squad.x, 6.31, s.squad.z).lerp(mass, 0.31);
      orbit(target, L(14.5, 11.74), L(-2.03, -3.45), L(0.438, 0.301));
      break;
    }
    case "escape": {
      const where = pt(s.squad.x, 6.78, s.squad.z);
      orbit(where, L(12.39, 9.57), L(1.46, 0.927), L(0.099, 0.26));
      break;
    }
    case "verdict":
    case "title": {
      const u = (frame + (name === "title" ? 30 : 0)) / 125;
      const h = member(3).root.position;
      const d = 10.4 - u * 2.2;
      move(pt(-0.74 + u * 1.46, 3.56 + 1.42 * u, h.z + d), pt(-3.14, 5.28 + u * 0.62, h.z + 0.1));
      break;
    }
  }
  return ["shutter", "call", "sortie"].includes(name);
}
module.exports = { list, save, lens };
