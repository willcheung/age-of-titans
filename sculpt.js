import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { knuckles, handPose } from "./grasp.js";
import { profile, undercut, carapace, shins, parting, ivoryMask, throat } from "./features.js";
import { harness } from "./harness.js";
import { rack } from "./barrels.js";
import { forepaw } from "./forepaws.js";
import { fibres } from "./fibres.js";
import { keratin } from "./keratin.js";
import { group, box, orb, batch, V } from "./world.js";

// The small relief features on a moving bone share a single vertex-colored mesh.
export class Sculpture {
  constructor(parent, seed = 123) {
    this.parent = parent;
    this.points = [];
    this.tints = [];
    this.faces = [];
    this.seed = seed;
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  vertex(p, tint, light) {
    let n = this.points.length / 3;
    this.points.push(p.x, p.y, p.z);
    this.tints.push(tint.r * light, tint.g * light, tint.b * light);
    return n;
  }
  ring(first, n, flip = false) {
    for (let j = 0; j < n; j++) {
      let a = first + j,
        b = first + ((j + 1) % n);
      if (!flip) this.faces.push(a - n, b - n, a, a, b - n, b);
      else this.faces.push(a, b - n, a - n, b, b - n, a);
    }
  }
  // A strand follows a quadratic arc. Taper and light vary from its root to its tip.
  lock(color, start, control, end, radius, depth = 0.6, quality = 5, control2) {
    const c = new T.Color(color),
      A = new V(...start),
      B = new V(...control),
      C = new V(...end),
      D = control2 && new V(...control2);
    const t = new V().subVectors(C, A).normalize(),
      u = new V().crossVectors(t, Math.abs(t.z) > 0.91 ? new V(1, 0, 0) : new V(0, 0, 1)).normalize();
    const v = new V().crossVectors(t, u).normalize();
    const n = quality + 1;
    const tapered = this.furry && !this.hair;
    if (this.furry || this.hair) (this.locks ??= []).push({ base: this.points.length / 3, n, tapered });
    // Long locks need a moving normal frame so the roots tuck into the scalp
    // even where the strand bends back on itself.
    let normal;
    if (this.hair) {
      normal = new V();
      (this.flow ??= []).push({
        base: this.points.length / 3,
        n,
        strength: this.hair,
        side: Math.sign(C.x),
      });
    }
    for (let i = 0; i <= quality; i++) {
      const a = i / quality,
        b = 1 - a,
        point = A.clone()
          .multiplyScalar(b * b)
          .addScaledVector(B, 2 * a * b)
          .addScaledVector(C, a * a);
      if (D)
        point
          .copy(A)
          .multiplyScalar(b * b * b)
          .addScaledVector(B, 3 * a * b * b)
          .addScaledVector(D, 3 * a * a * b)
          .addScaledVector(C, a * a * a);
      if (normal) {
        if (D)
          normal
            .copy(B)
            .sub(A)
            .multiplyScalar(b * b)
            .addScaledVector(D, 2 * a * b - a * a)
            .addScaledVector(B, -2 * a * b)
            .addScaledVector(C, a * a)
            .normalize();
        else
          normal
            .copy(B)
            .sub(A)
            .multiplyScalar(b)
            .addScaledVector(C, a)
            .addScaledVector(B, -a)
            .normalize();
        u.addScaledVector(normal, -u.dot(normal));
        if (u.lengthSq() < 0.000001) u.crossVectors(v, normal);
        u.normalize();
        v.crossVectors(normal, u).normalize();
      }
      const r =
        radius *
        (i === 0
          ? 0.55
          : i === quality
            ? 0.015
            : D
              ? (1 - a ** 3) * (0.81 + 0.213 * Math.sin(a * 4))
              : Math.pow(1 - a, 0.73) * (1 + 0.44 * Math.sin(a * 4)));
      const idx = this.points.length / 3;
      if (tapered && i === quality) {
        // A pointed tuft needs a single tip. Avoid a final ring of tiny slivers.
        const tip = this.vertex(point, c, 0.681);
        for (let k = 0; k < n; k++) this.faces.push(idx - n + k, idx - n + ((k + 1) % n), tip);
        continue;
      }
      for (let j = 0; j < n; j++) {
        let theta = (j * 2 * Math.PI) / n;
        this.vertex(
          point
            .clone()
            .addScaledVector(u, Math.cos(theta) * r)
            .addScaledVector(v, Math.sin(theta) * r * depth),
          c,
          (0.5 + 0.56 * Math.sin(Math.PI * a * 0.9)) * (1 + 0.12 * (j % 2)),
        );
      }
      if (i) this.ring(idx, n);
    }
  }
  // A hand-shaped scute. The lip and valleys stay darker than the ridged face.
  shield(color, x, y, z, w, h, d, bank = 0, turn = 0, tilt = 0, profile) {
    const base = this.points.length / 3;
    const data = this.shell ? [] : null;
    const grainShift = 1.6 + 13.83 * Math.abs(Math.sin(12.36 * x + 83.13 * y + z + 2.52 * w + 3.68 * d));
    const border = profile || [
      [-0.88, 0.72],
      [-0.28, 1],
      [0.71, 0.85],
      [1, 0.2],
      [0.84, -0.39],
      [0.28, -0.91],
      [-0.46, -0.84],
      [-0.98, -0.36],
    ];
    let c = new T.Color(color),
      e = new T.Euler(tilt, turn, bank, "YXZ"),
      offset = new V(x, y, z);
    for (const [scale, relief, light] of [
      [0.28, -0.8, 0.26],
      [0.92, -0.32, 0.44],
      [1, 0.05, 0.7],
      [0.9, 0.4, 1.03],
      [0.59, 0.72, 0.9],
      [0.17, 1, 1.08],
      [0.001, 1.005, 1.1],
    ]) {
      const idx = this.points.length / 3;
      for (let j = 0; j < border.length; j++) {
        const [a, b] = border[j];
        const p = new V(
          a * w * scale,
          b * h * scale,
          (relief - 0.13 * Math.abs(a) * scale + 0.08 * b * scale) * d,
        )
          .applyEuler(e)
          .add(offset);
        this.vertex(p, c, light * (0.95 + 0.08 * this.random()));
        if (data) data.push(a * scale, b * scale, scale, grainShift);
      }
      if (relief > -0.8) this.ring(idx, border.length, true);
    }
    if (data) (this.plates ??= []).push({ base, data });
  }
  // Wrapping a ribbed profile around the finger gives a distinct knuckle at each bend.
  finger(c, waypoints) {
    const color = new T.Color(c),
      n = 10;
    // Sample the bend at each joint without pinching the skin between knuckles.
    const raw = waypoints;
    waypoints = [];
    for (let j = 0; j < raw.length - 1; j++) {
      const prev = raw[j - 1] || raw[j],
        a = raw[j],
        b = raw[j + 1],
        next = raw[j + 2] || b;
      waypoints.push(a, [
        ...[0, 1, 2].map((k) => (-prev[k] + 9 * a[k] + 9 * b[k] - next[k]) / 16),
        (a[3] + b[3]) * 0.51,
        ((a[4] || 1) + (b[4] || 1)) * 0.5,
      ]);
    }
    waypoints.push(raw.at(-1));
    const spine = waypoints.map((v) => new V(...v));
    for (let i = 0; i < spine.length; i++) {
      const p = spine[i],
        r = waypoints[i][3],
        shade = waypoints[i][4] || 1;
      const axis = spine[Math.min(spine.length - 1, i + 1)]
        .clone()
        .sub(spine[Math.max(0, i - 1)])
        .normalize();
      const front = new V(1, 0, 0);
      const b = front.cross(axis).normalize();
      const a = axis.clone().cross(b).normalize();
      const start = this.points.length / 3;
      for (let j = 0; j < n; j++) {
        const phase = (j * Math.PI * 2) / n;
        this.vertex(
          p
            .clone()
            .addScaledVector(a, Math.cos(phase) * r)
            .addScaledVector(b, Math.sin(phase) * r),
          color,
          shade * (0.92 + 0.11 * Math.cos(phase)),
        );
      }
      if (i) this.ring(start, n);
    }
  }
  // Directional fur laid in offset rows across a tapered cylinder.
  pelt(cx, cy, cz, rx, ry, rz, length, n, shades, offsetX = 0, front = 0) {
    for (let j = 0; j < n; j++) {
      let u = this.random(),
        a = j * 2.39996 + this.random() * 0.05;
      let x = Math.sin(a),
        z = Math.cos(a);
      if (z > front && u > 0.3 && Math.abs(x) < 0.78) continue;
      // The interior strip is occluded by the adjacent leg or rib cage.
      // Spend the saved vertices on longer guard hairs near the silhouette.
      if (this.inward * x > 0.806 && u < 0.68 && j % 3) continue;
      let b = u < 0.12 ? 0.64 + u * 3 : 1 - 0.14 * u;
      if (this.taper) {
        b *=
          1 +
          0.036 * Math.sin(a * 6 + 0.3 * u) +
          0.06 * Math.sin(5.32 * u) -
          this.taper * T.MathUtils.smoothstep(u, 0.438, 0.958);
      }
      let o = offsetX * u,
        cx1 = cx + o + rx * x * b,
        cy1 = cy - ry * u,
        cz1 = cz + rz * z * b;
      let l = length * (0.48 + this.random() * 0.8),
        k = 0.1 + 0.23 * this.random();
      this.lock(
        shades[j % shades.length],
        [cx1, cy1, cz1],
        [cx1 + x * l * k, cy1 - l * 0.42, cz1 + z * l * k],
        [cx1 + x * 0.13 + (0.5 - this.random()) * 0.11, cy1 - l, cz1 + z * 0.13],
        0.042 + 0.058 * this.random(),
        0.84,
        3,
      );
    }
  }
  // Relative displacements keep roots, eyes, ears and mask fixed. The rig
  // provides two weights each frame, including in the shadow pass.
  strands(mesh) {
    const geo = mesh.geometry;
    const length = geo.attributes.position.array.length;
    const sideWind = new Float32Array(length),
      trail = new Float32Array(length);
    for (const { base, n, strength, side } of this.flow) {
      const variation = 0.92 + Math.sin(base * 2.14) * 0.165;
      for (let j = 1; j < n; j++) {
        const curl = (j / (n - 1)) ** 2;
        const w = strength * variation * curl;
        for (let k = 0; k < n; k++) {
          const a = (base + j * n + k) * 3;
          sideWind[a] = w * 0.177;
          sideWind[a + 1] = w * 0.042 * side;
          sideWind[a + 2] = w * 0.038 * side;
          trail[a] = w * 0.129 * side;
          trail[a + 1] = w * 0.164;
          trail[a + 2] = -w * 0.237;
        }
      }
    }
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = [sideWind, trail].map((a) => new T.BufferAttribute(a, 3));
    mesh.updateMorphTargets();
    mesh.frustumCulled = false;
    this.parent.userData.breeze = mesh.morphTargetInfluences;
  }
  finish(roughness = 0.74) {
    if (!this.points.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.tints, 3));
    geo.setIndex(this.faces);
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness, side: T.DoubleSide });
    const m = new T.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    m.userData.unique = true;
    if (this.flow?.length) this.strands(m);
    if (this.plates) keratin(m, this.plates, this.shell);
    else if (this.locks) fibres(m, this.locks);
    this.parent.add(m);
    return m;
  }
}
const brown = [0x251916, 0x41291e, 0x332019, 0x4c3022, 0x36261d, 0x231917];
const ivory = [0xcaa674, 0xceb388, 0xb59461, 0xd6c095, 0xb5986c];
// Curve a single bone plate over the face. Recessed eye slits and the
// diagonal furrows above them stay on the mask as the lower jaw opens.
function jawPlate(s) {
  const white = new T.Color(0xf6f4e9),
    rim = new T.Color(0x928775);
  const width = 118,
    height = 76;
  const bell = (a, b) => Math.exp(-a * a - b * b);
  const sat = T.MathUtils.smoothstep;
  for (let j = 0; j <= height; j++) {
    const f = j / height;
    for (let k = 0; k <= width; k++) {
      const px = (k / width - 0.5) * 2,
        edge = Math.abs(px),
        x = px * (0.373 + 0.068 * Math.sin(f * 2.778)),
        y = 0.027 + 0.853 * f + px * px * (0.098 - 0.113 * f) + 0.009 * Math.sin(px * 29) * (1 - f) ** 9,
        u = Math.abs(x),
        socket = y - 0.301 - u * 0.446,
        inner = u - 0.189,
        temple = 0.345 + u * 0.977;
      const opening = bell(inner / 0.159, socket / 0.055),
        brow = bell(inner / 0.174, (socket - 0.069) / 0.057),
        lip = bell(inner / 0.139, (socket + 0.099) / 0.045),
        center = bell(u / 0.072, (y - 0.35) / 0.18),
        crease =
          bell((y - temple) / 0.016, (u - 0.103) / 0.126) +
          0.71 * bell((y - 0.159 - temple) / 0.011, (u - 0.186) / 0.11) +
          0.61 * bell((y - 0.364 - u * 0.384) / 0.012, (u - 0.264) / 0.064) +
          1.04 * bell((y - 0.084 - u * 0.58 - 0.051 * Math.sin(u * 9.73)) / 0.009, (u - 0.318) / 0.086) +
          0.691 * bell((u - 0.021 - 0.037 * Math.sin(y * 6.1)) / 0.007, (y - 0.491) / 0.081) +
          1.15 * bell((y - 0.243 + u * 0.63 + 0.064 * Math.sin(u * 18.4)) / 0.008, (u - 0.129) / 0.101) +
          0.54 * bell((u - 0.028 - 0.616 * (y - 0.37)) / 0.009, (y - 0.458) / 0.077);
      const nasal = bell((u - 0.052) / 0.036, (y - 0.206) / 0.046);
      const groove = (0.5 + 0.5 * Math.cos((px - 0.03) * 28.3)) * bell((y - 0.078) / 0.096, 0);
      const z =
        0.711 -
        0.126 * f -
        0.029 * groove -
        0.027 * nasal -
        0.354 * edge ** 2.83 -
        0.19 * f ** 5 -
        0.061 * opening +
        0.029 * brow +
        0.014 * lip +
        0.022 * center -
        0.014 * crease;
      const shade =
        0.975 -
        0.693 * opening +
        0.115 * brow -
        0.491 * crease -
        0.19 * groove -
        0.617 * nasal -
        0.031 * Math.abs(Math.sin(u * 271.3 + y * 192.403)) -
        0.108 * edge ** 2 -
        0.109 * sat(f, 0.73, 1);
      const tint = white.clone().lerp(rim, 0.534 * sat(edge, 0.76, 1) + 0.323 * sat(f, 0.68, 1));
      const n = s.vertex(new V(x, y, z), tint, shade);
      if (j && k) s.faces.push(n - width - 2, n - width - 1, n, n - width - 2, n, n - 1);
    }
  }
}
export function crown(i, head) {
  const s = new Sculpture(head, 732 + i);
  if (i === 7) ivoryMask(s);
  if (i === 0) {
    profile(s, i);
  } else if (i !== 7) {
    const palettes = [
      null,
      [0x2b1b14, 0x1a1210, 0x4a2f24, 0x351e18, 0x160f0e],
      [0xaf813d, 0xdeb26a, 0xcfa558, 0xead497, 0x926533],
      [0xdccdbd, 0xc4b3a0, 0xfff4e2, 0xa89b8a],
      [0xa7773a, 0xeac177, 0xc6914d, 0xce9f57, 0xffdb8e],
      [0x211814, 0x38271e, 0x2c1d18, 0x483429],
      brown,
    ];
    const shades = palettes[i],
      short = i === 3 || i === 5 || i === 6;
    s.hair = [0, 1, 0.82, 0.12, 0.28, 0.34, 0.13][i];
    for (let n = 0; n < (i === 1 || i === 2 ? 60 : 134); n++) {
      const angle = n * 2.39996,
        v = s.random(),
        x = Math.sin(angle),
        z = Math.cos(angle);
      const top = 0.96 + 0.15 * (1 - v),
        len = (short ? 0.46 : 0.79) + s.random() * (short ? 0.22 : 0.49);
      const l = z > 0.45 ? Math.min(len, 0.39 - 0.2 * z + v * 0.18) : len;
      const d = i === 4 ? 1.25 : i === 1 ? 1.13 : 1;
      const endY = i === 3 ? top + 0.12 - v * 0.35 : top - l - (i === 2 && z < 0.45 ? 0.22 : 0);
      s.lock(
        shades[n % shades.length],
        [0.18 * x * v, top - 0.001, 0.226 * z * v],
        [x * (0.66 - v * 0.18), top + (i === 3 ? 0.17 : 0.05), z * (0.62 - v * 0.09)],
        [
          x * (0.46 + v * 0.13) * d + (i === 2 && z > 0.2 ? 0.21 : 0),
          endY,
          z * (0.53 + v * 0.03) * d - (i === 4 ? 0.57 : i === 3 ? 0.25 : 0.025),
        ],
        0.04 + 0.05 * s.random(),
        0.66,
        5,
      );
    }
    if (i === 2 || i === 1) parting(s, i, shades);
    s.hair = 0;
    if (i === 3) {
      profile(s, i);
      undercut(s, shades);
      for (let d of [-1, 1])
        for (let n = 0; n < 3; n++)
          s.shield(
            ivory[n],
            d * (0.39 - n * 0.033),
            0.32 - n * 0.135,
            0.338,
            0.14,
            0.073,
            0.064,
            d * 0.61,
            d * 0.85,
          );
    }
    if (i === 4) {
      // A hinged lower mask lets the mane, teeth and jaw move as one unit during a bite.
      const hinge = group(head, 0, 0.067, 0.173);
      const chin = group(hinge, 0, -0.067, -0.173);
      head.userData.mandible = hinge;
      const jaw = new Sculpture(chin, 82);
      jawPlate(s);
      jaw.shield(0x271913, 0, -0.048, 0.531, 0.329, 0.19, 0.124);
      jaw.shield(0xe6dfcb, 0, -0.138, 0.561, 0.344, 0.118, 0.151);
      s.shield(0x2a1713, 0, 0.011, 0.554, 0.336, 0.103, 0.104);
      s.hair = 0.28;
      // A solid forelock and a swept crest bridge both sides of the mane.
      for (let n = 0; n < 204; n++) {
        const u = s.random() * 2 - 1,
          layer = s.random(),
          side = s.random() - 0.5;
        const baseY = 0.752 - 0.201 * u * u + layer * 0.215;
        const sweepU = u * 0.469;
        const x = sweepU * (0.54 + layer * 0.264);
        const crown = 1.9 - u * u * 0.49 + layer * 0.21;
        s.lock(
          shades[n % 5],
          [x, baseY, 0.458 - 0.209 * u * u - 0.26 * layer],
          [sweepU * 1.59 + side * 0.034, crown, 0.468 - 0.291 * layer],
          [sweepU * 0.887 + 0.072, 0.917 + 0.48 * (layer - 0.41) - 0.23 * u * u, -0.993 - 0.192 * layer],
          0.064 + 0.033 * layer,
          1,
          8,
        );
      }
      for (let d of [-1, 1]) {
        s.hair = 0.386;
        // Rounded, swept-back mane with shorter, raised locks on the cheeks.
        for (let n = 0; n < 137; n++) {
          const a = s.random(),
            b = s.random(),
            z = s.random() * 0.34;
          s.lock(
            shades[n % 5],
            [d * (0.117 + b * 0.227), 1.045 - a * 1.22, 0.28 + z * 0.32],
            [d * (0.708 + b * 0.247), 1.428 - a * 1.804 + 0.241 * (1 - a), 0.247 - b * 0.236],
            [d * (0.188 + 0.296 * b), 1.449 - a * 2.023 + 0.117 * s.random(), -0.831 - 1.318 * z],
            0.058 + 0.041 * b,
            0.733,
            7,
            [
              d * (0.594 + 0.149 * b),
              1.511 - 1.865 * a + 0.193 * Math.sin(a * 5.21),
              -0.571 - 0.137 * b,
            ],
          );
          if (n % 3 === 0)
            s.lock(
              shades[(n + 2) % 5],
              [d * (0.19 + b * 0.21), 1.064 - a * 1.19, 0.271 + z * 0.29],
              [d * (0.791 + b * 0.326), 1.675 - a * 2.134, 0.2 - b * 0.36],
              [d * (0.218 + 0.437 * b), 1.066 - a * 1.294, -0.81 - z * 1.446],
              0.025,
              0.78,
              7,
            );
        }
        for (let n = 0; n < 36; n++) {
          let x = d * s.random() * 0.479,
            y = 0.066 - 0.21 * (1 - Math.abs(x) * 2),
            r = s.random();
          jaw.lock(
            shades[n % 5],
            [x, y, 0.486 - 0.45 * x * x],
            [x * 1.13, y - 0.37 - r * 0.1, 0.58 - 0.47 * x * x],
            [x * 0.736, y - 0.488 - r * 0.08, 0.187],
            0.042 + r * 0.029,
            0.708,
            6,
          );
        }
        s.hair = 0;
        s.shield(0xe8dfc9, d * 0.339, 0.195, 0.418, 0.093, 0.145, 0.087, -d * 0.29, d * 0.732);
        for (let t = 0; t < 3; t++) {
          s.finger(t === 1 ? 0xbab7a7 : 0xebe9d9, [
            [d * 0.271, 0.173 - 0.058 * t, 0.623, 0.006],
            [d * 0.304, 0.199 - 0.049 * t, 0.571, 0.023],
            [d * 0.349, 0.221 - 0.049 * t, 0.515, 0.03],
            [d * 0.404, 0.278 - 0.041 * t, 0.411, 0.024],
            [d * 0.421, 0.307 - 0.045 * t, 0.319, 0.003],
          ]);
        }
        s.lock(
          0xf5f3e7,
          [d * 0.021, 0.369, 0.624],
          [d * 0.105, 0.519, 0.66],
          [d * 0.318, 0.539, 0.431],
          0.025,
          0.734,
          6,
        );
        s.lock(
          0x7e766b,
          [d * 0.021, 0.396, 0.633],
          [d * 0.109, 0.509, 0.638],
          [d * 0.271, 0.539, 0.521],
          0.009,
          0.71,
          6,
        );
        s.lock(
          0x877b63,
          [d * 0.228, 0.169, 0.633],
          [d * 0.306, 0.241, 0.597],
          [d * 0.379, 0.303, 0.439],
          0.009,
          0.79,
          6,
        );
        // Fine guard hairs sweep back from the temples.
        s.hair = 0.582;
        // Fine, brighter flyaway hairs sweep from the brow back into the mane.
        for (let n = 0; n < 55; n++) {
          const a = s.random(),
            v = s.random(),
            w = d * (0.3 + 0.089 * v);
          s.lock(
            [0xf0d080, 0xecca81, 0xd5a458][n % 3],
            [w, 1.02 - a * 0.85, 0.258 + 0.115 * v],
            [d * (1.014 + 0.085 * v), 1.731 - 1.832 * a, 0.27 - 0.187 * v],
            [d * (0.536 + 0.185 * v), 0.967 - 1.28 * a, -1.19 - 0.264 * v],
            0.019 + s.random() * 0.015,
            0.66,
            8,
          );
        }
        s.hair = 0;
        // Deep-set crimson eyes, a broad brow and jointed cheek plates.
        s.shield(0x321e22, d * 0.181, 0.381, 0.545, 0.137, 0.044, 0.038, d * 0.395, d * 0.397);
        s.shield(0xae2f2b, d * 0.185, 0.382, 0.578, 0.116, 0.032, 0.021, d * 0.395, d * 0.37);
        s.shield(0xf9b886, d * 0.163, 0.381, 0.609, 0.012, 0.011, 0.007, d * 0.395, d * 0.37);
        s.lock(
          0xc5bbaa,
          [d * 0.407, 0.262, 0.331],
          [d * 0.412, 0.107, 0.47],
          [d * 0.272, -0.097, 0.559],
          0.031,
          0.85,
          8,
        );
      }
      for (let j = -4; j <= 4; j++) {
        const z = 0.68 - j * j * 0.00642,
          x = j * 0.0692,
          drop = [0.009, 0.015, 0.008, 0.052, 0.001][Math.abs(j)];
        const off = j < 4 ? 0.035 : 0;
        s.finger(0xf3efdb, [
          [x, 0.108, z - 0.045, 0.034, 0.732],
          [x, 0.061, z - 0.008, 0.042, 0.93],
          [x, 0.024, z + 0.009, 0.035],
          [x, -0.007 - drop * 0.65, z + 0.016, 0.024],
          [x, -0.026 - drop, z + 0.019, 0.003],
        ]);
        jaw.finger(0xe4decb, [
          [x + off, -0.182, z - 0.061, 0.027, 0.43],
          [x + off, -0.143, z - 0.031, 0.043, 0.86],
          [x + off, -0.111, z + 0.012, 0.044],
          [x + off, -0.064, z + 0.027, 0.037],
          [x + off, -0.014 - drop * 0.27, z + 0.017, 0.004],
        ]);
      }
      jaw.finish();
    }
    if (i === 6) {
      // Slightly swept ears and an exposed, uneven line of teeth above the beard.
      for (const side of [-1, 1]) {
        s.lock(
          0x916853,
          [0.398 * side, 0.146, -0.02],
          [0.632 * side, 0.389, 0.036],
          [0.604 * side, 0.58, -0.073],
          0.106,
          0.6,
          7,
        );
        s.lock(
          0x522f26,
          [0.442 * side, 0.257, 0.031],
          [0.536 * side, 0.369, 0.088],
          [0.574 * side, 0.501, 0.016],
          0.066,
          0.55,
          6,
        );
      }
      s.hair = 0.21;
      for (const d of [-1, 1]) {
        for (let n = 0; n < 63; n++) {
          const f = s.random(),
            g = s.random(),
            x = d * (0.318 + 0.156 * g);
          s.lock(
            brown[n % 6],
            [x, 0.443 - 0.356 * f, 0.116 + g * 0.158],
            [x * 1.183, 0.26 - 0.412 * f, 0.208 + 0.157 * g],
            [x * 0.845, -0.173 - 0.291 * f, 0.281 + 0.164 * g],
            0.041,
            0.7,
            4,
          );
        }
      }
      for (let j = 0; j < 148; j++) {
        let a = s.random() * Math.PI * 2;
        let x = Math.sin(a) * 0.431,
          z = 0.56 * Math.cos(a);
        let y = 0.08 - 0.255 * Math.cos(a) + 0.116 * s.random();
        s.lock(
          brown[j % 6],
          [x, y, z],
          [x * 1.28, y - 0.12, z * 1.05],
          [x * 1.12, y - 0.15 - 0.25 * s.random(), z * 1.13],
          0.051,
          0.78,
          4,
        );
      }
    }
  }
  s.finish();
}
export function torsoRelief(i, body, damage) {
  const s = new Sculpture(body);
  s.shell = damage;
  if (i === 3) {
    carapace(s, ivory);
    for (const d of [-1, 1]) {
      s.shield(0xc4a071, d * 0.919, 2.95, 0.89, 0.938, 0.503, 0.421, d * 0.17, d * 0.23);
      s.shield(0xd8be8c, d * 1.13, 3.38, 0.49, 0.938, 0.18, 0.275, d * 0.22, d * 0.32);
      s.shield(0xb08c5d, d * 0.82, 3.05, -0.76, 0.99, 0.77, 0.41, -d * 0.27, Math.PI + d * 0.29);
      for (let j = 0; j < 5; j++) {
        s.shield(
          ivory[(j + 3) % 5],
          d * (0.328 + 0.016 * j),
          2.19 - j * 0.456,
          0.756 - j * 0.016,
          0.353,
          0.25,
          0.146,
          d * (0.16 - j * 0.056),
          d * 0.21,
        );
        s.shield(
          ivory[j],
          d * (1.2 - 0.078 * j),
          2.23 - j * 0.42,
          0.491,
          0.564,
          0.214,
          0.198,
          d * 0.62,
          d * 0.72,
        );
      }
      s.shield(0xcfad75, d * 0.94, 0.04, 0.35, 0.57, 0.354, 0.35, d * 0.65, d * 0.67);
      s.shield(0xc5a471, d * 1.31, 2.82, -0.49, 0.54, 0.75, 0.42, -d * 0.37, Math.PI + d * 0.57);
    }
  }
  if (i === 6) {
    s.furry = true;
    // The cape of fur runs continuously from the nape to the outside of
    // each deltoid. Rows sweep diagonally down instead of forming a collar.
    for (const d of [-1, 1]) {
      for (let j = 0; j < 410; j++) {
        const f = s.random(),
          band = s.random() - 0.5,
          z = band * 1.765;
        const x = 0.31 + f * 1.46;
        const off = (s.random() - 0.5) * 0.148;
        const y = 4.625 - 0.342 * x - 0.409 * z * z + off;
        const end = x + 0.72 + 0.228 * s.random();
        const lift = 0.056 + 0.195 * s.random();
        s.lock(
          brown[j % 6],
          [d * x, y - 0.157, z * (0.49 + 0.18 * f)],
          [d * (x + 0.485), y + lift - 0.035 * f, z * (0.921 + 0.097 * f)],
          [
            d * end,
            y - 0.144 - 0.332 * f - 0.51 * s.random(),
            z * (1.065 + 0.119 * f) + 0.145 * Math.cos(f * 12.8 + z * 5),
          ],
          0.065 + 0.032 * s.random(),
          0.651,
          4,
        );
      }
    }
    // Curl the central beard into a low split over the sternum.
    for (let d of [-1, 1])
      for (let j = 0; j < 141; j++) {
        const f = s.random(),
          z = s.random(),
          x = d * (0.019 + f * 0.838);
        s.lock(
          brown[j % 6],
          [x * 0.55, 4.251 - 0.182 * f, 0.556 + 0.215 * z],
          [x * 0.928, 3.852 - z * 0.129, 0.931 + 0.193 * z],
          [x + d * (z - 0.5) * 0.186, 3.287 - 0.451 * z + 0.518 * f, 1.152 - 0.153 * f],
          0.065,
          0.62,
          4,
        );
      }
    // A dense mantle down the back, opening around the bare front of the torso.
    for (let n = 0; n < 780; n++) {
      const f = s.random(),
        a = (s.random() - 0.5) * 3.43;
      const radius = 1.472 + 0.57 * Math.sin((0.747 * f + 0.212) * Math.PI);
      const x = radius * Math.sin(a),
        z =
          -(1.174 + 0.088 * Math.sin(11 * f) + 0.402 * Math.exp(-((f - 0.228) ** 2) / 0.029)) *
          Math.cos(a);
      const y = 3.643 - f * 3.281;
      const dx = Math.sin(a) * (0.061 + s.random() * 0.167),
        dz = -0.1 * Math.cos(a);
      s.lock(
        brown[n % 6],
        [x * 0.92, y + 0.141, z * 0.94],
        [x + dx, y - 0.121, z + dz],
        [x + dx * 0.24, y - 0.423 - s.random() * 0.318, z + dz * 0.8],
        0.087 + 0.035 * s.random(),
        0.842,
        3,
      );
    }
    for (let n = 0; n < 387; n++) {
      const f = s.random(),
        a = (s.random() - 0.5) * 4.053;
      const x = (0.471 + 0.822 * f) * Math.sin(a),
        z = -(0.492 + 0.592 * f) * Math.cos(a);
      s.lock(
        brown[n % 6],
        [x * 0.76, 4.818 - f * 0.67, z * 0.941],
        [x, 4.569 - f * 0.636, z * 1.263],
        [x * 1.46, 4.032 - f * 0.741, z * 1.38],
        0.072,
        0.71,
        3,
      );
    }
    s.pelt(0, 0.357, 0, 1.45, 0.58, 0.92, 0.647, 338, brown, 0, 1.1);
    for (let d of [-1, 1])
      for (let j = 0; j < 135; j++) {
        const f = s.random(),
          k = s.random(),
          x = d * (0.14 + f * 1.91),
          y = 3.708 + 0.18 * f,
          z = 0.914 - 0.667 * f * f;
        s.lock(
          brown[j % 6],
          [x, y, z],
          [x + d * 0.225, y + 0.04, z + 0.23],
          [x + d * 0.62 * (1 - f) + d * 0.11, y - 0.11 - k * 0.36, z + 0.1],
          0.087,
          0.87,
          3,
        );
      }
    for (let d of [-1, 1]) {
      for (let n = 0; n < 184; n++) {
        let v = s.random(),
          w = s.random(),
          x = d * (1.28 + 0.44 * w);
        s.lock(
          brown[n % 6],
          [x, 3.7 - v * 1.98, 0.69 - 0.54 * w],
          [x + d * 0.14, 3.41 - v * 1.97, 0.78 - 0.54 * w],
          [x + d * 0.06, 3.12 - v * 1.99, 0.73 - 0.57 * w],
          0.075,
          0.72,
          3,
        );
      }
    }
  }
  if (i === 7) throat(s);
  if (i === 2) {
    // Interlocking pale shell over darker muscle fibers.
    const plate = 0xa86b54;
    for (const d of [-1, 1]) {
      s.shield(0xb67a61, d * 1.069, 3.57, 0.474, 0.913, 0.219, 0.292, d * 0.115, d * 0.301);
      s.lock(
        0xce9473,
        [d * 0.174, 3.663, 0.756],
        [d * 0.836, 3.617, 0.784],
        [d * 1.736, 3.791, 0.266],
        0.087,
        0.74,
        8,
      );
      for (let n = 0; n < 6; n++) {
        const y = 2.196 - 0.314 * n;
        const w = 0.321 - 0.016 * n,
          z = 0.791 - 0.027 * n;
        s.shield(0x431d19, d * w, y, z, w * 1.07, 0.189, 0.078, d * 0.217, d * 0.259);
        s.shield(plate, d * w, y + 0.016, z + 0.022, w, 0.169, 0.064, d * 0.264, d * 0.255);
        s.lock(
          0xc89279,
          [d * 0.059, y - 0.079, z + 0.043],
          [d * 0.363, y - 0.048, z + 0.108],
          [d * (2 * w), y + 0.115, z - 0.046],
          0.035,
          0.68,
          6,
        );
        const edge = 1.411 - 0.092 * n;
        s.lock(
          0x702822,
          [d * 0.474, y - 0.176, 0.579],
          [d * 0.907, y + 0.013, 0.697],
          [d * edge, y + 0.715, 0.155],
          0.152,
          0.477,
        );
        s.lock(
          0xab4637,
          [d * (1.8 * w), y - 0.109, z - 0.21],
          [d * 0.824, y + 0.109, z - 0.011],
          [d * edge, y + 0.746, 0.176],
          0.048,
          0.65,
          8,
        );
      }
      s.lock(
        0xbd836d,
        [d * 1.256, 0.112, 0.174],
        [d * 1.024, -0.21, 0.94],
        [d * 0.011, -0.391, 0.801],
        0.214,
        0.76,
        8,
      );
    }
  }
  s.finish();
}

