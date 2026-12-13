import assert from "node:assert/strict";
import { fresh, tick, act, cancel, startWave } from "../src/sim.mjs";
import { incident, setHazards, fireWindow, burning, response } from "../src/hazards.mjs";
import { practice } from "../src/drill.mjs";
import { at } from "../src/frontier.mjs";
import { direct, stockVillage } from "../src/village.mjs";
import { patrol, walkResident, followStreet } from "../src/resident.mjs";
const reload = (s) => stockVillage(JSON.parse(JSON.stringify(s)));
function run(s, n) {
  for (let i = 0; i < n * 30; i++) tick(s, 1 / 30);
}
function configured(map = 0) {
  const s = fresh(map);
  s.pures = [];
  setHazards(s, true);
  return s;
}
const classic = fresh();
run(classic, 75);
assert.equal(incident(classic), null);
assert.ok(act(classic, "Douse", "2,-1"));
assert.ok(!classic.hazards);
const drill = practice(4);
setHazards(drill, true);
assert.ok(!drill.hazards);
for (let i = 0; i < 3; i++) {
  let s = configured(i);
  run(s, 28.1);
  const a = incident(s);
  assert.equal(a.storm, i === 1);
  assert.ok(burning(s, a.key));
  assert.ok(Math.abs(a.end - a.start - fireWindow) < 1e-7);
  assert.ok(act(s, "Salvage", a.key));
  assert.ok(act(s, "Douse", "0,0"));
  assert.ok(!direct(s, [1, 2, 3, 4], "-3,-1"));
  const stock = [s.food, s.gold, s.wood];
  assert.ok(!act(s, "Douse", a.key, undefined, [1, 2, 3, 4]));
  assert.deepEqual(stock, [s.food, s.gold, s.wood]);
  assert.deepEqual(response(s).builders, [1, 2, 3, 4]);
  assert.ok(act(s, "Douse", a.key));
  run(s, 1);
  s = reload(s);
  run(s, 6);
  assert.equal(s.hazards.saved, 1);
  assert.equal(s.hazards.lost, 0);
  assert.equal(incident(s), null);
  assert.ok(at(s, a.key));
  assert.ok(!response(s));
  assert.ok(s.people.slice(0, 4).every((w) => w.site === "-3,-1" && w.state !== "build"));
  assert.ok(s.hazards.next - s.time > 230);
  s.time = s.hazards.next;
  s.nextSiege = s.time + 88;
  s.nextPack = s.time + 88;
  tick(s, 0.01);
  assert.notEqual(incident(s).storm, a.storm);
  assert.notEqual(incident(s).key, a.key);
  assert.ok(!act(s, "Douse", incident(s).key));
  setHazards(s, false);
  assert.equal(incident(s), null);
  assert.equal(s.hazards.lost, 0);
  assert.ok(s.people.every((w) => w.task == null));
}
const ignored = configured(0);
run(ignored, 29);
const key = incident(ignored).key;
assert.ok(!act(ignored, "Douse", key));
cancel(ignored, response(ignored).id);
assert.ok(burning(ignored, key));
run(ignored, 38.7);
assert.ok(!act(ignored, "Douse", key));
run(ignored, 2);
assert.equal(at(ignored, key), null);
assert.equal(ignored.hazards.lost, 1);
assert.ok(!response(ignored));
assert.ok(!ignored.people.some((w) => w.state === "build"));
const timber = ignored.wood;
assert.ok(!act(ignored, "Restore", key));
assert.equal(ignored.wood, timber - 15);
run(ignored, 9);
assert.ok(at(ignored, key));
const storm = configured(1);
storm.plots["-8,-7"] = "Mill";
run(storm, 29);
assert.equal(incident(storm).key, "-8,-7");
assert.ok(!act(storm, "Douse", "-8,-7"));
run(storm, 22);
assert.equal(
  storm.hazards.saved,
  1,
  "Quiet, distant outpost can be reached without opening trade gates",
);
const siege = configured();
startWave(siege);
run(siege, 32);
assert.ok(!incident(siege));
const late = configured();
late.nextSiege = 50;
run(late, 30);
assert.ok(!incident(late));
// Seed a final wave in which the last two residents and the Titan
// fall simultaneously. A defeat has to take precedence.
const defeat = fresh();
defeat.wave = 7;
for (const k of ["-8,-7", "8,-7", "-1,-8"]) defeat.plots[k] = "Outpost";
defeat.civilians = 2;
startWave(defeat);
defeat.pures = defeat.pures.slice(0, 1);
Object.assign(defeat.pures[0], { x: 12, z: -6, attack: 0 });
defeat.hp = 0;
tick(defeat, 0.05);
assert.equal(defeat.civilians, 0);
assert.equal(defeat.end, "The city was devoured");
for (let i = 0; i < 48; i++) {
  const a = patrol(i, 0);
  const start = followStreet(a.path, 0, a.sign);
  const end = followStreet(a.path, a.path.lap, a.sign);
  assert.ok(Math.hypot(start.x - end.x, start.z - end.z, start.heading - end.heading) < 1e-10);
  for (let j = 0; j < 2600; j++) {
    const { x, z } = a;
    walkResident(a, 0.1, []);
    assert.ok(Math.max(Math.abs(a.x), Math.abs(a.z)) < 21.3);
    assert.ok(Math.hypot(x - a.x, z - a.z) <= a.speed * 0.1 + 1e-6, "No edge teleport");
  }
  const before = a.sign;
  const threat = { x: a.x + Math.sin(a.heading) * 2, z: a.z + Math.cos(a.heading) * 2 };
  assert.ok(walkResident(a, 0.03, [threat]));
  assert.equal(a.sign, -before);
}
console.log(
  "Map incidents, crew travel and recovery, final resident, and 48 continuous civilian routes passed.",
);
