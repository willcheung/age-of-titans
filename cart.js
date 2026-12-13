import * as T from "three";
import { dermis } from "./dermis.js";
import { profile } from "./features.js";

const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
const { PI } = Math;
const g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const col = (hex) => new T.Color(hex);

// Lengthwise sections of the Cart. The top of the bridge and the hinge of
// the mouth are independent landmarks. The forward part of the face is
// almost as long as the cranium, even with the mandible shut.
// z, half width, crown / bridge, edge of upper lip
const skull = [
  [-0.646, 0.007, 0.493, 0.478],
  [-0.619, 0.14, 0.667, 0.321],
  [-0.537, 0.305, 0.861, 0.147],
  [-0.394, 0.427, 1.011, -0.032],
  [-0.206, 0.475, 1.069, -0.15],
  [0.021, 0.487, 1.057, -0.106],
  [0.156, 0.485, 1.011, 0.019],
  [0.276, 0.483, 0.973, 0.054],
  [0.382, 0.469, 0.913, 0.02],
  [0.462, 0.458, 0.833, -0.029],
  [0.522, 0.453, 0.735, -0.059],
  [0.563, 0.456, 0.65, -0.079],
  [0.624, 0.467, 0.535, -0.104],
  [0.698, 0.485, 0.432, -0.139],
  [0.79, 0.486, 0.348, -0.194],
  [0.914, 0.431, 0.238, -0.231],
  [1.076, 0.374, 0.108, -0.317],
  [1.243, 0.314, -0.044, -0.387],
  [1.397, 0.267, -0.186, -0.422],
  [1.496, 0.228, -0.297, -0.435],
  [1.544, 0.18, -0.349, -0.438],
  [1.571, 0.125, -0.363, -0.436],
  [1.587, 0.062, -0.386, -0.432],
  [1.591, 0.002, -0.406, -0.43],
];
// Cubic Hermite interpolation with non-uniform knot spacing.
function section(z) {
  const j = Math.max(
    1,
    skull.findIndex((r) => r[0] >= z),
  );
  const a = skull[j - 1],
    b = skull[j],
    prev = skull[j - 2] || a,
    next = skull[j + 1] || b;
  const d = b[0] - a[0],
    t = clamp((z - a[0]) / d, 0, 1);
  return [1, 2, 3].map(
    (k) =>
      lerp(a[k], b[k], t * t * (3 - 2 * t)) +
      d *
        t *
        (1 - t) *
        (((1 - t) * (b[k] - prev[k])) / (b[0] - prev[0]) - (t * (next[k] - a[k])) / (next[0] - a[0])),
  );
}
const cheek = (z) => smooth(z, -0.232, 0.457);
const cheekWidth = (z) => 0.714 + 0.226 * cheek(z);
function dorsal(x, z, station = section(z)) {
  const [w, t, b] = station;
  const u = clamp(Math.abs(x) / w, 0, 1);
  const slope = cheek(z);
  const v = Math.sqrt(1 - u * u);
  const ridge = (at, width, depth, height) => g(Math.abs(x), at, width) * g(z, depth, height);
  const skin = lerp(Math.pow(v, 0.912), Math.pow(v, 0.754), slope);
  const sinuses =
    0.129 * ridge(0.013, 0.068, 0.744, 0.164) +
    0.082 * ridge(0, 0.052, 0.801, 0.059) +
    0.045 * ridge(0.074, 0.039, 0.799, 0.04) -
    0.039 * ridge(0.046, 0.017, 0.842, 0.021);
  const socket = -0.09 * ridge(0.2, 0.157, 0.559, 0.054) + 0.065 * ridge(0.213, 0.133, 0.487, 0.053);
  const malar = 0.047 * ridge(0.317, 0.107, 0.708, 0.199) - 0.058 * ridge(0.371, 0.065, 0.443, 0.137);
  const seam = 0.016 * ridge(0.033, 0.032, 1.121, 0.361) - 0.018 * ridge(0, 0.016, 1.117, 0.359);
  const top = b + (t - b) * (skin + 0.07 * (1 - skin));
  return top + (sinuses + socket + malar + seam) * v;
}
function shell(s, lower) {
  const tissue = col(0xb47f61),
    pale = col(0xd8a787),
    crease = col(0x723c33);
  const N = 96;
  for (let j = 0; j < skull.length - 1; j++) {
    const a = skull[j][0],
      b = skull[j + 1][0];
    const steps = j >= 9 && j <= 15 ? 11 : 5;
    for (let k = 0; k < steps + (j === skull.length - 2 ? 1 : 0); k++) {
      const z = lerp(a, b, k / steps);
      if (lower && z < -0.155) continue;
      const station = section(z),
        [w, top, hem] = station,
        f = cheek(z);
      const start = s.points.length / 3;
      const startJaw = smooth(z, -0.154, 0.337);
      const rearmost = smooth(z, -0.65, -0.21);
      for (let n = 0; n < N; n++) {
        const angle = (2 * PI * n) / N,
          a = Math.sin(angle),
          b = Math.cos(angle);
        const v = Math.abs(b),
          u = Math.abs(a);
        let x = w * a,
          y,
          light,
          tint;
        const grin = smooth(z, 0.226, 0.503);
        if (!lower) {
          y = b >= 0 ? dorsal(x, z, station) : hem + (top - hem) * 0.07 * (1 - v * 2.4);
          const margin = cheekWidth(z);
          if (b < 0) {
            // Roll the upper lip in under the bridge then darken the palate.
            x *= lerp(1, margin, smooth(v, 0, 0.441));
            y = lerp(
              y,
              hem +
                0.032 * g(v, 0.11, 0.198) -
                0.025 * g(v, 0.371, 0.182) +
                0.045 * smooth(v, 0.447, 0.97),
              f,
            );
          }
          const shadow = g(Math.abs(x), 0.219, 0.175) * g(z, 0.562, 0.082) * smooth(b, 0, 0.65);
          const cheekbone = g(Math.abs(x), 0.331, 0.128) * g(z, 0.695, 0.139);
          const hairline = 1 - smooth(z + 0.234 * u, -0.33, 0.354);
          light = 0.91 + 0.069 * b + 0.121 * cheekbone - 0.63 * shadow - 0.349 * hairline;
          light *= 1 - 0.68 * smooth(-b, 0.179, 0.735) * grin;
          tint = tissue.clone().lerp(pale, 0.62 * smooth(z, 0.172, 0.84));
          tint.lerp(crease, 0.256 * g(b, -0.388, 0.124) * grin + 0.267 * shadow);
        } else {
          // A separate crescent jaw tapers into the cheek behind the molars.
          const deep =
            (0.308 + 0.071 * g(z, 0.577, 0.345) - 0.121 * smooth(z, 1.32, 1.527)) *
            startJaw *
            (1 - 0.926 * smooth(z, 1.514, 1.591));
          const fold = 1 - smooth(z, 0.193, 0.53);
          x *= 0.935 * (0.827 + 0.173 * startJaw) * (1 - 0.032 * b);
          y = hem - 0.141 * startJaw + 0.159 * fold;
          y += b >= 0 ? b * (0.032 + 0.119 * fold) : deep * b;
          light = 0.731 + 0.162 * smooth(b, -0.88, -0.17) - 0.54 * smooth(b, 0.051, 0.752) * grin;
          tint = tissue
            .clone()
            .lerp(pale, 0.525 * grin)
            .lerp(crease, 0.34 * g(b, 0.091, 0.13) * grin);
        }
        s.vertex(new T.Vector3(x, y, z), tint, light * (0.84 + 0.16 * rearmost));
      }
      if (start) s.ring(start, N, true);
    }
  }
  const first = 0,
    last = s.points.length / 3 - N;
  for (let k = 1; k < N - 1; k++)
    s.faces.push(first, first + k, first + k + 1, last, last + k + 1, last + k);
  const m = s.finish(0.64);
  dermis(m.material, 5, "head");
  return m;
}

