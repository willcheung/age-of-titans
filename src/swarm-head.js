import * as T from "three";
import { Sculpture } from "./sculpt.js";
import { surface, section, bell, smooth, skinTones, coat } from "./swarm-skin.js";
import faces from "../assets/textures/roving.png";

const atlas = new T.TextureLoader().load(faces);
atlas.colorSpace = T.SRGBColorSpace;
atlas.anisotropy = 8;
const painted = new T.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.83 });
painted.onBeforeCompile = (s) => {
  s.vertexShader =
    "attribute float projection; varying float portrait;\n" +
    s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nportrait=projection;");
  s.fragmentShader =
    "varying float portrait;\n" +
    s.fragmentShader.replace(
      "#include <map_fragment>",
      `
    diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,portrait);
  `,
    );
};
// Texture-space landmarks. Each face has its own orbital, malar and mandibular planes.
// Centre, skull, eyes, nose, mouth, chin, temple, cheek, jaw and chin widths, facial width and depth.
const traits = [
  [214, 4, 160, 253, 307, 413, 129, 114, 92, 55, 0.458, 0.53],
  [626, 3, 135, 211, 279, 411, 138, 127, 89, 51, 0.486, 0.537],
  [1046, 5, 139, 196, 260, 407, 152, 148, 167, 124, 0.591, 0.548],
  [213, 421, 495, 528, 636, 832, 139, 176, 194, 136, 0.657, 0.597],
  [628, 422, 527, 599, 687, 821, 158, 161, 185, 157, 0.649, 0.568],
  [1047, 421, 515, 578, 663, 826, 154, 163, 159, 105, 0.594, 0.548],
  [212, 837, 950, 1046, 1151, 1249, 118, 110, 86, 48, 0.416, 0.499],
  [625, 837, 910, 946, 1093, 1248, 130, 128, 117, 78, 0.452, 0.527],
  [1041, 840, 985, 1050, 1127, 1246, 155, 164, 146, 82, 0.542, 0.541],
];
const earY = [0.505, 0.484, 0.46, 0.566, 0.5, 0.469, 0.49, 0.45, 0.519];

