# 🎬 멀티포스트 스튜디오 v1.0

> **숏폼 영상 하나를 YouTube Shorts · Instagram Reels · TikTok · X · Threads 5개 플랫폼에 한 번에 준비·관리·발행하는 로컬 크리에이터 툴**

원철대표님의 지시("유튜브, 인스타, X, 틱톡, 쓰레드 광고영상 꾸준히 올려야겠네.. SNS 한 번에 다 업로드 가능한 프로그램을 만들어줘")로 만든 **로컬 완성본**입니다.
외부 CDN·외부 API 호출 **0건**, 서버 없이 브라우저에서 100% 동작하며, 데이터는 이 브라우저의 `localStorage['multipost_studio_v1']`에만 저장됩니다.

---

## 1. 핵심 철학 — 정직한 2단 구조

| 모드 | 지금 바로 사용 | 설명 |
|---|---|---|
| **① 반자동 즉시 발행 (기본)** | ✅ 지금 바로 | 영상 규격 자동 진단 → 5개 플랫폼 맞춤 문구 자동 변환 → **「복사 + 업로드 창 열기」** 한 번으로 각사 공식 업로드 화면을 열고 붙여넣기. 키·심사·비용 0원으로 오늘부터 가능. |
| **② 공식 API 자동 발행 (`api-server/`)** | 🔑 키 입력 후 | YouTube Data API v3 · Instagram Graph API · TikTok Content Posting API · X API v2 · Threads API 어댑터 스켈레톤. `.env`에 키를 넣으면 dry-run(시뮬레이션)에서 실제 업로드(live)로 전환. 키가 없으면 항상 시뮬레이션 응답만 돌려주며 **"실제 업로드 성공"이라고 속이지 않습니다.** |

UI·문서·내보내기 어디에도 실제 게시를 한 척하는 표시는 없습니다. `예약 필드`도 현재는 **예약 큐(캘린더) 저장 = 시뮬레이션**이며, API 키 연동 시 자동 게시로 전환되는 구조입니다.

---

## 2. 바로 실행하기

```bash
cd deliverables/multipost-studio
python3 serve.py                 # → http://localhost:8080/index.html  (Range 지원 정적 서버)
```

- 브라우저에서 `http://localhost:8080/index.html` 을 엽니다. (PC·갤럭시 폰 모두 OK, `serve.py` 는 Python 표준 라이브러리만 사용)
- `index.html` 더블클릭(`file://`)도 대부분 동작하지만, 영상 미리보기·localStorage 안정성을 위해 `serve.py` 사용을 권장합니다.
- 외부 인터넷이 끊겨 있어도 모든 기능이 동작합니다. 글꼴은 `vendor/fonts/multipost-sans-kr.woff2`(Noto Sans KR, OFL) 자체 호스팅입니다.
- 삼성 인터넷 다크 모드 강제 반전 방지: `<meta name="color-scheme" content="light only">` + CSS `color-scheme: light only` + 밝은 기본 테마.

### 3분 사용법
1. **샘플 프리셋** `🪷 용궁사 소원 연등` / `🍀 복채로또 5조합` / `📝 하루담 음성일기` 중 하나를 누르면 — 실제 홍보 숏폼에서 잘라낸 720×1280 샘플 클립으로 규격 진단 + 폼 입력 + 5개 플랫폼 문구까지 한 번에 채워집니다.
2. 내 영상을 쓰려면 **드래그&드롭 / 파일 선택**(MP4·MOV·WebM) → 해상도·길이·용량·비율 자동 측정 + 5개 플랫폼 규격 배지.
3. 원본 제목·설명·링크·브랜드 태그를 고치고 **`✨ 5개 플랫폼 자동 변환`** → 플랫폼별 문구를 글자수 보며 다듬기.
4. 미리보기 카드에서 **`📋 복사 + 업로드 창 열기`** → 열린 공식 업로드 화면에 붙여넣고 영상 선택 → 게시.
5. 예약은 날짜·시간·상태(`예약됨`/`초안`/`API 연동 대기`)를 골라 **예약 큐**에 등록 → `발행 캘린더` 탭에서 주간/목록으로 관리.
6. **`⬇ post-pack.json` / `⬇ post-pack.txt`** 로 5개 플랫폼 문구 전체를 한 파일로 내보내기.

