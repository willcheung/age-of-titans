import * as T from "three";
import { outer } from "./frontier.mjs";
import { curtainHeight } from "./rampart.mjs";

// Soft ground contact under moving actors, separate from the long sun shadows.
// The weight fades as a foot lifts. One call covers the town and all its actors.
export function contacts(scene) {
  const geo = new T.PlaneGeometry(2, 2).rotateX(-Math.PI * 0.5);
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 localUV;
    varying float shade;
    void main(){
      localUV=uv*2.-1.;
      shade=instanceMatrix[1][1];
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 localUV;
    varying float shade;
    void main(){
      float sq=dot(localUV,localUV);
      float falloff=pow(max(1.-sq,0.),2.49);
      gl_FragColor=vec4(.042,.031,.019,shade*falloff);
    }`,
  });
  const blob = new T.InstancedMesh(geo, shader, 672);
  blob.frustumCulled = false;
  blob.renderOrder = -2;
  blob.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const m = new T.Matrix4(),
    v = new T.Vector3();
  scene.add(blob);
  function oval(x, z, w, d, intensity, y = 0.113) {
    if (blob.count >= 672 || intensity < 0.014) return;
    m.makeScale(w, intensity, d);
    m.setPosition(x, y, z);
    blob.setMatrixAt(blob.count++, m);
  }
  return (s, plots, enemy, wave, scouts) => {
    blob.count = 0;
    for (const { g, t } of Object.values(plots)) {
      const p = g.position;
      const broad = t === "Outpost" || t === "Wall" || t === "Keep";
      oval(
        p.x,
        p.z,
        broad ? 5.89 : 4.43,
        broad ? 5.94 : 4.47,
        broad ? 0.64 : 0.478,
        outer(p) ? 0.056 : 0.098,
      );
    }
    for (const p of s.pures) {
      if (p.y > 1) continue;
      oval(p.x, p.z, p.h * 0.39, p.h * 0.31, 0.392);
      oval(p.x, p.z, p.h * 0.22, p.h * 0.178, 0.432);
    }
    for (const { g } of scouts)
      if (g.visible) {
        const { x, y, z } = g.position,
          strength = Math.max(0, 1 - y / 7);
        if (strength) oval(x, z, 0.637, 0.59, strength * 0.76, 0.151);
      }
    for (const w of s.people)
      if (w.state !== "build" || w.approach) oval(w.x, w.z, 0.633, 0.532, 0.522, 0.141);
    if (s.rider) oval(s.rider.x, s.rider.z, 1.447, 1.447, 0.527, 0.144);
    const root = enemy.root;
    if (root.visible) {
      const h = root.scale.y;
      const weight = Math.max(0, 1 - root.position.y / 5);
      oval(root.position.x, root.position.z, h * 4.1, h * 3.35, 0.266 * weight);
      const feet = wave === 4 || wave === 5 ? [...enemy.feet, ...enemy.hands] : enemy.feet;
      for (const foot of feet) {
        foot.getWorldPosition(v);
        const force = Math.min(1, Math.max(0, (1.97 - v.y / h) / 1.383));
        oval(v.x, v.z + 0.28 * h, h * 1.67, h * 1.86, 0.49 * force);
        oval(v.x, v.z + 0.37 * h, h * 0.883, h * 1.347, 0.63 * force);
      }
    }
    blob.instanceMatrix.needsUpdate = true;
  };
}

// Branching fissures on the interior and exterior stone work and on the two sliding gate panels.
export function damageMarks(wall, door) {
  const marks = [];
  const make = (index, part) => {
    const positions = [],
      colors = [];
    function strip(x, y, u, v, r) {
      const len = Math.hypot(u - x, v - y);
      const a = ((v - y) / len) * r,
        b = ((x - u) / len) * r;
      const p = [
        x + a,
        y + b,
        0,
        x - a,
        y - b,
        0,
        u - a * 0.61,
        v - b * 0.61,
        0,
        x + a,
        y + b,
        0,
        u - a * 0.61,
        v - b * 0.61,
        0,
        u + a * 0.61,
        v + b * 0.61,
        0,
      ];
      positions.push(...p);
      for (let j = 0; j < 6; j++) colors.push(0.021, 0.014, 0.009);
    }
    const count = part === 2 ? 5 : 7;
    for (let j = 0; j < count; j++) {
      const phase = (Math.PI * 2 * j) / count + index * 0.451;
      let x = 0,
        y = 0;
      for (let k = 0; k < 6; k++) {
        const angle = phase + 0.482 * Math.sin(194 * j + 111 * k + 83 * index);
        const len = 0.247 + 0.111 * Math.sin(k * 54 + 2 * j);
        const a = x + Math.cos(angle) * len,
          b = y + Math.sin(angle) * len;
        strip(x, y, a, b, 0.065 - 0.009 * k);
        if (k === 1 || k === 3)
          strip(a, b, a + Math.cos(angle + 1.3) * 0.37, b + Math.sin(angle + 1.3) * 0.37, 0.021);
        x = a;
        y = b;
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, depthWrite: false });
    const obj = new T.Mesh(geo, mat);
    (part === 2 ? door : wall).add(obj);
    obj.renderOrder = 1;
    return obj;
  };
  return (s) => {
    const scars = s.scars?.length
      ? s.scars
      : s.wall < 100
        ? [{ x: 7, y: 8.62, damage: 100 - s.wall }]
        : [];
    while (marks.length < scars.length) {
      const j = marks.length;
      marks.push([make(j, 0), make(j, 1), make(j, 2), make(j, 2)]);
    }
    marks.forEach((set, j) => {
      const spot = scars[j];
      for (let n = 0; n < set.length; n++) {
        const o = set[n];
        o.visible = !!spot && !!spot.gate === n >= 2;
        if (!o.visible) continue;
        const open = spot.gate ? door.userData.gap || 0 : 0;
        if (open >= 0.93) {
          o.visible = false;
          continue;
        }
        const size = Math.min(1.59, 0.522 + spot.damage * 0.048);
        const high = Math.abs(spot.x) < 4.5 ? 10 : curtainHeight(s, 0, Math.round(spot.x / 3) * 3);
        o.position.set(
          spot.x + Math.sign(spot.x) * open * 4.61,
          spot.gate ? spot.y : Math.min(high - 1.33, spot.y),
          [-25.729, -28.271, 0.317, -0.317][n],
        );
        o.scale.set(size, spot.gate ? Math.min(1.347, size * 1.57) : size, 1);
      }
    });
  };
}
