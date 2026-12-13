// Only expose the self-contained build on the loopback interface. No directory listing.
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  zlib = require("node:zlib");
const page = path.join(__dirname, "index.html");
let stamp, plain, gzip;
const port = Number(process.env.PORT || 4173);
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
    res.end("Run npm run build in last-wall first.");
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("The Last Wall at http://127.0.0.1:" + server.address().port + "/"),
);