---

## 3. 파일 구조

```
deliverables/multipost-studio/
├── index.html                  # SPA 뼈대 (스튜디오 · 발행 캘린더 · API 연동 탭, KO/EN)
├── styles.css                  # 인디고/바이올렛 + 화이트 + 에메랄드 배지 · 모바일 390×844 우선
├── app.js                      # 상태(localStorage) · 금지어 · 자동 변환 · 미리보기 · 캘린더 · API 탭
├── serve.py                    # 로컬 정적 서버 (Range 지원, 표준 라이브러리)
├── vendor/fonts/               # 자체 호스팅 Noto Sans KR woff2 (OFL 라이선스 포함)
├── samples/                    # 프리셋 미리보기용 무음 720×1280 클립 3종 (0.09~0.38MB)
│   ├── yonggungsa-sample.mp4   #   용궁사 숏폼광고에서 9초 발췌
│   ├── bokchae-lotto-sample.mp4#   복채로또 홍보 숏폼에서 12초 발췌
│   └── harudam-sample.mp4      #   하루담 숏폼에서 10초 발췌
├── screenshots/                # 검증 스크린샷 16장 (01~05 필수 + 보조)
├── e2e-report.json             # Playwright E2E 결과 (25/25)
├── tools/
│   ├── e2e_test.py             # Playwright E2E (모바일 390×844 · 데스크톱 1280×800)
│   └── fixtures/landscape-16x9.mp4  # 규격 경고 검증용 16:9 테스트 클립
└── api-server/                 # ② 공식 API 자동 발행 스켈레톤
    ├── server.py               # stdlib HTTP 서버 · /health · /api/platforms · /api/validate · /api/publish
    ├── .env.example            # 5개 플랫폼 키 템플릿 (DRY_RUN=1 기본)
    ├── README-API.md           # 플랫폼별 API 신청 절차·권한·난이도·비용 한글 안내
    ├── adapters/               # base.py + youtube.py · instagram.py · tiktok.py · x.py · threads.py
    └── tests/test_server.py    # unittest 37개
```

---

## 4. 기능 체크리스트 (요구사항 대응)

### ① 영상 업로드 & 자동 분석
- MP4/MOV/WebM 드래그&드롭·파일 선택 → 메모리 내 `<video>` 즉시 미리보기(음소거 자동 재생, 서버 전송 없음)
- 브라우저에서 실제 **해상도(가로×세로) · 길이(초) · 용량(MB) · 비율(9:16 여부)** 자동 측정
- **5개 플랫폼 규격 자동 진단 배지**
  - YouTube Shorts: ≤3분 · 9:16
  - Instagram Reels: 3~180초 · 9:16
  - TikTok: ≤3분 권장(10분 한도) · 9:16 · ≤1GB
  - X: ≤2분20초(140초) · 해상도(720p~1920) · ≤512MB
  - Threads: ≤5분 · ≤1GB · 9:16 권장
  - 통과 `OK`(에메랄드) / 주의 `주의`(앰버) / 초과 `초과`(로즈) 배지 + 항목별 근거 칩. 세로가 아닌 16:9 영상을 올리면 YouTube·IG·TikTok은 `초과(세로 9:16 아님)`, X·Threads는 `주의`로 표시.
- 샘플 프리셋 3종 원클릭 로딩(용궁사 · 복채로또 · 하루담)

### ② 원본 내용 → 5개 플랫폼 자동 맞춤 변환
- 입력: 원본 제목, 핵심 설명, 콜투액션 링크, 브랜드 태그(용궁사/복채로또/하루담/직접입력)
- **금지어 자동 감지**(복채로또 심의 대비): `당첨 보장 · 당첨 확정 · 100% 당첨 · 무조건 · 100% · 적중 · 보장 · 확정 · 당첨 · 예측 · 대박 · 인생역전`
  - 원본 제목/설명 + 편집한 플랫폼 문구까지 실시간 감지, 감지 즉시 앰버 경고 패널 + 칩 + **`안전 문구로 자동 순화`** 버튼(치환: 당첨 보장→행운 기원, 무조건→함께, 100%→정성껏, 적중→참고 등)
  - 자동 변환 결과물에도 금지어가 남지 않도록 순화 후 생성. 복채로또 브랜드는 `※ 재미로 보는 참고용 콘텐츠입니다.` 문구 자동 삽입.
