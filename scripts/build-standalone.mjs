import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const dist = join(root, "crazygames-single");
const work = join(root, ".cg-build");

rmSync(dist, { recursive: true, force: true });
rmSync(work, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
mkdirSync(work, { recursive: true });

console.log("1/4 bundling JS with bun...");
execSync(
  `bun build src/standalone/main.tsx --outdir ${work} --target browser --minify --format esm`,
  { cwd: root, stdio: "inherit" },
);
const jsFile = join(work, "main.js");
if (!existsSync(jsFile)) throw new Error("bundle not produced");

console.log("2/4 compiling CSS with tailwind...");
const postcss = (await import("postcss")).default;
const tw = (await import("@tailwindcss/postcss")).default;
const cssInput = readFileSync(join(root, "src/app/globals.css"), "utf8");
const cssOut = await postcss([tw()]).process(cssInput, {
  from: join(root, "src/app/globals.css"),
  to: join(work, "style.css"),
});
writeFileSync(join(work, "style.css"), cssOut.css);
console.log("   style.css written");

console.log("3/4 assembling single index.html...");
const js = readFileSync(jsFile, "utf8").replace(/<\/script>/gi, "<\\/script>");
const css = readFileSync(join(work, "style.css"), "utf8");

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
<meta name="description" content="Cricket 26 - time your shots, place the ball in the gaps and run hard in this browser cricket game." />
<meta name="theme-color" content="#071018" />
<title>Cricket 26</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%8F%8F%3C/text%3E%3C/svg%3E" />
<style>
${css}
html,body{margin:0;padding:0;height:100%;overflow:hidden;background:#071018;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}
#root{height:100%}
</style>
</head>
<body>
<div id="root"></div>
<script type="module">
${js}
</script>
</body>
</html>
`;

writeFileSync(join(dist, "index.html"), html);
console.log(`   index.html: ${(html.length / 1024).toFixed(0)} KB`);
console.log("4/4 done ->", dist);
