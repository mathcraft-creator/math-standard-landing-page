const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { parseFeed } = require('../api/_rss.js');
const handler = require('../api/blog.js');
const news = JSON.parse(read('data/news.json')).items;
const SITE = 'https://math-standard.co.kr';

const FEED = `<rss><channel><item><category><![CDATA[농어촌 전형]]></category>
<title><![CDATA[제목 &amp; 부제]]></title><link><![CDATA[https://blog.naver.com/standrad-of-math/1?fromRss=true]]></link>
<guid>https://blog.naver.com/standrad-of-math/1</guid>
<description><![CDATA[본문 요약 <img src="https://blogthumb.pstatic.net/AA/b.png?type=s3" />]]></description>
<pubDate>Wed, 25 Nov 2026 21:30:00 +0900</pubDate></item>
<item><title>bad</title><guid>javascript:alert(1)</guid><description></description><pubDate>x</pubDate></item></channel></rss>`;

test('news: RSS items parse into safe posts with loadable thumbnails', () => {
  const posts = parseFeed(FEED);
  assert.equal(posts.length, 1);
  assert.deepEqual(posts[0], {
    id: '1', url: 'https://blog.naver.com/standrad-of-math/1', title: '제목 & 부제', category: '농어촌 전형',
    date: '2026-11-25', summary: '본문 요약', thumb: 'https://mblogthumb-phinf.pstatic.net/AA/b.png?type=w320',
  });
});

test('news: /api/blog returns cached JSON and fails closed', async () => {
  const realFetch = global.fetch;
  const call = async () => {
    const out = { headers: {} };
    const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(c) { out.status = c; return res; }, send(b) { out.body = b; }, json(b) { out.body = JSON.stringify(b); } };
    await handler({}, res);
    return out;
  };
  try {
    global.fetch = async () => ({ ok: true, text: async () => FEED });
    const ok = await call();
    assert.equal(ok.status, 200);
    assert.match(ok.headers['cache-control'], /s-maxage=1800/);
    assert.equal(JSON.parse(ok.body).posts.length, 1);
    global.fetch = async () => ({ ok: false, status: 500 });
    const bad = await call();
    assert.equal(bad.status, 502);
  } finally { global.fetch = realFetch; }
});

test('news: each item has a detail page with event data and booking link', () => {
  for (const i of news) {
    const html = read(`news/${i.slug}/index.html`);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}/news/${i.slug}/">`));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(ld['@type'], 'Event');
    assert.equal(ld.startDate, i.startsAt);
    assert.ok(Date.parse(i.endsAt) > Date.parse(i.startsAt));
    assert.ok(html.includes(`href="${i.applyUrl}"`));
    assert.ok(html.includes(`href="${i.blogUrl}"`));
    assert.ok(fs.existsSync(path.join(root, i.image)), i.image);
    assert.ok(read('news/index.html').includes(`href="../news/${i.slug}/"`));
  }
});