- 한 번의 클릭으로 5개 플랫폼별 최적 버전 자동 생성

| 플랫폼 | 자동 생성 규격 |
|---|---|
| **YouTube Shorts** | 제목 ≤100자(`#Shorts` 자동 포함) + 설명(링크 + `#Shorts`/해시태그 8개, ≤5,000자) |
| **Instagram Reels** | 훅 1줄 + `•` 줄바꿈 본문 + CTA(`📌 프로필 링크 확인 → 링크`) + 해시태그 15개 (≤2,200자) |
| **TikTok** | 짧고 임팩트 있는 캡션(제목 34자 + 첫 문장 52자) + `👉 프로필 링크에서 확인` + 해시태그 6개 (≤2,200자) |
| **X (Twitter)** | **가중 글자수 280**(한글 2·URL 23) 안에서 **원문 140자 안전 기준**으로 자동 축약 + 링크 + 핵심 태그 2개 |
| **Threads** | 대화형 말투(`여러분, 이거 한번 봐 주세요 👀` … `어떻게 생각하세요? 댓글로 알려 주세요 💬`) + 링크 + 토픽 태그 1개 (≤500자) |

- 플랫폼별 **실시간 글자수 카운터**(예: `35/100`, `319/2200`, `가중 193/280 · 원문 140/140자`, `233/500`) · 90% 도달 시 앰버, 초과 시 로즈 경고 `⚠ N자 초과 — 줄여 주세요` · 개별 수정·`↺ 초기화`·ON/OFF 토글
- 수정 내용은 미리보기·예약·내보내기에 즉시 반영

### ③ 5개 플랫폼 동시 미리보기 & 원클릭 발행 허브
- 플랫폼별 토글 ON/OFF(편집 카드·미리보기 카드 동기화, OFF면 예약·내보내기에서 제외)
- 실제 피드 느낌의 미니 프리뷰: YouTube Shorts(다크) · Instagram Reels · TikTok(오버레이+우측 액션 레일) · X(포스트+링크 카드) · Threads(토픽 태그)
- **반자동 즉시 발행**: 플랫폼별 **`📋 복사 + 업로드 창 열기`** + `복사만`
  - YouTube → `https://www.youtube.com/upload` (YouTube Studio 업로드로 연결)
  - Instagram → `https://www.instagram.com/`
  - TikTok → `https://www.tiktok.com/tiktokstudio/upload?lang=ko-KR`
  - X → `https://x.com/intent/post?text=…` (문구 미리 채워진 작성 창)
  - Threads → `https://www.threads.net/intent/post?text=…`
  - 클립보드 복사 성공/차단 시 안내 토스트(차단 시 `execCommand` 폴백)
- **일괄 예약/시뮬레이션 등록**: 날짜·시간·상태(`예약됨`/`초안`/`API 연동 대기`) 선택 → 켜 둔 플랫폼을 예약 큐에 저장
  - **중복 예약 방지**: 같은 플랫폼 + 같은 날짜·시간이 이미 있으면 건너뛰고 토스트로 안내
  - 현재 예약은 실제 업로드 없이 큐에 저장되는 시뮬레이션임을 화면에 명시
- **발행 패키지 내보내기**: `post-pack.json`(플랫폼별 copyText·uploadUrl·한도·가중치·영상 메타 포함) / `post-pack.txt`(사람이 읽는 발행 시트) 원클릭 다운로드

### ④ 발행 캘린더 / 예약 큐 탭
- `localStorage['multipost_studio_v1']`에 폼·생성 문구·토글·예약 큐·언어·탭까지 영구 저장(새로고침 후 유지)
- 상단 요약(예약됨 · 초안 · API 대기 · 전체), **주간/목록 뷰 전환**, 주간 이동(‹ ›, 이번 주), 오늘 강조
- 주간 뷰: 월~일 7열, 날짜별 플랫폼 컬러 보더 칩(시간·제목·상태), 모바일은 가로 스크롤
- 목록 뷰: 상태 셀렉트로 변경 · 문구 복사 · 삭제(확인 토스트) / 빈 상태 안내 + `스튜디오로 가기`

