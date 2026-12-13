import assert from "node:assert/strict";
import { fresh, act, cancel, tick, command } from "../src/sim.mjs";
import { unitCount, ride, riderOrder, supporting, hitRider } from "../src/expedition.mjs";
import { stockVillage } from "../src/village.mjs";
import { outer } from "../src/frontier.mjs";
const run = (s, t) => {
  for (let j = 0; j < t * 30; j++) tick(s, 1 / 30);
};
function empty() {
  const s = fresh();
  s.pures = [];
  s.nextPack = s.nextSiege = 1e6;
  return s;
}
let s = empty();
assert.match(ride(s, 0, 0), /stable/);
assert.match(act(s, "Rider"), /stable/);
assert.equal(act(s, "Stable", "1,1"), undefined);
run(s, 7.2);
assert.equal(s.plots["1,1"], "Stable");
assert.equal(act(s, "Rider"), undefined);
assert.match(act(s, "Rider"), /One/);
assert.match(act(s, "Salvage", "1,1"), /training/);
const paid = s.tasks[0].paid;
const balance = s.gold;
cancel(s, s.tasks[0].id);
assert.equal(s.gold, balance + paid[0]);
assert.equal(act(s, "Rider", "1,1"), undefined);
s.broken["1,1"] = true;
run(s, 8);
assert.equal(s.rider, null);
delete s.broken["1,1"];
run(s, 7.2);
assert.equal(unitCount(s), 11);
assert.equal(s.rider.hp, 48);
assert.match(act(s, "Rider"), /One/);
assert.match(ride(s, 93, 76), /range/);
assert.equal(ride(s, 45, 3), undefined);
assert.equal(ride(s, 45, 15, true), undefined);
assert.equal(riderOrder(s, "patrol"), undefined);
run(s, 6);
assert.ok(outer(s.rider));
assert.equal(s.gates.some(Boolean), false);
const before = s.rider.step;
s = stockVillage(JSON.parse(JSON.stringify(s)));
run(s, 13);
assert.equal(s.rider.mode, "patrol");
assert.ok(s.rider.step > before + 80);
assert.equal(riderOrder(s, "patrol"), undefined);
assert.equal(s.rider.mode, "hold");
assert.equal(riderOrder(s, "escort"), undefined);
run(s, 17);
assert.ok(supporting(s));
const copy = stockVillage(JSON.parse(JSON.stringify(s)));
copy.rider = null;
for (const test of [s, copy]) {
  test.pures = [{ ...fresh().pures[0], x: 0, z: -20, hp: 100 }];
  command(test, "focus", test.pures[0].id);
  run(test, 0.5);
  assert.equal(test.pures[0].hp, 100, "Scouts are still getting into position");
  run(test, 0.518);
  assert.ok(test.pures[0].hp < 100, "First escort pass reached the target");
}
assert.ok(Math.abs((100 - s.pures[0].hp) / (100 - copy.pures[0].hp) - 1.2) < 0.0001);
s.pures = [];
assert.equal(ride(s, 48, 3), undefined);
run(s, 15);
assert.ok(Math.abs(s.rider.x - 48) < 1);
assert.equal(s.rider.mode, "hold");
s.pures = [{ ...fresh().pures[0], x: 60, z: 3 }];
riderOrder(s, "lure");
assert.match(riderOrder(s, "lure"), /ready/);
riderOrder(s, "recall");
run(s, 4);
assert.ok(s.pures[0].lured);
assert.ok(s.pures[0].x < 54);
assert.ok(s.rider.x < 30);
run(s, 9);
assert.equal(s.decoy, null);
assert.equal(s.rider.mode, "hold");
assert.ok(!s.pures[0].lured);
assert.equal(s.civilians, 48);
s.pures = [];
ride(s, -41, -3);
run(s, 12);
s.pures = [{ ...fresh().pures[0], x: s.rider.x, z: s.rider.z - 2 }];
run(s, 1.3);
assert.equal(s.rider.hp, 32);
run(s, 3.7);
assert.equal(s.rider.mode, "retreat");
assert.ok(ride(s, 0, 0));
run(s, 18);
assert.equal(s.rider.mode, "hold");
assert.equal(s.rider.hp, 48);
console.log("Stable, cost/refund, patrol through gates, escort damage, decoy, retreat and rest passed");

{
  const solo = empty(),
    group = empty();
  assert.equal(act(solo, "Academy", "1,1", undefined, [2]), undefined);
  assert.equal(act(group, "Academy", "1,1", undefined, [1, 2, 3, 4, 5]), undefined);
  assert.equal(group.tasks[0].builders.length, 4);
  run(solo, 5);
  run(group, 5);
  assert.ok(solo.tasks.length > 0);
  assert.equal(group.plots["1,1"], "Academy");
  assert.equal(group.people.filter((w) => w.state === "build").length, 0);
  run(solo, 4);
  assert.equal(solo.plots["1,1"], "Academy");
  const distant = empty(),
    stock = distant.gold;
  act(distant, "Outpost", "9,0", undefined, [4, 5]);
  run(distant, 3);
  assert.ok(distant.tasks[0].travel);
  const coord = distant.people.map((p) => [p.x, p.z]);
  cancel(distant, distant.tasks[0].id);
  assert.deepEqual(
    distant.people.map((p) => [p.x, p.z]),
    coord,
  );
  assert.equal(distant.gold, stock);
  assert.ok(distant.people.every((w) => !w.task));
  const blocked = empty();
  for (const k of ["6,0", "8,0", "7,1", "7,-1"]) blocked.plots[k] = "Wall";
  assert.match(act(blocked, "Outpost", "7,0"), /route/);
  assert.equal(blocked.tasks.length, 0);
  assert.equal(blocked.wood, 165);
  const old = empty();
  act(old, "Farm", "-7,-6", undefined, [2, 5]);
  run(old, 3);
  const revived = stockVillage(JSON.parse(JSON.stringify(old)));
  run(revived, 17);
  assert.equal(revived.plots["-7,-6"], "Farm");
  assert.ok(revived.people.every((w) => !w.task));
  console.log(
    "Construction groups, inaccessible sites, cancellation without teleporting and restored travel passed",
  );
}
