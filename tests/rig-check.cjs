const { chromium } = require("playwright"),
  fs = require("node:fs"),
  esbuild = require("esbuild"),
  assert = require("node:assert/strict");
(async () => {
  const path = "/private/tmp/lastwall-rig-" + process.pid + ".html";
  const src = esbuild.buildSync({
    stdin: {
      contents: `import * as T from "three";import {titan,scout} from "./actors.js";
 import {surgicalPasses,swipes} from "./combat-rig.js";
 import {sweepPath,faceFlight} from "./sortie.js";import {remove,scene,doors,r,camera,biome,loaded} from "./world.js";
 import { skinReady } from "./anatomy.js";
 import { mountedScout } from "./rider.js";
 import {giants,boss,liftFor} from "./frontier.mjs";
 import {stroke,flightTime,fling,wallAim} from "./weight.mjs";
 import {siegeDistance,siegeView} from "./framing.mjs";
 const v=new T.Vector3();
 function y(o,root){return root.worldToLocal(o.getWorldPosition(new T.Vector3())).y}
 window.checkGate=async()=>{
   await Promise.all([loaded, skinReady]);
   biome(0);
   const a=mountedScout(), door=doors[0], s={time:0,gates:[false],people:[]};
   const frames=[];
   let room=1000;
   const render=()=>{
     r.setSize(900,528);
     camera.aspect=900/528;camera.updateProjectionMatrix();
     camera.position.set(2.65,3.57,-41.1);
     camera.lookAt(0,3.851,-27);
     r.render(scene,camera);
     frames.push(r.domElement.toDataURL("image/jpeg",.93));
   };
   for(let n=0;n<94;n++){
     const dt=1/60;
     const z=-20-9.6*n*dt;
     s.time+=dt;s.rider={x:0,z};
     a.root.position.set(0,.13,z);
     a.root.rotation.y=Math.PI;
     a.run(s.time,-z-20,true);
     door.userData.update(s,dt);
     const d=Math.abs(z+27);
     if(d<1.286){
       const top=new T.Box3().setFromObject(a.root,true).max.y;
       room=Math.min(room,door.userData.clearance-top);
     }
     if(n===44 || n===54)render();
   }
   a.root.visible=false;
   door.userData.update(s,1);
   const closed=door.userData.clearance;
   render();
   s.gates[0]=true;door.userData.update(s,1);
   render();
   remove(a.root);
   return {frames,room,closed,gap:door.userData.gap};
 };
 window.check=()=>{
   let out=[];
   const soldier=scout();
   for(let i=0;i<8;i++){
    const a=titan(i,0,0), {root}=a;
    const skins=[];
    root.traverse(m=>{if(m.isSkinnedMesh)skins.push(m)});
    let split=0,waist=0;
    const p=new T.Vector3(),v=new T.Vector3();
    const measure=(t,travel,climb=0,swipe=0)=>{
      a.animate(t,0,0,travel,climb,0,5,0,swipe);
      root.updateWorldMatrix(true,true);
      root.updateMatrixWorld(true);
      for(const skin of skins) {
        if(skin.userData.waist){
          const xyz=skin.geometry.attributes.position;
          for(const j of [0,xyz.count-1]){
            const joint=j===0?a.body:a.pelvis;
            skin.getVertexPosition(j,p);
            p.applyMatrix4(skin.matrixWorld);
            v.fromBufferAttribute(xyz,j);
            if(j!==0)v.multiply(a.body.scale);
            v.applyMatrix4(joint.matrixWorld);
            waist=Math.max(waist,v.distanceTo(p));
          }
          continue;
        }
        const {row,n}=skin.userData.seam;
        for(let j=0;j<n;j+=4){
          skin.getVertexPosition(row+j,p);
          skin.getVertexPosition(row+j+n,v);
          split=Math.max(split,p.distanceTo(v));
        }
      }
      const hands=a.hands.map(o=>y(o,root)),feet=a.feet.map(o=>y(o,root));
      const contact=i===4||i===5?a.hands.map(o=>new T.Box3().setFromObject(o,true).min.y/root.scale.y):[0];
      return {hands,feet,contact,sway:a.head.userData.breeze?.slice(),crown:y(a.head,root),forward:a.hands.map(o=>root.worldToLocal(o.getWorldPosition(new T.Vector3())).z)}
    };
    let palms=[],digits=[],tips=[],releases=[],grips=[],twist=[],curls=[],jaw=[];
    // Measure the distance from the contact to the animated leading edge.
    // Both sides fly past every Titan at each tier, including bent postures.
    const cuts=[];
    for(const side of [-1,1]) for(let tier=0;tier<4;tier++) for(const gait of [0,.386,.697]){
      const {g,limbs}=soldier;
      const q={air:1,evade:0,recoil:0},size=.84+tier*.052;
      a.animate(7+gait,0,0,14+gait*7,i===4?gait:0,0,4);
      const {pass,action}=sweepPath(a,a.nape(),giants[i].height,tier,side,{phase:0,w:3.2,since:0,next:2},q,size,null);
      g.position.copy(pass(0));
      g.scale.setScalar(size);
      faceFlight(g,q,true,pass(.082),0,side,0,1);
      soldier.flutter(4,true,0,0,1,action);
      const wrist=limbs.find(l=>l.d===action.side).wrist;
      const start=wrist.localToWorld(new T.Vector3(0,-.129,.087));
      const end=wrist.localToWorld(new T.Vector3(0,-.958,.087));
      const point=new T.Line3(start,end).closestPointToPoint(action.point,true,new T.Vector3());
      cuts.push([point.distanceTo(action.point),g.position.distanceTo(action.point),side,tier,gait]);
    }
    const commanded=surgicalPasses(a,i,soldier);
    const reply=swipes(a,i);
    if(i===0)window.roaming=swipes(null,-1);
    let cases,voice;
    if(a.cargo){
      const loads=a.cargo.children.filter(o=>o.userData.barrel);
      const sample=(age,x,yaw)=>{
        root.position.x=x;
        root.rotation.y=yaw;
        a.animate(52+age,0,0,34,0,0,-4-age,0);
        a.showCargo(age,5.66-age,51.66,52+age);
        return loads.filter(o=>o.visible).map(o=>o.getWorldPosition(new T.Vector3()));
      };
      const mounted=sample(-.1,0,.08);
      const release=sample(.1,0,0),air=sample(.427,0,.06);
      const repeat=sample(.427,0,.06), turned=sample(.427,8,1.17);
      const landed=sample(1.719,12,1.52), clear=sample(2.05,15,1.12);
      const renewed=sample(5.67,0,0);
      const drift=(arr,b)=>Math.max(...arr.map((p,j)=>p.distanceTo(b[j])));
      cases={sizes:[mounted,release,air,landed,clear,renewed].map(c=>c.length),
        drop:drift(air,release), floor:landed.map(p=>p.y), pause:drift(air,repeat), turn:drift(air,turned)};
    }
    if(a.head.userData.voice){
      const face=a.head.children.find(o=>o.geometry?.attributes.lipZone);
      const chin=()=>{
        if(a.head.userData.chin) return a.head.worldToLocal(a.head.userData.chin.getWorldPosition(new T.Vector3()));
        const attr=face.geometry.attributes.position;
        return face.getVertexPosition(attr.count-33,new T.Vector3());
      };
      const extent=[];
      for(const f of [0,1,0]){a.head.userData.voice(f);extent.push(chin())}
      voice=[extent[0].y-extent[1].y,extent[0].distanceTo(extent[2])];
    }
    if(i===7){
      for(let action=0;action<6;action++)for(let sample=0;sample<60;sample++){
         const wind=3.4-sample*.074;
         const t=15+sample*.074;
         const index=action+Number(wind<0);
         const draw=Math.max(0,1-Math.abs(wind-.46)/.52);
         const hit=Math.max(0,1-Math.abs(wind)/.36);
         a.cast({t,index,phase:action,previous:action,wind:wind>=0?wind:5+wind,elapsed:wind>=0?5-wind:-wind,casting:true});
         a.animate(t,hit,action%2,34,0,draw,wind-5,index);
         for(let side=0;side<2;side++){
            const p=a.hands[side].getWorldPosition(new T.Vector3());
            const grip=a.hammer.localToWorld(new T.Vector3(0,side?-.76:.76,0));
            grips.push(grip.distanceTo(p));
            const across=a.hands[side].localToWorld(new T.Vector3(1,0,0)).sub(p).normalize();
            const axis=a.hammer.localToWorld(new T.Vector3(0,1,0)).sub(a.hammer.getWorldPosition(new T.Vector3())).normalize();
            twist.push(Math.abs(across.dot(axis)));
         }
      }
    }
    let vault=[];
    if(i===4){
      for(const target of [null,-18,-12,-6,0,18]) {
      const dir=Math.atan2(target+13,5.2), step=Math.max(0,Math.hypot(target+13,5.2)-5.85);
      const incursion=target==null?null:{x:-13+step*Math.sin(dir),z:-23.2+step*Math.cos(dir),dir};
      for(let n=0;n<=120;n++){
        const f=n/120, until=-giants[4].climb*f;
        const at=boss({wave:4,until,incursion});
        root.rotation.y=at.dir||0;
        root.position.set(at.x,liftFor(4,f),at.z);
        a.animate(-until,0,0,34,f,0,until);
        root.updateWorldMatrix(true,true);
        const direction=new T.Vector3(0,0,1).transformDirection(a.head.matrixWorld).applyAxisAngle(new T.Vector3(0,1,0), -root.rotation.y);
        const spread=a.hands[0].getWorldPosition(new T.Vector3()).distanceTo(a.hands[1].getWorldPosition(new T.Vector3()));
        let wall=20;
        const parts=[...a.hands,...a.feet,a.head];
        let floor=100;
        for(const part of parts){
          const box=hull(part);
          floor=Math.min(floor,box.min.y);
          part.traverseVisible(o=>{
            if(!o.isMesh||o.isInstancedMesh) return;
            const pos=o.geometry.attributes.position;
            for(let j=0;j<pos.count;j++){
              v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld);
              const edge=Math.max(Math.abs(v.z+27)-1.5,v.y-10.74);
              const column=Math.max(Math.abs(v.x-Math.round(v.x/9)*9)-1.2,Math.abs(v.z+26)-1.86,v.y-11.63);
              wall=Math.min(wall,edge,column);
            }
          });
        }
        vault.push([n,wall,floor,spread,direction.y,direction.z,a.pelvis.rotation.z,target??-13]);
      }
      }
      root.rotation.y=0;
      root.position.set(0,0,0);
      for(let n=0;n<3;n++){
        a.animate(12+n,n===2?1:0,0,34,0,n===1?1:0,0,1);
        jaw.push(a.head.userData.mandible.rotation.x)
      }
    }
    if(i===0) {
      root.position.z=-40;
      for(let side=0;side<2;side++){
        a.animate(9,1,side,34,0,0,-6,side+1);
        root.updateWorldMatrix(true,true);
        const toe=new T.Box3().setFromObject(a.feet[side],true);
        tips.push([toe.getCenter(new T.Vector3()).x,toe.min.y,toe.max.z]);
      }
      root.position.z=0;
    }
    const planting=[],velocity=[];
    if(i===4||i===5){
      for(let j=0;j<121;j++){
        const t=j/120*2-.99;
        const until=-(i===5?5:7.1)-t;
        const {draw,hit,side}=stroke(i,t>0?giants[i].period-t:-t,t>0?t:giants[i].period+t,t>0?2:1);
        a.animate(17+t,hit,side,34,i===4?1:0,draw,until,t>0?2:1,0,false,i===4?{step:4,pace:0}:null);
        planting.push([t,...a.hands.map(hand=>hull(hand).min.y)]);
      }
    }
    if(i===6){
      for(let side=0;side<2;side++){
        const arc=wind=>{
          a.animate(12,1,side,34,0,.056,-4.88,side);
          return a.pitch(wind,side)
        };
        const from=arc(1.1201),to=arc(1.12);
        releases.push(from.distanceTo(to));
        const dt=1e-4,actual=fling(to.clone(),{x:0,...wallAim},dt);
        const v=to.clone().sub(from).divideScalar(dt);
        const w=actual.sub(to).divideScalar(dt);
        velocity.push([v.distanceTo(w),v.toArray(),w.toArray()]);
        arc(1.48);const grasp=a.hands[side].userData.curl[0];arc(.8);curls.push([grasp,a.hands[side].userData.curl[0]]);
      }
    }
    if(i===2){
      for(let frame=0;frame<25;frame++){
        const climb=frame*.0098;
        const at=boss({wave:2,until:-climb*giants[2].climb});
        root.position.set(at.x,liftFor(2,climb),at.z);
        a.animate(1.1,0,0,34,climb,0,-climb*9);
        root.updateWorldMatrix(true,true);
        // The wrist and the bearing surface can disagree. Sample the actual
        // morphed fingers over the two 0.82 m crenellations with the arm bent.
        for(const [j,hand] of a.hands.entries()){
          const surface=hand.children.find(m=>m.morphTargetInfluences===hand.userData.spread);
          const bounds=new T.Box3();
          for(let n=0;n<surface.geometry.attributes.position.count;n++){
            surface.getVertexPosition(n,p).applyMatrix4(surface.matrixWorld);
            if(Math.abs(p.x-(j?14.2:11.2))<.41 && p.z>-27.48 && p.z<-25.7)bounds.expandByPoint(p);
          }
          digits.push([hand.userData.spread[0],bounds.min.y-10.74,bounds.max.z+27.83]);
        }
        if(frame===10 || frame===22){
          camera.position.set(15.69,12.19,-24.22);
          camera.lookAt(13.2,11.31,-28.16);
          r.render(scene,camera);
          (window.climb??=[]).push(r.domElement.toDataURL("image/jpeg",.95));
        }
        palms.push(...a.hands.map((o,j)=>o.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(j ? 14.2 : 11.2,10.9505,-27.83))));
      }
      root.position.set(0,0,0);
    }
    // Measure the actual transformed vertices, including every fluted section
    // in the instanced mesh. A transformed axis-aligned box overestimates reach.
    function hull(group){
      const bound=new T.Box3(),m=new T.Matrix4(),point=new T.Vector3();
      group.updateWorldMatrix(true,true);
      group.traverseVisible(mesh=>{
        if(!mesh.isMesh)return;
        const xyz=mesh.geometry.attributes.position;
        for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
          if(mesh.isInstancedMesh){mesh.getMatrixAt(j,m);m.premultiply(mesh.matrixWorld)}
          else m.copy(mesh.matrixWorld);
          for(let n=0;n<xyz.count;n++)bound.expandByPoint(point.fromBufferAttribute(xyz,n).applyMatrix4(m))
        }
      });
      return bound;
    }
    const raised=[];
    if(i===0||i===3){
      root.position.z=-27-giants[i].reach;
      for(let j=0;j<2;j++){
        a.animate(10,1,j,34,0,.115,-5,1,0,false,null,true);
        const box=hull(i===0?a.feet[j]:a.hands[j]);
        raised.push([box.min.y,box.max.y,box.max.z]);
      }
      root.position.z=0;
    }
    const contacts=[];
    const arc=[];
    if(i===7||i===3){
      const pos=boss({wave:i,until:0});
      root.position.set(pos.x,0,pos.z);
      for(let k=-20;k<=20;k++){
        const r=k/30;
        const {draw,hit}=stroke(i,r<=0?-r:5-r,r<=0?5+r:r,r<=0?0:1);
        if(i===7){
          a.cast({t:10+r,index:3+Number(k>0),phase:k<=0?3:0,previous:3,wind:k<=0?-r:5-r,elapsed:k<=0?5+r:r,casting:true});
          a.animate(10+r,hit,1,34,0,draw,-5-r,3);
          const crown=hull(a.hammer.userData.crown);
          arc.push([k,crown.min.y,crown.max.z,a.hammer.userData.crown.getWorldPosition(new T.Vector3()).z]);
        } else {
          const until=-.2-r;
          const loc=boss({wave:i,until});
          root.position.z=loc.z;
          a.animate(10+r,hit,0,loc.travel,0,draw,until,0);
          const shoulder=hull(a.arms[0].children.find(o=>o.isMesh && o.geometry.attributes.color));
          arc.push([k,shoulder.max.z,...a.hands.map(o=>hull(o).max.z)]);
        }
      }
      root.position.set(0,0,0);
    }
    if([1,3,7].includes(i))for(let j=0;j<2;j++){
      const pos=boss({wave:i,until:0});
      root.position.set(pos.x,0,pos.z);
      const view=siegeView(i,root.position);
      const eye=new T.Vector3().setFromSphericalCoords(siegeDistance(i),Math.PI/2-view.pitch,view.yaw).add(new T.Vector3(view.x,view.y,view.z));
      const part=i===7?a.hammer.userData.crown:a.hands[j];
      if(i===7) a.cast({t:10,index:3,phase:3,previous:2,wind:0,elapsed:5,casting:true});
      a.animate(10,1,j,34,0,.115,-5,1);
      root.updateWorldMatrix(true,true);
      const box=hull(part),cen=part.getWorldPosition(new T.Vector3());
      contacts.push({j,near:box.max.z,far:box.min.z,center:cen.toArray(),eye:eye.toArray(),top:box.max.y,bottom:box.min.y});
      root.position.set(0,0,0);
    }
    const stand=measure(0,0);
    const headTop=new T.Box3().setFromObject(a.head,true).max.y;
    const heel=Math.min(...a.feet.map(o=>new T.Box3().setFromObject(o,true).min.y));
    const seen=+(headTop-heel).toFixed(3),size=giants[i].height;
    const frames=Array.from({length:40},(_,j)=>measure(j*.2,7+22*j/40));
    const left=measure(1,10,0,.7),right=measure(1,10,0,.7);
    const range=k=>[Math.min(...frames.flatMap(p=>p[k])),Math.max(...frames.map(p=>Math.min(...p[k])))];
    const wind=stand.sway ? Math.max(...frames.map(frame=>Math.abs(frame.sway[1]-stand.sway[1]))) : null;
    let calls=0,tris=0;
    root.traverse(m=>{if(!m.isMesh)return;calls++;tris+=(m.geometry.index?.count||m.geometry.attributes.position.count)*(m.count||1)/3});
    out.push({cuts,commanded,reply,cases,voice,planting,velocity,vault,digits,arc,raised,contacts,i,seen,size,wind,skins:skins.length,waist,split,palms,tips,releases,grip:Math.max(...grips,0),twist:Math.min(1,...twist),curls,jaw,stand,feet:range("feet"),hands:range("hands"),floor:range("contact"),deterministic:JSON.stringify(left)===JSON.stringify(right),calls,tris});
    remove(root)
   }
   for(const o of [soldier.g,soldier.line,soldier.trail])remove(o);
   return out
 };`,
      resolveDir: require("node:path").resolve(__dirname, "../src"),
    },
    bundle: true,
    write: false,
    minify: true,
    loader: { ".png": "dataurl" },
  }).outputFiles[0].text;
  fs.writeFileSync(path, "<!doctype html><body><script>" + src + "</script>");
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.goto("file://" + path);
    const report = await p.evaluate(() => window.checkGate());
    report.frames.forEach((data, index) =>
      fs.writeFileSync(
        "/private/tmp/wicket" + index + ".jpg",
        Buffer.from(data.split(",")[1], "base64"),
      ),
    );
    console.log("Rider clearance", report.room, "closed", report.closed, "open gap", report.gap);
    assert.ok(report.room > 0.12 && report.closed === 0 && report.gap === 1);
    const out = await p.evaluate(() => window.check());
    const worst = out.flatMap((v) => v.cuts.map((row) => [...row, v.i])).sort((a, b) => b[0] - a[0]);
    console.log(
      worst.length,
      "animated passes, worst miss, separation, side, tier, pose and Titan",
      worst[0],
    );
    assert.ok(
      worst.every(([e, gap]) => e < 0.094 && gap > 0.84),
      "Unreachable strike or colliding scout",
    );
    const flight = out[4].vault;
    const min = (n) => Math.min(...flight.map((row) => row[n]));
    if (process.env.JUMP)
      console.table(
        [...new Set(flight.map((a) => a[7]))].flatMap((k) =>
          [0, 1].map((u) =>
            flight
              .filter((row) => row[7] === k && (row[0] < 60 ? 0 : 1) === u)
              .sort((a, b) => a[1] - b[1])[0]
              .map((v) => +v.toFixed(3)),
          ),
        ),
      );
    console.log(
      "Jaw vault",
      flight.length,
      "samples, min clearance, min floor, max span, min facing",
      min(1),
      min(2),
      Math.max(...flight.map((row) => row[3])),
      min(5),
    );
    assert.equal(flight.length, 726);
    assert.ok(min(1) > 0 && min(2) > -0.02, "The Jaw must clear the parapet and land on the street");
    assert.ok(min(5) > 0.9, "Keep the Jaw facing its target throughout the bank");
    for (const [n, , , span, , , roll] of flight) {
      if (n === 60) assert.ok(span > 8 && roll > 0.72, "Spread claws at the apex");
      if (n === 0 || n === 120) assert.ok(span < 4.5 && roll === 0, "Recover the four-point stance");
    }
    const counters = out.flatMap((o) => o.commanded);
    const replies = [...out.map((o) => o.reply), await p.evaluate(() => window.roaming)];
    const worstCommand = counters.slice().sort((a, b) => b[0] - a[0])[0];
    console.log(
      counters.length,
      "commanded cuts. Largest miss, separation, wing, index, tier, form",
      worstCommand,
    );
    if (process.env.STATS) console.table(replies);
    assert.ok(
      counters.length === 128 && counters.every((v) => v[0] < 0.015 && v[1] > 0.859),
      "Counter contact",
    );
    assert.ok(
      replies.every(
        (v) =>
          v.n === 102 &&
          !v.before &&
          !v.after &&
          !v.skipped &&
          v.minGap < 0.02 &&
          v.reach > 0.13 &&
          v.recovered < 0.016,
      ),
      "Missing or detached counterattack",
    );
    const fingers = out[2].digits;
    const extent = (idx) => [
      Math.min(...fingers.map((v) => v[idx])),
      Math.max(...fingers.map((v) => v[idx])),
    ];
    console.log("Climb finger spread, contact error, and reach", extent(0), extent(1), extent(2));
    assert.equal(fingers.length, 50);
    assert.ok(
      fingers.every(
        ([spread, error, reach]) => spread > 0.99 && Math.abs(error) < 0.005 && reach > 0.67,
      ),
      "Hands must spread and make contact with the upper blocks",
    );
    (await p.evaluate(() => window.climb)).forEach((data, j) =>
      fs.writeFileSync("/private/tmp/handhold" + j + ".jpg", Buffer.from(data.split(",")[1], "base64")),
    );
    assert.deepEqual(errors, []);
    if (process.env.STATS)
      console.table(out.map(({ i, tris, calls, seen, size }) => ({ i, tris, calls, seen, size })));
    const mismatch = Math.max(...out[6].velocity.map(([d]) => d));
    console.log("Max velocity difference at release", mismatch);
    assert.ok(mismatch < 0.035, "Discontinuous release velocity");
    for (const { i, planting: samples } of out.slice(4, 6)) {
      const floor = samples.map(([t, l, r]) => Math.min(l, r));
      console.log("Forelimb contact", i, Math.min(...floor), Math.max(...floor));
      assert.ok(
        floor.every((h) => h > -0.004 && h < 0.004),
        "A weight-bearing hand lifted during attack or patrol",
      );
    }
    console.log("Kick contacts", out[0].tips, "Pitch release drift", out[6].releases);
    for (const v of out) {
      if (v.raised.length) {
        if (process.env.STATS) console.log("Open gate", v.i, v.raised);
        assert.ok(
          v.raised.every(
            ([bottom, top, reach]) =>
              bottom >= 8 && bottom < 9.3 && top > 9 && reach >= -28.742 && reach < -28,
          ),
          "Strike misses the lintel over the open gate",
        );
      }
      if (process.env.ARC && v.arc.length)
        console.log(
          "arc " + v.i,
          JSON.stringify(
            v.arc.filter((a) => a[0] % 2 === 0),
            (_, x) => (typeof x === "number" ? +x.toFixed(2) : x),
          ),
        );
      if (process.env.STATS && v.contacts.length)
        console.log(
          "contact " + v.i,
          JSON.stringify(v.contacts, (_, x) => (typeof x === "number" ? +x.toFixed(2) : x)),
        );
      for (const span of v.contacts) {
        assert.ok(span.eye[2] < -32, "Keep the camera outside the gatehouse");
        const goal = v.i === 7 ? 10.715 : v.i === 3 ? -27.32 : -28.26;
        const tip = v.i === 7 ? span.bottom : span.near;
        assert.ok(
          Math.abs(tip - goal) < 0.084,
          "Contact drift at the facade, form " + v.i + " at " + tip,
        );
        if (v.i === 7)
          assert.ok(Math.abs(span.center[0] - 11) < 0.05 && Math.abs(span.center[2] + 27) < 0.62);
      }
      if (v.i === 3) {
        const strike = v.arc.find(([k]) => k === 0);
        assert.ok(strike[1] > -27.49 && strike[1] < -27.06, "Shoulder does not meet gate");
        assert.ok(
          v.arc.every(([k, z, left, right]) => z <= strike[1] + 0.013 && Math.max(left, right) < -28.61),
          "Tuck both arms behind the leading shoulder",
        );
      }
      if (v.i === 7)
        assert.ok(
          v.arc.every(([k, y, z]) => z < -28.32 || y > 10.567),
          "Hammer dips into the stone on contact",
        );
      assert.ok(
        Math.abs(v.seen - v.size) < 0.03,
        "Heel-to-crown height mismatch in " +
          v.i +
          " measured " +
          v.seen +
          "m instead of " +
          v.size +
          "m",
      );
      if (![3, 6].includes(v.i)) {
        assert.ok(v.waist < 0.00001, "Pelvis separates from waist on " + v.i);
        assert.equal(v.skins, [4, 5].includes(v.i) ? 4 : 5, "Every exposed elbow and knee must bend");
        assert.ok(v.split < 0.00001, "Surface split on joint of " + v.i);
      }
      if (v.i === 5) {
        assert.deepEqual(v.cases.sizes, [6, 6, 6, 6, 0, 6]);
        assert.ok(v.cases.pause < 1e-7 && v.cases.turn < 1e-7, "Detached supplies followed the Cart");
        assert.ok(
          v.cases.drop > 0.36 && v.cases.floor.every((h) => h >= 0.42 && h < 0.455),
          "Landed barrel centers " + v.cases.floor,
        );
      }
      if (![4, 7].includes(v.i))
        assert.ok(v.voice[0] > 0.067 && v.voice[1] === 0, "Lip motion in " + v.i + ": " + v.voice);
      if (v.i === 7) {
        console.log("Largest hand drift during 360 War Hammer samples", v.grip);
        assert.ok(v.twist > 0.9999, "The handle must run along the hand");
        assert.ok(v.grip < 0.013, "Both hands should hold the construct");
      }
      if (v.i === 6)
        assert.ok(
          v.curls.every(([grip, empty]) => grip > 0.98 && empty < 0.01),
          "The rock must leave the fingers",
        );
      if (v.i === 4)
        assert.ok(v.jaw[1] > 0.66 && v.jaw[0] === v.jaw[2], "Jaw must snap shut on contact");
      assert.ok(
        v.tips.every(([x, y, z]) => z > -28.6 && z < -26.7 && y > 0 && y < 8 && Math.abs(x) < 4),
        "Kick misses the gate " + v.tips,
      );
      assert.ok(
        v.releases.every((d) => d < 0.12),
        "Ball disconnects on release " + v.releases,
      );
      assert.ok(
        v.palms.every((e) => e < 0.055),
        "Palm drift at the rampart edge in " + v.i + ": " + v.palms,
      );
      if ([1, 2, 4, 6].includes(v.i))
        assert.ok(
          v.wind > 0.42 && v.wind < 1,
          "Hair must lift during movement, with anchored roots in " + v.i,
        );
      assert.ok(v.deterministic, "Repeated swipe pose drift in " + v.i);
      assert.ok(v.feet[0] > 0.3 && v.feet[1] < 0.49, "Unplanted hind feet in " + v.i);
      assert.ok(
        v.floor.every((y) => Math.abs(y) < 0.046),
        "Unplanted claws in " + v.i + ": " + v.floor,
      );
      assert.ok(v.tris < 260000 && v.calls < 65, "Exceeded actor geometry budget in " + v.i);
    }
    console.log(
      "Eight rigs × 40 walking samples and repeatable swipes passed. Quadruped ground error:",
      ...out.slice(4, 6).map((v) => Math.max(...v.floor.map(Math.abs)).toFixed(3)),
    );
  } finally {
    await b.close();
    fs.unlinkSync(path);
  }
})();
