import assert from "node:assert/strict";
import { fresh, tick, act, command, rush, evade, startWave, tactic, squadHP } from "../src/sim.mjs";
import { stockVillage } from "../src/village.mjs";
import { activeTeam, divide, headcount, teams, interceptor, reunite, caught } from "../src/squads.mjs";
import { escortTeam, mount, riderOrder, unitCount } from "../src/expedition.mjs";
import { practice } from "../src/drill.mjs";
import { boss } from "../src/frontier.mjs";
import { castIndex, planConstruct } from "../src/hardening.mjs";
const advance = (s, t) => {
  for (let j = 0; j < Math.round(t * 30); j++) tick(s, 1 / 30);
};
const restore = (s) => stockVillage(JSON.parse(JSON.stringify(s)));
let s = fresh();
assert.equal(divide(s), undefined);
assert.equal(headcount(s), 2);
assert.equal(activeTeam(s), s.wing);
assert.equal(unitCount(s), 10);
assert.equal(teams(s).length, 2);
assert.ok(divide(s));
assert.ok(divide(practice(7)));
assert.equal(command(s, "focus", 1), undefined);
s.lead = "A";
assert.equal(command(s, "focus", 3), undefined);
advance(s, 5.8);
assert.ok(s.wing.x > 30 && s.squad.x < -30);
assert.ok(s.wing.target > 0 && s.squad.target > 0);
assert.notEqual(s.wing.target, s.squad.target);
const total = s.scouts;
s = restore(s);
assert.equal(evade(s), undefined);
assert.ok(teams(s).every((q) => q.evade && q.gas < 100));
advance(s, 1.67);
assert.equal(rush(s), undefined);
advance(s, 6.2);
assert.ok(s.kills >= 2);
assert.equal(evade(s), undefined);
assert.equal(s.scouts, total);
assert.equal(reunite(s), undefined);
assert.equal(command(s, "guard"), undefined);
assert.equal(s.wing.mode, "join");
advance(s, 7.5);
assert.ok(!s.wing);
assert.equal(s.scouts, total);
// A queued recruit joins the selected squad even if the player changes selection.
s = fresh();
s.pures = [];
divide(s);
assert.equal(act(s, "Recruit"), undefined);
s.lead = "A";
advance(s, 5.25);
assert.equal(s.wing.count, 3);
assert.equal(headcount(s), 2);
s.lead = "B";
s.plots["1,0"] = "Stable";
mount(s, "1,0");
riderOrder(s, "escort");
s.lead = "A";
assert.equal(escortTeam(s), s.wing);
s.wing.gas = 55;
s.squad.gas = 90;
s.squad.wounds = 15;
s.wing.wounds = 11;
s.wing.dodgeCD = 4;
command(s, "move", 1, -19);
const hp = teams(s).reduce((n, q) => n + squadHP(s, q), 0);
reunite(s);
advance(s, 0.1);
assert.ok(!s.wing);
assert.equal(escortTeam(s), s.squad);
assert.equal(s.squad.gas, 69);
assert.equal(squadHP(s), hp);
assert.ok(s.squad.dodgeCD > 3);
// Casualty in B should not shrink A or remove a scout from the wrong team.
s = fresh();
s.pures = s.pures.slice(0, 1);
divide(s);
Object.assign(s.wing, { wounds: 35, x: 42, z: 0 });
Object.assign(s.pures[0], { x: 40, z: 0, hp: 500, attack: 0.01 });
advance(s, 0.1);
assert.equal(s.wing.count, 1);
assert.equal(s.scouts, 3);
assert.equal(headcount(s, s.squad), 2);
assert.equal(s.wing.lost, 1);
assert.equal(s.squad.wounds, 0);
s.pures[0].attack = 0.01;
s.wing.wounds = 35;
s.wing.recoil = 0;
advance(s, 0.1);
assert.ok(s.wing.rest);
assert.equal(s.scouts, 3);
assert.ok(reunite(s));
assert.equal(command(s, "guard", 0, 0, false, s.squad), undefined);
// Only the engaged squad pays to cut the tether and gets caught in an unopposed snare.
function doubleGuard() {
  const s = fresh();
  s.pures = [];
  s.sequence[0] = 7;
  s.hp = s.max = 3000;
  divide(s);
  startWave(s);
  s.until = -2;
  s.squad.mode = "move";
  s.squad.point = { x: -33, z: 14 };
  Object.assign(s.wing, boss(s), { mode: "boss" });
  s.lead = "A";
  tick(s, 0.01);
  return s;
}
s = doubleGuard();
assert.equal(interceptor(s), s.wing);
assert.equal(tactic(s), undefined);
assert.equal(s.wing.gas, 92);
assert.equal(s.squad.gas, 100);
assert.equal(s.tactic.actor, "B");
advance(s, 3.06);
assert.equal(s.wall, 100);
s = doubleGuard();
planConstruct(s, 1);
assert.equal(castIndex(s), 1);
advance(s, 3.06);
s = restore(s);
assert.ok(caught(s, s.wing));
assert.ok(!caught(s, s.squad));
const x = s.squad.x;
advance(s, 0.5);
assert.ok(s.squad.x < x);
assert.ok(caught(s, s.wing));
s.hp = 0.01;
const release = s.time + s.tactic.snare;
const nextPass = Math.min(
  ...s.wing.run.slots.map((slot) => {
    let next = slot.next;
    while (next < release - 1 / 30) next += s.wing.run.period;
    return next;
  }),
);
assert.ok(
  nextPass - release < s.wing.run.period * 0.51,
  "Staggered wing should reconnect within half a cycle",
);
advance(s, nextPass - s.time - 0.089);
assert.equal(s.wave, 0, "The last sliver of health remains until the next contact");
advance(s, 0.153);
assert.equal(s.wave, 1);
assert.equal(s.wing.mode, "guard");
console.log(
  "Independent fights, dual evade, rush, casualties, escape, preserves orders, recruits, gas, health, escort, snare and tactical choices.",
);
