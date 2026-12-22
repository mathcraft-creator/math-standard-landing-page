const fs = require('node:fs');
const assert = require('node:assert/strict');
const schools = require('../data/schools/catalog.json');
const {headLinks,globalBar} = require('./site-chrome.cjs');
const origin = 'https://math-standard.co.kr';
const pilot = 'pungyang-middle';
const baseExam = 'pungyang-middle-2026-g3-s1-final';
const read = file => fs.readFileSync(file,'utf8');
const write = (file,html) => fs.writeFileSync(file,html);
const html = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const link = (path,label) => `<a href="${path}">${html(label)}</a>`;
const schoolPath = s => '/schools/'+s.id+'/';
const examPath = e => '/exams/'+e.school.id+'/'+e.slug+'/';
const label = e => `${e.academicYear}학년도 ${e.grade}학년 ${e.semester}학기 ${e.examType.name}`;
const entries = [];
const outputs = new Map();
const publicUrl = (path,title) => entries.push([origin+path,title]);

function page(path,title,desc,body,approved,school,exam=false) {
  const prefix = '../'.repeat(path.split('/').length-2);
  const url = origin+path;
  const elementary = school?.level === '초등';
  const crumbs = [['홈','/'],['학교별 수학 정보','/schools/']];
  if (exam) crumbs.push([school.name,schoolPath(school)]);
  if (school) crumbs.push([exam?title:school.name,path]);
  const graph = [
    {'@type':exam?'Article':'WebPage',name:title,url,description:desc,publisher:{'@id':origin+'/#academy'}},
    {'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,p],i)=>({'@type':'ListItem',name,item:origin+p,position:i+1}))}
  ];
  if (approved) publicUrl(path,title);
  outputs.set(path.slice(1)+'index.html',`<!doctype html>
<html lang="ko" data-site-page="school"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(title)}</title>
<meta name="description" content="${html(desc)}">
${approved?'':'<meta name="robots" content="noindex,follow">'}
<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}"><meta property="og:type" content="${exam?'article':'website'}">
<meta property="og:title" content="${html(title)}"><meta property="og:description" content="${html(desc)}">
<meta property="og:image" content="${origin}/assets/og-${elementary?'elementary':school?'middle':'image-v2'}.png">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>
<link rel="stylesheet" href="/assets/schools.css">
${headLinks(prefix)}
</head><body><a class="skip" href="#guide">본문 바로가기</a>
${globalBar(prefix,'school')}
<main id="guide">
<nav aria-label="현재 위치">${crumbs.map(([name,p])=>p===path?html(name):link(p,name)).join(' / ')}</nav>
${approved?'':'<strong>학교별 자료 준비 중 · 일반 학습 예시</strong>'}
<h1>${html(title.split(' | ')[0])}</h1>
${body}
</main>
<footer class="consult">${link(elementary?'/elementary/#contact':'/middle/#contact',elementary?'초등 진단·체험 상담':'중·고등 상담')}${school?'':link('/elementary/#contact','초등 상담')}</footer>
<script src="/assets/schools.js" defer></script>
</body></html>\n`.replace(/(href|src)="\/(?!\/)([^"]*)"/g,(m,a,p)=>`${a}="${prefix}${p||'index.html'}"`));
}

function detail(s,exams) {
  const el = s.level === '초등';
  const title = s.name+(el?' 초등 수학 학습 안내 | 딱풀리는수학 진접점':' 수학 내신 대비 및 시험 분석 | 수학의 기준 진접본원');
  const faq = el ? [
    ['연산은 어떻게 확인하나요?','계산 전에 어림한 값과 실제 답을 비교해 보세요.'],
    ['문장제에서 막히면요?','구할 것을 먼저 말한 뒤 조건을 그림으로 옮겨 보세요.'],
    ['맞힌 문제도 설명하나요?','사용한 식의 각 수가 무엇을 뜻하는지 물어보세요.'],
    ['진단은 어떻게 문의하나요?','현재 학년과 어려운 단원을 초등관에 알려 주세요.']
  ] : [
    ['시험 범위는 어디서 확인하나요?','학교가 제공한 해당 학기 안내를 먼저 확인하세요.'],
    ['난이도는 학교 기준인가요?','난이도는 학원의 자체 분류입니다.'],
    ['서술형은 어떻게 복습하나요?','조건과 사용한 공식, 결론을 한 줄씩 나누어 적으세요.'],
    ['상담 전에 무엇을 준비하나요?','학년과 막힌 단원, 다시 풀기 어려웠던 이유를 정리해 주세요.']
  ];
  const method = '<p>원장 직강 개념 영상 예습 → 학생 직접 풀이 → 질문·첨삭 → 메타인지 오답노트 → 재테스트</p><p>자체 교재 시성비로 교과서 문제와 서술형을 연결합니다. <a href="../../middle/">수업 안내</a> · <a href="../../curriculum/">고교학점제 과목 탐색</a></p>';
  const list = exams.map(e=>`<p>${link('../../'+examPath(e).slice(1),label(e))} · 검수 ${e.provenance.reviewedAt}</p>`).join('');
  if (s.id === pilot) {
    assert(exams.some(e=>e.examId===baseExam));
    assert(read('schools/'+pilot+'/index.html').includes('<!-- catalog -->'));
    publicUrl(schoolPath(s),title);
    const file = 'schools/'+pilot+'/index.html';
    // The exam card below already shows the base exam; list only newer reviewed exams here.
    const more = exams.filter(e=>e.examId!==baseExam).map(e=>`<li>${link('../../'+examPath(e).slice(1),label(e))} · 검수 ${e.provenance.reviewedAt}</li>`).join('');
    const block = '<!-- catalog -->'+(more?`<ul class="catalog-more">${more}</ul>`:'')+'<!-- /catalog -->';
    outputs.set(file,read(file).replace(/<!-- catalog -->[\s\S]*?<!-- \/catalog -->/,block));
    return;
  }
  page(schoolPath(s),title,s.name+' 학습 점검 · '+s.question,`
<h2>${html(s.question)}</h2><p>${html(s.lesson)}</p>
${el?`<h2>학년별 연습</h2><p>3·4학년은 그림과 곱셈·나눗셈 식을 짝지어 봅니다. 5·6학년은 분수와 비율을 수직선에 나타내고 중학교 준비로 빈칸을 문자로 바꾸어 설명합니다.</p>
<h2>집에서 확인해 보세요</h2><ul><li>단위를 적었나요?</li><li>다른 방법으로 검산했나요?</li><li>풀이 이유를 한 문장으로 설명했나요?</li></ul>
<p>딱풀리는수학에서는 수리의 스마트 노트에 배운 개념을 정리하고 씨앗(C-AT) 오답관리로 틀린 원인을 찾아 복습합니다. <a href="/elementary/">초등관 안내</a> · <a href="/news/2026-12-22-elementary-winter-briefing/">스마트노트·실력성장판·씨앗 소개 설명회</a></p>`:
`<h2>확인된 시험 분석</h2>${list||'<p>검수된 시험 자료가 없습니다. 학교별 일정과 출제 경향은 확인 후 안내합니다.</p>'}
<h2>수학의 기준 시험 대비</h2>${method}
${s.planner?`<p>${html(s.planner)} <a href="/curriculum/planner/">${s.name} 선택 후 6학기 설계</a> · <a href="/recommend/">2028 권장과목 탐색</a></p>`:''}`}
<h2>자주 묻는 질문</h2>${faq.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}`,s.status==='public',s);
}

function examPage(s,e) {
  const title = s.name+' '+label(e)+' 수학 분석';
  if (e.examId===baseExam) return publicUrl(examPath(e),title);
  const rows = arr => arr.map(r=>`<li>${html(r.name)} · ${r.questions}문항 (${Math.round(r.questions*1000/e.summary.totalQuestions)/10}%)${r.score==null?'':' · '+r.score+'점 ('+Math.round(r.score*100/e.summary.totalScore)+'%)'}</li>`).join('');
  const p = e.provenance;
  page(examPath(e),title,title+' 단원별 배점과 복습 방법',`
<h2>시험 구성</h2><p>${e.summary.totalQuestions}문항 · ${e.summary.totalScore}점</p>
<ul>${rows(e.questionFormat)}</ul><h2>단원별 집계 · 괄호 안은 계산 비율</h2><ul>${rows(e.units)}</ul>
<h2>학원 난이도 분석</h2><p>${html(e.difficulty.disclosure)}</p><ul>${rows(e.difficulty.levels)}</ul>
<p>${e.analysis.summary.map(html).join(' ')}</p><h2>학습 권고</h2><ul>${e.recommendations.items.map(t=>'<li>'+html(t)+'</li>').join('')}</ul>
<p>근거 · ${html(e.school.name)} 해당 시험지 대조 · 분석 ${p.analysisDate} · 검수 완료 ${p.reviewedAt}</p>
${link(schoolPath(s),s.name+' 학습 안내')}`,true,s,true);
}

process.chdir(require('node:path').resolve(__dirname,'..'));
const exams = fs.readdirSync('data/exams',{recursive:true}).filter(f=>f.endsWith('.json')).sort().map(file=>{
  const e = JSON.parse(read('data/exams/'+file));
  const slug = e.academicYear+'-g'+e.grade+'-s'+e.semester+'-'+e.examType.id;
  assert.equal(file.replaceAll('\\','/'),e.school.id+'/'+slug+'.json');
  assert.equal(e.examId,e.school.id+'-'+slug);
  return e;
});
require('./validate-school-exams.cjs')(exams,schools);
for(const e of exams) e.slug=e.examId.slice(e.school.id.length+1);
exams.sort((a,b)=>b.provenance.reviewedAt.localeCompare(a.provenance.reviewedAt));
assert.equal(new Set(schools.map(s=>s.id)).size,schools.length);
const cards = schools.map(s=>{
  assert(/^[a-z0-9-]+$/.test(s.id) && ['draft','public'].includes(s.status));
  const items = exams.filter(e=>e.school.id===s.id);
  detail(s,items);
  items.forEach(e=>examPage(s,e));
  const latest = items[0];
  return `<article data-level="${s.level}" data-name="${s.name}">
<small>${s.level} · ${s.status==='public'?'공개':'준비 중'}</small>
<h3>${s.status==='public'?link(schoolPath(s),s.name+' 수학 →'):s.name}</h3>
<p>${latest?html(label(latest))+'<br>업데이트 '+latest.provenance.reviewedAt:html(s.question)}</p>
</article>`;
});
page('/schools/','학교별 수학 정보','진접 지역 초등 학습 안내와 중·고등 수학 내신 자료를 검색하고 풍양중 시험 분석을 확인하세요.',`
<p>진접 지역 학교를 찾아 학습 안내와 검수된 시험 분석을 확인하세요.</p>
<aside><b>최근 검수</b> ${exams.slice(0,3).map(e=>link(examPath(e),e.school.name+' '+label(e)+' 분석 →')).join(' · ')}</aside>
<h2 id="elementary">학교 찾기</h2>
<label>학교명 <input type="search" placeholder="예) 풍양중"></label>
<div role="group" aria-label="학교급">${['전체','초등','중등','고등'].map((l,i)=>`<button aria-pressed="${!i}">${l}</button>`).join('')}</div>
<p role="status"></p><div class="schools">${cards.join('\n')}</div>`,true);

// Only remove old pages owned by this generator. Refuse to overwrite manual edits.
const crypto = require('node:crypto');
const digest = str=>crypto.createHash('sha256').update(str.replaceAll('\r\n','\n')).digest('hex');
const manifest = 'data/schools/generated.json';
const old = fs.existsSync(manifest)?JSON.parse(read(manifest)):{};
const next = {};
for(const file of Object.keys(old)) {
  assert(/^(schools|exams)\/([a-z0-9-]+\/)*index\.html$/.test(file));
  if(fs.existsSync(file)) assert.equal(digest(read(file)),old[file],file+' edited');
}
for(const [file,body] of outputs) {
  if(file==='schools/'+pilot+'/index.html') continue;
  assert(!fs.existsSync(file)||old[file]||digest(read(file))===digest(body),file);
  next[file]=digest(body);
}
for(const [file,body] of outputs) {
  fs.mkdirSync(require('node:path').dirname(file),{recursive:true});
  write(file,body);
}
for(const file of Object.keys(old)) if(!outputs.has(file)&&fs.existsSync(file)) fs.unlinkSync(file);
write(manifest,JSON.stringify(next,null,2)+'\n');
const map = read('sitemap.xml').replace(/  <url>\s*<loc>https:\/\/math-standard\.co\.kr\/(schools|exams)\/[^<]*<\/loc>\s*<\/url>\r?\n/g,'');
write('sitemap.xml',map.replace('</urlset>',entries.map(([url])=>'  <url>\n    <loc>'+url+'</loc>\n  </url>\n').join('')+'</urlset>'));
const lines = read('llms.txt').trimEnd().split(/\r?\n/).filter(l=>!l.includes(origin+'/schools/')&&!l.includes(origin+'/exams/'));
// Drafts are generated for review but kept off the deployment until they are public.
const ignore = read('.vercelignore').replace(/\r\n/g,'\n').replace(/\n# schools:drafts:start[\s\S]*?# schools:drafts:end\n/,'\n');
const drafts = schools.filter(s=>s.status!=='public').map(s=>'/schools/'+s.id+'/');
write('.vercelignore',ignore.trimEnd()+'\n'+(drafts.length?'# schools:drafts:start (written by scripts/build-schools.cjs)\n'+drafts.join('\n')+'\n# schools:drafts:end\n':''));
write('llms.txt',lines.filter(l=>l!=='## 학교별 학습 정보').concat(['## 학교별 학습 정보'],entries.map(([url,title])=>'- ['+title+']('+url+')')).join('\n')+'\n');
