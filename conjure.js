import * as T from "three";
import { formations } from "./formations.js";
import { group, V } from "./world.js";

// All dimensions are in local rig units. This lets the miniature in the guide
// perform the same action as the living construct at the northern rampart.
export function conjuration(root) {
  const g = group(root);
  let display;
  const node = (geo, material, count = 1) => {
    const o = new T.InstancedMesh(geo, material, count);
    o.userData.unique = o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    g.add(o);
    return o;
  };
  const gem = (c, glow, translucent = false) =>
    new T.MeshStandardMaterial({
      color: c,
      emissive: glow,
      roughness: 0.21,
      metalness: 0.14,
      flatShading: true,
      transparent: translucent,
      opacity: translucent ? 0.74 : 1,
      depthWrite: !translucent,
    });
  const cord = node(new T.CylinderGeometry(1, 1, 1, 7), gem(0xbca1a2, 0x925365), 20);
  const knot = node(new T.OctahedronGeometry(1, 0), gem(0xd7f5fa, 0x2eb4b4), 9);
  const shard = (bulge = 1) => {
    const geo = new T.LatheGeometry(
      [
        [0, 0],
        [0.46, 0.016],
        [0.8, 0.069],
        [1, 0.14],
        [0.82, 0.39],
        [0.4, 0.76],
        [0, 1],
      ].map(([x, y]) => new T.Vector2(x * bulge, y)),
      6,
    );
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + 0.18 * pos.getY(i) ** 2);
    geo.computeVertexNormals();
    return geo;
  };
  const spires = node(shard(), gem(0xf2f1e3, 0x16364a), 21);
  const thorns = node(shard(), gem(0xe2f1ff, 0x305369), 14);
  const arcs = node(new T.CylinderGeometry(1, 0.88, 1, 6), gem(0xeafcfc, 0x296171), 28);
  const plates = node(shard(), gem(0xb0d2ea, 0x1c6379, true), 15);
  const swirl = node(new T.OctahedronGeometry(1), gem(0xfffaf0, 0x669cc4), 36);
  const anchor = new V(3.96, 0.54, -2.45);
  const o = new T.Object3D(),
    up = new V(0, 1, 0);
  const set = (m, n, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    m.setMatrixAt(n, o.matrix);
  };
  const link = (mesh, j, a, b, rad) => {
    const dir = b.clone().sub(a);
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(rad, dir.length() * 1.06, rad);
    o.quaternion.setFromUnitVectors(up, dir.normalize());
    o.updateMatrix();
    mesh.setMatrixAt(j, o.matrix);
  };
  const cagePoint = (n, f, h) => {
    const theta = (n * Math.PI) / 7 + 0.56 * f;
    const r = 3.45 - 1.13 * f * f;
    return new V(Math.sin(theta) * r, 0.05 + f * h, Math.cos(theta) * r - 1.15);
  };
  const gain = (t, min, max) => T.MathUtils.smoothstep(t, min, max);
  let cordCharge = 0,
    now = 0,
    split = 0;
  const heel = new V();
  function point(n) {
    const p = heel.clone().lerp(anchor, n);
    p.y += 1.041 * Math.sin(Math.PI * n);
    p.z -= 0.456 * Math.sin(2 * Math.PI * n);
    return p;
  }
  function tether(ankle) {
    heel.copy(root.worldToLocal(ankle.localToWorld(new V(0, -0.04, -0.187))));
    const to = (n, side) => {
      const p = point(n);
      if (split > 0) {
        const f = split * (side < 0 ? n / 0.55 : (1 - n) / 0.45);
        p.x += side * 1.796 * f;
        p.z -= side * 0.54 * f;
        p.y += Math.sin(Math.PI * split) * 0.532 * f - 1.095 * f * split;
      }
      return p;
    };
    if (!cord.visible) return;
    for (let j = 0; j < 20; j++) {
      const a = j / 20;
      link(
        cord,
        j,
        to(a, j < 11 ? -1 : 1),
        to(a + 0.05, j < 11 ? -1 : 1),
        0.062 + cordCharge * 0.046 + 0.024 * Math.sin(now * 8 - j * 0.8),
      );
    }
    cord.instanceMatrix.needsUpdate = true;
  }
  function form({
    t,
    index = 0,
    phase = index % 4,
    previous = (index + 3) % 4,
    wind = 10,
    elapsed = 0,
    casting = false,
    broken = false,
    severTime = 2,
    blocked = false,
    prevented = false,
    shield = 0,
    snare = 0,
    preview = false,
  }) {
    const current = phase,
      last = previous;
    const charge = casting && !blocked ? gain(3.3 - wind, 0.08, 2.83) : 0;
    const after = casting && index > 0 && !prevented ? 1 - gain(elapsed, 0.35, 1.55) : 0;
    const growth = (k) => Math.max(current === k ? charge : 0, last === k ? after : 0);
    if (preview) {
      if (phase > 3 || previous > 3) display ??= formations(g);
      if (display) display.preview(growth(4) > growth(5) ? 4 : 5, Math.max(growth(4), growth(5)));
    }
    const shine = 0.5 + 0.5 * Math.sin(6 * t);
    // Surface vein from the ankle to the crystal. Severed fragments retract.
    g.visible = preview || casting;
    if (!g.visible) return;
    now = t;
    cordCharge = charge;
    split = broken ? gain(severTime, 0, 0.438) : 0;
    cord.visible = split < 1;
    cord.material.emissive.set(charge > 0.05 ? 0xb25338 : 0x634142);
    knot.material.emissive.set(broken ? 0x4a473e : charge > 0.05 ? 0xdf653d : 0x287789);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        k = j ? 0.22 : 0.618;
      set(
        knot,
        j,
        anchor.x + (j ? 0.55 * Math.sin(a) : 0),
        j ? 0.31 : 0.83,
        anchor.z + (j ? 0.541 * Math.cos(a) : 0),
        k,
        j ? 0.41 + (j % 4) * 0.098 : 1.194 + charge * 0.181 + shine * 0.054,
        k,
        j ? 0.192 : 0,
        a,
        j ? 0.32 : 0,
      );
    }
    const height = growth(0);
    spires.visible = height > 0.01;
    if (spires.visible) {
      for (let j = 0; j < 21; j++) {
        const n = (j % 7) - 3,
          b = Math.floor(j / 7),
          u = gain(height, 0.062 * Math.abs(n) + 0.106 * b, 0.79 + 0.052 * b);
        const h = Math.max(
          0.001,
          u * (preview ? 4 : 10.9) * (1.028 + 0.153 * Math.sin(j * 71) - 0.067 * b),
        );
        set(
          spires,
          j,
          n * 1.269 + 0.36 * Math.sin(j),
          -0.125,
          (preview ? 2.37 : 4.11) + b * 1.191 + 0.37 * Math.cos(j),
          0.39 * u + 0.073,
          h,
          0.496 * u,
          b * 0.118 - 0.056,
          j * 0.38,
          -n * 0.11,
        );
      }
    }
    const hold = snare > 0 ? 1 : growth(1);
    arcs.visible = thorns.visible = hold > 0.012;
    if (arcs.visible)
      for (let j = 0; j < 14; j++) {
        const p = cagePoint(j, 0, 0),
          h = (preview ? 7.5 : 11.41) * hold;
        const a = cagePoint(j, 0.54, h),
          b = cagePoint(j, 0.87, h);
        set(thorns, j, p.x, 0, p.z, 0.43, h * 0.71, 0.363, 0, j * 0.4, 0.08 * Math.sin(j));
        link(arcs, j * 2, a, b, 0.175);
        link(arcs, j * 2 + 1, b, cagePoint(j + 1, 0.54, h), 0.134);
      }
    const guard = shield > 0 ? 1 : growth(2);
    plates.visible = guard > 0.01;
    if (plates.visible)
      for (let j = 0; j < 15; j++) {
        const a = (j - 7) * 0.17;
        const u = gain(guard, Math.abs(j - 7) * 0.027, 0.88);
        set(
          plates,
          j,
          2.7 * Math.sin(a),
          0.048,
          2.353 * Math.cos(a),
          0.581,
          (8.16 + Math.cos(j * 2.7) * 0.618) * u + 0.01,
          0.295,
          0.091,
          a,
          -0.18 * Math.sin(a),
        );
      }
    const magic = broken ? 0 : Math.max(growth(3), charge);
    swirl.visible = magic > 0.076;
    if (swirl.visible)
      for (let j = 0; j < 36; j++) {
        const f = (t * 0.86 + 0.243 * j) % 1,
          a = j * 1.438 + f * 0.571,
          k = 0.029 + 0.088 * magic * Math.sin(f * Math.PI);
        set(
          swirl,
          j,
          Math.sin(a) * (3.59 - f),
          f * 10,
          Math.cos(a) * 3.63 + 1,
          k,
          k * 2,
          k,
          a,
          a - 0.72,
          0,
        );
      }
    for (let part of g.children)
      if (part.isInstancedMesh && part.visible) part.instanceMatrix.needsUpdate = true;
  }
  return { form, tether, point: (n) => root.localToWorld(point(n)) };
}

