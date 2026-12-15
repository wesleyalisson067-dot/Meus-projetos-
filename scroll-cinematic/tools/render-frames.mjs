/**
 * Renderiza a cena procedural em sequências de imagens WebP.
 *
 *   public/frames/desktop/0001.webp ... (16:9, para telas largas)
 *   public/frames/mobile/0001.webp  ... (9:16, para celulares)
 *   .cache/macro/0001.webp          ... (fonte do vídeo da seção "macro")
 *
 * Uso: npm run frames   (opcional: FRAMES=160 npm run frames)
 * Para usar sua própria animação, basta substituir os arquivos nessas pastas
 * mantendo a numeração e ajustar src/config.js.
 */
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Playwright pode estar instalado globalmente; require() resolve nos dois casos.
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COUNT = Number(process.env.FRAMES || 180);

const SETS = [
  { name: 'desktop', w: 1600, h: 900, variant: 'hero', count: COUNT, quality: 0.72 },
  { name: 'mobile', w: 720, h: 1280, variant: 'hero', count: COUNT, quality: 0.72 },
  // fonte do vídeo: fica em .cache/ (não é servida), qualidade alta para o encoder
  { name: 'macro', w: 1600, h: 900, variant: 'macro', count: 150, quality: 0.92, dir: '.cache/macro' },
];

const sceneSrc = await readFile(path.join(root, 'tools/scene.js'), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<canvas id="c"></canvas>');
await page.addScriptTag({ content: sceneSrc });

for (const set of SETS) {
  const dir = path.join(root, set.dir || path.join('public/frames', set.name));
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  let bytes = 0;
  for (let i = 0; i < set.count; i++) {
    const t = i / (set.count - 1);
    const dataUrl = await page.evaluate(({ w, h, t, variant, quality }) => {
      const c = document.getElementById('c');
      c.width = w;
      c.height = h;
      window.drawScene(c.getContext('2d'), w, h, t, variant);
      return c.toDataURL('image/webp', quality);
    }, { ...set, t });
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    bytes += buf.length;
    await writeFile(path.join(dir, String(i + 1).padStart(4, '0') + '.webp'), buf);
  }
  console.log(`${set.name}: ${set.count} frames, ${(bytes / 1e6).toFixed(1)} MB`);
}
await browser.close();
