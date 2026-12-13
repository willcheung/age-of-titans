import * as T from "three";
import { box, orb, batch, group, V } from "./world.js";

const tau = Math.PI * 2;
// Bulged oak staves with bevelled seams, pegged lids and dark iron hoops.
// Geometry is shared across all six casks. The axis is local +Z.
function cask() {
  const pts = [],
    colors = [],
    faces = [],
    n = 14,
    N = n * 5;
  const wood = [0x96552d, 0x824529, 0x955832, 0xb5703e, 0x7c4226, 0x8c5435, 0x9f6038].map(
    (c) => new T.Color(c),
  );
  const iron = new T.Color(0x454440),
    edge = new T.Color(0x836c4e);
  const planks = [0, 0.076, 0.477, 0.924, 0.999];
  const R = (z) => 0.456 - 0.063 * (z / 0.626) ** 2;
  const ring = (z, r, f, hoop, first) => {
    const base = pts.length / 3;
    for (let k = 0; k < N; k++) {
      const j = Math.floor(k / 5),
        l = k % 5;
      const a = (tau * (j + planks[l])) / n;
      const bevel = hoop ? 0 : l === 0 || l === 4 ? 0.014 : 0;
      const t = r - bevel;
      pts.push(t * Math.cos(a), t * Math.sin(a), z);
      const c = hoop === 1 ? iron : hoop === 2 ? edge : wood[(j * 13 + 2) % 7];
      const light = hoop ? f : f * (bevel ? 0.27 : 1 + 0.071 * Math.sin(2 * j + l * 1.84));
      colors.push(c.r * light, c.g * light, c.b * light);
      if (!first) {
        const u = base + k,
          v = base + ((k + 1) % N);
        faces.push(u - N, v - N, u, u, v - N, v);
      }
    }
  };
  for (let j = 0; j <= 10; j++) {
    const z = 0.0626 * (2 * j - 10);
    ring(z, R(z), 0.91 + 0.071 * Math.cos(z * 6), 0, j === 0);
  }
  for (const d of [-1, 1]) {
    for (const center of [0.278 * d, 0.552 * d]) {
      ring(center - 0.044, R(center - 0.044) - 0.002, 0.51, 1, true);
      ring(center - 0.041, R(center - 0.041) + 0.012, 0.911, 2);
      ring(center - 0.033, R(center - 0.033) + 0.019, 1.23, 1);
      ring(center + 0.033, R(center + 0.033) + 0.019, 0.96, 1);
      ring(center + 0.041, R(center + 0.041) + 0.012, 0.742, 2);
      ring(center + 0.044, R(center + 0.044) - 0.002, 0.561, 1);
    }
    // Two inset heads with a chamfered rim.
    const cap = [
      [0.002, 0.602, 0.602],
      [0.307, 0.602, 0.732],
      [0.338, 0.602, 0.406],
      [0.351, 0.605, 0.301],
      [0.357, 0.626, 0.587],
      [0.391, 0.628, 1],
      [0.395, 0.615, 0.866],
    ];
    if (d === 1) cap.reverse();
    for (let j = 0; j < cap.length; j++) {
      const [r, z, l] = cap[j];
      ring(z * d, r, l, 0, j === 0);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.703, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 oak;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n oak=position;");
    shader.fragmentShader =
      "varying vec3 oak;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
       #include <color_fragment>
       float lid=smoothstep(.596,.602,abs(oak.z))*(1.-smoothstep(.337,.376,length(oak.xy)));
       float radial=atan(oak.y,oak.x+.000001);
       float wood=mix(radial,oak.x*2.17,lid);
       float f=mix(oak.z,oak.y,lid);
       float cord=wood+.016*sin(27.*wood+4.*f)+.009*cos(53.*wood-8.*f);
       float grain=sin(cord*191.)+.6*cos(cord*471.-f*3.)+.537*cos(926.*wood);
       float seam=smoothstep(.43,.498,abs(fract((oak.x+.036)*7.)-.5));
       float filterGrain=1.-smoothstep(.003,.044,length(fwidth(oak)));
       float timber=smoothstep(.069,.111,diffuseColor.r-diffuseColor.b);
       diffuseColor.rgb*=1.+(.094*grain*filterGrain-.31*lid*seam)*timber;
       if(lid>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.271,.113,.051)*(.816+.17*grain*filterGrain-.481*seam),lid);
    `,
      );
  };
  mat.customProgramCacheKey = () => "oak-cask";
  return { geo, mat };
}
export function rack(body) {
  const base = group(body, 0, 1.998, -1.208);
  const strap = 0x292321,
    edge = 0x614534,
    iron = 0x3b3a36;
  for (let j = -4; j <= 4; j++) {
    box(base, j % 2 ? 0x815232 : 0x69452c, 0.33 * j, 0, 0.084, 0.323, 3.453, 0.313);
  }
  for (const d of [-1, 1]) {
    box(base, edge, 0, d * 1.624, 0.209, 3.091, 0.17, 0.27);
    box(base, iron, 0, d * 1.712, 0.079, 3.117, 0.097, 0.219);
    box(base, strap, 0, d * 1.693, -0.237, 3.061, 0.099, 0.397);
    for (let j = -4; j <= 4; j++) orb(base, 0x997554, 0.34 * j, d * 1.762, 0.047, 0.039, 0.034, 0.039);
    const panel = group(body);
    box(panel, 0x8a542e, d * 1.453, 0, -0.653, 0.128, 3.43, 1.233);
    for (const h of [0, -1.281]) box(panel, edge, d * 1.467, 0, h, 0.148, 3.505, 0.084);
    for (let j = 0; j < 4; j++) {
      const y = (j - 1.5) * 1.107;
      box(panel, iron, d * 1.536, y, -0.588, 0.087, 0.133, 1.553);
      for (let k = 0; k < 3; k++)
        orb(panel, 0x908576, d * 1.588, y, -1.212 + k * 0.596, 0.026, 0.038, 0.038);
      box(panel, strap, d * 1.511, y, -1.358, 0.156, 0.154, 0.061);
    }
    batch(panel);
    (base.userData.panels ??= []).push({ d, panel });
  }
  batch(base);
  for (const { d, panel } of base.userData.panels) {
    const pivot = group(base, d * 1.457, 0, 0.045);
    pivot.add(panel);
    panel.position.copy(pivot.position).negate();
    panel.userData.hinge = pivot;
  }
  return base;
}

export function delivery(base) {
  const data = cask(),
    items = [];
  for (const d of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const bag = group(base, d * 0.716, (j - 1) * 1.094, -0.985);
      bag.userData.barrel = true;
      const side = group(bag);
      for (const e of [-1, 1]) {
        orb(side, 0x4a3121, 0.177, 0.033, 0.606 * e, 0.071, 0.071, 0.021);
        orb(side, 0x926941, 0.177, 0.033, 0.617 * e, 0.052, 0.052, 0.017);
      }
      batch(side);
      const mesh = new T.Mesh(data.geo, data.mat);
      bag.add(mesh);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.unique = true;
      bag.scale.set(1 / 0.71, 1, 1 / 0.71);
      bag.rotation.z = j * 2.73 + d * 0.92;
      items.push({ bag, d, j, point: bag.position.clone(), start: new V(), at: null });
    }
  const local = new V(),
    turn = new T.Quaternion(),
    target = new T.Quaternion(),
    up = new V(0, 1, 0);
  const matrix = new T.Matrix4(),
    size = new V(),
    across = new V(),
    axis = new V();
  const spinAxis = new V(0, 0, 1);
  base.userData.action = (time, load, reload, stamp, pulse) => {
    const active = load >= 0 && reload > 0;
    base.position.z = -1.208 - 0.037 * pulse;
    base.rotation.y = 0.028 * pulse + (active ? 0.189 * Math.exp(-3 * load) * Math.sin(12 * load) : 0);
    base.rotation.x = 0.017 * Math.sin(time * 4.47) * Math.abs(pulse);
    const open = active
      ? T.MathUtils.smootherstep(load, 0, 0.189) *
        (1 - T.MathUtils.smootherstep(0.963 - reload, 0, 0.344))
      : 0;
    for (const { panel, d } of base.userData.panels)
      panel.userData.hinge.rotation.y = !active
        ? 0
        : -d * open * (1.981 + 0.127 * Math.cos(load * 13.241) * Math.exp(-load * 2));
    if (base.userData.lashings) base.userData.lashings.visible = !open || !Number.isFinite(load);
    base.updateWorldMatrix(true, false);
    for (const p of items) {
      const { bag, d, j, point, start } = p;
      const t = load - j * 0.041,
        resupply = T.MathUtils.smootherstep(0.933 - reload, j * 0.093, 0.719 + j * 0.092);
      const jump = active && t >= 0 && reload >= 0.933;
      const ratio = jump ? 1 - T.MathUtils.smoothstep(t, 1.744, 1.961) : active && t >= 0 ? resupply : 1;
      bag.visible = ratio > 0.004;
      if (!bag.visible) continue;
      if (!jump) {
        bag.matrixAutoUpdate = true;
        bag.position.copy(point);
        bag.position.z = -0.078 - 0.907 * ratio;
        bag.rotation.set(0, 0, j * 2.73 + d * 0.92 + 0.029 * pulse);
        bag.scale.set(ratio / 0.71, ratio, ratio / 0.71);
        continue;
      }
      if (p.at !== stamp) {
        start.copy(point).applyMatrix4(base.matrixWorld);
        p.scale = new V().setFromMatrixColumn(base.matrixWorld, 1).length();
        p.u = new V(1, 0, 0).transformDirection(base.matrixWorld);
        p.v = new V(0, 1, 0).transformDirection(base.matrixWorld);
        axis.crossVectors(p.u, p.v).normalize();
        p.init = new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(p.u, p.v, axis));
        p.v.y = 0;
        p.v.normalize();
        p.u.crossVectors(up, p.v).normalize();
        p.roll = new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(p.u, up, p.v));
        p.at = stamp;
      }
      // Pop clear of the side board, fall, then settle on the two hoops.
      // Continue in world space so the running carrier can't drag a cask.
      const radius = 0.466 * p.scale,
        h = start.y - radius;
      const speed = 2.261 + 0.135 * j,
        fall = (speed + Math.sqrt(speed * speed + 19.62 * Math.max(0.01, h))) / 9.81;
      const stop = Math.min(t, fall),
        b = Math.max(0, t - fall),
        roll = 0.274 * (1 - Math.exp(-6.2 * b));
      const forward = (2.055 + 0.184 * j) * stop + roll;
      local
        .copy(start)
        .addScaledVector(p.u, d * forward)
        .addScaledVector(p.v, (j - 1) * 0.881 * stop);
      local.y =
        radius * ratio +
        Math.max(0, h + speed * stop - 4.905 * stop * stop) +
        Math.max(0, b * (1.147 - 4.905 * b));
      turn.copy(p.init).slerp(p.roll, T.MathUtils.smootherstep(t, 0.275, fall - 0.049));
      turn.multiply(
        target.setFromAxisAngle(spinAxis, j * 2.73 + d * 0.92 - d * (stop * 4.194 + roll / radius)),
      );
      bag.matrixAutoUpdate = false;
      bag.matrix
        .copy(base.matrixWorld)
        .invert()
        .multiply(matrix.compose(local, turn, size.setScalar(ratio * p.scale)));
      bag.matrixWorldNeedsUpdate = true;
    }
  };
  return base;
}
