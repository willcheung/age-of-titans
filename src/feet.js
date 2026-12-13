import * as T from "three";
import { dermis } from "./dermis.js";

// Sections run heel to toe. Most of the body's weight is borne by two
// contact patches, the heel pad and the ball behind the first two toes.
const stations = [
  [-0.459, 0.025, -0.264, -0.117, 0.004],
  [-0.411, 0.172, -0.369, 0.021, 0.013],
  [-0.32, 0.252, -0.429, 0.208, 0.018],
  [-0.223, 0.296, -0.45, 0.358, 0.021],
  [-0.111, 0.317, -0.45, 0.416, 0.012],
  [0.012, 0.321, -0.448, 0.444, 0.003],
  [0.14, 0.31, -0.435, 0.362, -0.008],
  [0.264, 0.304, -0.421, 0.184, -0.018],
  [0.362, 0.327, -0.414, 0.123, -0.021],
  [0.509, 0.374, -0.439, 0.049, -0.025],
  [0.667, 0.421, -0.45, -0.004, -0.024],
  [0.765, 0.446, -0.45, -0.036, -0.018],
  [0.867, 0.447, -0.445, -0.086, -0.019],
  [0.948, 0.389, -0.427, -0.119, -0.066],
  [1.014, 0.321, -0.392, -0.17, -0.106],
  [1.043, 0.223, -0.324, -0.222, -0.127],
  [1.047, 0.02, -0.297, -0.265, -0.128],
];
const hues = [
  [0x833023, 0xc08e64, 0xdac398],
  [0x895743, 0xad785b, 0xbb8868],
  [0x7c3632, 0xbf856a, 0xe2a789],
  [0x883b32, 0xb38459, 0xc9b280],
  [0x9e6849, 0xb48860, 0xeae2c4],
  [0xbc8769, 0xd5a179, 0xe2bd9d],
  [0x967055, 0xb78f65, 0xcfae89],
  [0xaca9a6, 0xcdcac5, 0xe1ddd6],
];
const sq = (v) => v * v;
const bump = (v, center, w) => Math.exp(-sq((v - center) / w));
export function sculptFoot(parent, i, side) {
  const pos = [],
    indices = [],
    colors = [];
  const [tone, ligament, nail] = hues[i].map((h) => new T.Color(h));
  const exposed = [0, 2, 3, 7].includes(i);
  const flip = side < 0;
  const temp = new T.Color();
  const add = (x, y, z, color, shade) => {
    pos.push(x * side, y, z);
    colors.push(color.r * shade, color.g * shade, color.b * shade);
  };
  function section(count, n, sample) {
    const start = pos.length / 3;
    for (let j = 0; j < count; j++) {
      const base = pos.length / 3;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 2 * Math.PI;
        sample(j, Math.cos(a), Math.sin(a));
        if (j) {
          const u = base + k,
            v = base + ((k + 1) % n);
          indices.push(u - n, v - n, u, u, v - n, v);
        }
      }
    }
    const end = pos.length / 3 - n;
    for (let k = 1; k < n - 1; k++)
      indices.push(start, start + k + 1, start + k, end, end + k, end + k + 1);
  }
  section(stations.length, 36, (j, u, v) => {
    const [z, r, floor, ceiling, x0] = stations[j];
    const arch = bump(z, 0.335, 0.209) * T.MathUtils.smoothstep(-u, -0.22, 0.82);
    const x = x0 + r * u;
    const s = 0.5 + 0.5 * Math.sign(v) * Math.pow(Math.abs(v), 0.836);
    let y = T.MathUtils.lerp(floor + 0.123 * arch, ceiling, s);
    const forefoot = bump(z, 0.543, 0.421);
    const cord = Math.pow(Math.max(0, Math.cos((37 * x) / (0.86 + z * 0.31) - 1.1 * z)), 4) * forefoot;
    const edge = bump(z, 0.017, 0.247);
    y += (0.026 * cord - 0.036 * u * forefoot + 0.016 * bump(x, -0.128, 0.221)) * Math.max(0, v);
    const band = exposed ? 0.14 * edge + 0.491 * cord : 0.016 * edge + 0.115 * cord;
    add(
      x * (1 + 0.051 * edge * Math.abs(u)),
      y,
      z,
      temp.copy(tone).lerp(ligament, band),
      0.638 + 0.315 * s + 0.036 * Math.cos(u * 7) - 0.326 * bump(z, 0, 0.293) * Math.max(0, v),
    );
  });
  for (let k = 0; k < 5; k++) {
    const x = [-0.322, -0.116, 0.062, 0.232, 0.371][k],
      w = [0.116, 0.093, 0.086, 0.077, 0.067][k],
      tip = [1.375, 1.34, 1.287, 1.217, 1.13][k] + (i === 6 ? 0.075 : 0),
      base = 0.724 - 0.111 * (k / 4) ** 2;
    const toe = (f) => x * (0.792 + 0.263 * f);
    const levels = [
      [0.001, 0.29, 0.36],
      [0.181, 0.78, 0.87],
      [0.342, 1, 1],
      [0.463, 1.004, 0.963],
      [0.55, 0.891, 0.827],
      [0.615, 0.838, 0.721],
      [0.698, 0.914, 0.845],
      [0.761, 0.915, 0.856],
      [0.824, 0.913, 0.817],
      [0.916, 0.804, 0.733],
      [0.967, 0.538, 0.563],
      [1, 0.081, 0.082],
    ];
    section(levels.length, 16, (n, u, v) => {
      const [f, r, h] = levels[n];
      const height = h * w * 1.166,
        y = -0.316 - 0.021 * (k / 4) + 0.032 * bump(f, 0.431, 0.149);
      add(
        toe(f) + r * w * u,
        y + height * v,
        base + f * (tip - base),
        temp.copy(tone).lerp(ligament, (exposed ? 0.485 : 0.236) * bump(f, 0.574, 0.064)),
        (0.846 + 0.19 * v) * (0.95 + 0.047 * Math.sin(f * 10.3)),
      );
    });
    if (i !== 4) {
      section(6, 10, (n, u, v) => {
        const f = [0.754, 0.78, 0.825, 0.895, 0.928, 0.961][n],
          radius = [0.06, 0.452, 0.628, 0.62, 0.48, 0.041][n],
          top = w * (0.982 - 1.32 * (f - 0.754)) - 0.318 - (0.021 * k) / 4;
        add(
          toe(f) + w * radius * u,
          top - (u * radius) ** 2 * 0.524 * w + v * 0.011,
          base + f * (tip - base),
          nail,
          0.818 + 0.132 * v + (0.062 * n) / 5,
        );
      });
    }
    // Tendons taper into the ankle, leaving the instep visible between them.
    section(13, 9, (j, u, v) => {
      const f = j / 12,
        z = 0.199 + 0.638 * f;
      const x0 = (0.252 + 0.761 * f) * x;
      const y = 0.139 - 0.155 * f + 0.129 * (1 - f) ** 5 - 0.071 * f ** 4 - 0.036 * x0;
      const w = (0.021 + 0.009 * (1 - f)) * Math.sin(Math.PI * f);
      add(x0 + u * w, y + v * w * 0.647 - 0.096 * (x0 / 0.42) ** 2, z, ligament, 0.878 + 0.143 * v);
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(flip ? indices.reverse() : indices);
  g.computeVertexNormals();
  const skin = dermis(new T.MeshStandardMaterial({ vertexColors: true }), i, "foot");
  const m = new T.Mesh(g, skin);
  m.userData.unique = m.castShadow = m.receiveShadow = true;
  // A relative shape key flexes the toes at push-off before the ankle
  // rolls forward. The heel and ankle seam remain completely stationary.
  const flex = new Float32Array(pos.length);
  for (let j = 0; j < pos.length; j += 3) {
    const z = pos[j + 2] - 0.787,
      y = pos[j + 1] + 0.315;
    const angle = 0.446 * T.MathUtils.smoothstep(z, 0, 0.297);
    flex[j + 1] = z * Math.sin(angle) + y * (Math.cos(angle) - 1);
    flex[j + 2] = z * (Math.cos(angle) - 1) - y * Math.sin(angle);
  }
  g.morphTargetsRelative = true;
  g.morphAttributes.position = [new T.BufferAttribute(flex, 3)];
  m.updateMorphTargets();
  parent.userData.flex = m.morphTargetInfluences;
  parent.add(m);
}
