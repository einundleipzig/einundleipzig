import { chromium } from 'playwright';
import { mkdirSync } from 'fs';

const base = 'http://localhost:8080';
const pages = ['/', '/was-ist-gentrifizierung/', '/gentrifizierung-in-leipzig/', '/holbeinstrasse/',
  '/gruenau/', '/gruenau/wgz/', '/buelowviertel/', '/krochsiedlung/'];
mkdirSync('screens', { recursive: true });
const browser = await chromium.launch();

for (const path of pages) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  const failed = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.url()} HTTP ${r.status()}`); });
  let result = {};
  try {
    await page.goto(base + path, { waitUntil: path === '/' ? 'load' : 'networkidle', timeout: 90000 });
    await page.waitForTimeout(2000);
    result = await page.evaluate(() => {
      const players = [...document.querySelectorAll('.video-js')];
      return {
        videojs: window.videojs && videojs.VERSION,
        players: players.length,
        errorsInPlayers: players.filter((p) => p.classList.contains('vjs-error')).length,
        first: players[0] && (() => {
          const r = players[0].getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height), fluid: players[0].classList.contains('vjs-fluid') };
        })(),
      };
    });
    const player = page.locator('.video-js').first();
    if (result.players > 0) {
      await player.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      const slug = path.replace(/\W+/g, '_') || 'home';
      await page.screenshot({ path: `screens/${slug}-before.png` });
      await player.locator('.vjs-big-play-button').click({ timeout: 5000 }).catch((e) => { result.clickError = e.message.split('\n')[0]; });
      result.plays = await page.waitForFunction(() => {
        const v = document.querySelector('.video-js video');
        return v && v.currentTime > 0.3;
      }, null, { timeout: 15000 }).then(() => true, () => false);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `screens/${slug}-playing.png` });
    }
  } catch (e) {
    result.navigationError = e.message.split('\n')[0];
  }
  console.log(JSON.stringify({ path, errors: [...new Set(errors)], failed: [...new Set(failed)].slice(0, 5), result }));
  await page.close();
}
await browser.close();
