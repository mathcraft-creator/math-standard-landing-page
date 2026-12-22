const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const schools = require('../data/schools/catalog.json');
const server = require('./curriculum-server.cjs').createServer();
const fs = require('node:fs');
const out = process.env.SHOTS || 'output/schools';
fs.mkdirSync(out,{recursive:true});

(async()=>{
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base = 'http://127.0.0.1:'+server.address().port;
    for(const width of [390,1280,360,768]) {
      const page = await browser.newPage({viewport:{width,height:850}});
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400) errors.push(r.url())});
      await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
      async function check(name) {
        assert.equal(await page.locator('h1').count(),1,name);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+name);
        assert.deepEqual(errors,[]);
        if([390,1280].includes(width)) await page.screenshot({path:out+'/'+name+'-'+width+'.png'});
      }
      // Elementary schools are drafts only, so the elementary page does not link the hub yet.
      for(const path of ['/middle/','/']) {
        await page.goto(base+path);
        if(path==='/') assert.equal(await page.locator('[data-classroom-role][href]').count(),2);
        await page.locator('main a[href*="schools/"]').first().click();
        await page.waitForURL('**/schools/**');
        assert.equal(await page.locator('[data-level]:visible').count(),7);
        assert.equal(await page.locator('.gbar a[aria-current="page"]').textContent(),'학교별 정보');
      }
      await check('hub');
      await page.locator('input').fill('풍양중학교');
      assert.equal(await page.locator('[data-level]:visible').count(),1);
      await page.locator('button').last().focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('[data-level]:visible').count(),0);
      await page.locator('button').first().click();
      await page.locator('article a').click();
      await page.waitForURL('**/schools/pungyang-middle/');
      await check('pungyang');
      await page.locator('main a[href*="exams/"]').first().click();
      await page.waitForURL('**/exams/**');
      await check('exam');
      await page.goBack();
      assert(page.url().endsWith('/schools/pungyang-middle/'));
      await page.locator('main a[href*="#contact"]').first().click();
      await page.waitForURL('**/middle/#contact');
      assert(await page.locator('#contact a[href^="tel:0315225431"]').count());
      assert(await page.locator('#contact a[href*="pf.kakao.com"]').count());
      for(const s of schools) {
        await page.goto(base+'/schools/'+s.id+'/');
        await check(s.id);
        await page.locator('summary').first().click();
        assert(await page.locator('details[open]').count());
      }
      console.log(width,'ok');
      await page.close();
    }
  } finally { await browser.close();server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
