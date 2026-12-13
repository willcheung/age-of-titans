// The supplied turnarounds are material references for curved individual body parts.
// Coordinates below are on the source sheets, measured from the top left.
import * as T from "three";
import fighter from "../assets/textures/fighter.png";
import ape from "../assets/textures/ape.png";
import lion from "../assets/textures/lion.png";
import ivory from "../assets/textures/ivory.png";
import climber from "../assets/textures/climber.png";
// Decode the embedded atlases while the battlefield is loading. The first
// frame of an unfamiliar Titan must already have all its surfaces.
const sheets = new Map();
export const skinReady = Promise.all(
  [fighter, ape, lion, ivory, climber].map(
    (url) =>
      new Promise((resolve, reject) => {
        const map = new T.TextureLoader().load(url, resolve, undefined, reject);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
        sheets.set(url, map);
      }),
  ),
);
const texture = (url) => sheets.get(url);
function material(url, color = 0xffffff, depth = 0.01) {
  const map = texture(url);
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: depth, roughness: 0.81, color });
}

// Catmull-Rom interpolation keeps the silhouette continuously curved across stations.
function blend(rows, f) {
  const i = Math.min(rows.length - 2, Math.floor(f)),
    t = f - i;
  const a = rows[Math.max(0, i - 1)],
    b = rows[i],
    c = rows[i + 1],
    d = rows[Math.min(rows.length - 1, i + 2)];
  return b.map(
    (e, j) =>
      e +
      0.5 *
        t *
        (c[j] - a[j] + t * (2 * a[j] - 5 * e + 4 * c[j] - d[j] + t * (3 * e - 3 * c[j] + d[j] - a[j]))),
  );
}
// Elevation, half-width, depth, texture Y, front center and radius, then back center and radius.
const fighterRows = [
  [4.84, 0.36, 0.418, 168, 322, 21, 939, 25],
  [4.45, 0.49, 0.5, 192, 322, 31, 939, 32],
  [4.03, 0.79, 0.59, 220, 321, 55, 939, 49],
  [3.685, 1.415, 0.669, 240, 320, 107, 938, 90],
  [3.31, 1.934, 0.826, 264, 320, 137, 938, 139],
  [2.948, 1.995, 0.891, 288, 320, 113, 938, 128],
  [2.67, 1.901, 0.84, 322, 320, 101, 938, 105],
  [2.42, 1.8, 0.706, 345, 320, 105, 938, 99],
  [2.1, 1.665, 0.736, 377, 320, 99, 938, 97],
  [1.729, 1.502, 0.691, 418, 320, 79, 938, 79],
  [1.24, 1.347, 0.728, 459, 320, 77, 938, 76],
  [0.848, 1.2, 0.692, 494, 320, 78, 938, 80],
  [0.451, 1.119, 0.692, 532, 320, 85, 938, 89],
  [0.153, 1.158, 0.707, 560, 320, 94, 938, 89],
  [-0.2, 1.181, 0.649, 581, 320, 78, 938, 72],
];
const beastRows = [
  [4.7, 0.445, 0.44, 107, 276, 41],
  [4.192, 0.719, 0.63, 121, 276, 63],
  [3.883, 1.554, 0.858, 135, 276, 108],
  [3.49, 1.986, 1.012, 159, 276, 143],
  [3.1, 2.083, 1.088, 185, 276, 142],
  [2.763, 2.059, 1.08, 208, 276, 133],
  [2.415, 1.974, 0.978, 233, 270, 118],
  [1.984, 1.815, 1.02, 257, 270, 105],
  [1.52, 1.689, 1.07, 287, 272, 89],
  [1.023, 1.634, 1.128, 319, 272, 89],
  [0.571, 1.576, 1.128, 351, 276, 99],
  [0.17, 1.438, 1.014, 374, 276, 83],
  [-0.212, 1.352, 0.956, 400, 276, 86],
];
const hammerRows = [
  [4.8, 0.314, 0.39, 157, 165, 9],
  [4.453, 0.42, 0.462, 166, 169, 13],
  [4.195, 0.46, 0.479, 176, 174, 16],
  [3.912, 0.536, 0.55, 183, 178, 23],
  [3.634, 1.284, 0.647, 192, 180, 37],
  [3.302, 1.73, 0.795, 201, 180, 42],
  [2.91, 1.798, 0.834, 216, 180, 41],
  [2.6, 1.674, 0.788, 229, 180, 38],
  [2.19, 1.506, 0.703, 246, 180, 36],
  [1.74, 1.305, 0.652, 264, 180, 34],
  [1.18, 1.158, 0.647, 283, 180, 31],
  [0.743, 1.096, 0.598, 303, 180, 31],
  [0.284, 1.07, 0.591, 318, 180, 34],
  [-0.082, 1.143, 0.583, 329, 180, 36],
  [-0.32, 1.165, 0.581, 337, 180, 38],
];
const sq = (x) => x * x;
const gauss = (x, y, u, v, rx, ry) => Math.exp(-sq((x - u) / rx) - sq((y - v) / ry));
export function sculptTrunk(mesh, i) {
  const rows =
    i === 1
      ? [
          ...fighterRows.slice(0, -1),
          [-0.112, 1.328, 0.858, 578, 320, 88, 938, 84],
          [-0.368, 1.395, 0.824, 598, 320, 75, 938, 88],
          [-0.69, 1.229, 0.695, 614, 320, 51, 938, 63],
          [-0.917, 0.669, 0.419, 628, 320, 31, 938, 34],
          [-1.026, 0.053, 0.036, 635, 320, 11, 938, 9],
          [-1.027, 0.002, 0.002, 635, 320, 11, 938, 9],
        ]
      : i === 7
        ? [
            ...hammerRows.slice(0, -2),
            [-0.027, 1.235, 0.761, 325, 180, 32],
            [-0.273, 1.353, 0.847, 331, 180, 34],
            [-0.569, 1.338, 0.812, 339, 180, 27],
            [-0.835, 0.852, 0.507, 343, 180, 22],
            [-0.978, 0.248, 0.233, 345, 180, 16],
            [-1.041, 0.001, 0.001, 347, 180, 9],
          ]
        : i === 6
          ? beastRows
          : fighterRows;
  const mat = material(
    i === 6 ? ape : i === 7 ? ivory : fighter,
    i === 6 ? 0xf9ecdf : i === 7 ? 0xfffdfb : i === 5 ? 0xfff7e8 : i === 4 ? 0xffedcc : 0xf8e6d5,
    i === 7 ? 0.007 : 0.028,
  );
  const w = i === 6 ? 554 : i === 7 ? 468 : 1254,
    h = i === 7 ? 654 : w;
  const pts = [],
    uv = [],
    idx = [],
    shade = [],
    n = 44,
    bands = (rows.length - 1) * 4;
  for (let back of [false, true]) {
    for (let j = 0; j <= bands; j++) {
      const [y, rx, rz, v, fx, fu, bx, bu] = blend(rows, j / 4);
      for (let k = 0; k <= n; k++) {
        const a = Math.PI * (k / n - 0.5),
          x = Math.sin(a),
          z = Math.cos(a),
          u = Math.abs(x);
        // Deltoid transition, defined sternum, segmented core and scapulae.
        let depth = rz,
          light = 1;
        if (back) {
          depth =
            rz * (i === 6 ? 1.06 : 0.97) +
            0.226 * gauss(u, y, 0.56, 2.82, 0.32, 0.61) +
            0.105 * gauss(u, y, 0.65, 1.87, 0.28, 0.73) -
            0.115 * gauss(u, y, 0, 2, 0.095, 1.66);
          if (i === 6) light = 0.06;
          if (i === 7) light = 0.76;
        } else {
          depth +=
            0.194 * gauss(u, y, 0.48, 2.959, 0.391, 0.347) - 0.108 * gauss(u, y, 0, 2.96, 0.093, 0.39);
          for (let b = 0; b < 4; b++)
            depth +=
              (i === 6 && b > 1 ? 0.026 : 0.079) * gauss(u, y, 0.25, 2.099 - b * 0.484, 0.211, 0.192);
          depth += 0.047 * Math.cos(13 * y - 6 * u) * gauss(u, y, 0.741, 1.56, 0.23, 0.93);
        }
        if ((i === 7 || i === 1) && y < 1.25) {
          const line = -0.77 + Math.pow(u, 1.286) * 0.931;
          depth += 0.093 * gauss(u, y, 0.76, 0.208, 0.24, 0.507);
          depth -= 0.064 * Math.exp(-sq((y - line) / 0.081)) * gauss(u, y, 0.586, -0.223, 0.419, 0.779);
          if (back) depth += 0.392 * gauss(u, y, 0.517, -0.419, 0.385, 0.412);
        }
        pts.push(x * rx, y, (back ? -1 : 1) * z * depth);
        let tx = back && bx != null ? bx - x * bu : fx + x * fu,
          ty = v;
        if (i === 6 && back) {
          tx = 255 + x * 66;
          ty = 152 + y * 3;
        }
        if (i === 7 && back && y > 3.5) {
          tx = 177 + 30 * x;
          ty = 202 + (y - 3.5) * 25;
        }
        uv.push(tx / w, 1 - ty / h);
        if (i === 7 && !back) {
          const sternum = gauss(u, y, 0, 2.343, 0.044, 1.44);
          const ribs =
            gauss(u, y, 0.234, 1.445, 0.254, 1.17) *
            (1 + Math.cos(12.974 * (y - 2.579) + 0.227 * Math.cos(7.78 * u)));
          const edge = 0.392 - Math.cos(4.61 * y) * 0.058;
          const split = gauss(u, y, edge, 1.483, 0.039, 1.056);
          light *= 1 - 0.347 * sternum - 0.108 * ribs - 0.171 * split;
        }
        light *= 1 - 0.22 * Math.pow(u, 6);
        shade.push(light, light, light);
        const q = pts.length / 3 - 1;
        if (k && j) {
          if (!back) idx.push(q - n - 2, q - 1, q, q - n - 2, q, q - n - 1);
          else idx.push(q, q - 1, q - n - 2, q - n - 1, q, q - n - 2);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Smooth the normal across each UV boundary.
  const norm = g.attributes.normal;
  for (let j = 0; j <= bands; j++)
    for (let k of [0, n]) {
      const a = j * (n + 1) + k,
        b = a + (bands + 1) * (n + 1);
      const v = new T.Vector3()
        .fromBufferAttribute(norm, a)
        .add(new T.Vector3().fromBufferAttribute(norm, b))
        .normalize();
      for (let k of [a, b]) norm.setXYZ(k, v.x, v.y, v.z);
    }
  if (i === 7) {
    projectBack(g);
    enamel(mat, true);
  }
  mat.vertexColors = true;
  mesh.geometry.dispose();
  mesh.geometry = g;
  mesh.material = mat;
}

// Front limb stations use the same geometry on either side but mirror along the medial line.
const fighterLimbs = [
  [
    [250, 186, 15],
    [277, 178, 27],
    [310, 169, 26],
    [365, 158, 31],
    [385, 149, 26],
    [417, 129, 23],
    [433, 121, 20],
  ],
  [
    [428, 123, 21],
    [480, 102, 33],
    [530, 78, 21],
    [572, 61, 16],
    [591, 57, 15],
  ],
  [
    [527, 278, 25],
    [596, 250, 42],
    [679, 230, 56],
    [764, 211, 38],
    [809, 193, 28],
    [837, 185, 26],
  ],
  [
    [827, 188, 28],
    [888, 165, 37],
    [940, 159, 42],
    [990, 147, 28],
    [1053, 136, 17],
    [1114, 127, 21],
    [1164, 120, 19],
  ],
];
const ivoryLimbs = [
  [
    [191, 124, 6],
    [202, 119, 12],
    [233, 116, 9],
    [264, 109, 9],
    [282, 101, 7],
  ],
  [
    [281, 103, 7],
    [297, 102, 10],
    [321, 101, 9],
    [349, 100, 7],
    [364, 102, 6],
  ],
  [
    [306, 159, 9],
    [323, 153, 14],
    [359, 148, 20],
    [393, 142, 19],
    [431, 128, 10],
  ],
  [
    [423, 130, 9],
    [459, 128, 11],
    [491, 120, 14],
    [532, 114, 8],
    [582, 105, 9],
  ],
];
const climbingLimbs = [
  [
    [439, 167, 10],
    [464, 143, 19],
    [491, 139, 22],
    [515, 135, 21],
    [541, 121, 14],
    [559, 108, 10],
  ],
  [
    [556, 62, 11],
    [508, 64, 18],
    [462, 62, 19],
    [407, 61, 16],
    [389, 59, 12],
  ],
  [
    [789, 432, 20],
    [820, 428, 47],
    [898, 433, 53],
    [968, 430, 43],
    [1043, 423, 34],
  ],
  [
    [812, 411, 25],
    [831, 414, 37],
    [880, 429, 43],
    [939, 428, 29],
    [1020, 414, 21],
  ],
];
export function anatomy(i) {
  if (![1, 2, 4, 5, 6, 7].includes(i)) return null;
  const limbs = i === 7 ? ivoryLimbs : i === 2 ? climbingLimbs : fighterLimbs;
  const w = i === 7 ? 468 : i === 2 ? 750 : 1254,
    h = i === 7 ? 654 : i === 2 ? 1050 : 1254;
  const tex = i === 7 ? ivory : i === 2 ? climber : fighter;
  const color =
    i === 5
      ? 0xfff7e8
      : i === 6
        ? 0xbb9987
        : i === 7
          ? 0xfffcf4
          : i === 2
            ? 0xeed0b4
            : i === 4
              ? 0xffedcc
              : 0xf8e6d5;
  const mat = material(tex, color, i === 7 ? 0.005 : 0.014);
  if (i === 7) enamel(mat);
  return {
    limb(m, part, side) {
      const geo = m.geometry,
        uv = geo.attributes.uv,
        pos = geo.attributes.position,
        n = part < 2 ? 65 : 33;
      const rows = limbs[part];
      for (let j = 0; j < pos.count; j++) {
        const frac = Math.floor(j / n) / (pos.count / n - 1);
        const [v, x, r] = blend(rows, frac * (rows.length - 1));
        const u = Math.sin(((j % n) / (n - 1) - 0.5) * 2 * Math.PI);
        uv.setXY(j, (x - u * r) / w, 1 - v / h);
        if ((i === 1 || i === 7) && part === 2) {
          const top = 1 - T.MathUtils.smootherstep(frac, 0, 0.403);
          pos.setX(j, pos.getX(j) * (1 - 0.166 * top));
          pos.setZ(j, pos.getZ(j) * (1 - 0.31 * top) + 0.044 * top);
        }
        if (i === 7 && part === 0) {
          const shoulder = 1 - T.MathUtils.smoothstep(frac, 0, 0.335);
          pos.setY(j, pos.getY(j) - 0.131 * shoulder);
          pos.setX(j, pos.getX(j) * (1 - 0.073 * shoulder));
        }
        if (i === 2 && part === 2) {
          const f = 1 + 0.073 * Math.sin(Math.PI * frac);
          pos.setX(j, pos.getX(j) * f);
          pos.setZ(j, pos.getZ(j) * f);
        }
        if (i === 7 && part === 1) {
          const theta = ((j % n) / (n - 1)) * 2 * Math.PI;
          const relief = Math.sin(Math.PI * frac) * 0.011 * Math.cos(17 * theta + 4 * frac);
          pos.setX(j, pos.getX(j) - relief * Math.sin(theta) * side);
          pos.setZ(j, pos.getZ(j) - relief * Math.cos(theta));
        }
        if (i === 6 && part === 3) pos.setZ(j, pos.getZ(j) * 1.12);
      }
      geo.computeVertexNormals();
      m.material = mat;
    },
    detail(m, hip = false) {
      const coords =
        i === 7
          ? [180, hip ? 326 : 317, 31, 14]
          : i === 2
            ? [428, 885, 44, 57]
            : [316, hip ? 563 : 517, 79, hip ? 29 : 52];
      const { uv, position: pos } = m.geometry.attributes;
      for (let j = 0; j < pos.count; j++)
        uv.setXY(
          j,
          (coords[0] + pos.getX(j) * coords[2]) / w,
          1 - (coords[1] - pos.getY(j) * coords[3]) / h,
        );
      m.material = mat;
    },
    mat,
  };
}

// The mask is separate from the mobile mane so it doesn't inherit the hair's texture.
export function mask(surface) {
  const mat = material(lion, 0xfffdee, 0.012);
  mat.emissive.setHex(0x453d2e);
  const stations = [
    [1.01, 184, 412, 23],
    [0.8, 205, 414, 41],
    [0.62, 226, 417, 47],
    [0.4, 253, 421, 51],
    [0.225, 269, 424, 49],
    [0.035, 291, 429, 36],
    [-0.13, 306, 432, 25],
    [-0.32, 314, 434, 17],
  ];
  const geo = surface.geometry,
    { uv, position: pos } = geo.attributes;
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j);
    let a = stations.findIndex((k) => k[0] < y);
    if (a < 1) a = y > 1 ? 1 : stations.length - 1;
    const [yy, v, x, r] = blend(
      stations,
      a - 1 + T.MathUtils.clamp((stations[a - 1][0] - y) / (stations[a - 1][0] - stations[a][0]), 0, 1),
    );
    const z = pos.getZ(j),
      u = Math.sin(((j % 65) / 64 - 0.5) * 2 * Math.PI);
    uv.setXY(j, (x + u * r) / 1000, 1 - v / 750);
    if (z > 0) {
      // Keep the muzzle behind its rigid mask and leave room for the bite.
      const protrude = 0.087 * gauss(pos.getX(j), y, 0, 0.04, 0.37, 0.3);
      pos.setZ(j, Math.min(0.524, z + protrude) - 0.234 * (1 - T.MathUtils.smoothstep(y, -0.14, 0.061)));
    }
  }
  geo.computeVertexNormals();
  surface.material.dispose();
  surface.material = mat;
}

// Smooth keratin shells that wrap the climber's shoulder girdle. Shape, ridges and
// markings follow separate local axes so both sides fit the animated torso.
export function climberPlates(parent) {
  const mat = material(climber, 0xffdcc7, 0.019);
  const points = [],
    uv = [],
    idx = [];
  for (let side of [-1, 1]) {
    const pointsPerLoop = 41,
      loops = 31;
    const center = new T.Vector3(0.895 * side, 2.967, 0.779);
    const e = new T.Euler(0.098, 0.308 * side, -0.241 * side, "YXZ");
    for (let j = 0; j < loops; j++) {
      const f = j / (loops - 1),
        v = 1 - 2 * f;
      const radius = Math.sqrt(Math.max(0.0001, 1 - v * v));
      const cx = 312 - 26 * f,
        cy = 377 + 139 * f;
      for (let k = 0; k < pointsPerLoop; k++) {
        const a = 2 * Math.PI * (k / (pointsPerLoop - 1) - 0.5);
        const u = Math.sin(a) * radius,
          z = Math.cos(a) * radius;
        let crease = 0;
        for (let band = 0; band < 3; band++) {
          let dy = Math.abs(v - (0.39 + band * 0.19) - side * u * 0.36);
          crease += Math.max(0, 0.052 - dy);
        }
        const p = new T.Vector3(0.926 * u * (1 + v * 0.164), v * 0.671, z * (0.414 - crease))
          .applyEuler(e)
          .add(center);
        points.push(p.x, p.y, p.z);
        uv.push((cx + u * side * 49) / 750, 1 - cy / 1050);
        const q = points.length / 3 - 1;
        if (j && k)
          idx.push(q - pointsPerLoop - 1, q - 1, q, q - pointsPerLoop - 1, q, q - pointsPerLoop);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, mat);
  m.userData.unique = m.castShadow = m.receiveShadow = true;
  parent.add(m);
}

// Preserve the painted eyes and mouth on the front of the head and gradually
// transition into scalp, hair, or white hardening over the sides and occiput.
export function cranium(face, i) {
  const g = face.geometry,
    pos = g.attributes.position;
  const source = [];
  const base = new T.Color(
    [0xa8604b, 0x291b19, 0x9e7432, 0x7b4f36, 0xc89b49, 0x37231a, 0x3d281f, 0xdad8d0][i],
  );
  for (let k = 0; k < pos.count; k++) {
    const n = i === 7 ? 128 : 64;
    const phase = ((k % (n + 1)) / n - 0.5) * 2 * Math.PI;
    const forward = Math.cos(phase);
    const y = pos.getY(k);
    let lateral = 1 - T.MathUtils.smoothstep(forward, i === 7 ? 0.15 : -0.07, i === 7 ? 0.62 : 0.34);
    if (i === 7) {
      lateral = Math.max(lateral, T.MathUtils.smoothstep(y, 0.663, 1.09) * 0.86);
      // Continue the casing into the back of the neck.
      const gain = (1 - forward) * 0.5;
      pos.setZ(
        k,
        pos.getZ(k) -
          gain * 0.041 * Math.exp(-Math.pow((y - 0.296) / 0.52, 2)) +
          gain * 0.156 * (1 - T.MathUtils.smoothstep(y, -0.171, 0.372)),
      );
    }
    const shade = 0.84 + 0.14 * Math.sin(phase * 8 + 2 * y) * Math.sin(phase * 7 - 3 * y) + 0.12 * y;
    source.push(lateral, shade);
  }
  g.setAttribute("occiput", new T.Float32BufferAttribute(source, 2));
  g.computeVertexNormals();
  const mat = face.material;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.scalp = { value: base };
    const cells = [
      null,
      [0.153, 0.453],
      [0.161, 0.467],
      [0.161, 0.427],
      null,
      [0.156, 0.398],
      [0.159, 0.391],
      [0.17, 0.425],
    ];
    if (cells[i]) {
      shader.uniforms.eyes = { value: new T.Vector2(...cells[i]) };
      shader.uniforms.iris = {
        value: new T.Color([0, 0x8bd563, 0x8bbffa, 0xffbf40, 0, 0xb88a42, 0xffb532, 0xe0e6ea][i]),
      };
    }
    shader.vertexShader =
      "attribute vec2 occiput;varying vec2 backCap;varying vec3 skull;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nbackCap=occiput;skull=position;",
      );
    shader.fragmentShader =
      "uniform vec3 scalp;varying vec2 backCap;varying vec3 skull;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      vec3 skullTone = scalp*backCap.y;
      ${
        i === 0
          ? `
       // A second projection wraps the pale crown and neck around the
       // occiput, using intact patches of the same surface photograph.
       float skullArc = .81*skull.y-.377*skull.z-.407*abs(skull.x);
       vec2 ivoryUv=vec2(.5+.078*skull.x+.035*skull.z,.926+.035*skull.y-.028*skull.z);
       vec3 ivory=texture2D(map,ivoryUv).rgb;
       vec2 jawUv=vec2(.115+skull.x*.045+.029*skull.z,.287+.233*skull.y+.059*skull.z);
       vec3 band=texture2D(map,jawUv).rgb;
       float bone=smoothstep(.328,.464,skullArc+.023*sin(skull.y*25.+skull.x*11.));
       skullTone=mix(band*vec3(1.,.86,.86),ivory*(.946+.204*skull.y),bone)*backCap.y;
      `
          : ""
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,skullTone,backCap.x);
      `,
      );
    if (cells[i]) {
      shader.fragmentShader =
        "uniform vec2 eyes; uniform vec3 iris;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
       // Keep the gaze in the source eye sockets when the face turns into shadow.
       vec2 cell=fract(vec2(vMapUv.x*4.,(1.-vMapUv.y)*2.));
       vec2 local=vec2(abs(cell.x-.5)-eyes.x,cell.y-eyes.y);
       float lid=1.-smoothstep(.78,1.15,length(local*vec2(21.,57.)));
       float eye=length(local)*37.;
       float spark=1.-smoothstep(.003,.009,length(local-vec2(sign(.5-cell.x)*.006,-.009)));
       float limbal=1.-smoothstep(.65,1.14,eye);
       float pupil=smoothstep(.25,.51,eye);
       float close=1.-smoothstep(.016,.059,fwidth(cell.x));
       totalEmissiveRadiance+=(vec3(.056,.042,.028)*(1.-limbal)+iris*limbal*pupil*.236+vec3(.449)*spark)*lid*close*(1.-backCap.x);
     `,
        );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
      vec3 baseN=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,baseN,backCap.x*.857));`,
    );
  };
  mat.customProgramCacheKey = () => "cap" + i;
}

// Micro-striations in the War Hammer's continuous layer of hardened tissue.
// Use a spare back projection for the shoulders so the abdomen never appears twice.
function enamel(mat, back = false) {
  const sheet = back ? texture(fighter) : null;
  mat.roughness = 0.59;
  mat.onBeforeCompile = (shader) => {
    if (sheet) shader.uniforms.sinews = { value: sheet };
    const declarations = "varying vec3 fibre;" + (sheet ? "varying vec3 tissueUV;" : "") + "\n";
    shader.vertexShader =
      declarations +
      (sheet ? "attribute vec3 dorsum;" : "") +
      "\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfibre=position;" + (sheet ? "tissueUV=dorsum;" : ""),
      );
    shader.fragmentShader =
      declarations +
      (sheet ? "uniform sampler2D sinews;" : "") +
      "\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
       vec3 toned=diffuseColor.rgb;
       ` +
          (sheet
            ? `
         vec3 texel=texture2D(sinews,tissueUV.xy).rgb;
         float remap=dot(texel,vec3(.48,.38,.14));
         toned=mix(toned,vec3(.207+1.41*remap),tissueUV.z);
       `
            : "") +
          `
       float v=atan(fibre.z,fibre.x)*45.+sin(fibre.y*3.36+fibre.x*4.2)*2.6;
       float fade=1.-smoothstep(1.1,5.,fwidth(v));
       float tendon=sin(v+sin(3.*v)*.45)*.059+cos(v*1.88+.41*fibre.y)*.028;
       vec3 alabaster=vec3(.976,.992,1.023);
       float luma=dot(toned,vec3(.321,.542,.137));
       vec3 weave=mix(vec3(.506,.534,.562),vec3(luma),.663);
       diffuseColor.rgb=(weave*.886+alabaster*.171)*(.99+fade*tendon);
    `,
      );
  };
  mat.customProgramCacheKey = () => (sheet ? "ivory-spine" : "ivory-limb");
}