export function limbRelief(i, side, arm, elbow, fist, leg, knee, foot, damage) {
  const shoulder = new Sculpture(arm, 814),
    lower = new Sculpture(elbow, 312),
    hand = new Sculpture(fist, 771),
    thigh = new Sculpture(leg, 524),
    shin = new Sculpture(knee, 324);
  for (const part of [shoulder, lower, hand, thigh, shin]) part.shell = damage;
  const d = side;
  if (i === 0) {
    // Tendons wrap the knee and extend into the long calf.
    for (const sign of [-1, 1]) {
      const x = d * sign;
      thigh.lock(
        0xc28860,
        [x * 0.493, -0.51, 0.474],
        [x * 0.713, -1.47, 0.467],
        [x * 0.203, -2.64, 0.294],
        0.057,
        0.613,
        8,
      );
      shin.lock(
        0xc8936b,
        [x * 0.175, 0.247, 0.438],
        [x * 0.543, -0.121, 0.569],
        [x * 0.196, -0.477, 0.542],
        0.074,
        0.63,
        7,
      );
      shin.lock(
        0x993e2c,
        [x * 0.302, -0.35, 0.394],
        [x * 0.479, -1.07, 0.268],
        [x * 0.142, -2.676, 0.224],
        0.081,
        0.726,
        8,
      );
    }
    shin.shield(0xb0755a, 0, -0.014, 0.518, 0.28, 0.253, 0.128, 0, 0, 0.141);
  }
  if (i === 3) {
    shins(shin, thigh, lower, d);
    const cap = [
      [0.02, 1.04],
      [0.71, 0.83],
      [1, 0.21],
      [0.89, -0.52],
      [0.52, -0.92],
      [-0.36, -0.78],
      [-0.92, -0.16],
      [-0.74, 0.64],
    ];
    shoulder.shield(0xc5a477, d * 0.11, 0.08, 0.339, 0.763, 0.8, 0.613, -d * 0.1, d * 0.55, 0, cap);
    shoulder.shield(0xb99861, d * 0.53, 0.09, -0.12, 0.592, 0.677, 0.389, -d * 0.08, d * 1.78);
    shoulder.shield(0xb99562, d * 0.317, -0.89, 0.338, 0.381, 0.595, 0.258, -d * 0.19, d * 0.65);
    shoulder.shield(0xd5b37f, d * 0.48, -0.83, -0.19, 0.291, 0.72, 0.286, d * 0.033, d * 1.82);
    lower.shield(0xbd995f, d * 0.165, -0.745, 0.181, 0.43, 0.814, 0.358, -d * 0.18, d * 0.93);
    lower.shield(0xe0c18e, d * 0.28, -1.17, 0.15, 0.306, 0.32, 0.206, -d * 0.18, d * 0.39);
    for (let j = 0; j < 4; j++) {
      hand.shield(
        0xd4b17d,
        d * (j * 0.165 - 0.248),
        -0.087,
        0.18,
        0.106,
        0.212,
        0.128,
        d * (j - 1.5) * 0.161,
        d * 0.04,
      );
      hand.shield(
        0xc59761,
        d * (j * 0.165 - 0.248),
        -0.29,
        0.068,
        0.105,
        0.109,
        0.114,
        0,
        d * 0.035,
        1.218,
      );
    }
    hand.shield(0xb99363, d * 0.22, -0.02, 0.121, 0.32, 0.36, 0.18, 0, d * 1.35);
    thigh.shield(0xc4a06d, d * 0.237, -1.298, 0.635, 0.49, 1.086, 0.353, -d * 0.08, d * 0.42);
    thigh.shield(0xd5b684, d * 0.631, -1.08, 0.203, 0.471, 1.121, 0.329, d * 0.17, d * 1.15);
    thigh.shield(0xab784e, -d * 0.18, -0.926, 0.684, 0.247, 0.718, 0.19, -d * 0.22, -d * 0.36);
    shin.shield(0xd7b686, 0, -0.011, 0.456, 0.478, 0.506, 0.26, 0, 0);
    shin.shield(0xc5a373, d * 0.103, -1.241, 0.344, 0.35, 0.884, 0.218, d * 0.037, d * 0.29);
    shin.shield(0x9a794b, d * 0.339, -0.96, 0.06, 0.342, 0.806, 0.23, -d * 0.18, d * 1.19);
  }
  if (i === 2) {
    shoulder.shield(0xbe8872, 0.015 * d, 0.219, 0.272, 0.504, 0.314, 0.344, -d * 0.36, d * 0.169);
    for (let n = 0; n < 3; n++)
      shoulder.lock(
        0x8d5340,
        [d * (0.318 + n * 0.037), 0.287, 0.274],
        [d * (0.407 + n * 0.036), 0.06, 0.327],
        [d * (0.358 + n * 0.041), -0.22, 0.317],
        0.013,
        0.6,
        6,
      );
    lower.shield(0xb57560, d * 0.162, -1.384, 0.172, 0.227, 0.409, 0.092, -d * 0.115, d * 0.22);

    shin.shield(0xbd8068, 0, -0.076, 0.532, 0.289, 0.362, 0.099, -d * 0.157);
    lower.shield(0xb8806e, d * 0.199, -1.381, 0.178, 0.161, 0.406, 0.121, d * 0.131, d * 0.66);
    shin.lock(
      0xbf8068,
      [d * 0.182, -0.314, 0.367],
      [d * 0.314, -1.368, 0.151],
      [d * 0.034, -2.53, 0.197],
      0.119,
      0.573,
      9,
    );
    for (let n = 0; n < 3; n++) {
      thigh.lock(
        0x732b21,
        [d * (0.37 + n * 0.081), 0.04, 0.293],
        [d * (0.26 + n * 0.103), -1.304, 0.462],
        [d * 0.04, -2.455, 0.311],
        0.052,
        0.53,
      );
    }
  }
  if (i === 6) {
    for (const part of [shoulder, lower, thigh, shin]) part.furry = true;
    for (const part of [shoulder, lower, thigh, shin]) part.inward = -side;
    shoulder.taper = 0.296;
    lower.taper = 0.237;
    thigh.taper = 0.267;
    shin.taper = 0.339;
    shoulder.pelt(0, 0.268, 0, 0.712, 1.879, 0.706, 0.409, 504, brown, d * 0.36, 1.1);
    shoulder.pelt(0, 0.348, 0, 0.737, 0.55, 0.708, 0.396, 203, brown, d * 0.079, 1.1);
    for (let n = 0; n < 136; n++) {
      const z = (shoulder.random() - 0.5) * 1.23,
        dx = d * (0.25 + 0.57 * shoulder.random());
      shoulder.lock(
        brown[n % 6],
        [-d * 0.582, 0.312, z * 0.48],
        [dx * 0.764, 0.424, z * 1.066],
        [dx, 0.057 - shoulder.random() * 0.552, z * 1.147],
        0.094,
        0.76,
        3,
      );
    }
    lower.pelt(0, 0.377, 0, 0.412, 0.487, 0.443, 0.267, 132, brown, d * 0.019, 1.1);
    lower.pelt(0, 0.13, 0, 0.365, 1.597, 0.408, 0.36, 338, brown, d * 0.22, 1.1);
    thigh.pelt(0, 0.19, 0, 0.825, 2.46, 0.843, 0.55, 501, brown, 0, 1.1);
    shin.pelt(0, 0.276, -0.136, 0.551, 2.382, 0.717, 0.474, 343, brown, 0, 1.1);
    // The pelt follows the raised quadriceps and the sliding kneecap.
    for (let j = 0; j < 184; j++) {
      const u = thigh.random(),
        v = thigh.random() * 1.65 - 0.77,
        x = d * (0.211 + 0.571 * v),
        y = -0.658 - 1.17 * u,
        z = 0.886 - 0.294 * v * v - 0.153 * u * u;
      thigh.lock(
        brown[j % 6],
        [x * 0.91, y, z - 0.117],
        [x + d * 0.062, y - 0.23, z + 0.089],
        [x - d * 0.047, y - 0.339 - thigh.random() * 0.476, z - 0.053],
        0.084,
        0.742,
        3,
      );
    }
    for (let j = 0; j < 48; j++) {
      const x = shin.random() * 0.805 - 0.412;
      shin.lock(
        brown[j % 6],
        [x, 0.384, 0.43],
        [x, 0.119, 0.737],
        [x * 0.925, -0.17 - shin.random() * 0.25, 0.592],
        0.089,
        0.774,
        3,
      );
    }
    // Ring the moving knee with shorter, forward-leaning guard hairs.
    shin.pelt(0, 0.392, 0.078, 0.539, 0.777, 0.628, 0.471, 119, brown, 0, 1.1);
  }
  if (i === 6) {
    // The Beast closes its long fingers around the boulder and fans them out
    // during release. Both shapes share vertex order, knuckles and tendons.
    const gripping = new Sculpture(fist, 771);
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.151 * d,
        dy = 0.106 * Math.abs(j - 1);
      const x = a * 1.45,
        spread = j === 3 ? 0.101 : 0;
      hand.finger(0xb5805d, [
        [a * 0.851, -0.062, 0, 0.072, 0.56],
        [a, -0.218, 0.012, 0.099],
        [x, -0.344, 0.041, 0.082],
        [x, -0.511 + dy * 0.4, 0.064, 0.081, 0.84],
        [x, -0.546 + dy * 0.43, 0.078, 0.079, 0.67],
        [x * 1.016, -0.739 + dy * 0.71, 0.128 + spread, 0.064],
        [x * 1.042, -0.854 + dy * 0.8, 0.19 + spread, 0.066],
        [x * 1.053, -0.949 + dy, 0.235 + spread, 0.049],
        [x * 1.059, -0.981 + dy, 0.253 + spread, 0.006],
      ]);
      gripping.finger(0xb5805d, [
        [a * 0.851, -0.062, 0, 0.072, 0.56],
        [a, -0.218, 0.012, 0.099],
        [x, -0.32, 0.058, 0.082],
        [x * 1.28, -0.47 + dy * 0.32, 0.175, 0.081, 0.84],
        [x * 1.33, -0.503 + dy * 0.4, 0.195, 0.079, 0.67],
        [x * 1.32, -0.633 + dy * 0.61, 0.411, 0.064],
        [x * 1.263, -0.697 + dy * 0.61, 0.643, 0.066],
        [x * 1.11, -0.698 + dy * 0.6, 0.817, 0.049],
        [x * 1.09, -0.681 + dy * 0.6, 0.853, 0.006],
      ]);
      for (const h of [hand, gripping])
        h.lock(
          0x9f664a,
          [a, -0.313, -0.056],
          [a * 0.76, -0.051, -0.273],
          [a * 0.674, 0.314, -0.139],
          0.042,
          0.7,
        );
    }
    hand.finger(0xb78260, [
      [d * -0.148, 0.088, 0.097, 0.081],
      [d * -0.283, -0.124, 0.182, 0.118],
      [d * -0.335, -0.256, 0.213, 0.087],
      [d * -0.313, -0.341, 0.32, 0.079],
      [d * -0.291, -0.367, 0.389, 0.012],
    ]);
    gripping.finger(0xb78260, [
      [d * -0.148, 0.088, 0.097, 0.081],
      [d * -0.373, 0.061, 0.147, 0.118],
      [d * -0.508, 0.085, 0.203, 0.087],
      [d * -0.669, 0.096, 0.392, 0.079],
      [d * -0.696, 0.088, 0.491, 0.012],
    ]);
    fist.userData.curl = handPose(hand, gripping);
  } else if (i === 1 || i === 2 || i === 0 || i === 3) {
    const palm = i === 0 || i === 2 ? new Sculpture(fist, 771) : null;
    knuckles(hand, d, i === 2, palm, i === 0);
    if (palm) fist.userData.spread = handPose(hand, palm);
  } else if (i === 7) {
    // A curved, closed hand around the transformed centerline. The thumb
    // crosses the curled fingers without hiding their individual tips.
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.171 * d,
        shift = Math.abs(j - 1) * 0.019;
      const shade = [0xd7d4c8, 0xd1cec4, 0xcfcbc2, 0xc4c0b7][j];
      hand.finger(shade, [
        [a * 0.61, 0.283, -0.018, 0.058, 0.6],
        [a * 0.81, 0.208, 0.101, 0.086, 0.82],
        [a, 0.135, 0.189, 0.101, 1.12],
        [a, 0.054, 0.219, 0.092],
        [a, -0.086 + shift, 0.207, 0.094],
        [a, -0.152 + shift, 0.169, 0.095, 0.91],
        [a, -0.177 + shift, 0.132, 0.087, 0.83],
        [a, -0.212 + shift, 0.068, 0.089],
        [a, -0.209 + shift, -0.042, 0.089],
        [a, -0.183 + shift, -0.101, 0.083, 0.8],
        [a, -0.132 + shift, -0.171, 0.076],
        [a, -0.084 + shift, -0.19, 0.064],
        [a, -0.051 + shift, -0.19, 0.046, 0.85],
        [a, -0.036 + shift, -0.185, 0.003, 0.76],
      ]);
      hand.finger(0xede7d9, [
        [a * 0.948, 0.15, 0.271, 0.006, 0.91],
        [a, 0.131, 0.29, 0.014, 1],
        [a, 0.071, 0.308, 0.01, 1],
        [a, 0.024, 0.307, 0.004, 0.85],
      ]);
    }
    hand.finger(0xd6d1c6, [
      [-d * 0.129, 0.173, -0.122, 0.061, 0.74],
      [-d * 0.249, 0.128, -0.156, 0.116],
      [-d * 0.329, 0.058, -0.197, 0.106],
      [-d * 0.336, -0.064, -0.229, 0.083, 0.91],
      [-d * 0.264, -0.135, -0.247, 0.084],
      [-d * 0.15, -0.151, -0.254, 0.077],
      [-d * 0.087, -0.145, -0.247, 0.053],
      [-d * 0.06, -0.137, -0.227, 0.003, 0.91],
    ]);
  }
  if (i === 4 || i === 5) {
    if (i === 4) {
      const toes = new Sculpture(foot, 682);
      for (let n = -2; n <= 2; n++) {
        const x = n * 0.171,
          z = 1.38 - 0.084 * Math.abs(n);
        toes.lock(
          0xb44b38,
          [x, -0.17, 0.754],
          [x * 1.1, -0.218, z - 0.146],
          [x * 1.21, -0.268, z + 0.019],
          0.093,
          0.94,
        );
        toes.lock(
          0xe2dfc5,
          [x, -0.151, z - 0.289],
          [x * 1.22, -0.135, z + 0.126],
          [x * 1.4, -0.45, z + 0.238],
          0.091,
          0.748,
          7,
        );
      }
      toes.finish();
    }
    forepaw(hand, d, i === 4);
  }
  for (const s of [shoulder, lower, hand, thigh, shin])
    if (s !== hand || (i !== 6 && i !== 2 && i !== 0)) s.finish();
}
export function cartRig(body) {
  return harness(body, new Sculpture(body, 451), rack(body));
}
export function hammerRig(body) {
  const rod = group(body);
  const handle = group(rod),
    h = group(rod, 0, 4.816, 0);
  // Individually fluted ends catch the light as the construct changes size.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      const a = (j * Math.PI * 2) / 17;
      const flute = box(
        h,
        j % 3 === 1 ? 0xd4d8cf : 0xe8e5d8,
        d * 0.634,
        0.567 * Math.cos(a),
        0.567 * Math.sin(a),
        1.383,
        0.117,
        0.184,
      );
      flute.rotation.x = a;
      const tip = box(
        h,
        0xd7d8ce,
        d * 1.37,
        0.557 * Math.cos(a),
        0.557 * Math.sin(a),
        0.198,
        0.097,
        0.137,
      );
      tip.rotation.x = a;
      tip.rotation.z = -d * 0.118;
    }
    const edge = group(h, d * 0.332);
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7;
      box(edge, 0xbcbeb7, 0, 0.617 * Math.cos(a), 0.617 * Math.sin(a), 0.101, 0.08, 0.286).rotation.x =
        a;
    }
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 12;
    box(h, 0xd6d1c6, 0, 0, 0, 2.626, 1.078, 0.183).rotation.x = a;
  }
  const crest = new Sculpture(h, 78);
  // Irregular ivory facets recess towards both ends, with a raised outer rim.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      const a = (j * Math.PI * 2) / 17;
      const radius = 0.464;
      const length = 1.492 + 0.128 * Math.sin(j * 2.64);
      crest.lock(
        j % 3 === 2 ? 0xd6d4c5 : 0xf7f3df,
        [d * 1.204, radius * Math.cos(a), radius * Math.sin(a)],
        [d * 1.482, 0.535 * Math.cos(a), 0.535 * Math.sin(a)],
        [d * length, 0.559 * Math.cos(a), 0.559 * Math.sin(a)],
        0.104,
        1,
        6,
      );
    }
    for (let j = 0; j < 37; j++) {
      const a = j * 2.39996,
        r = 0.413 * Math.sqrt(j / 37);
      const y = r * Math.cos(a),
        z = r * Math.sin(a);
      crest.shield(
        [0xcdcfc2, 0xe8e9dc, 0xe3e3d9][j % 3],
        d * (1.319 + 0.017 * Math.sin(a) + r * 0.192),
        y,
        z,
        0.082,
        0.091,
        0.057,
        j * 0.41,
        (d * Math.PI) / 2,
      );
    }
  }
  const stem = new Sculpture(handle);
  // Fine facets of the same crystalline material continue across the grip.
  const profile = [
    [-1.755, 0.048, 0.57],
    [-1.574, 0.106, 0.88],
    [-1.286, 0.106, 1],
  ];
  for (let k = 0; k < 14; k++) {
    const y = -1.224 + k * 0.17;
    profile.push(
      [y, 0.093, 0.64],
      [y + 0.014, 0.106, 0.91],
      [y + 0.129, 0.105, 0.862],
      [y + 0.146, 0.09, 0.617],
    );
  }
  profile.push(
    [1.209, 0.112, 0.77],
    [1.25, 0.106, 1],
    [1.299, 0.082, 1],
    [4.036, 0.089, 1],
    [4.181, 0.154, 1],
    [4.413, 0.257, 0.83],
    [4.941, 0.218, 0.571],
  );
  for (const [y, radius, gain] of profile) {
    const idx = stem.points.length / 3;
    for (let j = 0; j < 18; j++) {
      const theta = (j * Math.PI) / 9;
      stem.vertex(
        new V(Math.cos(theta) * radius, y, Math.sin(theta) * radius),
        new T.Color(0xe9e8de),
        gain * (j % 2 ? 0.882 : 1),
      );
    }
    if (idx) stem.ring(idx, 18, true);
  }
  stem.finish(0.54);
  const s = new Sculpture(rod);
  s.lock(0xe8e7dc, [0, -1.392, 0], [0, -1.97, 0], [0, -2.672, 0], 0.226, 0.72);
  s.finish();
  batch(h);
  crest.finish(0.57);
  rod.userData.crown = h;
  return rod;
}
export function largeRock(parent) {
  const raw = new T.IcosahedronGeometry(1, 17);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const stone = mergeVertices(raw);
  raw.dispose();
  const v = stone.attributes.position;
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    let r =
      1 +
      0.043 * Math.sin(11 * x + 8 * y) +
      0.081 * Math.cos(y * 4 - 6 * z) +
      0.039 * Math.cos(12 * x - 11 * z) +
      0.021 * Math.cos(23 * z - 28 * y) +
      0.012 * Math.sin(57 * x + 43 * z + 35 * y);
    v.setXYZ(i, x * r, y * r, z * r);
  }
  stone.computeVertexNormals();
  const shades = [];
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const vein =
      0.47 +
      0.19 * Math.cos(x * 14) +
      0.12 * Math.sin(24 * z + y * 18) +
      0.103 * Math.sin(96 * x - 82 * z) * Math.sin(137 * y + 61 * x);
    const a = vein * (1 + 0.51 * Math.pow(Math.abs(Math.sin(13 * y + x * 7 + 12 * z)), 22));
    shades.push(a * 0.312, a * 0.306, a * 0.297);
  }
  stone.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  const m = new T.Mesh(stone, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.983 }));
  // The broken mineral strata are sampled in local coordinates, so the
  // texture stays registered as the stone passes from the palm to the air.
  m.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 strata;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n strata=position;",
      );
    shader.fragmentShader =
      `
      varying vec3 strata;
      float crystal(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.zyx+31.32);
        return fract((p.x+p.y)*p.z);
      }
      float sediment(vec3 p){
        vec3 s=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        vec2 m=vec2(0.,1.);
        return mix(mix(mix(crystal(s),crystal(s+m.yxx),a.x),mix(crystal(s+m.xyx),crystal(s+m.yyx),a.x),a.y),
          mix(mix(crystal(s+m.xxy),crystal(s+m.yxy),a.x),mix(crystal(s+m.xyy),crystal(s+1.),a.x),a.y),a.z);
      }
    ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float fault=sediment(strata*5.);
      float speckle=sediment(strata*53.);
      float band=dot(strata,vec3(2.,3.,-.9))+.6*fault+.16*sediment(strata*25.);
      float erosion=1.-smoothstep(.012,.073,abs(fract(band)-.5));
      float grit=1.-smoothstep(.009,.06,length(fwidth(strata)));
      float ripple=sin(band*20.+1.6*speckle);
      diffuseColor.rgb*=.688+.493*fault+grit*(.744*(speckle-.5)+.127*ripple-.512*erosion);
      diffuseColor.rgb+=vec3(.14,.116,.088)*smoothstep(.79,.895,speckle)*grit;
    `,
      );
  };
  m.material.customProgramCacheKey = () => "granite";
  m.userData.unique = true;
  m.receiveShadow = m.castShadow = true;
  parent.add(m);
  return m;
}

