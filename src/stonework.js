import * as T from "three";
import { wearAt, curtainHeight } from "./rampart.mjs";

// Crop each fractured face from the stone tile. Planar UVs keep the mortar
// scale small without stretching it over the edges of the rubble.
export function stoneChips(surface) {
  const chip = new T.IcosahedronGeometry(1, 0);
  const { position, normal, uv } = chip.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const r = 1 + 0.18 * Math.sin(19 * x - 9 * y + 17 * z);
    position.setXYZ(i, x * r - 0.15 * y, Math.min(0.64, y * r), z * r + 0.22 * y);
    const nx = Math.abs(normal.getX(i)),
      ny = Math.abs(normal.getY(i)),
      nz = Math.abs(normal.getZ(i));
    uv.setXY(
      i,
      0.24 + 0.16 * (nx > ny && nx > nz ? z : x),
      0.74 + 0.15 * (ny > nz && ny > nx ? z : y),
    );
  }
  chip.computeVertexNormals();
  chip.userData.surface = surface;
  return chip;
}

// Generate the same rubble after a reload or a repair. Keep these samples
// independent of both the simulation RNG and the seed used to build the map.
function samples(seed) {
  let n = Math.floor(seed * 9137) ^ 0x5a162b;
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
}
const stone = [0xe2d3be, 0xc0b5a5, 0xf4efdf, 0xfff9ee, 0x93887b, 0xeadaca];
export function ruinedMasonry(parent, s, side, { box, stoneBox, shape, rock }) {
  const wear = (x) => wearAt(s, side, x);
  // Cracked bed joints follow the front and back faces. Width tapers towards
  // the ground. Each stroke and piece of rubble goes into the same wall batch.
  function split(x, y, z, length, rand, width) {
    const d = length / 7;
    for (let k = 0; k < 7; k++) {
      const dx = (rand() - 0.5) * 1.26 * d;
      box(
        parent,
        0x251f18,
        x + dx * 0.5,
        y - d * 0.5,
        z,
        width,
        Math.hypot(d, dx) + 0.07,
        0.035,
        Math.atan2(dx, d),
      );
      x += dx;
      y -= d;
      if (k === 2 || k === 4) {
        const a = dx > 0 ? -0.55 : 0.55;
        box(
          parent,
          0x292119,
          x + a / 2,
          y - 0.13,
          z,
          width * 0.53,
          0.666,
          0.032,
          Math.atan2(a, 0.26),
        );
      }
      width *= 0.88;
    }
  }
  function rubble(x, y, z, size, rand) {
    const m = shape(
      parent,
      rock,
      stone[Math.floor(rand() * stone.length)],
      x,
      y,
      z,
      size,
      size * (0.48 + 0.35 * rand()),
      size * (0.6 + 0.45 * rand()),
    );
    m.rotation.set(rand() * 2, rand() * 6, rand() * 2);
  }
  function brokenTop(x, y, z, width, depth, rand, intensity) {
    // Half-buried blocks and a second course on one side leave a torn skyline.
    const edge = rand() < 0.5 ? -1 : 1;
    const n = Math.round(width);
    for (let i = 0; i < n; i++) {
      const dx = ((i + 0.5) / n - 0.5) * width;
      for (const dir of [-1, 1]) {
        const h = 0.22 + rand() * 0.55 + Math.max(0, dx * edge) * 0.44;
        const chip = stoneBox(
          parent,
          rand() < 0.6 ? 0xc2b9a9 : 0x9d8f80,
          x + dx,
          y + 0.42 * h,
          z + dir * depth * 0.22,
          width / n,
          h,
          depth * 0.52,
          (rand() - 0.5) * 0.39,
        );
        chip.rotation.y = (rand() - 0.5) * 0.56;
        chip.rotation.x = (rand() - 0.5) * 0.45;
      }
    }
    for (let i = 0; i < 8; i++)
      rubble(
        x + (rand() - 0.5) * width * 0.91,
        y + 0.36,
        z + (rand() - 0.5) * depth * 0.89,
        0.22 + 0.36 * rand(),
        rand,
      );
    if (intensity > 0.61 && rand() < 0.45) {
      const beam = box(
        parent,
        0x473523,
        x - edge * 0.31,
        y + 0.82,
        z,
        0.28,
        2.76,
        0.26,
        edge * 0.96,
      );
      beam.rotation.x = 0.38;
    }
  }
  function pile(x, z, dir, rand, intensity) {
    // Keep the road through the gate and the center of the next lot clear.
    const span = 0.65 + 1.36 * intensity;
    const base = shape(
      parent,
      rock,
      0x867869,
      x,
      0.11,
      z + dir * 0.48,
      1.57,
      0.5 * intensity,
      span * 0.53,
    );
    base.rotation.y = rand() * 0.58 - 0.29;
    for (let i = 0; i < 7 + intensity * 9; i++) {
      const d = rand();
      const size = (0.17 + rand() * 0.6) * (1 - 0.55 * d) * (0.57 + 0.65 * intensity);
      const u = x + (rand() - 0.5) * 3.15,
        v = z + dir * d * span;
      const y = 0.09 + 0.25 * size + Math.max(0, 1 - d * 1.6) * intensity * 0.43;
      if (i % 4) rubble(u, y, v, size, rand);
      else {
        const block = stoneBox(
          parent,
          0xb3a18b,
          u,
          y,
          v,
          size * 1.84,
          size,
          size * 1.5,
          rand() - 0.5,
        );
        block.rotation.x = rand() - 0.5;
        block.rotation.y = rand() * 2.6;
      }
    }
  }
  function section(x) {
    const amount = wear(x);
    if (amount < 0.16) return false;
    const rand = samples(x + 38 * side);
    if (Math.abs(x) < 4) {
      if (amount < 0.35) return false;
      // The lintel stays above the door leaves even after losing the parapet.
      stoneBox(parent, 0xaa9c88, x, 8.59, -27, 3, 1.18, 2.5);
      brokenTop(x, 9.18, -27, 3, 2.4, rand, amount);
      split(x, 9.16, -25.74, 1.1, rand, 0.118);
      return true;
    }
    const height = curtainHeight(s, side, x);
    for (const dir of [-1, 1]) {
      split(
        x + rand() - 0.5,
        height,
        -27 + dir * 1.26,
        height * (0.35 + 0.48 * amount),
        rand,
        0.052 + 0.12 * amount,
      );
      if (amount > 0.31 && Math.abs(x) < 26) pile(x, -27 + dir * 1.55, dir, rand, amount);
    }
    if (height === 10) return false;
    // Darker core masonry is visible inside the broken limestone facing.
    stoneBox(parent, 0x9d9285, x, 0.25 * height, -27, 3, height / 2, 2.5);
    stoneBox(parent, 0xaea28e, x, 0.75 * height, -27, 3, height / 2, 2.5);
    stoneBox(parent, 0x978873, x, 0.63, -27, 3, 1.26, 3.05);
    brokenTop(x, height, -27, 3, 2.5, rand, amount);
    if (x % 9 === 0) {
      stoneBox(parent, 0xb6ac9a, x, height * 0.46, -25.53, 1.34, height * 0.92, 1.33);
      rubble(x, height * 0.93, -25.53, 0.73, rand);
    }
    return true;
  }
  function tower(x, corner = false) {
    const amount = wear(x);
    if (amount < (corner ? 0.55 : 0.42)) return false;
    const rand = samples(x + 55 * side + 384);
    const z = corner ? -27 : -24.7,
      w = corner ? 4.314 : 3;
    const h = (corner ? 11 : 12) - amount * (2.7 + 2.15 * rand());
    stoneBox(parent, 0xb6aa98, x, h * 0.5, z, w, h, w);
    brokenTop(x, h, z, w, w, rand, amount);
    split(x, h, z + w * 0.5 + 0.012, h * 0.79, rand, 0.166);
    if (!corner) {
      for (let y = 3.5; y < h - 1; y += 3) {
        box(parent, 0x231e16, x - 0.56, y, -23.16, 0.32, 1.1, 0.1);
        box(parent, 0x8e8376, x - 0.56, y - 0.61, -23.12, 0.53, 0.16, 0.26);
      }
      pile(x, -23.2, 1, rand, amount);
    }
    return true;
  }
  return { section, tower, height: (x) => curtainHeight(s, side, x) };
}
