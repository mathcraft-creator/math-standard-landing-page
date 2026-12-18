// Edge check for the shared design layer on every page: global bar, one font, no overflow, working links.
//   PLAYWRIGHT_MODULE=<path> node tests/browser-site-chrome-check.cjs [baseUrl]
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('./curriculum-server.cjs');
const out = path.resolve(__dirname, '..', 'output', 'playwright', 'site-chrome');
fs.mkdirSync(out, { recursive: true });
const pages = [
  ['/', 'home'], ['/elementary/', 'elementary'], ['/middle/', 'middle'], ['/news/', 'news'],
  ['/news/2026-12-16-pre-middle1-briefing/', 'news'], ['/blog/', 'blog'], ['/curriculum', 'curriculum'],
  ['/curriculum/', 'curriculum'], ['/curriculum/planner/', 'planner'], ['/recommend/', 'recommend'],
  ['/jungsi/', 'jungsi'], ['/rural/', 'rural'], ['/schools/pungyang-middle/', null],
  ['/exams/pungyang-middle/2026-g3-s1-final/', null]
];

(async () => {
  let server, base = process.argv[2];
  if (!base) { server = createServer().listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`; }
  const browser = await chromium.launch({ channel: 'msedge' });
  const results = [];
  const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); if (!ok || process.env.VERBOSE) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
  const linkStatus = new Map();
  try {
    for (const width of [390, 1280]) {
      const ctx = await browser.newContext({ viewport: { width, height: 860 } });
      const page = await ctx.newPage();
      for (const [url, current] of pages) {
        const errors = [];
        const onError = e => errors.push(e.message);
        page.on('pageerror', onError);
        await page.goto(base + url);
        await page.waitForLoadState('networkidle').catch(() => {});
        const label = `${width} ${url}`;
        const bar = page.locator('.gbar');
        check(`${label} one global bar at the top`, await bar.count() === 1 && (await bar.boundingBox()).y === 0);
        const active = await page.locator('.gbar [aria-current="page"]').allTextContents();
        if (current) check(`${label} current menu`, active.length === 1, active.join(','));
        const fonts = await page.evaluate(() => [...new Set([...document.querySelectorAll('h1, h2, p, button, a, td, input')].map(e => getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, '')))]);
        check(`${label} one font`, fonts.length === 1 && fonts[0] === 'Noto Sans KR', fonts.join(','));
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        check(`${label} no horizontal overflow`, over <= 0, `${over}px`);
        check(`${label} script errors`, errors.length === 0, errors.join(' | '));
        if (width === 1280) {
          for (const href of await page.locator('.gbar a[href]').evaluateAll(as => as.map(a => a.href))) {
            if (!href.startsWith('http://127.0.0.1') && !href.startsWith(base)) continue;
            if (!linkStatus.has(href)) linkStatus.set(href, (await page.request.get(href)).status());
            check(`${label} link ${new URL(href).pathname}`, linkStatus.get(href) === 200, String(linkStatus.get(href)));
          }
        }
        await page.screenshot({ path: path.join(out, `${(url.replace(/\//g, '_').replace(/^_|_$/g, '') || 'home')}-${width}.png`) });
        page.off('pageerror', onError);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    if (server) server.close();
  }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 2));
  const failed = results.filter(r => !r.ok).length;
  console.log(`${results.length - failed}/${results.length} PASS`);
  process.exit(failed ? 1 : 0);
})();
