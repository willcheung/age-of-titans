// Only expose the self-contained build on the loopback interface. No directory listing.
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  zlib = require("node:zlib");
const defaultPorts = { main: 4173, before: 4174, solo: 4175 };
function serve(edition, port = defaultPorts[edition]) {
  if (!["before", "solo", "main"].includes(edition)) throw Error("Choose main, before or solo");
  const page = path.join(__dirname, "..", edition === "main" ? "" : edition, "index.html");
  let stamp, plain, gzip;
  const server = http.createServer((req, res) => {
    if (!["HEAD", "GET"].includes(req.method)) {
      res.writeHead(405);
      return res.end();
    }
    const location = req.url.split("?")[0];
    if (location === "/favicon.ico") {
      res.writeHead(204);
      return res.end();
    }
    if (location !== "/" && location !== "/index.html") {
      res.writeHead(404);
      return res.end("Not found");
    }
    try {
      const updated = fs.statSync(page).mtimeMs;
      if (stamp !== updated) {
        const data = fs.readFileSync(page);
        const zipped = zlib.gzipSync(data, { level: 2 });
        plain = data;
        gzip = zipped;
        stamp = updated;
      }
      const useZip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
      const body = useZip ? gzip : plain;
      const headers = {
        "Content-Type": "text/html; charset=utf-8",
        Vary: "Accept-Encoding",
        "Cache-Control": "no-cache",
        "Content-Length": body.length,
        "X-Content-Type-Options": "nosniff",
        ETag: '"' + stamp + "-" + body.length + '"',
      };
      if (req.headers["if-none-match"] === headers.ETag) {
        res.writeHead(304);
        return res.end();
      }
      if (useZip) headers["Content-Encoding"] = "gzip";
      res.writeHead(200, headers);
      res.end(req.method === "HEAD" ? undefined : body);
    } catch (e) {
      res.writeHead(503);
      res.end("Run npm run build from the game root first.");
    }
  });
  return server.listen(port, "127.0.0.1", () =>
    console.log("Age of Titans (" + edition + ") at http://127.0.0.1:" + server.address().port + "/"),
  );
}
if (require.main === module)
  serve(process.argv[2] || "main", process.env.PORT ? Number(process.env.PORT) : undefined);
module.exports = { serve, defaultPorts };
