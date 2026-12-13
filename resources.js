import * as T from "three";
import { weatherTime } from "./weather.js";

// A single crown holds all the folded leaves of a bush. Vary the phase and
// size of each instance so the edges interlock in an irregular hedgerow.
function berryCrown() {
  const geo = new T.BufferGeometry(),
    pts = [],
    colors = [];
  const out = (point, ink, amount) => {
    pts.push(point.x, point.y, point.z);
    colors.push(ink.r * amount, ink.g * amount, ink.b * amount);
  };
  const { sin, cos, sqrt } = Math;
  for (let i = 0; i < 265; i++) {
    const a = i * 2.39996,
      q = ((i + 0.5) / 265) * 1.33 - 0.33,
      r = 0.836 * sqrt(1 - q * q),
      size = 0.97 + 0.105 * sin(81 * i) + 0.079 * cos(5 * a + q);
    const v = new T.Vector3(r * cos(a), q * 0.814, r * sin(a)).multiplyScalar(size);
    const left = new T.Vector3(-sin(a), 0.21 * cos(i * 9), cos(a));
    const d = new T.Vector3(0.179 * cos(a), 0.119 + 0.103 * cos(i * 9), 0.179 * sin(a));
    const root = v.clone().multiplyScalar(0.715);
    const tip = v.clone().add(d);
    const mid = v.clone().lerp(tip, 0.16);
    mid.y += 0.039;
    const c = new T.Color([0x72843a, 0x45592a, 0x858d29, 0x465f29, 0x96a13c, 0x3f5620][i % 6]);
    const k = 0.485 + 0.41 * (q + 0.18) + 0.145 * cos(i * 31);
    for (const sign of [-1, 1]) {
      const p = v.clone().addScaledVector(left, 0.106 * sign);
      out(root, c, 0.37 * k);
      out(mid, c, k);
      out(p, c, k * 0.811);
      out(p, c, k * 0.683);
      out(mid, c, 1.116 * k);
      out(tip, c, 1.193 * k);
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.userData.surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  return geo;
}

function brokenStone(veins = false) {
  const geo = new T.IcosahedronGeometry(1, veins ? 2 : 0),
    p = geo.attributes.position;
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j);
    const s =
      1 + 0.093 * Math.sin(11 * x + 3 * y) * Math.cos(19 * z - y) + 0.065 * Math.cos(7 * y - 3 * z);
    p.setXYZ(j, (x - 0.17 * y) * s, Math.min(0.884, y + 0.052 * x) * s, (z + 0.184 * y) * s);
  }
  geo.computeVertexNormals();
  const mat = (geo.userData.surface = new T.MeshStandardMaterial({
    flatShading: true,
    roughness: 0.921,
  }));
  if (veins)
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 strata;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nstrata=(instanceMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader =
        "varying vec3 strata;\n" +
        shader.fragmentShader.replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
       vec3 v=strata;
       float ripple=sin(4.22*v.x+cos(6.67*v.y))+.53*cos(8.96*v.z-2.*v.x);
       float grain=sin(dot(v,vec3(-69.,12.,84.)))*cos(dot(v,vec3(37.,52.,-41.)));
       float vein=sin(dot(v,vec3(2.242,4.69,1.57))+.68*ripple+.16*grain);
       float fleck=cos(dot(v,vec3(-4.06,2.13,4.17))+.4*sin(13.*v.z));
       float seam=1.-smoothstep(.16,.34,abs(vein+.145*fleck));
       float glint=seam*smoothstep(.26,.99,v.y)+
         .92*smoothstep(.841,.997,fleck)*smoothstep(.31,.817,vein);
       glint=clamp(glint,0.,1.);
       diffuseColor.rgb*=.742+.131*ripple+.181*grain;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.57,.069)*(.84+.23*grain+.293*fleck),glint);
       roughnessFactor=mix(roughnessFactor,.286,glint);
       totalEmissiveRadiance+=vec3(.251,.109,.023)*glint;
       `,
        );
    };
  return geo;
}

export function resourceKit({ shape, box, post, rand }) {
  const ore = brokenStone(true),
    grit = brokenStone(),
    leaves = berryCrown();
  const fruit = new T.IcosahedronGeometry(1, 0);
  fruit.userData.surface = new T.MeshStandardMaterial({ roughness: 0.51 });
  const underlay = new T.CylinderGeometry(0.92, 1, 1, 18);
  const wood = 0x89613d;
  const stick = (g, a, b, w, c = wood) => {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      axis = q.clone().sub(p);
    const center = p.lerp(q, 0.5);
    const m = box(g, c, center.x, center.y, center.z, w, axis.length(), w);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  };
  function berries(g) {
    for (let j = 0; j < 9; j++) {
      const angle = j * 2.39996 + rand() * 0.24,
        d = j === 0 ? 0 : 1.39 + rand() * 0.282;
      const x = Math.cos(angle) * d,
        z = Math.sin(angle) * d;
      const s = 0.8 + rand() * 0.51,
        h = 0.31 + 0.38 * s;
      shape(g, underlay, 0x5d502d, x, 0.021, z, s * 0.82, 0.124, s * 0.86);
      shape(g, grit, 0x32411b, x, h - 0.099, z, 0.828 * s, 0.701 * s, 0.768 * s);
      shape(g, leaves, 0xffffff, x, h, z, s, s, s).rotation.y = angle;
      for (let k = 0; k < 14; k++) {
        const a = k * 2.4 + angle,
          q = 0.218 + rand() * 0.785;
        const r = Math.sqrt(1 - q * q) * s * 0.966,
          cx = x + r * Math.cos(a),
          cy = h + 0.907 * s * q,
          cz = z + r * Math.sin(a);
        for (let n = 0; n < 3; n++) {
          const radius = (0.066 + 0.038 * rand()) * (n === 0 ? 1.11 : 0.84);
          shape(
            g,
            fruit,
            [0xc72219, 0xf34a2f, 0x9a1518][(n + k) % 3],
            cx + 0.135 * Math.sin(n * 2.094),
            cy + 0.061 * Math.cos(n * 2.094),
            cz + 0.102 * Math.cos(n * 2.094),
            radius,
            radius * 1.056,
            radius,
          );
        }
      }
    }
    // Poles, a harvesting basket and a small pile of fruit at the footpath.
    for (const x of [-2.15, 2.15]) stick(g, [x, 0.062, -2.305], [x, 0.996, -2.305], 0.083);
    for (const y of [0.415, 0.794]) box(g, wood, 0, y, -2.305, 4.52, 0.058, 0.075);
    shape(g, post, 0xba8148, -1.822, 0.246, 2.002, 0.363, 0.472, 0.369);
    for (const h of [0.12, 0.376]) shape(g, post, 0x68462d, -1.822, h, 2.002, 0.374, 0.044, 0.38);
    for (let j = 0; j < 23; j++)
      shape(
        g,
        fruit,
        j % 2 ? 0xcc301b : 0x9c1010,
        -1.822 + 0.27 * Math.cos(2.3 * j),
        0.453 + rand() * 0.134,
        2.002 + 0.251 * Math.sin(2.3 * j),
        0.098,
        0.097,
        0.107,
      );
  }
  function mine(g, richness) {
    const fraction = 0.334 + 0.666 * richness;
    const dark = 0x483122;
    // The vertical cut retreats into the hillside as loads leave the plot.
    for (let j = 0; j < 28; j++) {
      const angle = j * 2.39996,
        d = 0.25 + Math.sqrt(j / 28) * 1.882;
      const x = Math.cos(angle) * d,
        z = Math.sin(angle) * d * 0.811 - 0.44;
      const h = Math.max(0.249, (3.17 - 1.08 * d - 0.316 * z) * (0.773 + rand() * 0.535) * fraction);
      const w = 0.504 + rand() * 0.341;
      const m = shape(
        g,
        ore,
        [0x716759, 0x857969, 0x675e56, 0x61544e][j % 4],
        x,
        h * 0.312,
        z,
        w,
        0.742 * h,
        w * 0.832,
      );
      m.rotation.set(0.122 - 0.252 * rand(), angle, 0.319 * (rand() - 0.5));
    }
    for (let j = 0; j < 88; j++) {
      const a = 2.39996 * j,
        r = 1.424 + rand() * 0.914,
        s = 0.039 + rand() * 0.18;
      const x = r * Math.sin(a),
        z = r * Math.cos(a) * 0.94 - 0.218;
      shape(g, grit, j % 3 ? 0x8e8072 : 0x5e594e, x, s * 0.317, z, s, 0.567 * s, s * 0.752).rotation.y =
        a;
    }
    // Recessed timber surround on the southern face, with two rails.
    box(g, 0x261e19, 0, 0.822, 1.226, 1.917, 1.379, 0.244);
    for (let j = 0; j < 6; j++)
      box(g, j % 2 ? 0x32251e : 0x261b13, (j - 2.5) * 0.264, 0.754, 1.422, 0.239, 1.386, 0.124);
    for (const d of [-1, 1]) {
      box(g, wood, d * 0.914, 0.852, 1.515, 0.202, 1.688, 0.241, -d * 0.038);
      for (const y of [0.176, 1.439]) box(g, 0x383333, d * 0.914, y, 1.515, 0.225, 0.132, 0.256);
      stick(g, [d * 0.421, 1.511, 1.582], [d * 0.919, 0.933, 1.592], 0.135, 0x956640);
      box(g, dark, d * 0.452, 0.165, 1.941, 0.086, 0.081, 1.294);
    }
    box(g, dark, 0, 1.679, 1.527, 2.529, 0.232, 0.312);
    for (let j = 0; j < 5; j++) box(g, wood, 0, 0.106, 1.518 + j * 0.225, 1.382, 0.082, 0.095);
    for (const dx of [-1.584, 1.592]) {
      for (let j = 0; j < 3; j++) box(g, wood, dx, 0.147 + j * 0.123, 1.74, 0.75, 0.114, 0.664);
      for (let j = 0; j < 13; j++)
        shape(
          g,
          grit,
          j % 4 ? 0xdf9c32 : 0xfbd874,
          dx + 0.241 * Math.sin(j * 2.39),
          0.435 + rand() * 0.171,
          1.74 + 0.215 * Math.cos(j * 2.39),
          0.13,
          0.128,
          0.145,
        );
    }
  }
  const wheat = wheatTuft();
  const water = new T.BoxGeometry();
  water.userData.surface = new T.MeshStandardMaterial({
    color: 0x548e9b,
    roughness: 0.19,
    emissive: 0x0d2938,
  });
  function rows(g, irrigated) {
    const channel = (x, z, w, d) => {
      box(g, 0x685944, x, 0.11, z, w, 0.138, d);
      shape(g, water, 0xc9e6e9, x, 0.187, z, w - 0.085, 0.029, d - 0.072);
      const vertical = d > w;
      for (const side of [-1, 1])
        box(
          g,
          0xada07c,
          x + (vertical ? side * w * 0.5 : 0),
          0.188,
          z + (vertical ? 0 : side * d * 0.5),
          vertical ? 0.054 : w,
          0.096,
          vertical ? d : 0.059,
        );
    };
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.36;
      if (irrigated && (i === 1 || i === 5)) {
        channel(x, -0.093, 0.31, 4.06);
        continue;
      }
      box(g, i % 2 ? 0x735132 : 0x875a32, x, 0.083, 0, 0.322, 0.109, 4.43);
      for (let j = -10; j <= (irrigated ? 8 : 10); j++) {
        if (i <= 0 && j < 2) continue;
        if ((i === -3 || i === -4) && j < 8) continue;
        const z = j * 0.206;
        const h = (0.874 + rand() * 0.309) * (irrigated ? 1.193 : 1);
        const c = [0xeeb85b, 0xfcca77, 0xf6d483, 0xfac565, 0xf3ba67][Math.floor(rand() * 5)];
        shape(g, wheat, c, x + rand() * 0.131 - 0.066, 0.118, z + rand() * 0.064, h, h, h).rotation.y =
          rand() * 6.28;
      }
    }
    if (irrigated) channel(0, 2.032, 4.67, 0.278);
    for (const side of [-1, 1])
      for (let k = 0; k < 3; k++)
        box(
          g,
          k === 0 ? 0x895633 : 0x795337,
          -1.24 + side * 0.18,
          0.129,
          k * 0.448 + 0.449,
          0.342,
          0.128,
          0.391,
        );
  }
  return { berries, mine, rows };
}

// The ear and each blade share an anchor. Direction varies between adjacent
// groups, while wind phase is continuous in the field's coordinate space.
function wheatTuft() {
  const pts = [],
    colors = [];
  const dot = (x, y, z, k) => {
    pts.push(x, y, z);
    colors.push(k, k * 0.71, k * 0.289);
  };
  for (let j = 0; j < 4; j++) {
    const a = j * 2.39996,
      x = Math.cos(a) * 0.066,
      z = Math.sin(a) * 0.085;
    const h = 0.704 + Math.cos(j * 17) * 0.105;
    const bend = Math.sin(a + 2) * 0.065;
    const ribbon = (lo, hi, base, tip, w, w2, c, c2, theta) => {
      const r = Math.sin(theta),
        v = Math.cos(theta);
      const low = (d) => dot(x + base + d * r * w, lo, z + d * v * w, c);
      const top = (d) => dot(x + tip + d * r * w2, hi, z + d * v * w2, c2);
      low(1);
      low(-1);
      top(1);
      if (w2) {
        low(-1);
        top(-1);
        top(1);
      }
    };
    ribbon(0, h, 0, bend, 0.016, 0.011, 0.163, 0.851, a);
    ribbon(0.18, h * 0.869, 0.006, bend - 0.15, 0.058, 0, 0.419, 0.793, a + 0.747);
    ribbon(0.29, h * 0.967, 0.017, bend + 0.128, 0.039, 0, 0.484, 1.015, a - 1.226);
    for (const angle of [a, a + 1.571]) {
      ribbon(h - 0.11, h + 0.028, bend, bend + 0.021, 0.019, 0.036, 0.714, 1.128, angle);
      ribbon(h + 0.028, h + 0.143, bend + 0.021, bend + 0.052, 0.036, 0, 1.095, 1.388, angle);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = (geo.userData.surface = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  }));
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = weatherTime;
    shader.vertexShader =
      "uniform float breeze;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec2 row=instanceMatrix[3].xz+modelMatrix[3].xz;
        float t=dot(row,vec2(.56,1.98))+breeze*2.;
        vec2 wave=vec2(.081+.112*sin(t)+.027*cos(t*3.2),.054*cos(t*.748));
        transformed.xz+=vec2(dot(instanceMatrix[0].xz,wave),dot(instanceMatrix[2].xz,wave))*position.y*position.y;
      `,
      );
  };
  return geo;
}