// The same hardening breaks into a different silhouette for each cast.
// Keep every shard on the moving hand rig so an interrupted cast collapses in place.
export function forgeHead(rod) {
  const h = rod.userData.crown;
  const geometry = new T.OctahedronGeometry(1);
  const material = new T.MeshStandardMaterial({
    color: 0xe7f7fc,
    roughness: 0.226,
    metalness: 0.135,
    emissive: 0x4086a9,
    emissiveIntensity: 0.36,
    flatShading: true,
  });
  const crystals = new T.InstancedMesh(geometry, material, 42);
  crystals.userData.unique = crystals.castShadow = crystals.receiveShadow = true;
  crystals.frustumCulled = false;
  rod.add(crystals);
  crystals.visible = false;
  const dummy = new T.Object3D(),
    tint = new T.Color();
  const place = (id, x, y, z, sx, sy, sz, rx, ry, rz) => {
    dummy.position.set(x, y + 4.816, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    crystals.setMatrixAt(id, dummy.matrix);
    crystals.setColorAt(id, tint.set([0xd4d8cb, 0xf3f9eb, 0xbee9ff, 0xeeffe9][id % 4]));
  };
  const fade = T.MathUtils.smoothstep;
  return ({
    t,
    index,
    phase: current = index % 4,
    previous = (index + 3) % 4,
    wind,
    casting,
    elapsed,
    prevented,
    blocked,
    broken,
  }) => {
    const raise = casting && !blocked && !broken ? fade(3.48 - wind, 0.112, 2.116) : 0;
    const falling = casting && index > 0 && !prevented && !broken ? 1 - fade(elapsed, 0.207, 1.417) : 0;
    const phase = falling > raise ? previous : current;
    const amount = Math.max(raise, falling);
    const forge = amount * (phase === 3 ? 1 : 0);
    const changing = phase === 3 ? 0 : amount;
    h.scale.setScalar(Math.max(0.035, 1 + 1.16 * forge - 0.945 * changing));
    h.visible = changing < 0.989;
    rod.userData.shape = phase;
    rod.userData.charge = amount;
    crystals.visible = amount > 0.017;
    if (!crystals.visible) return;
    material.emissiveIntensity = 0.376 + amount * 0.305 + 0.14 * Math.cos(t * 8);
    for (let j = 0; j < 42; j++) {
      const n = j % 14,
        row = Math.floor(j / 14),
        b = n - 6.5;
      const u = fade(amount, 0.007 + Math.abs(b) * 0.028, 0.84 + row * 0.078);
      const a = (n * Math.PI) / 7;
      const pulse = 0.5 + 0.5 * Math.sin(j + t * 7);
      const c = 0.018 + u * 0.142;
      const original = b * 0.168 * (1 - u);
      if (phase === 0) {
        // Upright shards fan out in the same pattern that will break the earth.
        const d = 0.335 - 0.15 * row;
        const h = 1.199 - 0.112 * Math.abs(b) - row * 0.126;
        place(
          j,
          original + b * 0.232 * u,
          d * u - 0.29 * u * (row - 1) + h * 0.58 * u,
          (row - 1) * 0.285 * u,
          c * 1.16,
          h * u + 0.02,
          c * 1.24,
          0,
          j,
          -b * 0.073 * u,
        );
      } else if (phase === 1) {
        // A twisting hollow ring precedes the cage around the scouts.
        const angle = a + row * 0.123 + t * 0.376;
        const radius = (1.18 - 0.194 * row) * u;
        place(
          j,
          original + Math.sin(angle) * radius,
          0.41 * u + Math.cos(angle) * radius,
          (row - 1) * 0.172 * u,
          c,
          0.338 * u + 0.03,
          c,
          0.1,
          0.256 * row,
          -angle + Math.PI * 0.5,
        );
      } else if (phase === 2) {
        // Overlapping facets close into a shallow convex shell.
        const x = b * 0.209;
        const f = 0.914 - 0.0313 * b * b;
        place(
          j,
          original + x * u,
          0.155 * u + (row - 1) * f * 0.892 * u,
          (0.195 - 0.42 * x * x) * u,
          c * 1.49,
          Math.max(0.018, (0.82 - 0.032 * b * b) * u),
          c,
          0.041,
          0.475 * x,
          -0.04 * b,
        );
      } else if (phase === 4) {
        // Curved spans rise on the head first, then grow across the wall.
        const x = b * 0.237;
        if (n === 6 && row === 1)
          place(j, 0, 0.569 * u, 0, c * 1.29, 0.672 * u + 0.041, c * 1.24, 0, 0, 0);
        else
          place(
            j,
            x * u,
            0.263 * u + (0.87 - 0.433 * x * x) * u,
            (row - 1) * 0.295 * u,
            c * 1.23,
            c * 2.23,
            c * 1.09,
            0,
            j * 0.14,
            Math.atan(-x * 0.86) + Math.PI / 2,
          );
      } else if (phase === 5) {
        const theta = a + 0.327 * row + t * 0.551,
          k = 0.426 + 0.285 * row;
        place(
          j,
          k * u * Math.cos(theta),
          (0.415 * row - 0.027) * u,
          k * u * Math.sin(theta),
          c * 0.914,
          (0.58 + 0.26 * pulse) * u + 0.012,
          c * 0.907,
          0.427,
          theta - 0.38,
          -0.272,
        );
      } else {
        // The charged mallet regrows its fluting from the center out.
        const angle = a + t * 0.247;
        const radius = (0.615 + forge * 0.846) * u;
        const height = 0.546 + 0.188 * pulse;
        place(
          j,
          original + 1.62 * u * (row - 1),
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          c * 1.14,
          height * u + 0.01,
          c,
          angle,
          0,
          Math.PI * 0.5,
        );
      }
    }
    crystals.instanceMatrix.needsUpdate = true;
    crystals.instanceColor.needsUpdate = true;
  };
}
