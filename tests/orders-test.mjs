import assert from "node:assert/strict";
import { fresh, tick, act } from "../src/sim.mjs";
import {
  addPerson,
  chore,
  direct,
  stockVillage,
  walkingTo,
  workCrews,
  workRoute,
} from "../src/village.mjs";
function isolated() {
  const s = fresh();
  s.pures = [];
  return s;
}
function run(s, t) {
  for (let i = 0; i < t * 30; i++) tick(s, 1 / 30);
}
const route = [
  [9, 15],
  [9, -9],
];
let s = isolated();
for (const [x, z] of route) assert.equal(direct(s, [1, 2], { x, z }, true), undefined);
direct(s, [1, 2], "2,-2", true);
assert.deepEqual(
  s.people[0].orders.map((x) => x.site),
  [null, "2,-2"],
);
assert.ok(workRoute(s, s.people[0]).points.at(-1).z === -12);
run(s, 1);
s = stockVillage(JSON.parse(JSON.stringify(s)));
run(s, 25);
assert.ok(s.delivered.gold >= 24);
for (const w of s.people.slice(0, 2)) assert.deepEqual(w.orders, []);
direct(s, [1], { x: 15, z: 15 });
for (let i = 0; i < 12; i++) assert.equal(direct(s, [1], { x: 15, z: 9 }, true), undefined);
assert.match(direct(s, [1], { x: 15, z: 9 }, true), /full/);
direct(s, [1], null);
assert.equal(s.people[0].orders.length, 0);
s = isolated();
s.plots["2,-1"] = "Wall";
direct(s, [1], "2,-2");
const w = s.people[0];
assert.notEqual(walkingTo(s, w).z, -9);
run(s, 25);
assert.ok(s.delivered.gold >= 12);
s = isolated();
const worker = s.people[4];
direct(s, [5], { x: 3, z: 15 });
direct(s, [5], "-2,1", true);
assert.equal(act(s, "Mill", "-1,2", undefined, [5]), undefined);
assert.deepEqual(worker.orders, []);
assert.equal(worker.state, "build");
run(s, 9);
assert.equal(worker.state, "idle");
console.log(
  "Worker waypoints, final gather order, order limit, stop, reassignment, saves and alternate road entrances passed.",
);

// A busy mine needs a separate place for each worker lining the street.
// Check reservation persistence, actual contact positions and delivery.
s = isolated();
while (s.people.length < 12) {
  s.workers++;
  addPerson(s);
}
const distinct = (points) => new Set(points.map((p) => [p.x, p.z].join())).size;
assert.equal(distinct(s.people), 12);
const ids = s.people.map((w) => w.id);
assert.equal(direct(s, ids, "2,-2"), undefined);
const stops = s.people.map((w) => walkingTo(s, w));
assert.equal(distinct(stops), 12);
s = stockVillage(JSON.parse(JSON.stringify(s)));
assert.deepEqual(
  s.people.map((w) => walkingTo(s, w)),
  stops,
);
const arrived = new Set();
for (let j = 0; j < 30 * 72; j++) {
  tick(s, 1 / 30);
  if (!s.veins["2,-2"]) {
    const lastLoad = s.people.filter((w) => w.load);
    assert.deepEqual(
      workCrews(s).gold ?? [],
      lastLoad.map((w) => w.id),
    );
  }
  const busy = s.people.filter((w) => w.state === "work");
  for (const person of busy) {
    arrived.add(person.id);
    for (const other of busy)
      if (person !== other)
        assert.ok(Math.hypot(person.x - other.x, person.z - other.z) > 0.75, "Overlap at worksite");
  }
  if (!s.veins["2,-2"] && s.delivered.gold === 480) break;
}
assert.equal(arrived.size, 12);
assert.equal(s.delivered.gold, 480);
assert.ok(!s.plots["2,-2"]);
console.log(
  "Twelve separate work positions, mine depletion and all final deliveries survived a reload.",
);

// Each person belongs to one chore, even if several sites yield the same goods.
s = isolated();
addPerson(s);
s.workers++;
direct(s, [1], "-3,-1");
direct(s, [4], "2,2");
direct(s, [2, 3], "-2,1");
direct(s, [5], "-3,2");
direct(s, [6], "2,-2");
const assignments = { wood: [1, 4], food: [2, 3, 5], gold: [6], idle: [7] };
for (let i = 0; i < 270; i++) {
  tick(s, 1 / 30);
  assert.deepEqual(workCrews(s), assignments);
}
assert.ok(s.people.slice(0, 6).every((w) => w.state === "return"));
assert.deepEqual(workCrews(stockVillage(JSON.parse(JSON.stringify(s)))), assignments);
direct(s, [1, 4], "-2,1");
assert.equal(s.people[0].kind, "wood");
assert.deepEqual(workCrews(s).food, [1, 2, 3, 4, 5]);
assert.equal(act(s, "Mill", "-1,2", undefined, [1, 4]), undefined);
assert.deepEqual(workCrews(s), { build: [1, 4], food: [2, 3, 5], gold: [6], idle: [7] });
run(s, 12);
assert.deepEqual(workCrews(s).food, [1, 2, 3, 4, 5]);
s.wall = 60;
assert.equal(act(s, "Repair", undefined, undefined, [1, 4]), undefined);
assert.deepEqual(workCrews(s).repair, [1, 4]);
assert.deepEqual(workCrews(s).food, [2, 3, 5]);
const loaded = { state: "return", load: 12, kind: "wood", id: 1 };
assert.equal(chore(s, loaded), "wood");
assert.equal(chore(s, { ...loaded, destination: { x: 3, z: 6 } }), "move");
assert.equal(chore(s, { ...loaded, state: "flee" }), "flee");
assert.equal(chore(s, { ...loaded, state: "idle", load: 0 }), "idle");
console.log(
  "Chores follow assignments through hauling, rerouting, construction, repairs and the last load.",
);
