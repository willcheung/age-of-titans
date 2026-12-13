import assert from "node:assert/strict";
import { fresh, tick, act, startWave, command, cancel, nextHit } from "../src/sim.mjs";
import {
  worst,
  repairZone,
  repairSize,
  contact,
  wearAt,
  curtainHeight,
  looseStones,
} from "../src/rampart.mjs";
import { stockVillage } from "../src/village.mjs";
import { toggleGate, showRoute } from "../src/routes.mjs";
import { gates } from "../src/frontier.mjs";
for (const [index, g] of gates.entries()) {
  const s = fresh();
  const lane = (n) => ({ x: (g.x * n) / 27 + (g.z ? 3 : 0), z: (g.z * n) / 27 + (g.x ? 3 : 0) });
  const route = (friend) => showRoute(s, lane(21), lane(36), friend);
  const narrow = (path) => path.points.filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) === 27);
  assert.deepEqual(narrow(route(true)), [g]);
  assert.equal(route(false).reached, false);
  toggleGate(s, index);
  assert.equal(route(false).reached, true);
  assert.equal(narrow(route(false)).length, 1);
  toggleGate(s, index);
  assert.equal(route(false).reached, false);
  assert.deepEqual(narrow(route(true)), [g]);
}

function sample(form) {
  const s = fresh();
  s.wave = form;
  s.pures = [];
  s.hp = 5000;
  s.plots["8,0"] = s.plots["-8,0"] = s.plots["0,8"] = "Outpost";
  startWave(s);
  command(s, "move", 61, 54);
  return s;
}
function run(s, duration) {
  for (let f = 0; f < duration - 0.0001; f += 1 / 30) tick(s, Math.min(1 / 30, duration - f));
}
function hit(s) {
  run(s, nextHit(s) + 0.002);
  const position = contact(s);
  assert.equal(s.lastImpact.x, position.x);
  assert.equal(s.lastImpact.y, position.y);
  assert.ok(s.scars.some((m) => m.time === s.lastImpact.time));
}
for (const form of [0, 1, 3, 6, 7]) {
  let s = sample(form);
  hit(s);
  const damage = 100 - s.wall;
  assert.equal(worst(s).damage, damage);
  const gate = [0, 3].includes(form);
  assert.equal(s.lastImpact.gate, gate);
  if (gate) {
    toggleGate(s, 0);
    hit(s);
    assert.equal(s.lastImpact.gate, false);
  }
  assert.equal(
    s.scars.reduce((n, h) => n + h.damage, 0),
    100 - s.wall,
  );
  const next = repairZone(s);
  assert.equal(next.name, gate ? "North gate" : form === 7 ? "Northeast wall" : "Northwest wall");
  assert.equal(act(s, "Repair", undefined, undefined, [1, 5]), undefined);
  assert.deepEqual(s.tasks.at(-1).zone, next);
  cancel(s, s.tasks.at(-1).id);
  assert.equal(
    s.scars.reduce((n, h) => n + h.damage, 0),
    100 - s.wall,
  );
  s.peace = true;
  const repair = repairSize(s);
  const old = s.wall;
  assert.equal(act(s, "Repair"), undefined);
  s = stockVillage(JSON.parse(JSON.stringify(s)));
  run(s, 20);
  assert.equal(s.wall, old + repair);
  assert.equal(
    s.scars.reduce((n, h) => n + h.damage, 0),
    100 - s.wall,
  );
}
let s = sample(1);
for (let j = 0; j < 6; j++) hit(s);
assert.equal(s.scars.length, 2);
assert.equal(s.wall, 40);
s.peace = true;
for (let j = 0; j < 2; j++) {
  assert.equal(act(s, "Repair"), undefined);
  run(s, 17);
  assert.equal(s.scars.length, 1 - j);
}
assert.equal(s.wall, 100);
console.log(
  "Open and closed gate impacts, north wall damage, crew sites, cancellation, multi-hit scars, repair and reload passed.",
);

for (const map of [0, 1, 2]) {
  const city = fresh(map);
  city.wall = 6;
  city.time = 2;
  const sectors = Array.from({ length: 17 }, (_, i) => (i - 8) * 3);
  const heights = () => sectors.map((x) => curtainHeight(city, 0, x));
  let last = heights();
  assert.ok(last.filter((h) => h < 9).length >= 6);
  assert.ok(last.every((h) => h >= 4));
  assert.ok(curtainHeight(city, 0, -9) > 8.63);
  assert.ok(curtainHeight(city, 0, 12) > 9.47);
  const falls = (city) => {
    const pieces = [];
    looseStones(city, (...p) => pieces.push(p));
    return pieces;
  };
  assert.ok(falls(city).length);
  assert.deepEqual(falls(city), falls(stockVillage(JSON.parse(JSON.stringify(city)))));
  city.wood = 200;
  for (const value of [36, 66, 96, 100]) {
    const wood = city.wood;
    assert.equal(act(city, "Repair", undefined, undefined, [1, 2, 3, 4, 5]), undefined);
    assert.deepEqual(city.tasks[0].builders, [1, 2, 3, 4]);
    assert.equal(act(city, "Repair"), "Repairs underway");
    assert.equal(city.wood, wood - 25);
    run(city, 14);
    assert.equal(city.wall, value);
    assert.deepEqual(falls(city), []);
    const after = heights();
    assert.ok(after.every((h, i) => h >= last[i]));
    last = after;
  }
  assert.ok(last.every((h) => h === 10));
  for (let i = 0; i < 4; i++) assert.ok(sectors.every((x) => wearAt(city, i, x) === 0));
  assert.equal(act(city, "Repair"), "Wall intact");
}
console.log(
  "Critical geometry, stable falling debris, four-builder limit, duplicate orders and phased recovery passed on every map.",
);
