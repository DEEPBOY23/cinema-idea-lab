// Maquettes de la visite guidée (?visite) : quelques étapes, ordinateur + téléphone.
// Usage : npm run build && node scripts/visit-shots.mjs "<dossier de sortie>"
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'visite';
const PORT = 4191;
const BASE = `http://localhost:${PORT}/`;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Étapes capturées (numéros de la visite complète, à partir de 1).
const SHOTS = (process.env.STEPS ?? '1,2,5,8,10,13,16,17').split(',').map(Number);

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const profile = mkdtempSync(join(tmpdir(), 'cil-visit-'));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile, args: ['--no-first-run', '--hide-scrollbars', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
try {
  for (const [device, vp] of [['ordinateur', { width: 1440, height: 900 }], ['telephone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(`[${device}] ${e.message}`));
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.setViewport(vp);
    await page.goto(BASE + '?visite#/', { waitUntil: 'networkidle0' });
    await wait(2500);
    if (!(await page.$('.tour-bubble'))) { await page.evaluate(() => window.dispatchEvent(new CustomEvent('cil-tour-open', { detail: 'all' }))); await wait(800); }
    mkdirSync(join(OUT, device), { recursive: true });
    let cur = 1;
    for (const n of SHOTS) {
      while (cur < n) {
        const next = await page.$('.tour-foot .btn.primary');
        if (!next) break;
        await next.click(); cur++; await wait(cur === n ? 1400 : 350);
      }
      await page.screenshot({ path: join(OUT, device, `etape-${String(n).padStart(2, '0')}.png`) });
      console.log(device, n);
    }
    // Pastilles « i » (hors visite guidée)
    const shot = async (name) => { await page.screenshot({ path: join(OUT, device, name + '.png') }); console.log(device, name); };
    await page.click('[aria-label="Fermer la visite"]').catch(() => {});
    await page.evaluate(() => { location.hash = '/'; window.scrollTo(0, 0); }); await wait(1500);
    await shot('pastilles-accueil');
    if (device === 'telephone') {
      await page.click('.tabbar > button:last-of-type'); await wait(1200);
      await shot('menu-plus');
      const dot = await page.$('.info-dot[aria-label*="Ressources"]'); if (dot) { await dot.click(); await wait(700); }
      await shot('menu-plus-explication');
      await page.mouse.click(5, 5); await page.keyboard.press('Escape'); await wait(300);
      await page.evaluate(() => { location.hash = '/ideas'; }); await wait(1500);
    } else {
      await page.evaluate(() => { location.hash = '/ideas'; }); await wait(1500);
    }
    const d2 = await page.$('.info-dot[aria-label*="Une carte"]'); if (d2) { await d2.click(); await wait(700); }
    await shot('pastille-carte');
    await page.mouse.click(5, 5); await wait(300);
    // Bouton « ? » sur l'écran Créer, après une génération simulée
    await page.click('[aria-label="Fermer la visite"]').catch(() => {});
    await page.evaluate(() => { location.hash = '/creer'; });
    await wait(1200);
    const gen = await page.$$('.btn.primary');
    for (const b of gen) { if ((await b.evaluate((e) => e.textContent)).includes('Générer')) { await b.click(); break; } }
    await wait(2600);
    await page.click('.tour-help');
    await wait(1400);
    await page.screenshot({ path: join(OUT, device, 'aide-creer.png') });
    console.log(device, 'aide-creer');
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
  rmSync(profile, { recursive: true, force: true });
  console.log(errors.length ? 'ERREURS :\n' + errors.join('\n') : 'Aucune erreur JS.');
}
