import * as T from "three";
import { contact, looseStones } from "./rampart.mjs";
import { position } from "./frontier.mjs";
const V = T.Vector3,
  M = T.MathUtils;

// Wisps face the lens but their centres live on the terrain or in the
// wake of a body. Offset and advect the noise separately from the volume.
function clouds(scene) {
  const geometry = new T.PlaneGeometry(2, 2);
  const fog = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 rgb;varying vec3 field;varying float opacity;
 void main(){
    vec4 center= modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    rgb=instanceColor;
    field=vec3(position.xy,instanceMatrix[0].y);
    opacity=instanceMatrix[2].z*smoothstep(.05,1.1,-center.z/max(.16,instanceMatrix[0].x));
    center.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
    gl_Position=projectionMatrix*center;
 }`,
    fragmentShader: `
 varying vec3 rgb;varying vec3 field;varying float opacity;
 float hash(vec2 p){vec3 k=fract(p.xyx*vec3(.1415,.1577,.148));
 k+=dot(k,k.zyx+32.311);return fract((k.x+k.z)*k.y);}
 float noise(vec2 p){
   vec2 q=floor(p),u=fract(p);
   u=u*u*(3.-2.*u);
   return mix(mix(hash(q),hash(q+vec2(1,0)),u.x),mix(hash(q+vec2(0,1)),hash(q+vec2(1,1)),u.x),u.y);
 }
 void main(){
    float r=dot(field.xy,field.xy);
    if (r>=1.)discard;
    vec2 p=field.xy*2.98+vec2(field.z*.447,-field.z);
    float vapor=noise(p)*.52+noise(p*2.23+vec2(1.6,field.z*.26))*.32+noise(p*4.67)*.16;
    float w=max(0.,1.-r);
    gl_FragColor=vec4(rgb*(.724+.492*vapor+.089*field.y),opacity*w*w*(.164+1.35*vapor));
    #include <colorspace_fragment>
 }`,
  });
  const cloud = new T.InstancedMesh(geometry, fog, 198),
    matrix = new T.Matrix4(),
    tint = new T.Color();
  cloud.count = 0;
  cloud.frustumCulled = false;
  cloud.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(cloud);
  function add(x, y, z, w, h, color, opacity, seed) {
    if (opacity < 0.003 || cloud.count >= 198) return;
    matrix.makeScale(w, h, opacity);
    matrix.elements[1] = seed;
    matrix.setPosition(x, y, z);
    cloud.setMatrixAt(cloud.count, matrix);
    cloud.setColorAt(cloud.count++, tint.set(color));
  }
  return {
    add,
    begin() {
      cloud.count = 0;
    },
    end() {
      cloud.visible = cloud.count > 0;
      if (!cloud.visible) return;
      cloud.instanceColor.needsUpdate = cloud.instanceMatrix.needsUpdate = true;
    },
  };
}

export function atmosphere(scene) {
  const cloud = clouds(scene);
  const marks = [],
    p = new V(),
    q = new V();
  let previous,
    clock,
    grounded = false,
    owner = null;
  const print = (foot, t, r, force) => {
    foot.getWorldPosition(p);
    marks.push({ x: p.x, z: p.z, t, r, force, seed: t * 57.86 + p.x * 47.68 });
    if (marks.length > 14) marks.shift();
  };
  function dust(s, t) {
    const snow = s.map === 1;
    for (let j = marks.length - 1; j >= 0; j--) {
      const m = marks[j],
        life = 0.617 + 0.215 * m.r;
      const f = (t - m.t) / life;
      if (f >= 1) {
        marks.splice(j, 1);
        continue;
      }
      const alpha = m.force * (1 - M.smoothstep(f, 0.075, 1));
      const spread = m.r * (0.192 + 1.348 * (1 - (1 - f) ** 3));
      for (let k = 0; k < 7; k++) {
        const a = k * 2.412 + m.seed,
          r = spread * (0.691 + 0.19 * Math.sin(21.63 * k));
        const radius = m.r * (0.154 + 0.49 * Math.sin(Math.PI * 0.8 * f) + 0.342 * f);
        cloud.add(
          m.x + Math.sin(a) * r + 0.376 * f,
          0.124 + radius * (0.41 + 0.117 * Math.sin(k * 9.1)) + f * 0.222,
          m.z + Math.cos(a) * r,
          radius,
          radius * 0.724,
          snow ? 0xdbedf2 : s.map === 2 ? 0xd7a776 : 0xb59c75,
          alpha * (snow ? 0.485 : 0.318),
          k + 0.31 * m.seed + f * 0.886,
        );
      }
    }
  }
  function steam(actor, t, force) {
    // Steam escapes from the spine, two shoulders and, briefly, the open jaw.
    for (let k = 0; k < 46; k++) {
      const d = k % 2 ? 1 : -1;
      const f = (t * 0.558 + k * 0.61803398875) % 1;
      const side = 0.991 + 0.539 * Math.cos(k * 19.268);
      actor.body.localToWorld(p.set(d * side, 3.446 + 0.423 * Math.sin(k * 2.35), -0.618));
      let r = 2.323 + f * 5.934 + force * 2.64;
      cloud.add(
        p.x + d * f * (3.784 + force * 6) + f * 1.58,
        p.y + f * (11 + force * 6.778),
        p.z - f * (3 + force * 10) + 1.97 * Math.sin(k * 3.41),
        r,
        r * 1.166,
        k % 2 ? 0xffefd5 : 0xe3e8e6,
        (0.271 + force * 0.193) * Math.sin(Math.PI * f) ** 0.73,
        k * 9.155 + f * 2.644,
      );
    }
    if (force > 0.031)
      for (const d of [-1, 1]) {
        actor.head.localToWorld(q.set(0.161 * d, -0.231, 0.679));
        for (let k = 0; k < 7; k++) {
          const f = (t * 1.14 + k * 0.168) % 1;
          const r = 0.793 + 2.512 * f;
          cloud.add(
            q.x + f * (d * 1.53 + 1.22),
            q.y - 1.572 * f + 2.31 * f * f,
            q.z + 1.62 + 6.817 * f,
            r,
            1.15 * r,
            0xfff4e6,
            0.365 * force * (1 - f),
            f * 2 + k * 5.82,
          );
        }
      }
  }
  function breakage(s, wave, t, elapsed) {
    const ruin = s.lastWreck ? t - s.lastWreck.at : 999;
    const tower = ruin < 2.033;
    const age = tower ? ruin : elapsed;
    if (age < 0 || age > 2.04 || (!tower && (!s.lastHit || s.prevented === s.strikes || !s.strikes)))
      return;
    const at = tower ? position(s.lastWreck.key) : contact(s);
    const base = tower ? 1.423 : at.y;
    const size = tower ? 1.573 : wave === 0 ? 1.752 : 1.134;
    const fade = 1 - M.smoothstep(age, 0.161, 2.013);
    for (let k = 0; k < 31; k++) {
      const a = k * 2.39963 + at.x * 0.744;
      const f = Math.min(1, age / 1.783);
      const ease = 1 - (1 - f) ** 4;
      const radial = size * (0.246 + ease * (1.753 + 1.579 * Math.sin(5.134 * k)));
      const dx = Math.cos(a) * radial;
      const z1 = Math.sin(a) * radial;
      const r = size * (0.211 + 1.477 * ease + 0.438 * f) * (0.945 + 0.439 * Math.cos(k * 17.28));
      cloud.add(
        at.x + dx + f * 1.552,
        Math.max(0.243, base + (tower ? 4 * f : z1 + f * (k % 3 ? 1 : -6))),
        tower ? at.z + z1 : -28.36 - ease * (1.777 + 1.672 * Math.sin(8 * k)),
        r,
        r * 1.115,
        wave === 7 ? 0xc6d9d8 : at.gate ? 0xc4a07b : 0xc7b49c,
        fade * 0.324,
        k + age * 1.171,
      );
    }
  }
  return function draw(s, actor, wave, elapsed, score, camera) {
    const root = actor.root,
      t = s.time,
      step = actor.landing;
    const floor = root.position.y < 0.154;
    if (actor !== owner || !root.visible || t < clock || t - clock > 0.258) {
      marks.length = 0;
      previous = step.step;
      grounded = floor;
      owner = actor;
    }
    if (root.visible && t !== clock && floor) {
      const land = !grounded && (wave === 2 || wave === 4);
      const stamp = step.step > previous && step.weight > 0.157;
      if (stamp || land) {
        const weight = land ? 1.35 : wave === 3 ? 1.13 : 1;
        const n = step.step % 2;
        const r = root.scale.y;
        if (land)
          for (const foot of step.low ? actor.hands : actor.feet) print(foot, t, r * 1.998, weight);
        else {
          print(actor.feet[n], t, r * (step.low ? 0.671 : 1.067), weight);
          if (step.low) print(actor.hands[1 - n], t, r * 0.773, weight * 0.717);
        }
        score.footfall(wave, root.position.distanceTo(camera.position), n, weight);
      }
    }
    grounded = floor;
    clock = t;
    previous = step.step;
    cloud.begin();
    if (root.visible) {
      dust(s, t);
      if (wave === 0) steam(actor, t, M.smoothstep(s.steam, 0, 2.41));
      breakage(s, wave, t, elapsed);
    }
    if (s.wall <= 25)
      looseStones(s, (x, top, age, duration) => {
        const f = (age - duration) / 2.45;
        if (f <= 0) return;
        for (let i = 0; i < 9; i++) {
          const a = 2.4 * i;
          const r = (0.52 + 1.68 * Math.sqrt(f)) * (1 + 0.31 * Math.cos(i * 3.1));
          cloud.add(
            x + r * Math.sin(a) * 0.73 + 0.9 * f,
            0.27 + 1.51 * f,
            -24.32 + r * 0.39 * Math.cos(a),
            r, r * 0.85, 0xd1b898,
            0.335 * M.smoothstep(f, 0, 0.11) * (1 - M.smoothstep(f, 0.14, 1)),
            i + age * 0.88,
          );
        }
      });
    cloud.end();
  };
}
