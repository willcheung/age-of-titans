import * as T from "three";

// A short ribbon of exhaust hanging in the air, with a second strip
// swept out by the working wrist. Keep actual world-space samples so
// traces left behind cannot rotate with a turning Titan.
const V = T.Vector3,
  M = T.MathUtils;
const stations = 18,
  edges = 4,
  rows = stations * edges;
const arc = 9;
const unitY = new V(0, 1, 0);

function ribbonData() {
  const faces = [];
  for (let j = 1; j < stations; j++)
    for (let k = 0; k < edges - 1; k++) {
      const p = j * edges + k;
      faces.push(p - edges, p, p + 1, p - edges, p + 1, p - edges + 1);
    }
  for (let j = 1; j < arc; j++) {
    const p = rows + j * 2;
    faces.push(p - 2, p, p + 1, p - 2, p + 1, p - 1);
  }
  return faces;
}
const faces = ribbonData();
export function wake() {
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(3 * (rows + 2 * arc)), 3);
  const col = new T.BufferAttribute(new Float32Array(4 * (rows + 2 * arc)), 4);
  pos.setUsage(T.DynamicDrawUsage);
  col.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setAttribute("color", col);
  geo.setIndex(faces);
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexColors: true,
  });
  mat.forceSinglePass = true;
  const m = new T.Mesh(geo, mat);
  m.frustumCulled = false;
  m.userData.unique = true;
  const A = new V(),
    B = new V(),
    cross = new V(),
    eye = new V(),
    along = new V(),
    correction = new V();
  const recent = Array.from({ length: 60 }, () => ({ p: new V(), root: new V(), tip: new V(), t: 0 }));
  let top = 0,
    kept = 0,
    last = -1,
    foe,
    owner;
  const past = (j) => recent[(top + recent.length - j) % recent.length];
  const tint = new T.Color();
  function point(n, p, alpha) {
    pos.setXYZ(n, p.x, p.y, p.z);
    col.setXYZW(n, tint.r, tint.g, tint.b, alpha);
  }
  m.userData.draw = (t, scout, camera, q, clock, path, wrist, action, secondary, boost, swinging) => {
    if (q !== owner || q.target !== foe || t < last || t - last > 0.143 || !m.visible) {
      kept = 0;
      owner = q;
      foe = q.target;
    }
    if (!m.visible) return;
    if (!kept || t - past(0).t > 0.004) {
      top = (top + 1) % recent.length;
      kept = Math.min(recent.length, kept + 1);
    }
    last = t;
    const h = past(0);
    h.t = t;
    scout.localToWorld(h.p.set(0, -0.112, -0.343));
    wrist.localToWorld(h.root.set(0, -0.183, 0.039));
    wrist.localToWorld(h.tip.set(0, -0.947, 0.087));
    const gold = action.perfect || boost;
    tint.set(gold ? 0xffcc65 : secondary ? 0xcbbcf4 : 0xc4eaff);
    const amount = boost ? 0.62 : q.evade ? 0.53 : 0.274;
    const span = boost ? 0.345 : q.evade ? 0.301 : 0.232;
    let k = 0;
    function sample(delta) {
      while (k + 1 < kept && past(k + 1).t > t - delta) k++;
      const b = past(k);
      const a = past(Math.min(kept - 1, k + 1));
      const f = M.clamp((t - delta - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
      return { a, b, f };
    }
    for (let j = 0; j < stations; j++) {
      const w = j / (stations - 1);
      const { a, b, f } = sample(w * span);
      const p = A.lerpVectors(a.p, b.p, f);
      let alpha = amount * (1 - w) ** 1.48;
      if (t - w * span < a.t - 1e-6) {
        if (!j || kept > 1) alpha = 0;
        else {
          // A freshly loaded save can begin halfway through a pass.
          p.copy(path(clock.phase - clock.w * w * span));
          alpha *= 0.55;
        }
      }
      if (j) along.subVectors(B, p).normalize();
      else along.copy(unitY).applyQuaternion(scout.quaternion);
      eye.subVectors(camera.position, p).normalize();
      cross.crossVectors(along, eye).normalize();
      const radius = 0.054 + 0.209 * w + 0.016 * Math.sin(w * 14.2 - 5.7 * t);
      p.y += 0.251 * w * w;
      B.copy(p);
      for (let n = 0; n < edges; n++) {
        const edge = [-1, -0.143, 0.143, 1][n];
        correction.copy(p).addScaledVector(cross, radius * edge);
        point(j * edges + n, correction, n === 1 || n === 2 ? alpha : 0);
      }
    }
    // The blade glints only through the short cutting arc. During recovery
    // the ribbon follows the actual edge, including on a perfect return.
    const active = swinging && Math.abs(action.offset - 0.014) < 0.172;
    geo.setDrawRange(0, active ? faces.length : (stations - 1) * (edges - 1) * 6);
    if (active) {
      tint.set(gold ? 0xffd466 : action.special ? 0x83eafa : 0xf4fbff);
      const power =
        (1 - M.smoothstep(Math.abs(action.offset - 0.014), 0.056, 0.172)) * (gold ? 0.91 : 0.648);
      k = 0;
      for (let j = 0; j < arc; j++) {
        const u = j / (arc - 1),
          { a, b, f } = sample(0.097 * u);
        const alpha = power * (1 - u) ** 1.37;
        point(rows + j * 2, A.lerpVectors(a.root, b.root, f), alpha * 0.061);
        point(rows + j * 2 + 1, B.lerpVectors(a.tip, b.tip, f), alpha);
      }
    }
    pos.needsUpdate = col.needsUpdate = true;
  };
  return m;
}

// Circular sections preserve a fine metallic highlight at close range.
// Divide each dynamic cable into eight spans with a tiny catenary sag.
export function lines() {
  const geo = new T.BufferGeometry(),
    ring = 5,
    n = 8;
  const pos = new T.BufferAttribute(new Float32Array(2 * (n + 1) * ring * 3), 3);
  const nor = new T.BufferAttribute(new Float32Array(pos.array.length), 3);
  pos.setUsage(T.DynamicDrawUsage);
  nor.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", nor);
  const faces = [];
  for (let j = 0; j < 2; j++)
    for (let k = 1; k <= n; k++)
      for (let i = 0; i < ring; i++) {
        const a = (k + j * (n + 1)) * ring,
          b = a + i,
          c = a + ((i + 1) % ring);
        faces.push(b - ring, c - ring, b, c - ring, c, b);
      }
  geo.setIndex(faces);
  const mat = new T.MeshStandardMaterial({
    color: 0x40454b,
    metalness: 0.548,
    roughness: 0.362,
    side: T.DoubleSide,
  });
  const line = new T.Mesh(geo, mat);
  line.frustumCulled = false;
  line.userData.unique = true;
  const dir = new V(),
    x = new V(),
    y = new V(),
    p = new V(),
    normal = new V();
  line.userData.update = (g, actor, boost, evade, range) => {
    const radius = M.clamp(range * 0.00049, 0.011, 0.031);
    mat.color.set(boost ? 0xeab965 : 0x43484f);
    mat.emissive.set(boost ? 0x724920 : 0x020406);
    for (let j = 0; j < 2; j++) {
      const d = j ? 1 : -1;
      const start = g.localToWorld(new V(d * 0.33, -0.187, 0.369));
      const end = actor.nape(d * 0.401);
      dir.subVectors(end, start);
      const slack = Math.min(0.193, dir.length() * 0.027) * (evade ? 1.493 : 1);
      dir.normalize();
      x.crossVectors(unitY, dir).normalize();
      if (x.lengthSq() < 0.1) x.set(0, 0, 1);
      y.crossVectors(dir, x).normalize();
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        p.lerpVectors(start, end, u);
        p.y -= 4 * slack * u * (1 - u);
        for (let l = 0; l < ring; l++) {
          const a = (l * 2 * Math.PI) / ring;
          normal.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
          const i = ((n + 1) * j + k) * ring + l;
          nor.setXYZ(i, normal.x, normal.y, normal.z);
          pos.setXYZ(i, p.x + radius * normal.x, p.y + radius * normal.y, p.z + radius * normal.z);
        }
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  };
  return line;
}
