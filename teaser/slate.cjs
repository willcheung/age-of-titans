// Take lengths are in frames. Adjacent shots share the same score clock.
// Each set-up starts from an isolated campaign save. Only the game drives motion.
const shots = {
  omen: { form: 0, until: 8.72, solo: true },
  kick: { form: 0, until: -11.16, turn: 1 },
  town: {},
  order: { ui: "tower" },
  build: {},
  rider: {},
  trade: { ui: "trade" },
  doors: {},
  rush: {},
  wings: {},
  charge: { form: 3, until: 1.17 },
  scream: { form: 2, until: 0.941 },
  scale: { form: 2, until: -2.0 },
  leap: { form: 4, until: -0.74 },
  cart: { form: 5, until: 3.35 },
  cut: { form: 5, until: -2.8, key: "q" },
  pitch: { form: 6, until: -3.92 },
  hit: { form: 6, until: -4.974 },
  mask: { form: 7, until: 1.55, spell: 0 },
  span: { form: 7, until: -9.46, turn: 1, spell: 4 },
  duel: { form: 1, until: 3.34, key: "e" },
  return: { form: 1, until: 3.34, leadIn: 45 },
  verdict: { form: 0, until: 1.3, solo: true },
  title: { form: 0, until: -0.7, solo: true },
};
const main = [
  ["omen", 45],
  ["kick", 45], // 0
  ["town", 60],
  ["order", 75],
  ["build", 45], // 3
  ["rider", 45],
  ["trade", 45], // 9
  ["doors", 75],
  ["rush", 45], // 12
  ["wings", 60],
  ["charge", 60], // 16
  ["scream", 30],
  ["scale", 45],
  ["leap", 45], // 20
  ["cart", 30],
  ["cut", 45],
  ["pitch", 30],
  ["hit", 45], // 24
  ["mask", 30],
  ["span", 75], // 29
  ["duel", 45],
  ["return", 60], // 32.5
  ["verdict", 60],
  ["title", 105], // 36
];
const phone = [
  ["omen", 36],
  ["kick", 39],
  ["town", 45],
  ["order", 45],
  ["build", 45],
  ["rider", 45],
  ["doors", 60],
  ["rush", 30],
  ["wings", 45],
  ["charge", 45],
  ["scream", 30],
  ["leap", 45],
  ["cart", 30],
  ["hit", 45],
  ["mask", 30],
  ["span", 60],
  ["duel", 45],
  ["return", 45],
  ["verdict", 45],
  ["title", 90],
];
function list(phoneCut = false) {
  let first = 0;
  return (phoneCut ? phone : main).map(([name, n]) => {
    const clip = { name, n, first, phone: phoneCut, ...shots[name] };
    if (name === "duel" && !phoneCut) clip.ui = "evade";
    first += n;
    return clip;
  });
}

function save(shot) {
  const { fresh, startWave, command, tick, act, evade } = require("../src/sim.mjs");
  const { mount, ride } = require("../src/expedition.mjs");
  const { boss } = require("../src/frontier.mjs");
  const { toggleGate } = require("../src/routes.mjs");
  const { strains } = require("../src/swarm.mjs");
  const { planConstruct } = require("../src/hardening.mjs");
  const { direct } = require("../src/village.mjs");
  const assert = require("node:assert/strict");
  const { name, form, until, turn = 0, spell, solo, key } = shot;
  const s = fresh();
  const roll = (n) => {
    for (let i = 0; i < n; i++) tick(s, 1 / 30);
  };
  s.time = 53;
  const pack = s.pures;
  s.pures = [];
  if (name === "title") {
    s.time += shot.phone ? 1.5 : 2;
  }
  if (form != null) {
    s.sequence = [form, ...s.sequence.filter((v) => v !== form)];
    startWave(s);
    Object.assign(s, {
      until: name === "title" && shot.phone ? -0.2 : until,
      strikes: turn,
      max: 540,
      hp: 540,
    });
    if (spell === 4) {
      s.pures = pack.slice(0, 3);
      s.pures.forEach((p, i) => Object.assign(p, { x: 18 + 3 * i, z: -41 - 2 * i }));
    }
    if (spell != null) {
      planConstruct(s);
      assert.equal(s.tactic.plan.index, spell);
    }
    if (solo) command(s, "move", 20, 20);
    if (!solo) {
      command(s, "boss");
      tick(s, 0);
      const pos = boss(s);
      Object.assign(s.squad, { x: pos.x, z: pos.z, air: 1 });
      tick(s, 0.001);
      if (name === "span") roll(shot.phone ? 140 : 125);
      if (key === "e" || shot.leadIn) s.squad.counter = 0.56;
      if (shot.leadIn) {
        roll(9);
        evade(s);
        roll(shot.leadIn - 9);
        assert.ok(s.squad.riposte);
      }
    }
  } else {
    if (name !== "order" && name !== "build")
      Object.assign(s.plots, {
        "-1,1": "Tower",
        "1,2": "Stable",
        "-1,-1": "Homes",
        "-3,1": "Farm",
        "1,1": "Homes",
        "2,0": "Mill",
        "3,-1": "Homes",
        "-3,-2": "Homes",
        "-1,2": "Homes",
        "1,-2": "Academy",
      });
    if (name === "build") {
      assert.equal(act(s, "Tower", "-1,1", "-1,1", [1, 2, 3, 4]), undefined);
      roll(63);
    }
    if (name === "town" || name === "wings" || name === "rider") {
      for (const [i, k] of ["-3,-1", "-2,1", "2,-1", "2,2", "2,-2", "2,-1"].entries())
        direct(s, [i + 1], k);
      roll(65);
      if (name === "rider") {
        mount(s, "1,2");
        Object.assign(s.rider, { x: 0, z: -28.5, dir: Math.PI });
        ride(s, 0, -70);
      } else if (name === "wings") {
        command(s, "move", 1, -55);
        roll(7);
      }
    }
    if (["trade", "doors", "rush"].includes(name)) {
      command(s, "move", 29, 22);
      Object.assign(s.squad, { x: 29, z: 22 });
      // The north gate is only wide enough for a few abreast. Let the
      // cast funnel through in simulation instead of animating a breach.
      const pos = [
        [0, -30.56, 2],
        [3.21, -31.62, 6],
        [-3.32, -31.91, 5],
        [-0.91, -34.31, 3],
        [2.6, -34.92, 4],
        [6.33, -35.78, 7],
        [-6.6, -35.97, 1],
        [-3.69, -37.41, 0],
        [1.12, -38.92, 8],
      ];
      s.pures = pos.map(([x, z, kind]) =>
        Object.assign(
          pack.find((p) => p.kind === kind),
          { x, z, x0: x, z0: z, h: strains[kind].h, dir: 0, zone: 2 },
        ),
      );
      if (name === "rush") {
        toggleGate(s, 0);
        roll(shot.phone ? 55 : 75);
      }
    }
  }
  return s;
}
module.exports = { list, save };
if (require.main === module) {
  for (const p of [false, true])
    for (const c of list(p)) {
      save(c);
      console.log(p ? "V" : "W", c.name, (c.first / 30).toFixed(2), ((c.first + c.n) / 30).toFixed(2));
    }
}