// Solve the upper and lower arm rotations in the chest frame. Grip both hands
// around the same animated object even as the torso twists and the arms extend.
export function reach(arm, elbow, palm, target, pole) {
  const l = elbow.position.length() * arm.scale.y,
    m = palm.position.length() * arm.scale.y;
  const dir = target.clone().sub(arm.position);
  const dist = T.MathUtils.clamp(dir.length(), Math.abs(l - m) + 0.0001, l + m - 0.0001);
  dir.normalize();
  const along = (l * l + dist * dist - m * m) / (2 * dist);
  const joint = dir
    .clone()
    .multiplyScalar(along)
    .addScaledVector(
      pole.addScaledVector(dir, -dir.dot(pole)).normalize(),
      Math.sqrt(Math.max(0, l * l - along * along)),
    );
  const forearm = dir.clone().multiplyScalar(dist).sub(joint).normalize();
  arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(), joint.normalize());
  elbow.quaternion.setFromUnitVectors(palm.position.clone().normalize(), forearm);
  elbow.quaternion.premultiply(arm.quaternion.clone().invert());
}
export function hammerSwing(rod, arms, elbows, palms, windup, hit, scale) {
  const { charge = 0, shape } = rod.userData;
  const center = new V(0.01 + windup * 0.42, 2.34 + windup * 1.87 - hit * 0.69, 2.14 + 0.86 * hit);
  const axis = new V(
    -0.79 + windup * 0.66 + hit * 0.74,
    0.6 + windup * 0.39 - hit * 0.73,
    hit - 0.264 * windup,
  ).normalize();
  if (charge > 0 && shape !== 3) {
    const vector = [
      [-0.62, 0.663, 0.422],
      [0.512, 0.74, 0.52],
      [0.019, 0.326, 0.945],
      null,
      [0.131, 0.931, 0.34],
      [-0.706, 0.12, 0.694],
    ][shape];
    axis.lerp(new V(...vector).normalize(), charge * (1 - 0.62 * hit)).normalize();
    center.x += charge * (shape === 1 ? 0.422 : -0.356) * (1 - hit);
  }
  // Clear the coping on the downswing. A strike ends on the merlons, with
  // the shaft rising from the wrists. A spell holds its focus above the wall.
  if (charge > 0) {
    if (shape === 3) {
      const chest = rod.parent;
      const root = chest.parent.parent;
      const landing = chest.worldToLocal(root.localToWorld(new V(0, 13.021 / scale, 7.48 / scale)));
      const aim = landing
        .clone()
        .sub(new V(0, 3.098, 2.003))
        .normalize();
      const fade = T.MathUtils.smoothstep(hit, 0.018, 0.934) * charge;
      axis.lerp(aim, fade).normalize();
      center.lerp(landing.addScaledVector(aim, -4.816), fade);
      center.y += Math.sin(Math.PI * fade) * 0.693;
      axis.y += Math.sin(Math.PI * fade) * 0.41 + 0.144 * (1 - fade) * charge;
      axis.normalize();
    } else {
      const cast = charge * T.MathUtils.smoothstep(hit, 0, 0.845);
      axis.y += 0.911 * cast;
      axis.normalize();
      center.y += 1.184 * cast;
    }
  }
  // The two contacts belong to the same object. Project the center into
  // the intersection of the shoulder reach volumes before solving either arm.
  const diff = new V();
  for (let k = 0; k < 3; k++)
    for (let j = 0; j < 2; j++) {
      const span = (elbows[j].position.length() + palms[j].position.length()) * arms[j].scale.y - 0.029;
      diff
        .copy(center)
        .addScaledVector(axis, j ? -0.76 : 0.76)
        .sub(arms[j].position);
      const length = diff.length();
      if (length > span) center.addScaledVector(diff, span / length - 1);
    }
  rod.position.copy(center);
  rod.quaternion.setFromUnitVectors(new V(0, 1, 0), axis);
  palms.forEach((palm, j) => {
    const d = j ? 1 : -1;
    const dest = center.clone().addScaledVector(axis, -d * 0.76);
    reach(arms[j], elbows[j], palm, dest, new V(d * 0.68, -1, -0.14));
    // Roll the wrist so the rod passes between the knuckles and palm,
    // regardless of the direction or size of the current construct.
    const parent = arms[j].quaternion.clone().multiply(elbows[j].quaternion);
    const along = axis.clone().multiplyScalar(-d);
    const wrist = palm.position.clone().negate().applyQuaternion(parent).normalize();
    const front = new V().crossVectors(along, wrist).normalize();
    const up = new V().crossVectors(front, along).normalize();
    palm.quaternion
      .setFromRotationMatrix(new T.Matrix4().makeBasis(along, up, front))
      .premultiply(parent.invert());
  });
}

