const assert = require('node:assert/strict');
const schema = require('../data/schemas/public-exam.schema.json');

// Only the keywords used in public-exam.schema.json v1.0.
function check(value, rule, key) {
  if (rule.$ref) return check(value, schema.$defs[rule.$ref.split('/').pop()], key);
  const ok = condition => assert(condition, key);
  if ('const' in rule) ok(value === rule.const);
  if (rule.enum) ok(rule.enum.includes(value));
  if (rule.type === 'object') {
    ok(value && typeof value === 'object' && !Array.isArray(value));
    for (const k of rule.required || []) ok(Object.hasOwn(value, k));
    for (const k of Object.keys(value)) {
      ok(Object.hasOwn(rule.properties, k));
      check(value[k], rule.properties[k], key + '.' + k);
    }
  } else if (rule.type === 'array') {
    ok(Array.isArray(value) && !(value.length < rule.minItems || value.length > rule.maxItems));
    value.forEach(v => check(v, rule.items, key));
  } else {
    if (rule.type) ok(rule.type === 'integer' ? Number.isInteger(value) : typeof value === rule.type);
    ok(!(value < rule.minimum || value > rule.maximum || value.length < rule.minLength));
    if (rule.pattern) ok(new RegExp(rule.pattern).test(value));
    if (rule.format === 'date') ok(new Date(value).toISOString().slice(0,10) === value);
    if (typeof value === 'string') ok(!/[<>@]|01[016789][- ]?\d{3,4}[- ]?\d{4}/.test(value));
  }
}

module.exports = function validate(records, schools) {
  const seen = new Set();
  for (const e of records) {
    check(e, schema, 'exam');
    const s = schools.find(s => s.id === e.school.id);
    assert(s && s.status === 'public' && [s.name,s.name+(s.level==='중등'?'학교':'등학교')].includes(e.school.name), 'school approval');
    const key = [s.id,e.academicYear,e.grade,e.semester,e.examType.id].join('/');
    assert(!seen.has(key), 'duplicate');
    seen.add(key);
    const p = e.provenance;
    assert(p.humanReviewed === true && p.reviewedAt >= p.analysisDate &&
      p.sourceVerification.structuredDataReviewed === true && p.sourceVerification.originalExamPdfReviewed === true, 'review');
    const {totalQuestions:q,totalScore:t} = e.summary;
    for (const rows of [e.units,e.questionFormat,e.difficulty.levels]) {
      assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
      assert.equal(rows.reduce((a,r)=>a+r.questions,0),q);
      if (rows !== e.difficulty.levels) assert(Math.abs(rows.reduce((a,r)=>a+r.score,0)-t)<1e-8);
      for (const r of rows) {
        if (rows !== e.questionFormat) assert.equal(r.questionPercentage,Math.round(r.questions*1000/q)/10);
        if (rows === e.units) assert.equal(r.scorePercentage,Math.round(r.score*100/t));
      }
    }
  }
};