// Build a horseshoe-shaped enamel arcade. Spacing is measured along the
// dental arch, so the teeth turn the corner and stay aligned in profile.
function dentalArc() {
  const points = [];
  for (let j = 0; j <= 230; j++) {
    const p = j / 230;
    const z = 1.559 - 1.334 * p * p;
    const [width, , hem] = section(z);
    const u = Math.sqrt(Math.max(0, 1 - Math.exp(-((1.559 - z) / 0.03))));
    points.push(new T.Vector3(u * width * 0.892, hem - 0.072, z));
  }
  const mirrored = points
    .slice(1)
    .reverse()
    .map((v) => new T.Vector3(-v.x, v.y, v.z));
  return new T.CatmullRomCurve3([...mirrored, ...points]);
}
function teeth(s, lower, path) {
  const ivory = col(0xf3e2c3),
    warm = col(0xba865f);
  const lip = [],
    tendon = [];
  for (let j = 0; j <= 64; j++) {
    const u = j / 64;
    const p = path.getPointAt(u);
    const norm = path
      .getTangentAt(u)
      .cross(new T.Vector3(0, 1, 0))
      .normalize();
    const k = smooth(Math.min(u, 1 - u), 0, 0.087);
    const a = p.clone().addScaledVector(norm, 0.012);
    const b = p.clone().addScaledVector(norm, -0.033);
    lip.push([a.x, a.y + (lower ? -0.076 : 0.072), a.z, 0.022 * k + 0.003, 0.84 + 0.15 * k]);
    tendon.push([b.x, b.y + (lower ? -0.066 : 0.066), b.z, 0.063 * k + 0.002, 0.721]);
  }
  s.finger(0xac6954, lip);
  s.finger(0x863b36, tendon);
  const count = 48;
  for (let j = 0; j < count; j++) {
    const u = (j + (lower ? 0.448 : 0.522)) / count;
    const p = path.getPointAt(u);
    const tan = path.getTangentAt(u);
    tan.y = 0;
    tan.normalize();
    const norm = tan.clone().cross(new T.Vector3(0, 1, 0));
    const front = 1 - smooth(Math.abs(u - 0.5), 0.081, 0.436);
    const width = 0.0382 + 0.00086 * Math.sin(j * 22.82);
    const tall = 0.082 + 0.021 * front + 0.006 * Math.sin(j * 3.02);
    const span = smooth(Math.min(u, 1 - u), -0.008, 0.089);
    const depth = 0.029 + 0.002 * front;
    const tint = ivory.clone().lerp(warm, s.random() * 0.174);
    for (const [y, r, shade] of [
      [0, 0.03, 0.51],
      [0.02, 0.75, 0.86],
      [0.07, 0.916, 0.946],
      [0.215, 1, 1.034],
      [0.693, 1, 0.792],
      [0.936, 0.847, 0.542],
      [1, 0.016, 0.421],
    ]) {
      const base = s.points.length / 3;
      for (let k = 0; k < 10; k++) {
        const a = (PI * 2 * k) / 10;
        const power = (t) => Math.sign(t) * Math.abs(t) ** 0.57;
        const x = power(Math.sin(a)),
          z = power(Math.cos(a));
        const v = p
          .clone()
          .addScaledVector(tan, r * width * x)
          .addScaledVector(norm, depth * r * z + 0.003 * front);
        v.y += (lower ? -1 : 1) * (0.0004 + (y * tall + 0.001 * x * x) * span);
        s.vertex(v, tint, shade * (0.52 + 0.48 * span) * (0.84 + 0.157 * z));
      }
      if (y) s.ring(base, 10, lower);
    }
  }
  return s.finish(0.281);
}

