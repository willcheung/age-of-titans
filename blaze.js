import * as T from "three";
import { incident, response } from "./hazards.mjs";

// Quads span different depths on the roof. Each instance is camera facing
// and samples a separate part of the same rising turbulence field.
const fragment = `
uniform float seconds;
uniform float heat;
varying vec2 st;
varying vec3 style;
float hash(vec2 p) {
 vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3 += dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
 vec2 f = fract(p), k = floor(p);
 f = f*f*(3.-2.*f);
 return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
            mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
}
float turbulence(vec2 uv) {
 return noise(uv)*.55+noise(uv*2.3)*.29+noise(uv*5.2)*.13+noise(uv*10.3)*.03;
}
void main(){
  float t=seconds + style.x*7.631;
  vec2 p=st*2.-1.;
  if (style.z>.5) {
    vec2 off=vec2(1.2*style.x+t*.12,-.18*t);
    float density=turbulence(3.*p+off);
    float shape=1.-smoothstep(.22,1.,dot(p,p)+.86*(.52-density));
    vec3 rgb=mix(vec3(.425,.396,.346),vec3(.076,.052,.044),density*.8+heat*.36);
    rgb=mix(vec3(.907,.92,.965),rgb,smoothstep(.15,.65,heat));
    gl_FragColor=vec4(rgb,shape*(.32+density*.64)*style.y);
  } else {
    float y=st.y;
    vec2 rise=vec2(p.x*2.3+t*.16,y*2.614-t*2.74);
    p.x+=.42*(turbulence(rise)-.51)+y*.16*sin(t*4.31+y*9.)-.23*y;
    float f=turbulence(rise*vec2(1.43,.94)+2.4);
    float edge=1.-smoothstep(.67,.997,abs(p.x));
    float tongue=1.1-y-abs(p.x)*.95+(f-.6)*.991;
    float alpha=smoothstep(.012,.214,tongue)*edge*smoothstep(0.,.18,y)*(1.-smoothstep(.66,1.,y));
    vec3 rgb=mix(vec3(1.72,.071,.005),vec3(2.87,.674,.028),smoothstep(.16,.47,tongue));
    rgb=mix(rgb,vec3(3.2,2.55,.81),smoothstep(.36,.8,tongue));
    gl_FragColor=vec4(rgb,alpha*style.y);
  }
  #include <colorspace_fragment>
}`;
const vertex = `
 varying vec2 st;
 varying vec3 style;
 void main() {
   st=uv;
   style=instanceColor;
   vec4 pos=modelViewMatrix*instanceMatrix[3];
   pos.xy+=vec2(instanceMatrix[0][0],instanceMatrix[1][1])*position.xy;
   gl_Position=projectionMatrix*pos;
 }`;
