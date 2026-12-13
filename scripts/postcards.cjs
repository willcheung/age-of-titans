// Capture the campaign selector artwork directly from each Three.js environment.
const { chromium } = require("playwright"),
  fs = require("fs");
(async () => {
  const js = require("esbuild").buildSync({
    stdin: {
      resolveDir: require("node:path").resolve(__dirname, "../src"),
      contents: `
import {renderWorld} from "./atmosphere.js";
import {loaded,scene,camera,r,biome,building,walls} from './world.js';
import {fresh} from './sim.mjs';
import {position} from './frontier.mjs';
for(const [k,t] of Object.entries(fresh().plots)){let {x,z}=position(k);building(scene,t,x,z);}
loaded.then(()=>window.take=i=>{
 biome(i);walls[2].visible=false;
 const [x,y,z,cx,cy,cz]=[[15,21,48,-2,8,-6],[-14,18,41,4,10,-5],[22,17,45,-7,9,-8]][i];
 camera.position.set(x,y,z);camera.lookAt(cx,cy,cz);
 renderWorld(r,scene,camera);
 return r.domElement.toDataURL('image/jpeg',.94).split(',')[1]
});
`,
    },
    bundle: true,
    loader: { ".png": "dataurl" },
    minify: true,
    write: false,
  }).outputFiles[0].text;
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    let p = await b.newPage({ viewport: { width: 850, height: 1024 } });
    p.on("pageerror", console.error);
    await p.addScriptTag({ content: js });
    await p.waitForFunction(() => !!window.take);
    await p.waitForTimeout(600);
    for (let i = 0; i < 3; i++)
      fs.writeFileSync(
        "assets/map" + i + ".jpg",
        Buffer.from(await p.evaluate((i) => window.take(i), i), "base64"),
      );
  } finally {
    await b.close();
  }
})();
