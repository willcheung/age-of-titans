import * as T from "three";
import { renderWorld } from "./atmosphere.js";
import { pureTitan } from "./actors.js";
import { castMember, strains, nativeHeight } from "./swarm.mjs";
import { weatherTime } from "./weather.js";
import { rampartStage, remove, V } from "./world.js";

// Front, supporting pair, outer flanks, then four gaps in the rear rank.
const ranks = [
  [0, 2.06],
  [-5.08, 2.72],
  [4.52, 2.66],
  [-9.16, 0.21],
  [8.94, 0.46],
  [-5.29, -1.91],
  [3.01, -3.28],
  [-7.67, -1.69],
  [7.24, -2.14],
];
const file = [
  [0, 5.91],
  [-3.51, 5.26],
  [3.49, 5.68],
  [-5.11, -1.8],
  [5.29, -2.27],
  [-1.93, -3.1],
  [1.62, -5.51],
  [-4.26, -10.96],
  [4.47, -11.47],
];
const cast = [3, 5, 6, 0, 8, 2, 4, 1, 7];
const digits = (n) => String(n).padStart(2, "0");
const order = (index) => cast.map((i) => (i === 3 ? index : i === index ? 3 : i));
const { sin, cos, PI } = Math;
const icon = (path) =>
  '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
  path +
  '"/></svg>';