const noise = (i, n) => Math.sin(i * 45.918 + n * 88.3) * 0.5 + 0.5;
function bolt() {
  const group = new T.Group(),
    materials = [];
  // Recursive displacement gives the main fork and the side branches
  // both a broad direction and a jagged edge at close range.
  function branch(start, end, depth, r, seed) {
    const points = [start];
    function add(a, b, d) {
      if (!d) {
        points.push(b);
        return;
      }
      const offset = a.distanceTo(b) * 0.218;
      const mid = a.clone().lerp(b, 0.5);
      mid.x += offset * Math.sin(17.113 * ++seed);
      mid.z += offset * Math.cos(25.811 * seed);
      mid.y += offset * 0.244 * Math.cos(14.847 * seed);
      add(a, mid, d - 1);
      add(mid, b, d - 1);
    }
    add(start, end, depth);
    const curve = new T.CatmullRomCurve3(points, false, "catmullrom", 0.16);
    for (const [width, alpha, color] of [
      [1, 0.983, 0xf8faff],
      [2.57, 0.29, 0x88aeff],
      [6, 0.108, 0x668fff],
    ]) {
      const mat = new T.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      materials.push([mat, alpha]);
      group.add(new T.Mesh(new T.TubeGeometry(curve, points.length * 2, r * width, 5, false), mat));
    }
    return points;
  }
  const channel = branch(new T.Vector3(), new T.Vector3(3.9, 33.4, -4.5), 7, 0.034, 2);
  for (let i = 0; i < 7; i++) {
    const start = channel[13 + i * 15],
      side = i % 2 ? 1 : -1;
    const fork = branch(
      start,
      start.clone().add(new T.Vector3(side * (1.52 + i * 0.89), -1.92 - 0.983 * i, 0.94 * Math.sin(i))),
      5,
      0.016,
      11 + i,
    );
    branch(
      fork[14],
      fork[14].clone().add(new T.Vector3(-side * 0.956, -Math.min(3, 1 + i * 0.46), 0.846)),
      4,
      0.011,
      23 + i,
    );
  }
  return {
    group,
    fade(t) {
      for (const [mat, alpha] of materials)
        mat.opacity = alpha * (1 - T.MathUtils.smoothstep(t, 0.066, 0.422));
    },
  };
}
export function blaze(scene, vapor) {
  const root = new T.Group();
  scene.add(root);
  root.visible = false;
  const uniforms = { seconds: { value: 0 }, heat: { value: 1 } };
  const flames = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
    }),
    26,
  );
  flames.frustumCulled = false;
  flames.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(flames);
  let flash;
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: vapor,
      color: 0xff8f24,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  );
  root.add(halo);
  const sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xffcc65 }),
    42,
  );
  sparks.frustumCulled = false;
  root.add(sparks);
  const m = new T.Matrix4(),
    v = new T.Color(),
    box = new T.Box3();
  const lift = (x, y, z, w, h, i, alpha, smoke) => {
    m.makeScale(w, h, 1).setPosition(x, y, z);
    flames.setMatrixAt(i, m);
    flames.setColorAt(i, v.setRGB((i + 1) * 0.051, alpha, smoke));
  };
  let last,
    roof = 3;
  return (s, plots) => {
    const a = incident(s);
    const g = a && plots[a.key]?.g;
    root.visible = !!g;
    if (!g) return;
    if (last !== g) {
      root.position.copy(g.position);
      box.setFromObject(g);
      roof = Math.max(0.74, box.max.y * 0.77);
      last = g;
    }
    const t = s.time - a.start;
    const job = response(s);
    const heat =
      (0.426 + 0.282 * T.MathUtils.smoothstep(t, 0, 1.2) + 0.292 * T.MathUtils.smoothstep(t, 1.2, 10)) *
      (job ? Math.sqrt(Math.max(0, job.left / job.total)) : 1);
    uniforms.seconds.value = t;
    uniforms.heat.value = heat;
    if (a.storm && !flash) {
      flash = bolt();
      root.add(flash.group);
    }
    if (flash) {
      flash.group.visible = a.storm && t < 0.422;
      flash.group.position.y = roof;
      if (flash.group.visible) flash.fade(t);
    }
    halo.position.set(-0.55, roof + 0.3, -0.33);
    halo.scale.setScalar(8.1 * heat + 3.5);
    halo.material.opacity = heat * (0.811 + 0.096 * Math.sin(t * 13));
    // Paint the smoke behind the fire, in age order. Ash cools as it rises.
    for (let i = 0; i < 16; i++) {
      const p = (i / 16 + t * 0.213) % 1,
        width = 1.86 + p * 4.59;
      lift(
        -0.725 + 0.537 * Math.sin(3 * i + t) + 3.07 * p * p,
        roof + 8.1 * p,
        -0.295 + Math.cos(i + t) * 0.687,
        width,
        width * 1.135,
        i,
        (1 - p) * 0.843 * T.MathUtils.smoothstep(t, 2.5 * p, 2.5 * p + 0.441),
        1,
      );
    }
    for (let i = 16; i < 26; i++) {
      const h = (3.32 + noise(i, 2) * 2.68) * heat * (0.92 + 0.122 * Math.sin(9.206 * t + i * 2.856));
      const theta = i * 2.4;
      const width = i === 16 ? 1.84 : 1.35;
      lift(
        -0.52 + width * Math.sin(theta) * 0.746,
        roof - 0.56 + h * 0.294,
        -0.28 + Math.cos(theta) * 1.28,
        2.57 * heat,
        h,
        i,
        0.865,
        0,
      );
    }
    for (let i = 0; i < sparks.count; i++) {
      const p = (noise(i, 1) + t * (0.424 + noise(i, 4) * 0.27)) % 1;
      const size = 0.036 * heat * (1 - p);
      m.makeScale(size, size * 1.968, size).setPosition(
        -0.63 + Math.sin(25 * i + p * 1.5) * 1.177 + 2.844 * p * p,
        roof + p * heat * (3.5 + 3.85 * noise(i, 3)),
        0.92 * Math.cos(39.11 * i + p),
      );
      sparks.setMatrixAt(i, m);
    }
    flames.instanceMatrix.needsUpdate =
      flames.instanceColor.needsUpdate =
      sparks.instanceMatrix.needsUpdate =
        true;
    return roof;
  };
}