### ⑤ API 연동 설정 탭 (설계 투명성)
- YouTube Data API v3 · Instagram Graph API · TikTok Content Posting API · X API v2 · Threads API 5개 카드
  - 필요한 권한·스코프 / 심사 난이도 배지(쉬움·보통·어려움) / 비용·한도 / 환경변수 / 발급 콘솔 바로가기 링크 / 현실 팁
  - 키 상태 배지 `미설정 (시뮬레이션)` ↔ `입력됨 (로컬)` 토글(실제 키 값은 브라우저에 저장하지 않음)
- **`.env` 템플릿** 실시간 생성 · 복사 · `.env.example` 다운로드 · 빠른 시작 명령 블록
- 언어(KO/EN) 전환 시 카드·템플릿·안내문까지 함께 번역

### ⑥ KO / EN 토글
- 헤더 우측 `한국어 | EN` — 정적 라벨, 플레이스홀더, 진단 문구, 편집 카드, 미리보기, 캘린더, API 카드, `.env` 주석까지 전환(기본 한국어)

---

## 5. 5개 플랫폼 API 연동 현실 안내

| 플랫폼 | 공식 API | 난이도 | 비용·한도 | 현실 포인트 |
|---|---|---|---|---|
| **YouTube Shorts** | YouTube Data API v3 | 보통 | 무료 · 하루 10,000 유닛(업로드 1건 1,600 → 약 6건/일, 증액 신청 무료) | **가장 먼저 자동화 가능.** 단, 심사(audit) 전 프로젝트의 API 업로드는 비공개로만 게시됨 → 그 전까지는 Studio에서 공개 게시 |
| **X (Twitter)** | X API v2 | 보통 | 무료 티어 월 약 500건 게시(읽기 거의 없음) · 유료 Basic 월 $200~ | 하루 1건이면 월 30건 → **무료 한도 안.** 텍스트 게시 쉬움, 동영상 첨부는 미디어 업로드 권한 별도 |
| **Threads** | Threads API (Meta) | 보통~어려움 | 무료 · 24시간 250건 | 글은 `media_type=TEXT`로 바로 가능. 영상은 공개 URL(media container) 필요, App Review 필요 |
| **Instagram Reels** | Instagram Graph API | **어려움** | 무료 · 24시간 50건 | **프로페셔널 계정 + Facebook 페이지 연결 + App Review + 비즈니스 인증 + 공개 영상 URL 호스팅**까지 필요 |
| **TikTok** | TikTok Content Posting API | **어려움** | 무료 | **Direct Post는 앱 감사(audit) 통과 후** 가능. 감사 전에는 본인 계정에 `SELF_ONLY`(비공개)만. URL 방식은 도메인 소유 확인 필요 |

- 자세한 신청 절차·`curl` 예시·live 전환 방법은 **`api-server/README-API.md`** 참고.
- **추천 순서**: ① 반자동(오늘부터 0원) → ② YouTube API → ③ X → ④ Threads → ⑤ Instagram/TikTok.
- 정책·한도·요금은 자주 바뀌므로 최종 조건은 각 개발자 콘솔에서 확인해야 합니다(2026년 말 공개 정보 기준).

---

## 6. 백엔드 스켈레톤 (`api-server/`)

```bash
cd deliverables/multipost-studio/api-server
cp .env.example .env          # 비워 두면 dry-run (DRY_RUN=1)
python3 server.py --port 8787

curl -s http://127.0.0.1:8787/health
curl -s -X POST http://127.0.0.1:8787/api/publish \
  -H "Content-Type: application/json" \
  -d '{"dry_run": true, "platforms": ["youtube","instagram","tiktok","x","threads"],
       "title": "소원 연등 띄우는 밤의 용궁사", "caption": "밤이 되면 은은한 경관조명이 켜지는 3D 온라인 사찰 용궁사."}'

python3 -m unittest discover -s tests -v     # 37 tests OK
```

