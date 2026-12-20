import { chromium } from 'playwright';

const base = 'http://localhost:8080';
const pages = ['/', '/was-ist-gentrifizierung/', '/gentrifizierung-in-leipzig/', '/holbeinstrasse/',
  '/gruenau/', '/buelowviertel/', '/krochsiedlung/', '/data/', '/blog/', '/about/'];
const browser = await chromium.launch();

for (const path of pages) {
  const page = await browser.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.url()} HTTP ${r.status()}`); });

  let result;
  try {
    await page.goto(base + path, { waitUntil: path === '/' ? 'load' : 'networkidle', timeout: 90000 });
    if (path === '/') await page.waitForTimeout(3000);
    result = await page.evaluate(() => ({
      jquery: window.jQuery && jQuery.fn.jquery,
      quicksand: !!(window.jQuery && jQuery.fn.quicksand),
      bootstrapModal: !!(window.jQuery && jQuery.fn.modal),
      d3: window.d3 && d3.version,
      d3queue: !!(window.d3 && d3.queue),
      leaflet: window.L && L.version,
      leafletMaps: document.querySelectorAll('.leaflet-container').length,
      leafletTiles: document.querySelectorAll('.leaflet-tile-loaded').length,
      svgs: document.querySelectorAll('svg').length,
      c3charts: document.querySelectorAll('.c3').length,
      videos: document.querySelectorAll('.video-js').length,
      lightboxLinks: document.querySelectorAll('[data-toggle="lightbox"]').length,
    }));

    if (path === '/') {
      const visible = () => page.locator('.ourHolder li.item').count();
      const before = await visible();
      await page.click('#filterOptions a.geschichten');
      await page.waitForTimeout(1500);
      const geschichten = await visible();
      await page.click('#filterOptions a.wissenschaft');
      await page.waitForTimeout(1500);
      result.quicksandFilter = { before, geschichten, wissenschaft: await visible() };
    }

    if (result.lightboxLinks > 0) {
      await page.locator('[data-toggle="lightbox"]').first().click();
      result.lightboxOpens = await page.locator('.modal.in, .ekko-lightbox.in').first()
        .waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
    }
  } catch (e) {
    result = { navigationError: e.message.split('\n')[0] };
  }
  console.log(JSON.stringify({ path, errors: [...new Set(errors)], failed: [...new Set(failed)].slice(0, 8), result }));
  await page.close();
}
await browser.close();
