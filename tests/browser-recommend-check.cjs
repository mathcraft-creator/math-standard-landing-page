// Edge check for the 2028 recommended-subject explorer at /recommend/ and the link from the curriculum 2028 tab.
//   PLAYWRIGHT_MODULE=<path> node tests/browser-recommend-check.cjs [baseUrl]
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { createServer } = require('./curriculum-server.cjs');
const out = path.resolve(__dirname, '..', 'output', 'playwright', 'recommend');
fs.mkdirSync(out, { recursive: true });

(async () => {
  let server, base = process.argv[2];
  if (!base) { server = createServer().listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`; }
  const browser = await chromium.launch({ channel: 'msedge' });
  const results = [];
  const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info ? ' — ' + info : ''}`); };
  const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  try {
    for (const [label, viewport] of [['390', { width: 390, height: 844 }], ['1280', { width: 1280, height: 900 }]]) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(base + '/recommend/');
      await page.waitForLoadState('networkidle');
      check(`${label} explorer renders`, (await page.locator('main').innerText()).trim().length > 200);
      check(`${label} data counts`, (await page.locator('#bRows').innerText()).replace(/,/g, '') === '1358' && (await page.locator('#bUniv').innerText()) === '47',
        `${await page.locator('#bUniv').innerText()} univ / ${await page.locator('#bRows').innerText()} rows`);
      check(`${label} usage note visible`, await page.locator('.usage-note').isVisible());
      check(`${label} no horizontal overflow`, await overflow(page) <= 0, `${await overflow(page)}px`);
      await page.screenshot({ path: path.join(out, `recommend-${label}.png`) });
      await page.locator('#tabs button[data-t="search"]').click();
      await page.locator('#q').fill('약학');
      await page.locator('#qGo').click();
      await page.waitForTimeout(400);
      const found = Number((await page.locator('#rCnt').innerText()).replace(/,/g, ''));
      check(`${label} search works`, await page.locator('#t-search').isVisible() && found > 0, `${found} rows`);
      check(`${label} overflow after search`, await overflow(page) <= 0, `${await overflow(page)}px`);
      await page.screenshot({ path: path.join(out, `recommend-${label}-search.png`) });
      await page.locator('.skip-link').focus();
      await page.keyboard.press('Enter');
      check(`${label} skip link focuses main`, await page.evaluate(() => document.activeElement === document.querySelector('main')));
      await page.locator('.academy-links a', { hasText: '홈으로' }).click();
      await page.waitForLoadState();
      check(`${label} home link`, new URL(page.url()).pathname.replace(/index\.html$/, '') === '/');
      for (const from of ['/curriculum', '/curriculum/']) {
        await page.goto(base + from + '#univ');
        await page.waitForLoadState('networkidle');
        const link = page.locator('a', { hasText: '2028 대학별 권장과목 탐색기' });
        check(`${label} 2028 tab shows link (${from})`, await link.isVisible());
        await link.click();
        await page.waitForLoadState();
        check(`${label} link from ${from}#univ`, new URL(page.url()).pathname === '/recommend/', new URL(page.url()).pathname);
      }
      check(`${label} script errors`, errors.length === 0, errors.join(' | '));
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
