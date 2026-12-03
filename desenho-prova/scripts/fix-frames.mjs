// usage: node scripts/fix-frames.mjs <outDir> <framesFile> [shard] [nShards]
// rerenders individual frames as PNG stills (1080x1920), reusing one browser
import fs from "node:fs"; import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
const [outDir, file, shard = "0", n = "1"] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const frames = fs.readFileSync(file, "utf8").split(/[\s,]+/).filter(Boolean).map(Number).filter((_, i) => i % Number(n) === Number(shard));
const browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const chromiumOptions = { gl: "angle" };
const serveUrl = process.env.SERVE || await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: process.env.COMP || "Prova3D", browserExecutable, chromiumOptions });
let browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
for (const f of frames) {
  const t0 = Date.now();
  const outPng = `${outDir}/f_${String(f).padStart(4, "0")}.png`;
  if (fs.existsSync(outPng) && fs.statSync(outPng).size > 10000) continue; // retoma depois de reinício
  for (let k = 0; k < 3; k++) {
    try {
      await renderStill({ composition, serveUrl, frame: f, output: outPng + ".tmp.png", imageFormat: "png", puppeteerInstance: browser,
        browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
      fs.renameSync(outPng + ".tmp.png", outPng);
      break;
    } catch (e) { console.log("retry", f, String(e).slice(0, 200)); try { await browser.close({ silent: true }); } catch {} browser = await openBrowser("chrome", { browserExecutable, chromiumOptions }); }
  }
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
await browser.close({ silent: true });
