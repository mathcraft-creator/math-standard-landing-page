const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('recommend/index.html');
const url = 'https://math-standard.co.kr/recommend/';

test('recommend: page has search and share metadata for the new domain', () => {
  assert.match(html, /<title>2028 대학별 권장과목 탐색기 \| 수학의 기준 진접본원<\/title>/);
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
  assert.match(html, /<meta name="description" content="[^"]{30,}">/);
  // The print view builds its own document in JavaScript, so count titles in the page head only.
  const head = html.slice(0, html.indexOf('</head>'));
  assert.equal((head.match(/<title>/g) || []).length, 1);
});

test('recommend: original attribution and the latest-guideline warning are kept', () => {
  assert.ok(html.includes('AITAMS 진로진학연구소'));
  assert.ok(html.includes('최신 모집요강'));
  assert.ok(html.includes('adiga.kr'));
});

test('recommend: references to files that are not shipped are removed', () => {
  for (const missing of ['manifest.webmanifest', 'icon-192.png', "register('sw.js')", 'claude:search', 'claude.ai/artifact']) {
    assert.ok(!html.includes(missing), missing);
  }
});

test('recommend: academy links point at existing pages', () => {
  // The shared global bar replaced the per-explorer academy link row.
  const nav = html.match(/<div class="gbar">[\s\S]*?<\/nav>/)[0];
  for (const href of nav.match(/href="([^"]+)"/g).map(h => h.slice(6, -1))) {
    const target = path.join(root, 'recommend', href.split('#')[0]);
    const exists = fs.existsSync(target) && (fs.statSync(target).isFile() || fs.existsSync(path.join(target, 'index.html')));
    assert.ok(exists, href);
  }
});

test('recommend: embedded scripts parse and all 1,358 rows of 47 universities load', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(scripts.length >= 2);
  for (const s of scripts) new vm.Script(s);
  const dataLine = html.split('\n').find(line => line.startsWith('const D='));
  const data = vm.runInNewContext(dataLine.replace(/^const D=/, '(').replace(/;\s*$/, ')'));
  assert.equal(data.rows.length, 1358);
  assert.equal(new Set(data.rows.map(r => r.u)).size, 47);
});

test('recommend: page is deployed, listed and linked from the 2028 tab of the curriculum explorer', () => {
  assert.match(read('.vercelignore'), /^!recommend\r?$/m);
  assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
  assert.ok(read('llms.txt').includes(url));
  const curriculum = read('curriculum/index.html');
  const univView = curriculum.slice(curriculum.indexOf('function vUniv(){'), curriculum.indexOf('function list(){', curriculum.indexOf('function vUniv(){')));
  assert.ok(univView.includes("../recommend/index.html"), 'file link');
  assert.ok(univView.includes("'./recommend/'"), 'slashless link');
  assert.ok(univView.includes("'../recommend/'"), 'slash link');
});