- `server.py`: 표준 라이브러리만 사용. `/health` · `/api/platforms` · `/api/validate` · `/api/publish`
- 키 미설정/`dry_run`/`DRY_RUN=1` → `status: "dry_run"`, `published: false`, `simulated_id: "dryrun_<platform>_<hash>"` (실제 게시 없음)
- 금지어·글자수 초과 시 `422` + 오류 코드(`banned_words`·`limit_exceeded`·`title_too_long`·`empty_content`)와 순화 제안(`suggestion`)
- `adapters/youtube.py` · `instagram.py` · `tiktok.py` · `x.py` · `threads.py` — `BaseAdapter` 인터페이스(`spec`, `validate`, `publish`, `live_publish`)로 분리. `.env` 키를 넣고 `DRY_RUN=0` 하면 `live_publish()`가 실제 업로드 API를 호출.
- live 경로는 각 사 공개 문서 기준으로 구현한 뼈대이며 **실제 키로 검증되지는 않았습니다**(테스트 환경에 키 없음 — dry-run 및 `video_path` 누락 오류 경로만 검증).

---

## 7. 품질 검증 결과

### Playwright E2E — **25 / 25 통과** (`e2e-report.json`)
- 환경: 모바일 `390×844`(DPR 2, is_mobile, 터치) · 데스크톱 `1280×800`, `ko-KR`, `Asia/Seoul`
- 전 구간 **콘솔 에러 0 · JS 예외 0 · HTTP 4xx/5xx 0 · 외부 요청 0**(로컬 서버 외 모든 요청 라우팅 차단·계수)
- 모바일 19개 테스트: 초기 로드/폰트/color-scheme, 가로 오버플로 없음, 용궁사·복채로또 프리셋 분석과 5개 플랫폼 진단, 금지어 5개 감지→자동 순화, 5개 플랫폼 자동 변환 제약(제목 100·#Shorts·해시태그 8/15/6/2/1·X 가중 280·원문 140·Threads 500·카운터 일치), IG 초과 경고→초기화, X 카운터 실시간 갱신, 클립보드 복사+업로드 URL 5종(YouTube·IG·TikTok·X intent·Threads intent), post-pack JSON/TXT 다운로드 내용 검증, 토글 OFF 제외, 예약 5건 등록·중복 방지, 새로고침 후 상태 유지, 캘린더 목록/주간 보기·상태 변경·삭제·재로드 유지, API 카드 5종·링크·키 상태 토글·`.env` 복사/다운로드, KO↔EN 전환, 16:9 영상 업로드 시 경고 배지(초과 3·주의 2), 최종 네트워크 클린
- 데스크톱 6개 테스트: 탭/레이아웃, 프리셋 분석·에디터 다열 그리드, 미리보기 3열, 예약·주간 캘린더 기본 보기, API 탭 2열 그리드, 네트워크 클린

### 백엔드 unittest — **37 / 37 통과**
`python3 -m unittest discover -s tests -v` → `Ran 37 tests in 1.0s — OK`
- dry-run 발행(전체·단일·기본값·멱등 simulated_id), 금지어 감지(겹침 마스킹 포함)·순화, X 가중치 280/안전 140, Threads 500, IG·TikTok 2,200, YouTube 제목 100, 빈 내용, 알 수 없는/빈 플랫폼 400, 잘못된 JSON 400, 중복 플랫폼 제거, validate 엔드포인트, CORS preflight, live 전환(키 설정 시 live 모드·video_path 누락 오류·미설정 플랫폼 dry-run 유지), 레지스트리 인터페이스, `.env.example` 키 완전성

### 스크린샷 (`screenshots/`) — 직접 열어 시각 확인 완료
| 파일 | 내용 |
|---|---|
| `01-studio-mobile.png` | 모바일 스튜디오 상단 — 용궁사 프리셋 로드, 영상 분석(720×1280·9.0초·0.38MB·9:16 ✓), 5개 플랫폼 규격 진단 |
| `02-platforms-mobile.png` | 모바일 미리보기 — YouTube Shorts 실피드형 카드 + 복사/업로드 버튼 + Instagram Reels 카드 |
| `03-calendar-mobile.png` | 모바일 발행 캘린더(목록 뷰) — 예약 5건, 상태 셀렉트·문구 복사·삭제 |
| `04-studio-desktop.png` | 데스크톱 스튜디오 상단 — 탭·업로드·진단 레이아웃 |
| `05-api-desktop.png` | 데스크톱 API 연동 탭 — 5개 플랫폼 카드(권한·난이도·비용·env·콘솔 링크) |
| `06-editors-mobile.png` | 플랫폼별 문구 편집 카드 + 실시간 카운터(YouTube 35/100·246/5000, IG 319/2200) |
| `07-hub-schedule-mobile.png` | 일괄 예약 폼(날짜·시간·상태) + 발행 패키지 내보내기 |
| `08-calendar-week-mobile.png` / `08b-…-wed.png` | 모바일 주간 뷰(가로 스크롤, 수요일 5건 칩) |
| `09-api-mobile.png` | 모바일 API 카드(YouTube 키 상태 `입력됨 (로컬)` 표시) |
| `10-studio-en-mobile.png` | 영어(EN) 전환 화면 |
| `11-landscape-warning-mobile.png` | 16:9 영상 업로드 시 `초과`/`주의` 진단 배지 |
| `12-studio-desktop-full.png` | 데스크톱 스튜디오 전체 페이지(에디터 3열·미리보기 3열·예약·내보내기) |
| `13-hub-desktop.png` | 데스크톱 미리보기 3열 |
| `14-calendar-week-desktop.png` | 데스크톱 주간 캘린더(7열) |
| `15-api-desktop-full.png` | 데스크톱 API 탭 전체(.env 템플릿·빠른 시작 포함) |

---

## 8. 데이터 저장 · 프라이버시

- 저장 키: `localStorage['multipost_studio_v1']` 하나 (`lang`, `tab`, `video`, `form`, `generated`, `enabled`, `queue`, `schedule`, `calView`, `calWeekStart`, `apiKeysSet`)
- 업로드한 영상 파일은 **메모리(object URL)에서만** 다뤄지며 어디에도 전송·저장되지 않습니다. 그래서 새로고침하면 내 영상 미리보기는 초기화됩니다(폼·문구·예약은 유지). 샘플 프리셋은 새로고침 후에도 다시 연결됩니다.
- API 키 값은 브라우저에 저장하지 않습니다(체크 표시만 `apiKeysSet`에 저장). 실제 키는 `api-server/.env`에만 두세요.
- 외부 CDN·분석·폰트·이미지 요청 0건. 모든 리소스가 같은 폴더 안에 있습니다.

---

## 9. 알려진 한계 · 다음 단계

- **실제 자동 게시는 아직 꺼져 있습니다.** `api-server`는 어댑터·검증·dry-run까지 완성된 스켈레톤이며, 플랫폼 개발자 앱 승인·OAuth·공개 영상 URL 호스팅(IG·TikTok·Threads)이 있어야 live가 동작합니다.
- 예약 큐는 현재 **시뮬레이션**(로컬 저장)만 합니다. 예약 시각에 서버가 자동 실행되는 스케줄러(크론)는 아직 없습니다.
- X 어댑터는 텍스트 게시만 구현(동영상 첨부는 미디어 업로드 권한·구현 추가 필요). Instagram·TikTok·Threads 어댑터는 공개 영상 URL(`video_url`)이 필요합니다.
- 업로드 영상의 첫 프레임은 브라우저·코덱에 따라 다르게 보일 수 있습니다. MOV(HEVC)는 기기에 따라 재생이 안 될 수 있어 MP4(H.264) 권장.
- 플랫폼 규격 기준(YouTube 3분, IG 180초, TikTok 10분 권장 3분, X 140초·해상도, Threads 5분 등)은 2026년 말 공개 정보 기준입니다. 정책이 바뀌면 `app.js`의 `computeDiagnostics()`와 `api-server/adapters/*.py`의 `PlatformSpec`만 고치면 됩니다.
- 다음 확장 후보: ① YouTube API만 먼저 연결해 완전 자동화 시험 → ② X 연동 → ③ 예약 스케줄러(로컬 크론) → ④ 공개 영상 호스팅(Cloudflare R2 등) 연결로 IG·TikTok·Threads 자동화 → ⑤ 여러 영상 캠페인 동시 관리.

---

## 10. 테스트 다시 돌리기

```bash
cd deliverables/multipost-studio
python3 tools/e2e_test.py                              # 25 tests + screenshots + e2e-report.json
cd api-server && python3 -m unittest discover -s tests -v   # 37 tests
```

> E2E 스크립트는 이 작업 환경의 헤드리스 Chromium 라이브러리 경로(`/workspace/.local/chromedeps/...`)를 자동으로 잡습니다. 다른 PC에서는 그 줄이 없어도 Playwright가 설치돼 있으면 그대로 동작합니다.