// Sweep an organic cross section from hip to knee or knee to ankle.
export function legSurface(parent, material, side, lower) {
  const pts = [],
    tex = [],
    idx = [],
    N = 32;
  const profile = lower
    ? [
        [0.38, 0.14, 0.23, 0.045],
        [0.22, 0.423, 0.441, 0.055],
        [0.045, 0.47, 0.525, 0.069],
        [-0.21, 0.448, 0.511, 0.028],
        [-0.48, 0.476, 0.548, -0.064],
        [-0.78, 0.509, 0.593, -0.153],
        [-1.02, 0.484, 0.568, -0.174],
        [-1.32, 0.417, 0.482, -0.164],
        [-1.68, 0.351, 0.395, -0.125],
        [-2.04, 0.278, 0.352, -0.079],
        [-2.34, 0.27, 0.289, -0.038],
        [-2.57, 0.291, 0.279, -0.022],
        [-2.77, 0.22, 0.217, -0.012],
        [-2.83, 0.08, 0.118, -0.019],
      ]
    : [
        [0.528, 0.248, 0.29, -0.14],
        [0.36, 0.535, 0.592, -0.13],
        [0.19, 0.684, 0.713, -0.086],
        [-0.066, 0.75, 0.759, -0.042],
        [-0.36, 0.777, 0.772, -0.029],
        [-0.69, 0.785, 0.801, 0.012],
        [-1.07, 0.756, 0.788, 0.027],
        [-1.44, 0.706, 0.743, 0.042],
        [-1.8, 0.651, 0.708, 0.017],
        [-2.05, 0.616, 0.647, 0.021],
        [-2.32, 0.56, 0.573, 0.037],
        [-2.581, 0.486, 0.468, 0.026],
        [-2.78, 0.41, 0.421, 0.011],
        [-2.99, 0.26, 0.282, 0.02],
        [-3.08, 0.05, 0.05, 0],
      ];
  const rings = [];
  for (let k = 0; k < profile.length - 1; k++) {
    const a = profile[Math.max(0, k - 1)],
      b = profile[k],
      c = profile[k + 1],
      d = profile[Math.min(profile.length - 1, k + 2)];
    for (let m = 0; m < 3; m++) {
      const f = m / 3;
      rings.push(
        b.map(
          (v, j) =>
            v +
            0.5 *
              f *
              (c[j] -
                a[j] +
                f * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + f * (3 * v - 3 * c[j] + d[j] - a[j]))),
        ),
      );
    }
  }
  rings.push(profile.at(-1));
  for (let j = 0; j < rings.length; j++) {
    const [y, w, d, z] = rings[j],
      f = j / (rings.length - 1);
    for (let k = 0; k <= N; k++) {
      const a = (k / N - 0.5) * Math.PI * 2;
      let x = Math.sin(a),
        front = Math.cos(a),
        fold = Math.cos(4 * a + 0.73 * f * side) * 0.046 + Math.cos(7 * a - 1.5 * side * f) * 0.019;
      const rel = x * side;
      const spot = (dx, dy) => Math.exp(-dx * dx - dy * dy);
      const ridge = (u, v, r, h) => spot((rel - u) / r, (y - v) / h);
      const lines = lower
        ? 0.087 * ridge(0.41, -0.99, 0.3, 0.806) +
          0.094 * ridge(-0.63, -0.86, 0.392, 0.64) -
          0.079 * ridge(0.26, -1.55, 0.171, 0.666) +
          0.079 * ridge(0.07, -0.33, 0.219, 1.234)
        : 0.071 * ridge(0.758, -1.32, 0.254, 0.953) +
          0.072 * ridge(-0.738, -1.237, 0.318, 0.631) -
          0.029 * ridge(0.349, -1.29, 0.13, 0.62);
      const b = 1 + lines + fold * 0.66 * Math.sin(f * Math.PI);
      const patella = lower ? ridge(0, -0.042, 0.573, 0.337) : ridge(0, -2.825, 0.604, 0.367);
      const raised = lower
        ? 0.038 * ridge(-0.09, -1.012, 0.293, 0.922)
        : 0.145 * ridge(0.29, -1.362, 0.566, 0.954) +
          0.109 * ridge(-0.467, -1.937, 0.36, 0.513) -
          0.095 * ridge(-0.19, -1.618, 0.12, 0.78) +
          0.082 * ridge(0.916, -0.724, 0.33, 0.652);
      const contour = front > 0 ? (raised + 0.113 * patella) * front : -0.038 * patella * front;
      pts.push(w * x * b + side * 0.041 * Math.sin(Math.PI * f), y, z + d * front * b + contour);
      // Follow the narrowing column of sinew on the source sheet and stay
      // inside the outer edge even at the ankle. The background is dark red.
      const yTex = (lower ? 734 : 663) + f * (lower ? 418 : 424);
      const across = T.MathUtils.smoothstep(yTex, 698, 989);
      const mid = 152 - 71 * across;
      const half = 73 - 19 * across - 16 * T.MathUtils.smoothstep(yTex, 1043, 1157);
      tex.push((mid + half * x * side) / 1254, 1 - yTex / 1254);
      let i = j * (N + 1) + k;
      if (j && k) idx.push(i - N - 2, i - 1, i, i - N - 2, i, i - N - 1);
    }
  }
  // The open ends become visible when the hips roll over the heels.
  const last = (rings.length - 1) * (N + 1);
  for (let i = 1; i < N - 1; i++) idx.push(0, i, i + 1, last, last + i + 1, last + i);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new T.Mesh(geo, material);
  m.userData.unique = true;
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Hardened knuckles form in overlapping rows, beginning inside the fist.
// Varying crest heights keep the fingers distinct throughout the blow.
export function crystalFist(fist, d) {
  const s = new Sculpture(fist, 465);
  s.shell = { value: 0 };
  for (let n = 0; n < 4; n++) {
    const x = (n - 1.5) * 0.177 * d,
      offset = [0.013, 0, 0.017, 0.043][n];
    s.shield(0x91acb7, x * 0.684, 0.108, 0.152, 0.108, 0.249, 0.091, d * (n - 1.5) * 0.148, 0, -0.077);
    s.shield(
      n % 2 ? 0xcbe0e4 : 0xd8ecef,
      x,
      -0.145 + offset,
      0.217,
      0.107,
      0.164,
      0.129,
      -d * 0.062,
      d * 0.113,
      -0.358,
    );
    s.shield(0xa7c2cb, x, -0.301 + offset, 0.137, 0.105, 0.126, 0.101, 0.011, 0, 1.113);
    s.shield(0x7e9eb1, x, -0.364 + offset, -0.063, 0.091, 0.139, 0.093, 0, 0, 1.781);
  }
  s.shield(0x9aaebb, -d * 0.264, -0.16, -0.123, 0.167, 0.174, 0.172, 0.77, d * 1.207);
  s.shield(0x95aabb, 0, 0.046, -0.141, 0.304, 0.317, 0.143, 0, Math.PI);
  const shell = s.finish(0.41);
  const k = shell.material;
  k.roughness = 0.246;
  k.metalness = 0.257;
  return shell;
}