function eyes(s, dir) {
  const skin = col(0xbe8768),
    crease = col(0x623e36),
    lash = col(0x352420);
  const sclera = col(0xbaa082),
    iris = col(0x211c19),
    pupil = col(0x150f0e);
  const x = 0.203 * dir,
    z = 0.568;
  const eye = new T.Vector3(x, dorsal(x, z) + 0.017, z);
  const normal = new T.Vector3(dir * 0.256, 0.512, 0.906).normalize();
  const side = new T.Vector3(0.964 * dir, -0.082, -0.187).normalize();
  const up = normal.clone().cross(side).normalize().multiplyScalar(dir);
  const here = (u, v, w) =>
    eye.clone().addScaledVector(side, u).addScaledVector(up, v).addScaledVector(normal, w);
  // Each row runs from the tear duct toward the temple.
  const widths = [
    [-0.127, 0.049, skin],
    [-0.087, 0.064, skin],
    [-0.069, 0.058, crease],
    [-0.064, 0.075, skin],
    [-0.046, 0.068, skin],
    [-0.042, 0.066, crease],
    [-0.043, 0.067, lash],
    [0.018, 0.068, lash],
    [0.039, 0.08, lash],
    [0.047, 0.083, lash],
    [0.065, 0.079, skin],
    [0.091, 0.069, crease],
    [0.119, 0.066, skin],
    [0.161, 0.051, skin],
  ];
  const M = 36;
  for (let j = 0; j < widths.length; j++) {
    const [v, w, c] = widths[j];
    const start = s.points.length / 3;
    for (let k = 0; k <= M; k++) {
      const u = (2 * k) / M - 1,
        bow = Math.sqrt(1 - u * u);
      const a = v * bow + 0.021 * u - 0.025 * Math.abs(u) ** 3;
      const r = w * (0.029 + 0.971 * bow) - 0.011 * u * u;
      s.vertex(here(u * 0.131, a, r), c, 0.624 + 0.316 * bow);
      if (k && j && j !== 7) {
        const n = start + k;
        const f = [n - M - 2, n - M - 1, n, n - M - 2, n, n - 1];
        s.faces.push(...(dir > 0 ? f : f.reverse()));
      }
    }
  }
  const pupilCenter = -0.018;
  for (let j = 0; j <= 20; j++) {
    const start = s.points.length / 3;
    for (let k = 0; k <= 44; k++) {
      const u = (2 * k) / 44 - 1,
        bow = Math.sqrt(1 - u * u);
      const v = lerp(-0.044, 0.022, j / 20) * bow + 0.021 * u - 0.025 * Math.abs(u) ** 3;
      const r = 0.066 * bow + 0.014 * bow * Math.sin((PI * j) / 20) - 0.008 * u * u;
      const a = u * 0.131 - pupilCenter;
      const d = Math.hypot(a, v - 0.008);
      const c = sclera.clone().lerp(iris, 1 - smooth(d, 0.046, 0.052));
      c.lerp(pupil, 1 - smooth(d, 0.018, 0.025));
      const sparkle = g(a, -0.012 * dir, 0.007) * g(v, 0.016, 0.007);
      s.vertex(
        here(u * 0.131, v, r),
        c.lerp(col(0xfff7e5), sparkle),
        0.398 + 0.422 * bow - 0.293 * (j / 20) ** 3 + sparkle * 1.1,
      );
      if (k && j) {
        const n = start + k,
          f = [n - 46, n - 45, n, n - 46, n, n - 1];
        s.faces.push(...(dir > 0 ? f : f.reverse()));
      }
    }
  }
  for (let j = 0; j < 18; j++) {
    const f = j / 18;
    const brow = (u, r) => here(u, 0.094 + 0.022 * Math.sin((u + 0.08) * 10) + f * 0.029, r).toArray();
    s.lock(
      j % 3 ? 0x2a1c19 : 0x4b2c20,
      brow(-0.119 + 0.137 * f, 0.052),
      brow(0.031 + 0.092 * f, 0.117),
      brow(0.108 + 0.073 * f, 0.037),
      0.009,
      0.641,
      5,
    );
  }
  for (let k = 0; k < 3; k++) {
    const f = 0.022 * k;
    s.lock(
      0x996349,
      here(-0.079, -0.047 - f, 0.051).toArray(),
      here(0.04, -0.102 - f, 0.091).toArray(),
      here(0.152, -0.086 - f, 0.011).toArray(),
      0.006,
      0.616,
      6,
    );
  }
}

