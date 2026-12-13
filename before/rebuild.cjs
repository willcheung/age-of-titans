// The unmodified historical sources are archived, including their own tests.
// Images, fonts and dependencies are shared with the main game. Always check
// the reference binary before generating a variant from these files.
const fs = require("node:fs");
const { join, resolve } = require("node:path");
const { tmpdir } = require("node:os");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const base = resolve(__dirname, "..");
const solo = join(base, "solo");
const dir = fs.mkdtempSync(join(tmpdir(), "last-wall-before-"));
const hash = "505581466697c4760e29c97e1c6d93ad80c791a7d2ae951f10483a6028cbf410";
const digest = (x) => createHash("sha256").update(x).digest("hex");
const run = (script) => execFileSync(process.execPath, [script], { cwd: dir, stdio: "inherit" });
const change = (file, edits) => {
  const src = join(dir, file);
  let txt = fs.readFileSync(src, "utf8");
  for (const [from, to] of edits) {
    const next = txt.replace(from, to);
    if (txt === next) throw Error("Archive mismatch in " + file + " at " + from);
    txt = next;
  }
  fs.writeFileSync(src, txt);
};
try {
  execFileSync("tar", ["-xzf", join(__dirname, "source.tar.gz"), "-C", dir]);
  const assets = join(base, "assets");
  for (const file of fs.readdirSync(assets)) {
    if (
      /\.png$/.test(file) ||
      /^map\d\.jpg$/.test(file) ||
      file === "textures"
    )
      fs.symlinkSync(join(assets, file), join(dir, file));
  }
  for (const file of ["node_modules", "LICENSES.txt"])
    fs.symlinkSync(join(base, file), join(dir, file));
  run("build.cjs");
  const original = fs.readFileSync(join(dir, "index.html"));
  if (digest(original) !== hash)
    throw Error("The rebuilt game differs from the archived version. The original was left untouched.");
  if (!fs.existsSync(join(__dirname, "index.html")))
    fs.writeFileSync(join(__dirname, "index.html"), original);
  if (digest(fs.readFileSync(join(__dirname, "index.html"))) !== hash)
    throw Error("Existing Before edition differs from the reference checksum.");
  console.log("Archived game verified", hash);
  if (process.argv.includes("--test")) {
    execFileSync(process.execPath, [join(__dirname, "compatibility.mjs"), dir], {
      cwd: base,
      stdio: "inherit",
    });
  }
  // This is an alternate ruleset for comparison, never substituted for the archive.
  change("sim.mjs", [
    [/function spawn\(s, i, n\) \{[\s\S]*?\n\}/, "function spawn() {}"],
    [/  if \(s.time >= s.nextPack\) \{[\s\S]*?\n  \}/, ""],
    ['note("Scream · Reinforcements from the west");', 'note("Scream · The climb begins");'],
    ["s.gold += 105;", 's.gold += trained(s, "Bounty") ? 150 : 105;'],
  ]);
  change("main.js", [
    ["last-wall-rts-", "last-wall-solo-"],
    ['<div class="eyebrow">Attack on Titan', '<div class="eyebrow">Solo siege · Special Titans only'],
    ["Forest trails · Smaller packs", "Forest trails · Calm start"],
    ["Fast Titans · Double trade", "Highlands · Double trade"],
    ['if (!s.kills) return ["Hunt a Titan", "hunt"];', ""],
    [
      /'<button data-id="sweep">[\s\S]*?"Hunt nearest<\/button>"/,
      "'<button data-id=\"folio\">Practice</button>'",
    ],
    [/'<button data-horse="lure"[\s\S]*?\n        "<\/button>" \+/, ""],
    ['if (e.code === "KeyX") return mountedOrder("lure");', ""],
    [" · X lures nearby Pure Titans", " · Escort boosts your squad"],
    ["Click a red skull to clear land outside.", "You can build beyond the wall immediately."],
    [" and lets roaming Titans in.", "."],
    [" and <kbd>X</kbd> drops a decoy.", "."],
    [
      "The solid tower ring covers Pure Titans, the dashed ring covers special Titans.",
      "The dashed ring covers special Titans.",
    ],
    [/s.kills \+\s*" Pure Titans defeated/g, '"Special Titans only'],
  ]);
  change("frontier.mjs", [
    ["Scream calls a pack", "Scream"],
    ["Mobile support · Reinforcements", "Endurance · Raids supplies"],
    ["Fast packs · Double trade", "Highlands · Double trade"],
  ]);
  change("campaign.mjs", [
    ["Outrun the packs", "Fortify the highlands"],
    ["Faster packs move through open country. ", ""],
    ["A scream draws Pure Titans from the west.", "A scream marks the start of a climb."],
    ["draws fresh packs and disrupts", "disrupts"],
    ["Recover food and deny that run's reinforcements.", "Recover food."],
    [
      '"Hunt rewards", "Each Pure Titan defeated earns 15 extra gold."',
      '"Siege rewards", "Each special Titan defeated earns 45 extra gold."',
    ],
  ]);
  change("shell.html", [
    ["Attack on Titan · The Last Wall", "Solo Siege · The Last Wall"],
    ["CHANGE MAP", "SOLO SIEGE"],
  ]);
  if (process.argv.includes("--test")) {
    run("drill-test.mjs");
    change("endurance-test.mjs", [["tick(s, 0.1);", "tick(s, 0.1);assert.equal(s.pures.length,0);"]]);
    run("endurance-test.mjs");
  }
  run("build.cjs");
  fs.mkdirSync(solo, { recursive: true });
  fs.copyFileSync(join(dir, "index.html"), join(solo, "index.html"));
  console.log("Built Solo Siege from the archived game");
} finally {
  // Only remove this script's private scratch directory. Never follow shared asset links.
  fs.rmSync(dir, { recursive: true, force: true });
}
