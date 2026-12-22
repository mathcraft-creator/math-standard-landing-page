// Rebuild recommend/index.html from the supplied 2028 explorer; never write to the supplied original.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const original = '2028 대학별 권장과목 탐색기.html';
const input = fs.readFileSync(path.join(root, original));
let html = input.toString('utf8');
const replace = (from, to) => {
  const count = html.split(from).length - 1;
  if (count !== 1) throw new Error(`Original source changed (${count} matches): ` + from.slice(0, 90));
  html = html.replace(from, () => to);
};
const url = 'https://math-standard.co.kr/recommend/';
const title = '2028 대학별 권장과목 탐색기 | 수학의 기준 진접본원';
const description = '2028학년도 47개 대학 1,358개 모집단위의 핵심과목·권장과목을 권역·지역·대학·계열·과목으로 찾고, 내 과목 적합도와 대학 비교까지 확인하는 무료 탐색기입니다.';

replace('<title>2028 대학별 권장과목 탐색기</title>', `<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="수학의 기준 진접본원">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">`);
// Hosting-specific lines of the original: an artifact search hint and app files that are not shipped.
html = html.replace(/<meta name="claude:search" content="[^"]*">\n/, match => {
  if (!match) throw new Error('claude:search meta missing');
  return '';
});
if (html.includes('claude:search')) throw new Error('claude:search meta not removed');
replace('<link rel="manifest" href="manifest.webmanifest">\n', '');
replace('<link rel="apple-touch-icon" href="icon-192.png">\n', '');
replace("try{if('serviceWorker' in navigator&&location.protocol.startsWith('http')&&!/claude|anthropic/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}\n", '');

replace('</style>\n</head>\n<body>\n<header class="top">', `.academy-links{display:flex;flex-wrap:wrap;gap:8px;padding:8px max(4vw,14px);background:#13233f;color:#fff}
.academy-links a{display:inline-flex;align-items:center;min-height:40px;padding:5px 12px;color:#fff;text-decoration:none;border:1px solid #6d7c93;font-size:14px}
.academy-links a:last-child{border-color:#d7bc73;color:#f4dd9d}
.usage-note{max-width:1200px;margin:16px auto;padding:12px 14px;border:1px solid #d9e1ec;background:#fff;border-radius:8px;font-size:13px;color:#55627a}
.usage-note b{color:#1F3A5F}.usage-note p{margin:4px 0 0}
.skip-link{position:absolute;left:12px;top:-100px;z-index:100;background:#fff;color:#1F3A5F;padding:12px}
.skip-link:focus{top:8px}
@media(max-width:600px){.academy-links a{font-size:13px;padding:4px 10px}.usage-note{margin:16px 12px}}
@media print{.academy-links,.usage-note,.skip-link{display:none}}
</style>
</head>
<body>
<a class="skip-link" href="#main">본문 바로가기</a>
<nav class="academy-links" aria-label="학원 안내">
  <a href="../index.html">수학의 기준 홈으로</a>
  <a href="../curriculum">고교학점제·진로 탐색</a>
  <a href="../jungsi/">2027 정시</a>
  <a href="../rural/">농어촌 전형</a>
  <a href="../middle/index.html#contact">학습·진학 상담 신청</a>
</nav>
<header class="top">`);
replace('<h1>2028 대학별 권장과목 탐색기</h1>', '<h1>수학의 기준 | 2028 대학별 권장과목 탐색기</h1>');
replace('</main>\n\n<footer>', `</main>
<aside class="usage-note" aria-label="자료 이용 안내">
  <b>자료 이용 안내</b>
  <p>이 탐색기는 2028학년도 대학별 권장과목(반영과목) 자료를 바탕으로 AITAMS 진로진학연구소가 만든 공유 자료를 학원 홈페이지에 옮겨 실은 참고용 서비스입니다.</p>
  <p>대학의 권장과목은 바뀌거나 보완될 수 있습니다. 지원 전 반드시 각 대학 최신 모집요강과 입학처 공지, 대입정보포털 어디가(adiga.kr)를 확인하세요.</p>
</aside>

<footer>`);
// File URLs do not resolve directory indexes like an HTTP static host does.
// The skip link focuses main directly so the page URL stays unchanged.
replace('</script>\n</body>\n</html>', `</script>
<script>
if (location.protocol === 'file:') document.querySelectorAll('.academy-links a').forEach(a => { const h = a.getAttribute('href'); if (h.endsWith('curriculum')) a.setAttribute('href', h + '/index.html'); else if (h.endsWith('/')) a.setAttribute('href', h + 'index.html'); });
document.querySelector('.skip-link').addEventListener('click', e => { const m = document.querySelector('main'); if (!m) return; e.preventDefault(); m.setAttribute('tabindex', '-1'); m.focus(); m.scrollIntoView(); });
</script>
</body>
</html>`);

fs.mkdirSync(path.join(root, 'recommend'), { recursive: true });
fs.writeFileSync(path.join(root, 'recommend/index.html'), html);
const sha = crypto.createHash('sha256').update(input).digest('hex');
console.log(JSON.stringify({ original, originalBytes: input.length, originalSha256: sha, outputBytes: Buffer.byteLength(html) }, null, 2));

// Reapply the shared menu after replacing an explorer.
require('./apply-site-chrome.cjs');