function details(s) {
  profile(s, 5);
  for (const dir of [-1, 1]) {
    eyes(s, dir);
    const P = (x, z, offset) => [dir * x, dorsal(x, z) + offset, z];
    s.lock(0x64362b, P(0.02, 0.829, 0.002), P(0.053, 0.847, 0.008), P(0.072, 0.826, 0.001), 0.011, 1, 7);
    s.lock(
      0xd3a27f,
      P(0.042, 0.817, 0.007),
      P(0.069, 0.79, 0.037),
      P(0.112, 0.817, 0.001),
      0.018,
      0.814,
      7,
    );
    // The ear is exposed under a fringe of hair, broader at its upper rim.
    s.finger(0xb57b60, [
      [dir * 0.406, 0.18, 0.089, 0.005],
      [dir * 0.494, 0.212, 0.045, 0.045],
      [dir * 0.558, 0.319, -0.015, 0.049],
      [dir * 0.565, 0.424, -0.035, 0.038],
      [dir * 0.523, 0.497, 0.004, 0.039],
      [dir * 0.48, 0.478, 0.082, 0.034],
      [dir * 0.452, 0.34, 0.121, 0.004],
    ]);
    s.lock(
      0x925e47,
      [dir * 0.48, 0.216, 0.048],
      [dir * 0.598, 0.328, -0.026],
      [dir * 0.497, 0.447, 0.039],
      0.034,
      0.608,
      6,
    );
    s.lock(
      0xb47a5a,
      [dir * 0.427, 0.281, 0.093],
      [dir * 0.509, 0.331, 0.104],
      [dir * 0.478, 0.381, 0.079],
      0.029,
      0.821,
      6,
    );
  }
  return s.finish(0.454);
}
function hair(s) {
  const tones = [0x191718, 0x141416, 0x261e1b, 0x211b1a, 0x302623];
  s.hair = 0.226;
  // The hair splits over the right eyebrow and sweeps behind each ear.
  for (const dir of [-1, 1]) {
    for (let n = 0; n < 84; n++) {
      const q = n / 84,
        v = s.random(),
        bias = s.random();
      const a = 0.918 + q * 2.291 + 0.158 * Math.cos(v * 45),
        x = Math.sin(a) * dir,
        z = Math.cos(a);
      const r = 0.477 + 0.073 * v;
      const angle = a + 0.173 * bias,
        d = dir * Math.sin(angle);
      const bottom = 0.412 + 0.199 * v + 0.036 * z - 0.311 * q + 0.138 * Math.sin(q * 8.1);
      const start = [0.146 + 0.079 * v, 1.012 - 0.079 * q, 0.394 - 0.799 * q];
      s.lock(
        tones[n % 5],
        start,
        [x * 0.569 + 0.034, 1.211 - 0.118 * q, 0.741 * z - 0.039],
        [d * r, bottom, 0.622 * Math.cos(angle) - 0.141 - 0.064 * bias],
        0.067 + 0.046 * bias,
        0.71,
        7,
        [x * (0.557 + 0.062 * v), 0.852 + 0.147 * bias, 0.728 * z - 0.067],
      );
    }
    for (let n = 0; n < 48; n++) {
      const f = n / 47,
        v = s.random();
      const y = 0.692 - 0.294 * f + 0.194 * v;
      const d = dir < 0 ? -1 : 1;
      const x = (dir > 0 ? 0.36 : 0.148) + f * (dir > 0 ? 0.18 : 0.357);
      const z = 0.561 - 0.207 * f + 0.047 * v;
      const start = [0.088 + 0.041 * v, 1.016 - 0.226 * f, 0.348 - 0.334 * f];
      const over = [0.086 + d * (0.246 + 0.056 * v), 1.075 + 0.126 * v, 0.521 - 0.068 * f];
      const back = [
        dir * (x + 0.083 * v),
        y + 0.209 + 0.017 * Math.cos(v * 39),
        0.609 - 0.141 * f + 0.093 * v,
      ];
      s.lock(tones[n % 5], start, over, [dir * x, y, z], 0.034 + 0.039 * v, 0.689, 7, back);
    }
  }
  // Fine bangs cross the temples in clusters with loose ends.
  for (const d of [-1, 1])
    for (let j = 0; j < 48; j++) {
      const q = j / 47,
        k = s.random(),
        t = s.random();
      const x = d * (0.291 + 0.226 * q),
        y = 0.713 - 0.347 * q + 0.197 * t;
      const z = 0.533 - 0.361 * q + 0.121 * k;
      s.lock(
        tones[j % 5],
        [0.117 + 0.021 * k, 0.995, 0.386 - 0.169 * q],
        [x * 0.52 + 0.069, 1.183 + 0.045 * t, 0.661 - 0.179 * q],
        [x + d * (0.033 * k - 0.018), y - 0.047 * k, z - 0.041 * t],
        0.021 + 0.034 * t,
        0.763,
        6,
        [d * (0.535 + 0.083 * k - 0.184 * (1 - q)), 0.705 + 0.177 * t, z + 0.093],
      );
    }
  for (let j = 0; j < 27; j++) {
    const q = s.random();
    s.lock(
      tones[j % 5],
      [0.019 + 0.144 * q, 1.028, 0.213 + 0.076 * q],
      [-0.15 * q, 1.176, 0.517 + 0.045 * q],
      [-0.229 * q - 0.016, 0.814 - 0.169 * q + 0.117 * s.random(), 0.586 + 0.023 * s.random()],
      0.027 + 0.024 * s.random(),
      0.76,
      7,
      [-0.028 - 0.149 * q, 1.004, 0.61 + 0.03 * q],
    );
  }
  // Short, stray locks curve below the ear toward the neck.
  for (let n = 0; n < 63; n++) {
    const a = 1.812 + s.random() * 2.658,
      d = Math.sin(a),
      z = Math.cos(a);
    const t = s.random();
    s.lock(
      tones[n % 5],
      [d * 0.335, 0.739, z * 0.4],
      [d * 0.577, 0.468, z * 0.648],
      [d * (0.497 + 0.128 * t), 0.141 - 0.25 * t, z * 0.454 - 0.265],
      0.064 + 0.038 * t,
      0.821,
      5,
    );
  }
  s.finish(0.43);
}

