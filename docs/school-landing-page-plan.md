# 학교별 수학 정보 인계 · 2026-12-22

기준 main 9575e3964b06b599a022c662547de8d823b36bd7. 정적 HTML과 기존 Vercel 경로를 유지한다. 새 허브만 색인 후보로 추가했다. 학교별 사실은 기존 승인 범위를 넘겨 추정하지 않았다.

|학교|상태와 학습 주제|근거와 추가 확인|
|---|---|---|
|풍양중|기존 공개 유지 · 이차방정식, 인수분해, 통계|[2026 중3 1학기 기말](https://math-standard.co.kr/exams/pungyang-middle/2026-g3-s1-final/) 21문항 100점. 분석 7월 18일, 원장 검수 9월 26일. 다음 시험은 별도 검수|
|주곡중|초안 · 문장을 식으로 옮기기|학원 연습 예시. 학년별 범위와 검수 집계 필요|
|진접고|초안 · 정의역과 최솟값|2027 편성 계획 기반 탐색기. 실제 개설 확인과 시험 집계 필요|
|광동고|초안 · 전개로 검산하기|나이스 기반 과목 추정. 선택 조건·학점과 시험 자료 확인 필요|
|오남고|초안 · 순서와 중복|2027 편성 계획 기반 탐색기. 확정 과목과 시험 자료 필요|
|화봉초|초안 · 문장제 그림 표현|학원 블로그 주제 참고. 학년별 공개 교육계획 필요. IB 관련 주장 없음|
|해밀초|초안 · 동치 분수 설명|자체 종이띠 예시. 학년별 교육계획과 공개 가능한 지도 사례 필요|

2026-12-22 저장소에서 확인한 공개 근거

- [중·고등관](https://math-standard.co.kr/middle/)의 원장 직강·시성비, [초등관](https://math-standard.co.kr/elementary/)과 [설명회 안내](https://math-standard.co.kr/news/2026-12-22-elementary-winter-briefing/)의 스마트노트·실력성장판·씨앗 명칭.
- [화봉초 문장 읽기](https://blog.naver.com/perfect-math1/224350656671)는 data/elementary-blog-posts.json의 7월 19일 제목과 요약만 참고했다. data/blog-posts.json도 확인했다. 예제는 새로 작성했다.
- [6학기 설계](https://math-standard.co.kr/curriculum/planner/)와 llms.txt의 지원 범위를 따랐다. 운영 URL은 출처 위치다. 외부 원문, 학교·교육청 최신 공문, 비공개 시험지는 독립 검증하지 않았다. 학교 사실을 추가하려면 공식 원문 URL과 확인일을 남긴다.

## 안전한 로컬 적용

ZIP을 풀고 그 폴더에서 PowerShell로 실행한다. 기존 Windows 작업 폴더는 그대로 둔다. 경로가 이미 있으면 새 이름을 고른다.

```powershell
git clone https://github.com/mathcraft-creator/math-standard-landing-page.git school-review
Set-Location school-review
git switch -c review/schools 9575e3964b06b599a022c662547de8d823b36bd7
git apply --check ../schools.patch
git apply --index ../schools.patch
git diff --cached --stat
node scripts/build-schools.cjs
node scripts/apply-site-chrome.cjs
node --test tests/*.test.cjs
node tests/curriculum-server.cjs
```

Node 24 기준. http://127.0.0.1:4173/schools/ 에서 확인한다. 초안은 예를 들어 http://127.0.0.1:4173/schools/jugok-middle/ 로 직접 연다. Playwright와 Chromium이 있는 환경에서는 node tests/browser-schools-check.cjs 로 재검사한다. 원격 main이 진전됐으면 별도 브랜치에서 병합 검토하고 재검사한다. 롤백은 적용 전용 복사본 사용을 중단하거나 별도 커밋 후 git revert <적용커밋>으로 한다. 이미 수정한 폴더에 역패치를 강제하지 않는다.

## 추가·검수 절차

1. data/schools/catalog.json에 고유 id, name, level, question, lesson, status=draft를 등록한다. planner 문자열은 실제 지원 학교에만 쓴다. 일반 안내만 있는 초안은 직접 접근 가능한 noindex 파일이다. 비공개 저장소로 쓰지 않는다. 허브에서 링크하지 않고 sitemap과 llms에서 제외한다.
2. 미검수 시험은 저장소 밖에 둔다. data/exams는 공개 승인 자료 전용이며 .vercelignore의 !data로 배포된다. 학생·연락처·원문·내부 문서·키를 넣지 않는다. 자유 서술은 사람이 확인한다. 학원 검수와 학교별 충분한 근거 확보 후 status=public으로 바꾼다.
3. data/schemas/public-exam.schema.json 1.0 유지. school.id가 schoolId다. data/exams/{id}/2026-g3-s1-final.json 형태와 examId={id}-2026-g3-s1-final을 맞춘다. 중간은 midterm. 형식·단원·난이도 합계, 반올림 비율, 출처 대조 및 provenance의 검수자·분석일·검수일·humanReviewed를 확인한다. 초안이나 오류가 섞이면 빌드가 중단된다. 실패 상태로 배포하지 않는다.
4. 위 두 생성 명령을 순서대로 실행한다. 뉴스는 기존 build-news의 공통 바를 사용하고 탐색기 통합 후 공통 바를 다시 적용한다. generated.json은 자동 파일 변경 감지용이다. 직접 수정 시 덮어쓰기가 중단된다. 기존 풍양중은 catalog 주석 구간만 자동 갱신하며 대표 시험 상세는 수동 유지한다. 원자료 정정 시 본문·FAQ·구조화 데이터와 school-pilot 테스트를 함께 대조한다. 신규 시험은 공개 JSON을 철회하고 재생성하면 자동 파일도 제거된다.
5. git diff와 신규 파일, 배포 허용 목록, 모바일·PC 링크를 검토한다. 새 추적기 없음. 향후 동의된 분석 도구에서 school_view와 consult_click을 경로·채널별로 분리한다. 클릭은 상담 완료가 아니다. 실제 로그인·상담 전송·배포·검색 수집은 별도 승인 대상이다.

## 2026-12-22 적용 시 변경

- 초안(status=draft) 페이지는 생성하지만 `.vercelignore`의 `# schools:drafts` 구간으로 배포에서 제외합니다. 이 구간은 `scripts/build-schools.cjs`가 매번 다시 씁니다.
- 진입 링크는 공통 메뉴 "학교별 정보", 메인 탐색 링크 줄, 중고등 학원소식 링크 줄입니다. 초등 페이지 링크는 공개 초등 학교가 생기면 추가합니다.
- 생성 페이지 H1에는 학원명 꼬리를 붙이지 않고, 경로는 상대 경로로 씁니다.
