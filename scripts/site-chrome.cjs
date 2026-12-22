// Shared site chrome: one global bar and one set of head links for every page.
// Used by scripts/apply-site-chrome.cjs (all pages) and scripts/build-news.cjs (news and blog).
const PHONE = 'tel:0315225431';
const KAKAO = 'http://pf.kakao.com/_yWFTn/chat';
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;800;900&display=swap';

// [key, label, path relative to the site root]
const ACADEMY = [
  ['elementary', '초등', 'elementary/'],
  ['middle', '중·고등', 'middle/'],
  ['news', '학원 소식', 'news/'],
  ['blog', '블로그', 'blog/'],
  ['school', '학교별 정보', 'schools/']
];
const TOOLS = [
  ['curriculum', '고교학점제·진로 탐색', 'curriculum'],
  ['planner', '6학기 과목 설계', 'curriculum/planner/'],
  ['recommend', '2028 권장과목', 'recommend/'],
  ['jungsi', '2027 정시', 'jungsi/'],
  ['rural', '농어촌 전형', 'rural/']
];

const BAR_START = '<!-- site-chrome:bar:start -->';
const BAR_END = '<!-- site-chrome:bar:end -->';
const HEAD_START = '<!-- site-chrome:head:start -->';
const HEAD_END = '<!-- site-chrome:head:end -->';

function headLinks(prefix) {
  return `${HEAD_START}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONT_URL}">
<link rel="stylesheet" href="${prefix}assets/brand.css">
${HEAD_END}`;
}

function globalBar(prefix, current) {
  const link = ([key, label, href]) => `<a href="${prefix}${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`;
  return `${BAR_START}
<div class="gbar">
  <div class="gbar-in">
    <a class="gbar-brand" href="${prefix}index.html"${current === 'home' ? ' aria-current="page"' : ''}><b>수학의 기준</b><span aria-hidden="true">·</span><b>딱풀리는수학</b></a>
    <nav class="gbar-nav" aria-label="사이트 메뉴">
      ${ACADEMY.map(link).join('')}<span class="gbar-sep" aria-hidden="true"></span>${TOOLS.map(link).join('')}
    </nav>
    <div class="gbar-cta"><a href="${PHONE}">전화 상담</a><a class="kakao" href="${KAKAO}" target="_blank" rel="noopener">카톡 상담</a></div>
  </div>
</div>
<script>
// File URLs do not resolve directory indexes like an HTTP static host does.
if (location.protocol === 'file:') document.querySelectorAll('.gbar a[href]').forEach(a => { const h = a.getAttribute('href'); if (h.endsWith('/')) a.setAttribute('href', h + 'index.html'); else if (h.endsWith('curriculum')) a.setAttribute('href', h + '/index.html'); });
// On narrow screens the menu scrolls sideways; start with the current page in view.
(() => { const nav = document.currentScript.previousElementSibling.querySelector('.gbar-nav'), cur = nav && nav.querySelector('[aria-current]'); if (cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2; })();
</script>
${BAR_END}`;
}

module.exports = { ACADEMY, TOOLS, BAR_START, BAR_END, HEAD_START, HEAD_END, FONT_URL, headLinks, globalBar };
