// usage: node scripts/capa-stills.mjs <outDir> <Comp,Comp,...> [scale]  (bundles once; frame 0 of each cover composition)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const [dir, comps, scale = "0.5"] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const browserExecutable = process.env.CHROME || "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = JSON.parse(process.env.PROPS || '{"audio":false,"clean":true}');
for (const id of comps.split(",")) {
  const t0 = Date.now();
  const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions, inputProps });
  await renderStill({ composition, serveUrl, frame: 0, output: `${dir}/${id}.jpg`, imageFormat: "jpeg", jpegQuality: 92, scale: Number(scale), inputProps,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
  console.log("still", id, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
fs.rmSync(serveUrl, { recursive: true, force: true });
