// Consume historical JSON using the current game's loader before building Solo.
// The temporary directory contains a checksum-verified copy of the old sources.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { stockVillage } from "../src/village.mjs";
import { tick } from "../src/sim.mjs";
const archive = (name) => import(pathToFileURL(resolve(process.argv[2], name)));
const old = await archive("sim.mjs");
const { divide } = await archive("squads.mjs");
const { boss } = await archive("frontier.mjs");
const clone = (s) => JSON.parse(JSON.stringify(s));
let count = 0;
for (let map = 0; map < 3; map++) {
  for (let form = 0; form < 8; form++) {
    const s = old.fresh(map);
    s.sequence = [form, ...s.sequence.filter((id) => id !== form)];
    s.time = 37.256;
    old.startWave(s);
    assert.equal(divide(s), undefined);
    for (const q of [s.squad, s.wing]) {
      old.command(s, "boss", 0, 0, false, q);
      const { x, z } = boss(s);
      Object.assign(q, { x, z, air: 1, counter: 4.5 });
    }
    for (let j = 0; j < 29; j++) old.tick(s, 1 / 30);
    assert.equal(s.squad.target, -1);
    assert.equal(s.wing.target, -1);
    assert.equal(s.squad.run, undefined);
    const save = clone(s);
    const loaded = stockVillage(clone(s));
    for (const key of [
      "squad",
      "wing",
      "gold",
      "food",
      "wood",
      "map",
      "wave",
      "hp",
      "time",
      "people",
      "plots",
      "pures",
      "gates",
      "sequence",
    ]) {
      assert.deepEqual(loaded[key], save[key], key + " changed on load");
    }
    const forOne = (s) => {
      for (let j = 0; j < 38; j++) tick(s, 1 / 30);
    };
    forOne(loaded);
    assert.ok(loaded.hp < save.hp);
    assert.ok([loaded.squad, loaded.wing].every((q) => q.run?.slots.some((m) => m.hit > save.time)));
    const again = stockVillage(clone(loaded));
    forOne(again);
    forOne(loaded);
    assert.equal(again.hp, loaded.hp);
    assert.deepEqual(clone(again.squad.run), clone(loaded.squad.run));
    assert.deepEqual(clone(again.wing.run), clone(loaded.wing.run));
    count++;
  }
}
console.log(
  count,
  "archived mid-fight saves retained city, both squads and siege. Return to play and second save passed.",
);
