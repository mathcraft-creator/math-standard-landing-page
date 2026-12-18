// Documented data corrections for the embedded curriculum explorer JSON.
// The source spreadsheet merges these cells vertically with the row above; the original explorer
// left the lower rows blank. The 2028 recommended-subject explorer (/recommend/) fills merged cells
// with the value above, so these rows copy the row above, including the links derived from it.
const corrections = [
  { row: 366, from: 365, field: 'core', reason: '서울시립대 도시사회학과: 위 행(도시행정학과)과 병합된 핵심과목' },
  { row: 369, from: 368, field: 'core', reason: '서울시립대 신소재공학과: 위 행(화학공학과)과 병합된 핵심과목' },
  { row: 373, from: 372, field: 'core', reason: '서울시립대 인공지능학과: 위 행(컴퓨터과학부)과 병합된 핵심과목' },
  { row: 692, from: 691, field: 'note', reason: '부산대 자연과학대학 통계학과: 위 행(수학과)과 병합된 비고' }
];

const insertSorted = (list, value) => {
  if (list.includes(value)) return;
  list.push(value);
  list.sort((a, b) => a - b);
};

function applyCurriculumCorrections(data) {
  const U = data.U;
  for (const { row, from, field } of corrections) {
    const target = U[row], source = U[from];
    if (target.i !== row || source.i !== from || target.u !== source.u) throw new Error(`Unexpected rows ${from}->${row}`);
    if (target[field] !== '') throw new Error(`Row ${row} ${field} is no longer blank`);
    target[field] = source[field];
    if (field !== 'core') continue;
    // Core subjects of the copied text, and every subject that points back at them.
    for (const id of source.sc) {
      insertSorted(target.sc, id);
      insertSorted(data.S[id].uc, row);
    }
    // Area links (e.g. 화학 -> 물질과 에너지). The source rows have no recommended subjects of their own,
    // so every area link to the source row comes from its core text.
    if (source.sr.length || source.sn.length) throw new Error(`Row ${from} has recommended or note subjects`);
    for (const s of data.S) if (s.ua.includes(from)) insertSorted(s.ua, row);
    // Subject groups named in the copied core text (e.g. "국어, 영어, 수학, 사회").
    const groupsFromCore = source.groups.filter(g => target.rec === source.rec || !groupInText(source.rec, g));
    for (const g of groupsFromCore) if (!target.groups.includes(g)) target.groups.push(g);
  }
  // Per-subject group counts are the number of units that name the subject's group.
  for (const s of data.S) s.ug = U.filter(u => u.groups.includes(s.g)).length;
  return data;
}

// A group came from the recommended text when that text itself names it; such groups are not copied.
function groupInText(text, group) {
  return !!text && text.split(/[,\s·]+/).includes(group);
}

module.exports = { corrections, applyCurriculumCorrections };