function cranium(i, cheap) {
  const [cx, top, eye, nose, mouth, chin, brow, cheek, jaw, tip, r, depth] = traits[i];
  const f = (y) => (y - top) / (chin - top),
    E = f(eye),
    N = f(nose),
    M = f(mouth);
  const ext = Math.max(brow, cheek, jaw),
    flat = i === 4,
    heavy = i === 3;
  const eyeX = [0.54, 0.51, 0.48, 0.407, 0.418, 0.45, 0.499, 0.468, 0.51][i];
  const rows = [
    [0.0, 6, 0.053, 0.01],
    [0.017, brow * 0.48, 0.47, -0.031],
    [0.078, brow * 0.826, 0.797, -0.031],
    [Math.max(0.118, E * 0.65), brow * 0.966, 0.97, -0.016],
    [E, brow, 1, 0],
    [(E + N) * 0.5, cheek, 0.979, 0.006],
    [N, cheek, 0.945, 0.028],
    [(M + N) * 0.5, 0.55 * cheek + 0.45 * jaw, 0.91, 0.038],
    [M, jaw, 0.872, 0.051],
    [M + (1 - M) * 0.42, jaw * (flat ? 1 : 0.92), 0.77, 0.065],
    [0.937, tip, 0.578, 0.118],
    [0.989, tip * 0.64, 0.31, 0.174],
    [1, 6, 0.046, 0.196],
  ];
  const blend = [],
    open = [],
    look = [];
  const tone = new T.Color(skinTones[i]);
  const g = surface(cheap ? 22 : 64, cheap ? 18 : 54, (u, x, z) => {
    const [v, rad, thick, cz] = section(rows, u),
      y = 1.128 - 1.342 * v;
    const w = rad / ext,
      side = Math.abs(x),
      front = smooth(z, 0, 1),
      X = x * w;
    const mag = Math.abs(X);
    const flatness = flat || i === 2 ? 0.084 : 0.033;
    const eyeB = bell(mag, v, eyeX, E, 0.242, 0.053);
    const socket = bell(mag, v, eyeX, E - 0.013, 0.282, 0.087);
    const browLift = bell(mag, v, eyeX, E - 0.083, 0.352, 0.051);
    const nasal = bell(mag, v, 0, (N + E) * 0.5, 0.136, (N - E) * 0.88 + 0.026);
    const bulb = bell(mag, v, 0, N - 0.008, i === 8 ? 0.271 : 0.186, 0.049);
    const ala = bell(mag, v, 0.154, N - 0.002, 0.139, 0.041);
    const ridge = bell(mag, v, 0.594, E + 0.124, 0.236, 0.106);
    const lips = bell(mag, v, 0, M, 0.619, i === 7 ? 0.205 : 0.102);
    const gorge = bell(mag, v, 0, M, i === 3 ? 0.366 : 0.338, i === 7 ? 0.13 : 0.062);
    const cut = [0.006, 0.064, 0.0, 0.102, 0.009, 0.009, 0.077, 0.143, 0.067][i];
    const tipOfChin = bell(mag, v, 0, Math.min(0.954, M + 0.17), 0.609, 0.11);
    const relief =
      -socket * 0.121 +
      eyeB * 0.062 +
      0.092 * browLift +
      0.142 * nasal +
      (i === 8 ? 0.24 : 0.139) * bulb +
      0.073 * ala +
      0.05 * ridge +
      0.091 * lips -
      cut * gorge +
      0.164 * tipOfChin;
    const dz = cz + depth * thick * z + (z > 0 ? flatness * side * z + relief * front : 0);
    const sideWeight = smooth(z, 0.08, 0.53);
    blend.push(sideWeight);
    const base = coat(tone, 0.83 + 0.13 * z + (1 - u) * 0.08, 0.06);
    const c = base.map((h) => T.MathUtils.lerp(h, 1, sideWeight));
    const lower = smooth(v, M - 0.039, M + 0.188) * smooth(z, -0.48, 0.77);
    open.push(
      0,
      -lower * [0.028, 0.052, 0.021, 0.116, 0.021, 0.031, 0.053, 0.11, 0.058][i],
      -0.043 * lower,
    );
    look.push(0, 0.042 * (browLift + 0.143 * eyeB) * front, 0.013 * eyeB);
    const Y = top + (chin - top) * Math.max(0.006, Math.min(0.994, v));
    const sample = rad * x * (1.008 + 0.086 * Math.max(0, 0.7 - z));
    return [X * r, y, dz, c, (cx + sample) / 1254, 1 - Y / 1254];
  });
  g.setAttribute("projection", new T.Float32BufferAttribute(blend, 1));
  if (!cheap) {
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [open, look].map((pos) => new T.Float32BufferAttribute(pos, 3));
  }
  return new T.Mesh(g, painted);
}
const colors = [
  [0x231d20, 0x382828, 0x4c3025, 0x281b14],
  [0x191721, 0x28232c, 0x372f38, 0x181722],
  [0x241912, 0x3e271a, 0x513528, 0x251917],
  [0x231a17, 0x382820, 0x523726, 0x30211b],
  [0x211b19, 0x392c25, 0x493830, 0x211c19],
  [0xb28444, 0xddbc73, 0xf6ce80, 0x8b662f],
  [0x543623, 0x704830, 0x8d5c42, 0x513728],
  [0x482a1b, 0x643724, 0x734d38, 0x372320],
];
// The base cap closes the hairline. The outer locks curve over it and swing at the ends.
function hairline(i, x, z) {
  const fringe = smooth(z, 0.218, 0.643);
  const edge = [0.78, 0.812, 0.946, 1.052, 0.903, 0.956, 0.935, 1.042][i];
  const back = [0.123, -0.091, 0.337, 0.361, 0.217, 0.283, 0.182, 0.214][i];
  const comb = [0.133, -0.03, 0.053, -0.044, 0.009, -0.038, 0.077, -0.081][i];
  return T.MathUtils.lerp(back + 0.217 * Math.abs(x), edge + x * comb, fringe);
}
function scalp(i, cheap) {
  const r = traits[i][10],
    depth = traits[i][11],
    tone = new T.Color(colors[i][0]);
  const g = surface(cheap ? 17 : 48, cheap ? 8 : 16, (u, x, z, a) => {
    const edge = hairline(i, x, z);
    const y = 1.152 - (1.152 - edge) * (1 - Math.cos(u * 1.571));
    const f = (1.162 - y) / 0.535;
    const rad = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - f) ** 2));
    const profile = (1.016 + 0.016 * Math.sin(17 * a + u * 0.7)) * rad * (1 - 0.21 * smooth(f, 1, 2));
    const taper = i === 3 ? 0.788 + 0.161 * (1 - z) : 1;
    return [r * x * profile * taper, y, depth * z * profile - 0.009, coat(tone, 1.22 - 0.423 * u)];
  });
  return new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.878, side: T.DoubleSide }),
  );
}
function style(i, cheap) {
  const g = new T.Group(),
    s = new Sculpture(g, 63271 + i * 1231);
  const r = traits[i][10],
    depth = traits[i][11],
    palette = colors[i];
  const count = cheap ? 30 : [177, 199, 183, 224, 187, 177, 170, 172][i];
  const straight = i === 4 || i === 1,
    long = i === 1;
  const sweep = [-0.174, 0.028, -0.071, 0.035, 0.014, -0.081, 0.087, -0.072][i];
  for (let n = 0; n < count; n++) {
    const a = 2.3999632 * n,
      x = Math.sin(a),
      z = Math.cos(a),
      p = s.random(),
      q = s.random(),
      u = s.random();
    const front = smooth(z, 0.36, 0.76),
      bang = front > 0.57;
    const side = smooth(Math.abs(x), 0.63, 0.94);
    const root = 0.059 + 0.624 * u;
    const edge = hairline(i, x, z);
    const asym = straight
      ? 0.069
      : i === 2
        ? 0.162
        : i === 3
          ? 0.086
          : i === 5
            ? 0.159
            : i === 7
              ? 0.152
              : 0.188;
    const len = long ? (1 - front) * (0.86 + 0.119 * q) : 0;
    const point =
      edge - len - asym * (q - 0.21) + (i === 3 ? 0.047 : 0) + (bang && i === 7 ? 0.044 * p : 0);
    const top = 1.106 + 0.085 * (1 - root) + 0.052 * p;
    const spread = r * [1.017, 1.081, 1.007, 0.787, 1.042, 1.006, 1.137, 1.101][i];
    const curl = (i === 3 ? 0.22 : i === 2 ? 0.13 : 0.068) * (p - 0.462);
    const blow = long ? 0.184 * (0.8 + q) : i === 2 ? 0.126 * q : 0.023;
    const fine = !cheap && n % 4 === 3;
    const thick = cheap ? 0.125 : fine ? 0.009 + 0.008 * p : (straight ? 0.046 : 0.038) + 0.021 * p;
    const arm = straight ? 0.077 : 0.072 + 0.088 * q;
    const tipX = x * (spread + blow) + sweep * front + curl + side * len * x * 0.183;
    const tipZ =
      z * (depth + (i === 3 ? -0.092 : i === 7 ? 0.008 : 0.046)) -
      (0.049 + 0.391 * len) * (1 - front) +
      (bang ? 0.049 : 0);
    s.hair = cheap ? 0 : long ? (1 - front) * 0.66 + 0.154 : i === 4 ? 0.108 : 0.172;
    // A short, swept crown on the runner, tight curls on the heavy,
    // a fine blunt fringe on the trudge and longer strands on the stragglers.
    if (i === 3) {
      const baseY = 1.132 - 0.219 * u * u;
      const rx = x * spread * u * 0.978,
        rz = z * depth * u * 0.944;
      const D = z > 0.35 ? 0.21 : 0.521;
      const height = Math.max(point - (fine ? 0.09 : 0.028), 1.056 - D * u * u);
      s.lock(
        palette[n % 4],
        [rx * 0.68, baseY, rz * 0.63],
        [rx - 0.174 * p, baseY + 0.227, rz + 0.035],
        [
          x * (spread + 0.05) * (0.617 + 0.42 * u) - 0.073,
          height + (0.124 * q - 0.059),
          z * 0.61 * (0.513 + 0.494 * u) - 0.019,
        ],
        thick * 1.16,
        0.697,
        cheap ? 3 : 7,
        [rx + 0.135, baseY + 0.217 * q, rz + 0.157],
      );
      if (!cheap && n % 2 === 1) {
        // Flyaway hairs break the angular silhouette of the curls.
        const f = u * 0.71 + 0.291;
        s.lock(
          palette[n % 4],
          [rx * 0.98, baseY, rz * 0.96],
          [x * spread * f - 0.261, baseY + 0.333, z * depth * f + 0.028],
          [x * spread * f + 0.099, height - 0.017 * q, z * 0.69 * f - 0.035],
          0.011,
          0.792,
          6,
          [x * spread * f + 0.087, baseY + 0.261 * q, z * 0.741 * f + 0.057],
        );
      }
      if (z < 0.46 && n % 2 === 1)
        s.lock(
          palette[n % 4],
          [rx, 1.105, rz],
          [x * spread * 1.39 + 0.04, 0.937, z * 0.754],
          [x * spread * 1.34 + 0.094 * curl, edge - 0.196 * q, z * 0.622],
          thick * 1.215,
          0.77,
          cheap ? 4 : 7,
        );
    } else {
      const offset = i === 2 ? 0.191 * (p - 0.712) : i === 7 ? 0.123 * Math.sign(x) : 0;
      const drop = i === 2 ? -0.123 + 0.211 * u : 0;
      const hook = i === 5 ? 0.087 * Math.sin(7 * a) : straight ? 0 : curl;
      if (!cheap && n % 3 === 1) {
        const flare = 0.068 + 0.058 * q;
        s.lock(
          palette[(n + 1) % 4],
          [x * r * root, top - 0.049 * root, z * 0.399 * root],
          [
            x * spread * 0.892 + sweep * 0.74 + offset,
            top + 0.183 + arm * 0.461,
            z * (depth + 0.103) + drop,
          ],
          [
            tipX + offset + hook + flare * x,
            point + Math.abs(offset) * 0.28 - 0.031 - 0.079 * q,
            tipZ + z * flare,
          ],
          0.009 + 0.005 * p,
          0.659,
          7,
          [
            x * (spread + arm + flare * 0.47) + sweep * 0.76 + offset * 0.69,
            Math.max(0.587, point + 0.199),
            z * (depth + 0.261) - 0.069 * len,
          ],
        );
      }
      s.lock(
        palette[n % 4],
        [x * r * root, top - 0.049 * root, z * 0.398 * root],
        [
          x * spread * 0.86 + sweep * 0.74 + offset,
          top + 0.145 + arm * 0.35,
          z * (depth + 0.087) + drop,
        ],
        [tipX + offset + hook, point + Math.abs(offset) * 0.28, tipZ],
        thick,
        0.789,
        cheap ? 3 : long ? 8 : 6,
        [
          x * (spread + arm) + sweep * 0.76 + offset * 0.6,
          Math.max(0.587, point + 0.199),
          z * (depth + 0.234) - 0.069 * len,
        ],
      );
    }
  }
  const out = s.finish(0.707);
  out.userData.unique = false;
  return out;
}
export function portrait(i, cheap = false) {
  const skull = cranium(i, cheap);
  const ears = new T.Group(),
    s = new Sculpture(ears);
  const w = traits[i][10],
    tone = skinTones[i];
  for (const d of [-1, 1]) {
    const cx = d * (w - 0.043),
      y = earY[i];
    s.finger(tone, [
      [cx, y + 0.092, 0.043, 0.034],
      [cx + 0.091 * d, y + 0.171, 0.03, 0.049],
      [cx + 0.15 * d, y + 0.109, 0.012, 0.044],
      [cx + 0.133 * d, y - 0.016, 0.022, 0.036],
      [cx + 0.078 * d, y - 0.136, 0.052, 0.044],
      [cx, y - 0.139, 0.058, 0.036],
    ]);
    s.finger(0xa8654d, [
      [cx, y + 0.08, 0.017, 0.061],
      [cx + 0.085 * d, y + 0.071, 0.037, 0.059],
      [cx + 0.079 * d, y - 0.042, 0.049, 0.047],
      [cx + 0.031 * d, y - 0.112, 0.041, 0.051],
    ]);
  }
  const ear = s.finish();
  ear.userData.unique = false;
  return { skull, ear, cap: i === 8 ? null : scalp(i, cheap), locks: i === 8 ? null : style(i, cheap) };
}
