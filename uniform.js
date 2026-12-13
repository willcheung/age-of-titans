import { group, rounded as orb, box } from "./world.js";
// Shared period dress and expressive heads for the small-scale units.
export function head(parent, y, scale = 1, worker = false, customHair = false) {
  const g = group(parent, 0, y, 0.021),
    hair = worker ? 0x513324 : 0x2d211c,
    skin = worker ? 0xce8f63 : 0xe1aa84;
  g.scale.setScalar(scale);
  orb(g, skin, 0, -0.017, 0.011, 0.153, 0.179, 0.145);
  orb(g, skin, 0, -0.093, 0.054, 0.119, 0.113, 0.108);
  orb(g, skin, 0, -0.026, 0.155, 0.027, 0.056, 0.031).rotation.x = -0.246;
  orb(g, 0x985d47, 0, -0.061, 0.169, 0.026, 0.012, 0.012);
  orb(g, 0x773e34, 0, -0.113, 0.159, 0.049, 0.007, 0.006, 0.026);
  orb(g, 0xca815b, 0, -0.146, 0.133, 0.053, 0.026, 0.019);
  for (const d of [-1, 1]) {
    orb(g, skin, d * 0.144, -0.03, 0, 0.032, 0.053, 0.029);
    orb(g, 0xb3755c, d * 0.063, 0.006, 0.138, 0.039, 0.019, 0.011, -d * 0.137);
    orb(g, 0xeadac5, d * 0.064, 0.008, 0.144, 0.028, 0.01, 0.01, d * 0.133);
    orb(g, 0x342622, d * 0.064, 0.007, 0.153, 0.01, 0.012, 0.007);
    orb(g, 0xf4ebe4, d * 0.061, 0.011, 0.16, 0.002, 0.003, 0.002);
    orb(g, hair, d * 0.064, 0.035, 0.149, 0.049, 0.011, 0.01, d * 0.196);
    orb(g, 0xc08466, d * 0.076, -0.037, 0.119, 0.041, 0.022, 0.009, d * 0.15);
  }
  orb(g, hair, 0, 0.082, -0.029, 0.176, 0.119, 0.182);
  if (customHair) return g;
  for (let j = -6; j <= 6; j++) {
    const a = j * 0.401;
    orb(
      g,
      j % 2 ? hair : worker ? 0x6b462d : 0x3d2b20,
      0.134 * Math.sin(a),
      0.043 + 0.043 * Math.abs(Math.sin(a)),
      -0.149 * Math.cos(a),
      0.053,
      0.125,
      0.057,
      -0.19 * Math.sin(a),
    ).rotation.x = -0.3 * Math.cos(a);
  }
  for (let j = -4; j < 5; j++) {
    const y = 0.12 + 0.022 * Math.sin(j * 3);
    orb(
      g,
      j % 2 ? hair : worker ? 0x62412d : 0x473126,
      j * 0.029,
      y,
      0.127 - j * j * 0.003,
      0.029,
      0.071,
      0.037,
      -0.56 + j * 0.013,
    ).rotation.x = 0.048;
  }
  if (worker) {
    for (let j = -5; j < 6; j++)
      orb(
        g,
        0x603922,
        j * 0.019,
        -0.157 + 0.023 * Math.abs(j),
        0.121 - 0.0036 * j * j,
        0.028,
        0.043,
        0.038,
      );
    for (let d of [-1, 1]) orb(g, 0x523322, d * 0.035, -0.089, 0.159, 0.055, 0.019, 0.013, -0.19 * d);
  }
  return g;
}

export function insignia(g, x, y, z, s = 1) {
  const o = group(g, x, y, z);
  o.scale.setScalar(s);
  box(o, 0x1b3444, 0, 0, 0, 0.111, 0.141, 0.019);
  box(o, 0x21363c, 0, -0.067, 0, 0.078, 0.078, 0.019, 0.785);
  for (const d of [-1, 1])
    for (let j = 0; j < 3; j++) {
      box(
        o,
        d < 0 ? 0xece0b8 : 0x78a3b7,
        d * 0.022,
        0.032 - j * 0.03,
        0.013,
        0.012,
        0.052,
        0.01,
        -d * 0.76,
      );
    }
}
