const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

// 2026-12-02: 메인 상단 바의 학생/선생님 로그인 버튼. 강의실 주소는 assets/classroom-links.js 한 곳에만 둔다.
test('index.html: classroom login buttons are plain same-tab links filled from one config file', () => {
  const html = read('index.html');
  const bar = html.match(/<header class="bar">[\s\S]*?<\/header>/)[0];
  assert.match(bar, /<a class="login" data-classroom-role="student">학생 로그인<\/a>/);
  assert.match(bar, /<a class="login" data-classroom-role="teacher">선생님 로그인<\/a>/);
  assert.doesNotMatch(bar, /target="_blank"[^>]*data-classroom-role|data-classroom-role[^>]*target=/, 'same tab');
  assert.doesNotMatch(html, /script\.google\.com/, 'address lives only in assets/classroom-links.js');
  assert.doesNotMatch(html, /<iframe\b/);
  assert.doesNotMatch(bar, /<input\b|<form\b/, 'no credential fields on the landing page');
  assert.match(html, /<script src="\.\/assets\/classroom-links\.js" defer><\/script>/);
});

test('assets/classroom-links.js: one GAS exec URL, roles limited to student/teacher', () => {
  const js = read('assets/classroom-links.js');
  const urls = js.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/g) || [];
  assert.equal(urls.length, 1);
  assert.match(js, /ROLES = \{ student: 1, teacher: 1 \}/);
  assert.match(js, /'\?role=' \+ role/);
});
