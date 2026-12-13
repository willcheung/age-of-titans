// Local development render, using the actual actors, lights and skinning.
// Fixed distances and the same pose clock make material changes comparable.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { chromium } = require("playwright");
const directory = process.env.REVIEW_PATH || "/private/tmp/wall-models";
const portraits = process.argv.includes("--portraits");
const forms =
  !portraits && process.argv.length > 2
    ? process.argv.slice(2).map(Number)
    : Array.from({ length: 8 }, (_, i) => i);
const width = portraits ? 144 : Number(process.env.DETAIL_WIDTH || 440);
const ui = String.raw`
import * as T from "three";
import {titan} from "./actors.js";
import {r,remove,loaded} from "./world.js";
import {skinReady} from "./anatomy.js";
import {renderWorld} from "./atmosphere.js";
import {giants} from "./frontier.mjs";
const scene=new T.Scene();
scene.background=new T.Color(0x253138);
const light=(c,f,x,y,z)=>{
 const l=new T.DirectionalLight(c,f);l.position.set(x,y,z);scene.add(l);return l;
}
scene.add(new T.HemisphereLight(0xffefe1,0x94a6b8,1.12));
const sun=light(0xffdfbd,2.65,-7,11,8);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-.00025;sun.shadow.normalBias=.014;
Object.assign(sun.shadow.camera,{left:-8,right:8,top:11,bottom:-5,near:.1,far:36});
sun.shadow.camera.updateProjectionMatrix();
light(0xffc07a,3.3,3,6,-6);light(0xa7dcff,.78,7,2,5);
const floor=new T.Mesh(new T.CircleGeometry(7.8,128),new T.MeshStandardMaterial({color:0x504841}));
floor.receiveShadow=true;floor.rotation.x=-Math.PI/2;scene.add(floor);
const camera=new T.PerspectiveCamera(27,1,.1,100), point=new T.Vector3();
const sheet=document.createElement("canvas"),ctx=sheet.getContext("2d");
const atlas=document.createElement("canvas");atlas.width=576;atlas.height=320;
r.setPixelRatio(1);
window.start=async(i,w,view)=>{
 await Promise.all([loaded,skinReady]);
 const low=i===4||i===5;
 const a=titan(i,0,0);
 scene.add(a.root);
 const h=low?3.6:7.3;
 a.root.scale.multiplyScalar(h/giants[i].height);
 const frame=(t=.04)=>{
   a.animate(t,0,0,0,0,0,5);
   a.pose(t,0,0,true);
   a.root.updateWorldMatrix(true,true);
 }
 frame();
 const height=Math.round(w*1.37);
 const close=view==="head"||view==="cry",feet=view==="feet";
 const portrait=view==="icon";
 const cols=view==="pose"||portrait?1:3;
 const y0=portrait?160:close||feet?w:height;
 sheet.width=w*cols;sheet.height=y0;
 r.setSize(w,y0);camera.aspect=w/y0;camera.updateProjectionMatrix();
 let nums=[];
 for(let k=0;k<cols;k++){
    if(view==="cry")a.head.userData.voice?.([.07,.62,1][k]);
    const q=view==="cry"?[0,-.137,.584]:close?[.02,.874,2.24]:feet?[.27,1.51,2.86]:[0,1.36,2.81];
    const yaw=i===5&&close&&view!=="cry"?[.151,.873,1.543][k]:q[k], pitch=close?.04:feet?.33:low?.25:.025;
    point.set(0,h*.493,i===5?1.76:low?1.24:0);
    const distance=close?(i===5?7.14:low?4.81:4.286):feet?6.352:(i===5?29.1:low?23.4:16.55);
    if(close) {a.head.getWorldPosition(point);point.y+=.029;if(i===5)point.z+=.779;}
    if(feet){point.y=.512;point.z=low?3.582:0;if(low){a.hands[1].getWorldPosition(point);point.y-=.083;}}
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(point);
    if(portrait){
       const near=[3.37,3.714,3.45,3.235,4.325,5.687,3.402,3.029][i];
       const yaw=[.26,-.189,.31,.331,.289,.916,.226,-.329][i];
       a.head.getWorldPosition(point);
       point.y+=[.157,.217,.178,.173,.302,.011,.106,.139][i];
       if(i===5)point.z+=.765;
       camera.position.setFromSphericalCoords(near,Math.PI/2-.043,yaw).add(point);
    }
    camera.lookAt(point);
    renderWorld(r,scene,camera,true,true);
    ctx.drawImage(r.domElement,w*k,0);
    if(portrait)atlas.getContext("2d").drawImage(r.domElement,w*(i%4),160*Math.floor(i/4));
    nums.push(r.info.render.triangles);
 }
 let triangles=0,calls=0;
 a.root.traverseVisible(m=>{if(m.isMesh){triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)*(m.count||1)/3;calls++}});
 const top=new T.Box3().setFromObject(a.head,true).max.y;
 const heel=Math.min(...a.feet.map(o=>new T.Box3().setFromObject(o,true).min.y));
 remove(a.root);
 return {triangles,calls,heel,top,jpg:(portrait?atlas:sheet).toDataURL("image/jpeg",.963)}
}`;
(async () => {
  const src = buildSync({
    stdin: { contents: ui, resolveDir: require("node:path").resolve(__dirname, "../src") },
    bundle: true,
    write: false,
    minify: true,
    loader: { ".png": "dataurl", ".jpg": "dataurl" },
  }).outputFiles[0].text;
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, "detail-" + process.pid + ".html");
  fs.writeFileSync(file, "<!doctype html><body><script>" + src + "</script>");
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text());
        errors.push(m.text());
      }
    });
    await page.goto("file://" + file);
    for (const id of forms)
      for (const view of (portraits ? "icon" : process.env.VIEWS || "full,head").split(",")) {
        const { jpg, triangles, calls, top, heel } = await page.evaluate(
          ([i, w, v]) => window.start(i, w, v),
          [id, width, view],
        );
        if (!portraits || id === 7)
          fs.writeFileSync(
            portraits ? "assets/portraits.jpg" : path.join(directory, view + id + ".jpg"),
            Buffer.from(jpg.split(",")[1], "base64"),
          );
        console.log(
          view,
          id,
          Math.round(triangles),
          "tri",
          calls,
          "meshes",
          heel.toFixed(3),
          top.toFixed(3),
        );
        assert.ok(triangles > 3000 && Number.isFinite(top + heel));
        assert.deepEqual(errors, []);
      }
  } finally {
    await browser.close();
    fs.unlinkSync(file);
  }
})();