// Use an independent lower pivot instead of stretching a front projection
// across the side of the jaw. Teeth and tongue travel with that pivot.
export function cartHead(head, Sculpture) {
  const pivot = new T.Group();
  pivot.position.set(0, 0.061, 0.215);
  const lower = new T.Group();
  lower.position.copy(pivot.position).negate();
  pivot.add(lower);
  head.add(pivot);
  const upper = shell(new Sculpture(head), false);
  shell(new Sculpture(lower), true);
  const path = dentalArc();
  teeth(new Sculpture(head, 642), false, path);
  teeth(new Sculpture(lower, 556), true, path);
  details(new Sculpture(head, 924));
  hair(new Sculpture(head, 227));
  const inner = new Sculpture(lower);
  for (let j = -1; j <= 1; j++) {
    const d = j * 0.136;
    inner.finger(j ? 0x783330 : 0x8c3936, [
      [d, -0.006, 0.25, 0.012],
      [d, -0.199, 0.472, 0.129],
      [d, -0.357, 0.798, 0.129],
      [d, -0.529, 1.095, 0.095],
      [d * 0.87, -0.58, 1.323, 0.079],
      [d * 0.611, -0.593, 1.491, 0.011],
    ]);
  }
  inner.finish(0.305);
  const chin = new T.Object3D();
  chin.position.set(0, -0.702, 1.459);
  lower.add(chin);
  const lip = new T.Object3D();
  lip.position.set(0, -0.411, 1.59);
  head.add(lip);
  head.userData.chin = chin;
  head.userData.lip = lip;
  head.userData.voice = (strength) => {
    const f = clamp(strength, 0, 1);
    pivot.rotation.x = 0.489 * f * f + 0.113 * f;
    pivot.position.z = 0.215 - 0.094 * f;
  };
  return upper;
}
