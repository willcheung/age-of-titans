import { delivery } from "./barrels.js";
import { group, box, orb, batch } from "./world.js";

// The Cart has a light saddle with separate loads. The girths stay wrapped
// around the ribs when scouts cut the ties holding the barrel rack.
export function harness(body, straps, base) {
  const metal = 0x998567,
    iron = 0x484743,
    hide = 0x191a17,
    cord = 0x33271f;
  const bridle = group(body);
  const ties = new straps.constructor(body, 967);
  for (const [y, rx, rz] of [
    [1.08, 1.395, 0.784],
    [2.275, 1.797, 0.823],
  ]) {
    for (let j = -2; j <= 2; j++) {
      const ring = [];
      for (let t = 0; t <= 36; t++) {
        const a = (2 * Math.PI * t) / 36;
        ring.push([
          Math.sin(a) * rx,
          y + j * 0.047 + 0.143 * Math.cos(a),
          -Math.cos(a) * rz,
          j % 2 ? 0.042 : 0.039,
          0.837 + 0.192 * Math.cos(a),
        ]);
      }
      straps.finger(Math.abs(j) === 2 ? 0x372a21 : hide, ring);
    }
    for (const d of [-1, 1]) {
      const x = d * (rx + 0.031);
      for (const h of [-0.137, 0.137]) box(bridle, metal, x, y + h, 0.012, 0.1, 0.045, 0.284);
      for (const z of [-0.134, 0.134]) box(bridle, metal, x, y, z, 0.104, 0.301, 0.033);
      box(bridle, metal, x + d * 0.051, y, 0.019, 0.061, 0.05, 0.213);
      for (let n = 1; n <= 3; n++)
        orb(bridle, metal, x - d * 0.031 * n, y - 0.051, 0.174 + n * 0.073, 0.035, 0.034, 0.028);
      const top = d * 1.535;
      for (let k = -2; k <= 2; k++)
        straps.finger(k % 2 ? 0x2b241c : 0x151612, [
          [x * 0.878, y + k * 0.045 + 0.107, 0.236, 0.037],
          [x, y + k * 0.045, 0.069, 0.039],
          [x * 0.989, y + k * 0.045, -0.253, 0.039],
          [top * 0.966, y + k * 0.045, -0.764, 0.039],
          [top, y + k * 0.045, -1.188, 0.035],
        ]);
    }
  }
  for (const d of [-1, 1]) {
    // A crossed breast strap lies on the rib cage, below the base plate.
    for (let k = -1; k <= 1; k++)
      straps.finger(
        k === 0 ? 0x1a1714 : 0x221e17,
        [
          [1.427 * d, 3.04, 0.586, 0.039],
          [1.125 * d, 3.117, 0.831, 0.046],
          [0.734 * d, 3.167, 0.978, 0.049],
          [0.387 * d, 3.163, 1.053, 0.038],
          [0.093 * d, 3.035, 1.061, 0.04],
          [0, 2.916, 1.052, 0.051],
          [-0.574 * d, 2.544, 0.846, 0.043],
          [-1.114 * d, 2.352, 0.689, 0.046],
        ].map(([x, y, z, w]) => [x, y + k * 0.061, z, w]),
      );
    for (let j = 0; j < 3; j++) {
      const y = 0.881 + j * 1.089;
      for (let k = -1; k <= 1; k++)
        ties.finger(
          k ? 0x271e16 : cord,
          [
            [d * 1.38, y - 0.164, -0.873, 0.034],
            [d * 1.608, y - 0.102, -1.234, 0.032],
            [d * 1.595, y - 0.044, -2.213, 0.033],
            [d * 1.484, y - 0.058, -2.644, 0.029],
            [d * 1.171, y - 0.034, -2.814, 0.027],
            [d * 0.612, y - 0.033, -3.076, 0.032],
            [0, y, -2.814, 0.032],
          ].map(([x, h, z, w]) => [x, h + k * 0.051, z, w]),
        );
    }
  }
  box(bridle, hide, 0, 2.97, 1.071, 0.277, 0.316, 0.073);
  box(bridle, metal, 0, 2.97, 1.122, 0.187, 0.191, 0.038, 0.785);
  box(bridle, iron, 0, 2.97, 1.147, 0.133, 0.133, 0.036, 0.785);
  batch(bridle);
  straps.finish();
  base.userData.lashings = ties.finish();
  return delivery(base);
}
