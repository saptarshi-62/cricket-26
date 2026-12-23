import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, cpSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const out = join(root, "out");
const dist = join(root, "crazygames-upload");

// ---------- 1. the single-file build (preferred for CrazyGames) ----------
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const single = join(root, "crazygames-single", "index.html");
if (!existsSync(single)) {
  console.log("building standalone...");
  execSync("bun run scripts/build-standalone.mjs", { cwd: root, stdio: "inherit" });
}
cpSync(single, join(dist, "index.html"));
console.log("crazygames-upload/index.html  <- standalone single file");

// ---------- 2. the Next static export (multi-file fallback) ----------
const multi = join(root, "crazygames-multi");
rmSync(multi, { recursive: true, force: true });
mkdirSync(multi, { recursive: true });
if (!existsSync(out)) {
  console.log("building next export...");
  execSync("bun run build", { cwd: root, stdio: "inherit" });
}
cpSync(out, multi, { recursive: true });
// relative asset paths so it works from any sub-folder
for (const file of ["index.html", "404.html"]) {
  const p = join(multi, file);
  if (!existsSync(p)) continue;
  let html = readFileSync(p, "utf8");
  html = html.replace(/(src|href)="\/_next\//g, '$1="./_next/');
  html = html.replace(/(src|href)="\/(?!_next)/g, '$1="./');
  writeFileSync(p, html);
}
console.log("crazygames-multi/index.html   <- next static export (fallback)");

// ---------- 3. zips with index.html at the root ----------
for (const [dir, zip] of [
  [dist, "cricket26-crazygames.zip"],
  [multi, "cricket26-crazygames-multi.zip"],
]) {
  const zipPath = join(root, zip);
  rmSync(zipPath, { force: true });
  execSync(`zip -rq "${zipPath}" .`, { cwd: dir });
  console.log("zip:", zip);
}
