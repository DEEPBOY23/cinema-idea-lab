// Maquettes « Tu l'as vu ou pas ? » + Bac → Créer + comparaison de versions, dans la visite (?visite, données d'exemple).
// Usage : npm run build && node scripts/fast-shots.mjs "<dossier de sortie>"
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'fast';
const PORT = 4192;
const BASE = `http://localhost:${PORT}/?visite#`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const profile = mkdtempSync(join(tmpdir(), 'cil-fast-'));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile, args: ['--no-first-run', '--hide-scrollbars'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  ['01-mes-series', '/fast'],
  ['02-serie-scenes', '/fast/demo-fast-vertigo'],
  ['03-serie-confirmer', '/fast/demo-fast-vertigo', '.fast-confirm'],
  ['04-episode-hooks', '/fast/demo-fast-vertigo/sc1'],
  ['05-episode-script', '/fast/demo-fast-vertigo/sc1', '.fast-block'],
  ['06-fiche-idee-bouton', '/ideas/demo-fast-vertigo'],
  ['07-bac-developper', '/bac', 'BAC'],
  ['08-versions-comparer', '/ideas/demo-fast-vertigo', 'VERSIONS'],
];

try {
  for (const [device, vp] of [['ordinateur', { width: 1440, height: 900 }], ['telephone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }]]) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(`[${device}] ${e.message}`));
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.setViewport(vp);
    await page.goto(BASE + '/fast', { waitUntil: 'networkidle0' });
    await wait(2500);
    // Versions de script pour la comparaison (données d'exemple)
    await page.evaluate(async () => {
      const db = globalThis.__cilDb;
      if ((await db.versions.where('[entityId+field]').equals(['demo-fast-vertigo', 'script-assembly']).count()) >= 3) return;
      const V = ['Un mur entier de rouge. Et elle, en vert. Le restaurant est rouge du sol au plafond.', 'Un mur entier de rouge. Et elle, en vert. Tout le restaurant est rouge, elle passe en noir.', 'Rouge partout. Vert sur elle. Tout le restaurant est rouge, elle passe en noir avec une étole verte.'];
      let t = Date.now() - 3 * 3600e3;
      for (const v of V) await db.versions.add({ id: crypto.randomUUID(), entity: 'ideas', entityId: 'demo-fast-vertigo', field: 'script-assembly', value: v, at: (t += 3600e3), device: 'x', reason: 'manual' });
      await db.ideas.update('demo-fast-vertigo', { script: V[2], scriptSource: 'structure', structure: [{ id: 'b1', label: 'Hook', seconds: 5, content: 'x', validated: true }] });
    });
    for (const [name, route, target] of SHOTS) {
      await page.evaluate((r) => { location.hash = r; }, route);
      await wait(1200);
      await page.evaluate(() => window.scrollTo(0, 0));
      if (target === 'VERSIONS') {
        await page.evaluate(async () => {
          const db = globalThis.__cilDb;
          for (const g of [4, 5, 6]) { await db.ideas.update('demo-fast-vertigo', { guideStep: g }); await new Promise((r) => setTimeout(r, 700)); document.querySelectorAll('details').forEach((d) => (d.open = true)); await new Promise((r) => setTimeout(r, 300)); if (document.querySelector('.sv-chip')) break; }
          [...document.querySelectorAll('.sv-chip')][2]?.click();
          await new Promise((r) => setTimeout(r, 300));
          const sel = document.querySelector('.sv-cmp select');
          if (sel) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, '0'); sel.dispatchEvent(new Event('change', { bubbles: true })); }
          await new Promise((r) => setTimeout(r, 300));
          document.querySelector('.sv-panel')?.scrollIntoView({ block: 'center' });
        });
        await wait(500);
      } else if (target) {
        await page.evaluate((sel) => { const el = sel === 'BAC' ? [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Développer dans Créer'))?.closest('.card') : document.querySelector(sel); el?.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); document.querySelector('.main')?.scrollBy?.(0, 0); }, target);
        await wait(500);
      }
      await page.screenshot({ path: join(OUT, `${name}-${device}.png`) });
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
  rmSync(profile, { recursive: true, force: true });
}
console.log(errors.length ? errors.join('\n') : 'OK, aucune erreur JS');
