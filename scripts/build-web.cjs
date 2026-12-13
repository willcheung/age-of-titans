// Web distribution. The offline build continues to embed the original artwork.
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const sharp = require("sharp");

const url = "https://age-of-titans.vibecodingdad.com/";
const read = (file) => fs.readFileSync(file, "utf8");
const root = path.join(__dirname, "..");
const outdir = path.join(root, "dist");
const description =
  "Build your empire, send scouts beyond the walls and defend your city from waves of Titans in this free 3D strategy fan game.";

const textures = {
  name: "game-textures",
  setup(build) {
    build.onResolve(
      { filter: /\.(png|jpg)$/ },
      ({ path: file, resolveDir }) => ({
        path: path.resolve(resolveDir, file.replace(/\.(png|jpg)$/, ".webp")),
        pluginData: path.resolve(resolveDir, file),
        namespace: "art",
      }),
    );
    build.onLoad(
      { filter: /.*/, namespace: "art" },
      async ({ pluginData: source }) => {
        // Preserve the dimensions, UV coordinates and alpha of every atlas.
        const quality = /meadow|tree|sky/.test(path.basename(source)) ? 87 : 93;
        const contents = await sharp(source)
          .webp({ quality, alphaQuality: 100, effort: 5, smartSubsample: true })
          .toBuffer();
        return { contents, loader: "file" };
      },
    );
  },
};
async function buildGame() {
  process.chdir(root);
  // A local rebuild must not keep stale versions of the hashed game bundle.
  fs.rmSync(path.join(outdir, "assets"), { recursive: true, force: true });
  const result = await esbuild.build({
    entryPoints: ["src/main.js"],
    outdir,
    entryNames: "assets/[name]-[hash]",
    assetNames: "assets/[name]-[hash]",
    publicPath: "/",
    bundle: true,
    minify: true,
    metafile: true,
    plugins: [textures],
  });
  const files = Object.entries(result.metafile.outputs);
  const asset = (name) => {
    const entry = files.find(([f]) => path.basename(f).startsWith(name + "-"));
    if (!entry) throw Error("Missing web asset " + name);
    return "/" + path.relative(outdir, entry[0]).split(path.sep).join("/");
  };
  let css = read("src/style.css");
  for (const [family, weight] of [
    ["cinzel", 700],
    ["barlow-condensed", 600],
  ]) {
    const font = fs.readFileSync(
      "node_modules/@fontsource/" +
        family +
        "/files/" +
        family +
        "-latin-" +
        weight +
        "-normal.woff2",
    );
    css = css.replace(
      family + ".woff2",
      "data:font/woff2;base64," + font.toString("base64"),
    );
  }
  const cover = "cover.webp";
  for (const file of [cover, "age-of-titans.gif"])
    fs.copyFileSync(path.join("public", file), path.join(outdir, file));
  fs.copyFileSync("LICENSES.txt", path.join(outdir, "LICENSES.txt"));
  const meta = [
    '<link rel="canonical" href="' + url + '">',
    '<meta name="description" content="' + description + '">',
    '<meta name="theme-color" content="#171f22">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="Age of Titans">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + url + cover + '">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="750">',
    '<meta property="og:image:alt" content="The Colossal Titan towers over the north gate at sunset.">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<link rel="preload" as="script" href="' + asset("main") + '">',
    ...["map0", "map1", "map2", "sky", "atlas", "meadow", "tree"].map(
      (name) =>
        '<link rel="preload" as="image" ' +
        (name.startsWith("map") ? "" : 'crossorigin="anonymous" ') +
        'href="' +
        asset(name) +
        '">',
    ),
  ].join("\n");
  const entry = '<script src="' + asset("main") + '" defer></script>';
  const html = read("src/shell.html")
    .replace("</title>", () => "</title>\n" + meta)
    .replace(
      "/*CSS*/",
      () => esbuild.transformSync(css, { loader: "css", minify: true }).code,
    )
    .replace("<body>", () => "<body>\n" + read("src/web-start.html"))
    .replace("<script>/*JS*/</script>", () => entry);
  if (!html.includes(entry) || !html.includes('id="startup"'))
    throw Error("Unexpected HTML shell");
  fs.writeFileSync(path.join(outdir, "index.html"), html);
  const size = files.reduce(
    (total, [, item]) => total + item.bytes,
    Buffer.byteLength(html),
  );
  console.log(
    "Web game · " +
      files.length +
      " hashed assets · " +
      (size / 1048576).toFixed(2) +
      " MiB",
  );
}
buildGame().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
