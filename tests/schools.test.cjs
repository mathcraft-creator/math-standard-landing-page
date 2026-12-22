const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const validate = require('../scripts/validate-school-exams.cjs');
const schools = require('../data/schools/catalog.json');
const exam = require('../data/exams/pungyang-middle/2026-g3-s1-final.json');
test('public v1 and duplicate keys',()=>{
  validate([exam],schools);
  assert.throws(()=>validate([exam,exam],schools),/duplicate/);
});
for(const [key,change] of Object.entries({
  counts:e=>e.questionFormat[0].questions++,
  scores:e=>e.units[1].score++,
  ratio:e=>e.units[0].scorePercentage++,
  difficulty:e=>e.difficulty.levels[0].questionPercentage++,
  review:e=>e.provenance.humanReviewed=false,
  draft:e=>e.status='draft',
  private:e=>e.student='example',
  approval:e=>e.school.id='jugok-middle'
})) test('reject '+key,()=>{
  const copy = structuredClone(exam);
  change(copy);
  assert.throws(()=>validate([copy],schools));
});

test('repeatable publication, links, withdrawal and draft isolation',t=>{
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'school-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const f of ['scripts','data/schemas','data/exams','data/schools','schools','sitemap.xml','llms.txt','.vercelignore'])
    fs.cpSync(path.resolve(__dirname,'..',f),path.join(root,f),{recursive:true});
  const run = ()=>execFileSync(process.execPath,['scripts/build-schools.cjs'],{cwd:root});
  const read = f=>fs.readFileSync(path.join(root,f),'utf8').replaceAll('\r\n','\n');
  const snapshot = ()=>['sitemap.xml','llms.txt','.vercelignore','data/schools/generated.json','schools/pungyang-middle/index.html',
    ...Object.keys(JSON.parse(read('data/schools/generated.json')))].map(read);
  const before = snapshot();
  run();run();
  assert.deepEqual(snapshot(),before);
  for(const s of schools.filter(s=>s.status==='draft')) {
    assert.match(read('schools/'+s.id+'/index.html'),/noindex/);
    for(const file of ['sitemap.xml','llms.txt','schools/index.html']) assert(!read(file).includes('/schools/'+s.id+'/'));
    assert(read('.vercelignore').split('\n').includes('/schools/'+s.id+'/'),'draft kept off the deployment');
    assert(!read('schools/'+s.id+'/index.html').includes(' | 수학의 기준 진접본원</h1>'));
  }
  const copy = structuredClone(exam);
  copy.grade=2;
  copy.examId=copy.examId.replace('g3','g2');
  const slug='2026-g2-s1-final';
  const file=path.join(root,'data/exams/pungyang-middle/'+slug+'.json');
  fs.writeFileSync(file,JSON.stringify(copy));
  run();
  for(const f of ['schools/pungyang-middle/index.html','llms.txt','sitemap.xml']) assert(read(f).includes(slug));
  const out=path.join(root,'exams/pungyang-middle/'+slug+'/index.html');
  assert(fs.existsSync(out));
  fs.unlinkSync(file);
  run();
  assert(!fs.existsSync(out));
  assert.deepEqual(snapshot(),before);
});
