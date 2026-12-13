import assert from "node:assert/strict";
import { practice, drillStars, drillHint } from "../src/drill.mjs";
import { tick, command, rush, tactic, evade } from "../src/sim.mjs";
import { names, formFor } from "../src/campaign.mjs";
assert.throws(() => practice(8));
for (let i = 0; i < 8; i++) {
  const s = practice(i);
  assert.equal(formFor(s), i);
  assert.equal(s.peace, false);
  assert.equal(s.squad.mode, "boss");
  assert.equal(drillStars(s), 0);
  assert.equal(drillHint(s), "Intercepting");
  while (!s.end && s.time < 101) {
    tick(s, 1 / 30);
    if (s.end) break;
    tactic(s);
    if (s.squad.counter < 0.83) evade(s);
    rush(s);
  }
  assert.equal(s.end, "Drill cleared", names[i]);
  assert.equal(drillStars(s), 3, names[i]);
  assert.equal(s.wave, 0, "Practice cannot earn campaign ranks");
  assert.equal(s.squad.lost, 0);
  s.drill.dodges = 0;
  assert.equal(drillStars(s), 2);
  s.drill.counters = 0;
  assert.equal(drillStars(s), 1);
}
const clock = practice(1);
command(clock, "move", 0, 0);
clock.time = clock.drill.limit - 0.1;
tick(clock, 0.2);
assert.equal(clock.end, "Time ran out");
assert.equal(drillStars(clock), 0);
console.log(
  "All eight practice sieges can earn three stars. Timeout and zero, one and two star results passed.",
);
