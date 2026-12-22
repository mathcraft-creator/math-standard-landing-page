// Put the shared head links and global bar on every page. Safe to run again.
//   node scripts/apply-site-chrome.cjs
// Run it after rebuilding an explorer (scripts/integrate-*.cjs) or the news pages (scripts/build-news.cjs).
const fs = require('node:fs');
const path = require('node:path');
const { BAR_START, BAR_END, HEAD_START, HEAD_END, headLinks, globalBar } = require('./site-chrome.cjs');
const root = path.resolve(__dirname, '..');

// Site menus that the global bar replaces. Page-specific tabs, filters and titles are left alone.
const ACADEMY_LINKS = /[ \t]*<nav class="academy-links"[\s\S]*?<\/nav>\r?\n?/;
const NEWS_BAR = /<header class="nbar">[\s\S]*?<\/header>\r?\n?/;
const PLANNER_TOP = /[ \t]*<header class="site-top">[\s\S]*?<\/header>\r?\n?/;
const SCHOOL_HEADER = /[ \t]*<header class="site-header">[\s\S]*?<\/header>\r?\n?/;
// Display fonts that the single site font replaces.
const OTHER_FONTS = /[ \t]*<link[^>]+(?:family=Archivo|family=IBM\+Plex|pretendard)[^>]*>\r?\n?/g;

const pages = [
  ['index.html', './', 'home', []],
  ['elementary/index.html', '../', 'elementary', []],
  ['middle/index.html', '../', 'middle', []],
  ['news/index.html', '../', 'news', [NEWS_BAR]],
  // Every event page under news/ (built by scripts/build-news.cjs).
  ...fs.readdirSync(path.join(root, 'news'), { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(path.join(root, 'news', d.name, 'index.html')))
    .map(d => ['news/' + d.name + '/index.html', '../../', 'news', [NEWS_BAR]]),
  ['blog/index.html', '../', 'blog', [NEWS_BAR]],
  ['curriculum/index.html', '../', 'curriculum', [ACADEMY_LINKS]],
  ['curriculum/planner/index.html', '../../', 'planner', [PLANNER_TOP]],
  ['recommend/index.html', '../', 'recommend', [ACADEMY_LINKS]],
  ['jungsi/index.html', '../', 'jungsi', [ACADEMY_LINKS]],
  ['rural/index.html', '../', 'rural', [ACADEMY_LINKS]],
  ...['schools','exams'].flatMap(dir => fs.readdirSync(path.join(root,dir),{recursive:true})
    .filter(file => path.basename(file)==='index.html')
    .map(file => [path.join(dir,file),'../'.repeat(file.split(path.sep).length),'school',[SCHOOL_HEADER]]))
];

const between = (html, start, end, block, insert) => {
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a >= 0 && b > a) return html.slice(0, a) + block + html.slice(b + end.length);
  return insert(html, block);
};

for (const [file, prefix, key, legacy] of pages) {
  const full = path.join(root, file);
  let html = fs.readFileSync(full, 'utf8');
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  const fix = s => s.replace(/\r?\n/g, nl);
  for (const pattern of legacy) html = html.replace(pattern, '');
  html = html.replace(OTHER_FONTS, '');
  // The page key lets brand.css align each page's own components without touching its theme colours.
  html = html.replace(/<html lang="ko"(?: data-site-page="[^"]*")?/, `<html lang="ko" data-site-page="${key}"`);
  // After every page style, so the shared rules win ties. The first </head> is the document's own;
  // later ones can appear inside print templates in scripts.
  html = between(html, HEAD_START, HEAD_END, fix(headLinks(prefix)), (h, block) => {
    const at = h.indexOf('</head>');
    if (at < 0) throw new Error(`${file}: no </head>`);
    return h.slice(0, at) + block + nl + h.slice(at);
  });
  // Right after <body> and its skip link, so the skip link stays the first stop.
  html = between(html, BAR_START, BAR_END, fix(globalBar(prefix, key)), (h, block) => {
    const body = /<body[^>]*>\s*(?:<a class="skip(?:-link)?"[^>]*>[^<]*<\/a>\s*)?/.exec(h);
    if (!body) throw new Error(`${file}: no <body>`);
    const at = body.index + body[0].length;
    return h.slice(0, at) + block + nl + h.slice(at);
  });
  if (!html.includes(`data-site-page="${key}"`)) throw new Error(`${file}: <html lang="ko"> not found`);
  fs.writeFileSync(full, html);
  console.log('ok', file);
}