function lighting(scene) {
  scene.add(new T.HemisphereLight(0xfff7ef, 0xa3adc4, 1.22));
  function aim(color, power, x, y, z) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  const sun = aim(0xffdfb5, 2.26, -13, 13, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00021;
  sun.shadow.normalBias = 0.018;
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    bottom: -11,
    top: 14,
    near: 0.5,
    far: 47,
  });
  sun.shadow.camera.updateProjectionMatrix();
  aim(0xffd598, 3.71, 2.1, 6.1, -7);
  aim(0xc7e1ff, 0.664, 7, 3, 4);
  return sun;
}
function shadows(scene) {
  const geo = new T.PlaneGeometry(2, 2).rotateX(-PI / 2);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 xy; varying float a; void main(){xy=uv*2.-1.;a=instanceMatrix[1][1];gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 xy;varying float a;void main(){gl_FragColor=vec4(.034,.016,.008,a*pow(max(0.,1.-dot(xy,xy)),2.65));}",
  });
  const m = new T.InstancedMesh(geo, mat, 32);
  m.userData.unique = true;
  m.frustumCulled = false;
  scene.add(m);
  const M = new T.Matrix4(),
    v = new V();
  return {
    start() {
      m.count = 0;
    },
    attach(a, p) {
      const d = p.h / 7;
      const add = (x, z, w, h, alpha) => {
        M.makeScale(w, alpha, h);
        M.setPosition(x, 0.024, z);
        m.setMatrixAt(m.count++, M);
      };
      add(p.x, p.z, 2.6 * d, 2 * d, 0.45);
      for (const foot of a.feet) {
        foot.localToWorld(v.set(0, 0, 0.18));
        add(v.x, v.z, 0.658 * d, 1.11 * d, Math.max(0, 0.78 - v.y * 0.81));
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
export function swarmView({ dialog, renderer: r, start = 3, back, bosses, fight, enabled = true }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.071, 261);
  scene.fog = new T.Fog(0x978e80, 30, 91);
  const sun = lighting(scene);
  const surround = rampartStage(scene);
  const contact = shadows(scene);
  const canvas = r.domElement;
  let selected = start,
    mode = "group",
    yaw = 0,
    pitch = 0,
    zoom = 1,
    paused = false;
  let live = true,
    time = 1.27,
    last,
    raf,
    w,
    h,
    drag = null;
  const pointers = new Map();
  const ray = new T.Raycaster();
  const records = strains.map((type, i) => {
    const p = castMember(i);
    p.gallery = true;
    const a = pureTitan(p);
    scene.add(a.root);
    return { a, p, type };
  });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  dialog.className = "folio packView";
  dialog.innerHTML =
    '<div class="vista"></div><div class="packTitle" aria-live="polite"><small></small><h2></h2></div>' +
    '<div class="packTabs"><button data-pack="bosses">Bosses</button><button data-pack="swarm" aria-pressed="true">Swarm</button></div>' +
    '<button data-pack="back">' +
    icon("M20 12H4 M11 5l-7 7 7 7") +
    "Back</button>" +
    '<button data-pack="previous" aria-label="Previous Titan">' +
    icon("M15.5 3.5 7 12l8.5 8.5") +
    "</button>" +
    '<button data-pack="next" aria-label="Next Titan">' +
    icon("M8.5 3.5 17 12l-8.5 8.5") +
    "</button>" +
    '<div class="packDeck"><span>Drag to rotate &nbsp;·&nbsp; Scroll to zoom</span><div>' +
    ["Full body", "Face", "Run", "Group"]
      .map(
        (title, i) =>
          '<button data-shot="' + ["body", "face", "run", "group"][i] + '">' + title + "</button>",
      )
      .join("") +
    '<button data-pack="pause" aria-label="Pause"></button></div></div>' +
    '<button data-pack="fight">Fight swarm ' +
    icon("M4 12h16 M13 5l7 7-7 7") +
    "</button>";
  dialog.querySelector(".vista").append(canvas);
  if (!dialog.open) dialog.showModal();
  const $ = (q) => dialog.querySelector(q);
  function sync() {
    const t = strains[selected];
    $(".packTitle small").textContent =
      digits(selected + 1) +
      " / " +
      digits(strains.length) +
      "   ·   " +
      t.gait +
      "   ·   " +
      t.h +
      " m";
    $(".packTitle h2").textContent = t.name;
    for (const b of dialog.querySelectorAll("[data-shot]"))
      b.setAttribute("aria-pressed", b.dataset.shot === mode);
    const pause = $('[data-pack="pause"]');
    pause.innerHTML = icon(paused ? "M6 3l14 9-14 9z" : "M8 4v16M16 4v16");
    pause.setAttribute("aria-label", paused ? "Play" : "Pause");
    pause.setAttribute("aria-pressed", String(paused));
    const lineup = order(selected);
    for (const { a, p } of records) {
      a.root.visible = mode === "group" || p.kind === selected;
      a.root.userData.rank = lineup.indexOf(p.kind);
    }
  }
  const focus = new V(),
    axis = new V();
  function render() {
    const host = canvas.parentElement;
    const width = host.clientWidth,
      height = host.clientHeight;
    if (!width || !height) return;
    if (width !== w || height !== h) {
      r.setSize((w = width), (h = height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const group = mode === "group",
      face = mode === "face",
      run = group || mode === "run",
      narrow = camera.aspect < 1;
    const lead = records[selected],
      scale = lead.p.h / 7;
    const footroom = narrow ? 0.625 : 0.714;
    weatherTime.value = time;
    contact.start();
    for (const { a, p, type } of records) {
      if (!a.root.visible) continue;
      const rank = a.root.userData.rank;
      const [x, z] = group ? (narrow ? file : ranks)[rank] : [0, 0];
      p.x = x;
      p.z = z;
      p.dir = group ? -0.017 * x : 0;
      p.step = run ? 0.132 : 0;
      p.inspect = face;
      p.walk = run ? time * (group ? 3.76 : 4.18) * type.speed + 0.531 * rank : 0;
      a.animate(time, p);
      a.root.rotation.y = p.dir;
      contact.attach(a, p);
    }
    let dist;
    const half = Math.tan((camera.fov * PI) / 360);
    if (group) {
      const distanceX = (narrow ? 6.96 : 11.54) / camera.aspect;
      dist = zoom * (Math.max(distanceX, narrow ? 7.55 : 5.968) / half + 1.63);
      focus.set(0, narrow ? 3.56 : 3.79, narrow ? -1.76 : 0.15);
    } else if (face) {
      lead.a.head.localToWorld(focus.set(0, 0.452, 0.041));
      focus.y -= (w < 760 ? 0.03 : 0.061) * scale;
      dist =
        zoom *
        (lead.p.h / nativeHeight(lead.type)) *
        lead.type.head *
        ((w < 760 ? 5.19 : 4.49) * Math.max(1, 0.834 / camera.aspect));
    } else {
      dist =
        ((zoom * lead.p.h) / (2 * half * footroom)) *
        Math.max(1, (mode === "run" ? 0.93 : 0.752) / camera.aspect);
      focus.set(0, lead.p.h * 0.487, 0);
      if (zoom < 1) {
        lead.a.head.localToWorld(axis.set(0, 0.374, 0));
        focus.lerp(axis, T.MathUtils.smoothstep(1 - zoom, 0.037, 0.69));
      }
    }
    const elevation = group ? (narrow ? 0.458 : 0.056) : face ? 0.015 : -0.04;
    camera.position.setFromSphericalCoords(dist, PI / 2 - (elevation + pitch), yaw).add(focus);
    camera.position.y = Math.max(0.44, camera.position.y);
    camera.lookAt(focus);
    scene.fog.near = dist + (narrow ? 9 : 3.3);
    scene.fog.far = dist + Math.max(71, 2.8 * dist);
    // Slide the background with the model when a tall screen needs a wider orbit.
    const magnify = Math.max(1, dist / 18.25);
    surround.scale.set(magnify, Math.pow(magnify, 0.65), magnify);
    renderWorld(r, scene, camera, enabled, false, dist);
  }
  function loop(now) {
    if (!live) return;
    if (!paused) time += Math.min(0.065, (now - (last || now)) * 0.001);
    last = now;
    render();
    raf = requestAnimationFrame(loop);
  }
  const quit = (callback) => {
    live = false;
    cancelAnimationFrame(raf);
    canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onpointerup =
      canvas.onpointercancel =
      canvas.onwheel =
        null;
    canvas.remove();
    sun.shadow.dispose();
    remove(scene);
    dialog.removeEventListener("click", click);
    dialog.removeEventListener("cancel", esc);
    document.removeEventListener("keydown", key, true);
    dialog.className = "panel";
    dialog.close();
    return callback();
  };
  function choose(key, index = selected) {
    mode = key;
    selected = (index + strains.length) % strains.length;
    yaw = 0;
    pitch = 0;
    zoom = 1;
    sync();
  }
  function action(name) {
    if (name === "back") return quit(back);
    if (name === "bosses") return quit(bosses);
    if (name === "fight") return quit(fight);
    if (name === "previous" || name === "next") choose(mode, selected + (name === "next" ? 1 : -1));
    if (name === "swarm") choose("group");
    if (name === "pause") {
      paused = !paused;
      sync();
    }
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.shot) choose(b.dataset.shot);
    else action(b.dataset.pack);
  }
  function esc(e) {
    e.preventDefault();
    quit(back);
  }
  function key(e) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const k = { ArrowLeft: "previous", ArrowRight: "next", Space: "pause" }[e.code];
    if (!k) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    action(k);
  }
  const pinch = () => {
    const [a, b] = [...pointers.values()];
    return Math.max(2, Math.hypot(a[0] - b[0], a[1] - b[1]));
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    drag = {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: pointers.size > 1,
    };
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId) || !drag) return;
    const multi = pointers.size > 1,
      prev = multi ? pinch() : 1;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (multi) zoom = T.MathUtils.clamp((zoom * prev) / pinch(), 0.31, 1.62);
    else {
      yaw -= dx * 0.009;
      pitch = T.MathUtils.clamp(pitch + dy * 0.006, -0.34, 1.16);
    }
    // Slow drags arrive one pixel at a time on a trackpad. Count total
    // displacement from the press so releasing over a face never selects it.
    drag.moved ||= multi || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4;
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId);
    if (e.type === "pointerup" && drag && !drag.moved && mode === "group") {
      const rect = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      const hits = records
        .map(({ p, a }) => ({
          index: p.kind,
          d: ray.intersectObject(a.root, true)[0]?.distance ?? Infinity,
        }))
        .sort((a, b) => a.d - b.d);
      if (Number.isFinite(hits[0].d)) choose("body", hits[0].index);
    }
    if (pointers.size) {
      const [x, y] = [...pointers.values()][0];
      drag = { x, y, startX: x, startY: y, moved: true };
    } else drag = null;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.31, 1.62);
  };
  dialog.addEventListener("click", click);
  dialog.addEventListener("cancel", esc);
  document.addEventListener("keydown", key, true);
  sync();
  raf = requestAnimationFrame(loop);
}
