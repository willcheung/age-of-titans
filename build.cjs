const fs = require("fs");
const js = require("esbuild").buildSync({
  entryPoints: ["main.js"],
  bundle: true,
  loader: { ".png": "dataurl", ".jpg": "dataurl" },
  minify: true,
  write: false,
}).outputFiles[0].text;
let html = fs
  .readFileSync("shell.html", "utf8")
  .replace("/*CSS*/", () => fs.readFileSync("style.css", "utf8"))
  .replace("/*JS*/", () => js);
for (const [name, w] of [
  ["cinzel", 700],
  ["barlow-condensed", 600],
])
  html = html.replace(
    name + ".woff2",
    "data:font/woff2;base64," +
      fs
        .readFileSync(
          "node_modules/@fontsource/" + name + "/files/" + name + "-latin-" + w + "-normal.woff2",
        )
        .toString("base64"),
  );
const output = process.argv.includes("--stage") ? "stage.html" : "index.html";
const scratch = output + ".tmp-" + process.pid;
fs.writeFileSync(scratch, html);
fs.appendFileSync(scratch, "\n<!--\n" + fs.readFileSync("LICENSES.txt", "utf8") + "\n-->");
fs.renameSync(scratch, output);
