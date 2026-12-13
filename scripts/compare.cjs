// Serve only the two compiled editions and their local, paired controls.
// Never expose source files, snapshots, parent folders, or the player's saves.
const http = require("node:http"),
  fs = require("node:fs"),
  { join } = require("node:path");
const { serve, defaultPorts } = require("./serve.cjs");
const port = 4176,
  host = "127.0.0.1";
const files = new Map([
  ["/", "scripts/comparison/compare.html"],
  ["/before", "before/index.html"],
  ["/after", "index.html"],
  ["/compare.js", "scripts/comparison/compare.js"],
]);
const clock = `<script>
(()=>{
  const queue=new Map(),scratch=new Map();
  let seq=0;
  Object.defineProperty(window,'localStorage',{value:{
     getItem:k=>scratch.get(k)??null,setItem:(k,v)=>scratch.set(k,String(v)),
     removeItem:k=>scratch.delete(k)
  }});
  scratch.set('last-wall-rts-view',JSON.stringify({lighting:true,shake:false}));
  window.requestAnimationFrame=f=>{queue.set(++seq,f);return seq};
  window.cancelAnimationFrame=n=>queue.delete(n);
  window.pairedFrame=t=>{
    const frame=[...queue.entries()];
    for(const [id,f] of frame){if(queue.delete(id))f(t)}
  };
})();
</script><style>
body dialog.folio,.folio .shelf,.folio .library,.folio .plinth,.folio .viewer {
  display:block!important;inset:0!important;margin:0!important;position:absolute!important;
  width:100%!important;height:100%!important;max-height:none!important;border:0!important;overflow:hidden!important;min-height:0!important
}
.folio :is(.mast,.picks,.entry,.viewTools), body.cinematic dialog{display:none!important}
body dialog.folio::backdrop {background:#121a1e;backdrop-filter:none}
body #world {filter:none!important}
</style>`;
const server = http.createServer((req, res) => {
  if (
    req.headers.host !== host + ":" + server.address().port &&
    req.headers.host !== "localhost:" + server.address().port
  ) {
    res.writeHead(400);
    res.end();
    return;
  }
  if (!["GET", "HEAD"].includes(req.method) || !files.has(req.url)) {
    res.writeHead(404);
    res.end();
    return;
  }
  const edition = req.url === "/before" || req.url === "/after";
  try {
    let data = fs.readFileSync(join(__dirname, "..", files.get(req.url)));
    if (edition) {
      const i = data.indexOf("<body>") + 6;
      if (i < 6) throw Error("Missing game shell");
      data = Buffer.concat([data.subarray(0, i), Buffer.from(clock), data.subarray(i)]);
    }
    res.writeHead(200, {
      "Cache-Control": "no-cache",
      "Content-Type": req.url.endsWith(".js")
        ? "text/javascript; charset=utf-8"
        : "text/html; charset=utf-8",
      "Content-Length": data.length,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  } catch (error) {
    res.writeHead(503);
    res.end("Build both editions first.");
  }
});
// Start missing local editions so the three Play links also work after
// a reboot. Leave any already running edition and its saves alone.
function start(viewer = port, editions = defaultPorts) {
  server.editions = new Map();
  server.listen(viewer, host, () => {
    console.log("Paired practice at http://" + host + ":" + server.address().port + "/");
    for (const [name, address] of Object.entries(editions)) {
      const game = serve(name, address);
      server.editions.set(name, game);
      game.on("error", (error) => {
        if (error.code !== "EADDRINUSE") throw error;
        console.log("Port " + address + " is in use. Leaving its existing server alone.");
      });
      server.once("close", () => {
        if (game.listening) game.close();
      });
    }
  });
  return server;
}
if (require.main === module) start();
module.exports = start;