test('news: main strip, elementary and middle lists show the right events', () => {
  const index = read('index.html');
  const strip = index.match(/<!-- news:start -->([\s\S]*?)<!-- news:end -->/)[1];
  assert.match(strip, /href="\.\/news\/2026-12-22-elementary-winter-briefing\/"/);
  assert.match(strip, /12월 22일\(화\) 오전 11시 · 겨울방학 초등 학부모 설명회/);
  assert.ok(!strip.includes('2026-12-16-pre-middle1-briefing'), 'the ended 12/16 briefing left the strip');
  assert.match(index, /<nav class="gbar-nav"[^>]*>\s*<a href="\.\/elementary\/">초등<\/a><a href="\.\/middle\/">중·고등<\/a><a href="\.\/news\/">학원 소식<\/a><a href="\.\/blog\/">블로그<\/a>/);
  assert.ok(index.includes('<script src="./assets/news.js" defer></script>'));

  const middle = read('middle/index.html').match(/<!-- news:start -->([\s\S]*?)<!-- news:end -->/)[1];
  const hrefs = [...middle.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(hrefs.length, 3);
  assert.equal(new Set(hrefs).size, 3);
  assert.ok(hrefs.every(h => h.startsWith('https://blog.naver.com/standrad-of-math/')), 'middle lists 수학의 기준 posts only, no elementary event');
  assert.ok(!hrefs.includes('https://blog.naver.com/standrad-of-math/224484824618'), 'the ended event promo stays off the list');

  const elementaryPage = read('elementary/index.html');
  const elementary = elementaryPage.match(/<!-- news:start -->([\s\S]*?)<!-- news:end -->/)[1];
  const ehrefs = [...elementary.matchAll(/<a href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ehrefs.length, 3);
  assert.equal(ehrefs[0], '../news/2026-12-22-elementary-winter-briefing/');
  assert.ok(ehrefs.slice(1).every(h => /^https:\/\/blog\.naver\.com\/perfect-math1\/\d+$/.test(h)), 'elementary lists the 딱풀리는수학 blog');
  assert.ok(!ehrefs.includes('https://blog.naver.com/perfect-math1/224511714449'), 'the event promo post is not listed twice');
  assert.ok(elementaryPage.includes('<a href="https://blog.naver.com/perfect-math1" target="_blank" rel="noopener">딱풀리는수학 블로그 글 모두 보기 →</a>'));
  assert.ok(elementaryPage.includes('<script src="../assets/news.js" defer></script>'));

  const newsPage = read('news/index.html');
  assert.match(newsPage, /<ul class="ngrid" data-upcoming>\s*<li class="ncard" data-ends="2026-12-22T12:00:00\+09:00"/);
  assert.match(newsPage, /<ul class="ngrid" data-past>\s*<li class="ncard" data-ends="2026-12-16T11:50:00\+09:00"/);
});

test('news: elementary event is presented as 딱풀리는수학 진접점', () => {
  const html = read('news/2026-12-22-elementary-winter-briefing/index.html');
  assert.match(html, /<title>겨울방학 초등 학부모 설명회 · 12월 22일\(화\) \| 딱풀리는수학 진접점<\/title>/);
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.equal(ld.name, '딱풀리는수학 겨울방학 초등 학부모 설명회');
  assert.equal(ld.organizer.name, '딱풀리는수학 진접점');
  assert.equal(ld.location.name, '딱풀리는수학 진접점');
  assert.ok(html.includes('<a href="https://blog.naver.com/perfect-math1" target="_blank" rel="noopener">딱풀리는수학 블로그 글 보기</a></p>'));
  assert.ok(html.includes('<p class="dnote">※ 딱풀리는수학 진접점은 IB 인증학교 또는 공식 제휴기관이 아니며'));
  const old = read('news/2026-12-16-pre-middle1-briefing/index.html');
  assert.equal(JSON.parse(old.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]).organizer.name, '수학의 기준 진접본원');
  const { posts } = JSON.parse(read('data/elementary-blog-posts.json'));
  assert.ok(posts.length >= 3 && posts.every(p => p.url.startsWith('https://blog.naver.com/perfect-math1/')));
});

test('news: blog page lists real posts with topic filters', () => {
  const html = read('blog/index.html');
  const { posts } = JSON.parse(read('data/blog-posts.json'));
  assert.ok(posts.length >= 10);
  const links = [...html.matchAll(/<li class="pcard"[^>]*>\s*<a href="([^"]+)"/g)].map(m => m[1]);
  assert.equal(links.length, posts.length);
  assert.ok(links.every(u => /^https:\/\/blog\.naver\.com\/standrad-of-math\/\d+$/.test(u)));
  for (const c of new Set(posts.map(p => p.category))) assert.ok(html.includes(`data-cat="${c}">`), c);
  assert.ok(html.includes('referrerpolicy="no-referrer"'));
});

test('news: pages are deployed and listed', () => {
  for (const d of ['news', 'blog', 'api']) assert.match(read('.vercelignore'), new RegExp(`^!${d}\\r?$`, 'm'));
  for (const u of ['/news/', '/blog/', ...news.map(i => `/news/${i.slug}/`)]) assert.ok(read('sitemap.xml').includes(`<loc>${SITE}${u}</loc>`), u);
  assert.ok(read('llms.txt').includes(`${SITE}/news/`) && read('llms.txt').includes(`${SITE}/blog/`));
});
