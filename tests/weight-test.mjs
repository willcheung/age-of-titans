import assert from "node:assert/strict";
import { fling, gravity, stroke, wallAim, flightTime } from "../src/weight.mjs";
import { stature, gait } from "../src/stride.mjs";
import { giants, boss } from "../src/frontier.mjs";

for (const sign of [-1, 1]) {
  const scale = giants[6].height / stature[6];
  const launch = { x: 2.233 * scale * sign, y: 10.506 * scale, z: 5.698 * scale };
  const aim = { x: 0, ...wallAim };
  const path = (t) => fling({ ...launch }, aim, t);
  const diff = (p, b) => Math.hypot(p.x - b.x, p.y - b.y, p.z - b.z);
  assert.ok(diff(path(0), launch) < 1e-9);
  assert.ok(diff(path(flightTime), aim) < 1e-9);
  for (const fps of [30, 60, 144]) {
    const dt = 1 / fps;
    for (let t = dt; t < flightTime - dt; t += dt) {
      for (const axis of ["x", "y", "z"]) {
        const acceleration = (path(t - dt)[axis] + path(t + dt)[axis] - 2 * path(t)[axis]) / (dt * dt);
        assert.ok(Math.abs(acceleration + (axis === "y" ? gravity : 0)) < 1e-7);
      }
    }
  }
}
for (const [i, g] of giants.entries()) {
  let prev = 0;
  const scale = g.height / stature[i];
  for (let f = 0; f <= 1500; f++) {
    const until = g.walk * (1 - f / 1000);
    const step = gait(i, scale, boss({ wave: i, until }).travel, until, null);
    assert.ok(step.cycles >= prev && step.cycles - prev < 0.054);
    prev = step.cycles;
  }
  const start = stroke(i, 0.0001, g.period - 0.0001, 0);
  const follow = stroke(i, i === 1 ? 0.9199 : g.period - 0.0001, 0.0001, 1);
  assert.equal(start.side, follow.side);
  assert.equal(start.hit, 1);
  assert.equal(follow.hit, 1);
}
console.log("Continuous strides, contact dwell and gravity through 30, 60 and 144 Hz passed.");