function projectBack(g) {
  const data = [];
  const pos = g.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    let n = fighterRows.findIndex((r) => r[0] < y);
    if (n === -1) n = fighterRows.length - 1;
    if (!n) n = 1;
    const a = fighterRows[n - 1][0],
      b = fighterRows[n][0];
    const [_y, w, _z, v, _u, _r, center, width] = blend(
      fighterRows,
      n - 1 + T.MathUtils.clamp((a - y) / (a - b), 0, 1),
    );
    const u = center - T.MathUtils.clamp(x / w, -0.99, 0.99) * width;
    data.push(u / 1254, 1 - v / 1254, T.MathUtils.smoothstep(-z, 0.02, 0.39));
  }
  g.setAttribute("dorsum", new T.Float32BufferAttribute(data, 3));
}
export function backMuscle(mesh, index) {
  const geometry = mesh.geometry;
  const mat = mesh.material.clone();
  const pos = geometry.attributes.position;
  projectBack(geometry);
  const layers = [];
  for (let j = 0; j < pos.count; j++) {
    const x = Math.abs(pos.getX(j)),
      y = pos.getY(j),
      z = pos.getZ(j);
    const tendon = gauss(x, y, 0.071, 2.46, 0.142, 2.24);
    const sweep = gauss(x, y, 0.39 + (3.9 - y) * 0.68, 3.18, 0.21, 0.81);
    const shoulder = gauss(x, y, 0.97, 3.16, 0.747, 0.588);
    const structure = gauss(x, y, 1.07, 1.573, 0.758, 0.887);
    const ribs = Math.sin(15.26 * y - 11.15 * x);
    const u = 0.09 + 0.029 * Math.cos(x * 5.431 + y * 1.09 + 0.65 * Math.sin(x * 4.6 + y * 4.11));
    const v = 0.728 + 0.096 * Math.sin(y * 1.614 + 1.414 * x);
    const plate = gauss(x, y, 0.38, 2.9, 0.536, 0.95);
    const nuchal = (0.536 * tendon + 0.213 * sweep + 0.039 * shoulder) * (index === 2 ? 1.3 : 1);
    layers.push(
      u,
      1 - v,
      nuchal,
      1 - 0.23 * tendon - 0.134 * shoulder + structure * ribs * 0.14 + 0.055 * plate,
    );
    if (z >= 0) continue;
    const relief =
      0.053 * structure * ribs +
      0.058 * sweep +
      0.058 * tendon * Math.cos(11.66 * y) +
      0.109 * gauss(x, y, 0.89, 2.756, 0.66, 0.7) +
      0.052 * gauss(x, y, 0.744, 1.27, 0.43, 0.89) -
      0.113 * gauss(x, y, 0, 2.39, 0.151, 1.45);
    pos.setZ(j, z - relief * T.MathUtils.smoothstep(-z, 0.15, 0.618));
  }
  geometry.setAttribute("fascia", new T.Float32BufferAttribute(layers, 4));
  geometry.computeVertexNormals();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.backSource = { value: texture(fighter) };
    shader.uniforms.flesh = {
      value: new T.Color(index === 0 ? 0x8a3227 : index === 3 ? 0x89342c : 0x883539),
    };
    shader.vertexShader =
      "attribute vec4 fascia; varying vec4 tendons; attribute vec3 dorsum;varying vec3 flank;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nflank=dorsum;tendons=fascia;",
      );
    shader.fragmentShader =
      "varying vec4 tendons; varying vec3 flank;uniform sampler2D backSource;uniform vec3 flesh;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      vec3 source=texture2D(backSource,flank.xy).rgb;
      float value=dot(source,vec3(.473,.406,.121));
      float cord=sin(flank.x*1401.+12.*sin(flank.y*61.+flank.x*91.))*.05;
      vec3 striated=texture2D(map,tendons.xy).rgb;
      vec3 shaded=(.583*striated+.417*flesh)*(.144+2.859*value+cord)*tendons.w;
      shaded=mix(shaded,vec3(.608,.345,.206)*(.685+value),tendons.z);
      ` +
          (index === 0
            ? ""
            : "diffuseColor.rgb=mix(diffuseColor.rgb,flesh*(.238+2.516*dot(diffuseColor.rgb,vec3(.59,.32,.09))),.38);") +
          `
      diffuseColor.rgb=mix(diffuseColor.rgb,shaded,flank.z);
    `,
      );
  };
  mat.customProgramCacheKey = () => "exposed-" + index;
  mesh.material = mat;
}
