# 🎬 멀티포스트 스튜디오 v1.3

> **숏폼 영상 하나를 5개 플랫폼에 맞게 분석해 플랫폼별 제목/훅 + 해시태그 5개를 뽑고, 한 번에 준비·관리·발행하는 로컬 크리에이터 툴**

원철대표님의 지시("유튜브, 인스타, X, 틱톡, 쓰레드 광고영상 꾸준히 올려야겠네.. SNS 한 번에 다 업로드 가능한 프로그램을 만들어줘")로 만든 **로컬 완성본**입니다.

**v1.3 (2026-12-30 추가 선택)** — "🚀 유튜브 자동 업로드 API(2단계) 실제로 연동하기 (추천·구글 OAuth 세팅 필요)":
별도 유료 서버 없이 **브라우저 OAuth(Google Identity Services) + YouTube Data API v3 Resumable Upload**로 이 브라우저에서 **실제 유튜브 채널에 숏폼을 바로 업로드**합니다. `API 연동` 탭 → YouTube 카드의 **Google OAuth 웹 클라이언트 ID**(공개 값만 `localStorage` 저장 · **Client Secret은 입력·저장 안 함**) → `📖 3분 설정 가이드` → **`Google 계정 연결 (YouTube 권한)`** → `스튜디오` 탭 YouTube Shorts 카드의 **`🚀 유튜브에 바로 업로드`**(공개 범위 `비공개`(기본·안전)/`일부공개`/`공개` · 아동용 여부 기본 꺼짐) → 진행률(%) 바 → 완료 시 `https://youtu.be/{id}` 링크 · YouTube Studio 편집 링크. → **[3-A. YouTube 자동 업로드 API](#3-a-youtube-자동-업로드-api-v13--브라우저-oauth)**

**v1.2 (2026-12-28 추가 지시)** — "메인화면 프로느낌이 나게 로고와함 디자인해서 5초뒤 전환해줘":
메인 홈페이지에 올린 **전용 로고**(`assets/logo-multipost-studio.png`, 512×512 — 보라~인디고 그라데이션 + 겹친 카드·재생·앰버 전송 심볼)를 인트로·헤더·파비콘에 적용하고, 접속하면 **먼저 풀스크린 프로 인트로(스플래시)** 가 뜹니다 — 전용 로고 글로우·플로트 등장, `MultiPost Studio` / `멀티포스트 스튜디오` + `PRO · v1.2` 배지, 서브 카피, 5개 플랫폼 미니 아이콘 필, **5초 원형 링 + 프로그레스 바 카운트다운**, `지금 바로 시작 →` 즉시 전환 버튼, `원철프로그램연구소` 워터마크. **정확히 5초(5000ms) 뒤** 부드러운 페이드아웃으로 스튜디오가 열립니다. → **[5. v1.2 프로 인트로](#-v12-프로-인트로-스플래시--5초-자동-전환)**

**v1.2.1 (2026-12-30 경미 수정 + 로고 통일)** — ① 복채로또 면책 문구를 **X**(짧은 1줄 `※ 재미·참고용` · 가중 280·원문 140 한도 유지)와 **Threads**(전체 문구) 본문에도 자동 포함 ② 금지어 자동 순화 시 받침에 맞춰 조사를 보정(`이번 주 예측으로` → `이번 주 이야기로`) ③ **YouTube·TikTok 플랫폼 배지**를 글자(`YT`·`TT`) 대신 실제 로고 인라인 SVG(YouTube 빨간 둥근 사각형+흰 재생 삼각형, TikTok 검은 배경+시안/레드 겹친 음표)로 교체 — 인트로·규격 진단·분석 카드·편집·미리보기·캘린더·API 탭 전 화면. ④ **Instagram 플랫폼 배지**도 글자(`IG`) 대신 공식 스타일 카메라 로고 인라인 SVG(그라데이션 둥근 사각형 + 흰 둥근 테두리·원형 렌즈·우상단 점)로 교체.

**v1.1 (2026-12-28 추가 지시)** — "영상을분석해서 알고리즘 탈수있는 제목과 해시태그5개 자동추출하는 기능또한 넣어줘" + "전부똑같이말고 각플랫폼마다 분석해서 다 다르게":
영상을 올리면 브라우저 안에서 **핵심 프레임 5장을 캔버스로 캡처**해 색감·밝기·템포·길이·파일명을 분석하고, **5개 플랫폼 각각의 알고리즘 성향에 맞는 서로 다른 제목/첫 줄 훅과 해시태그 정확히 5개**를 자동 제안합니다. → **[3. v1.1 영상 분석 기능](#3-v11-영상-분석--플랫폼별-제목해시태그-5개)**

기본 상태에서는 외부 CDN·외부 API 호출 **0건**, 서버 없이 브라우저에서 100% 동작하며, 데이터는 이 브라우저의 `localStorage['multipost_studio_v1']`에만 저장됩니다.
`AI 정밀 분석(선택)` 스위치를 켰을 때만 운영 중인 무료 AI 프록시로 프레임 이미지를 보내며, Gemini 키는 서버(Cloudflare Worker) 시크릿에만 있고 프론트엔드에는 없습니다.
v1.3의 YouTube 연동도 **사용자가 클라이언트 ID를 저장하거나 `Google 계정 연결`을 누를 때만** Google 스크립트(`accounts.google.com/gsi/client`)를 지연 로드하고, 업로드는 **`🚀 유튜브에 바로 업로드`를 누를 때만** 실행됩니다.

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
0. 접속하면 **프로 인트로**가 5초간 뜨고 자동으로 스튜디오로 넘어갑니다. 기다리지 않으려면 `지금 바로 시작 →`(즉시), 인트로를 건너뛰려면 주소 끝에 `#skip`, 다시 보려면 헤더 로고를 누르세요.
1. **샘플 프리셋** `🪷 용궁사 소원 연등` / `🍀 복채로또 5조합` / `📝 하루담 음성일기` 중 하나를 누르면 — 실제 홍보 숏폼에서 잘라낸 720×1280 샘플 클립으로 규격 진단 + 폼 입력 + 5개 플랫폼 문구까지 한 번에 채워집니다.
2. 내 영상을 쓰려면 **드래그&드롭 / 파일 선택**(MP4·MOV·WebM) → 해상도·길이·용량·비율 자동 측정 + 5개 플랫폼 규격 배지.
3. **`✨ 영상 분석 → 제목·해시태그 5개 추출`** → 프레임 5장 캡처 + 5개 플랫폼 비교 카드(서로 다른 제목/훅 · 해시태그 5개 · 점수·이유) → **`✨ 5개 플랫폼 맞춤형 일괄 적용`**(또는 카드마다 `이 플랫폼에 적용`).
4. 원본 제목·설명·링크·브랜드 태그를 고치고 **`✨ 5개 플랫폼 자동 변환`** → 플랫폼별 문구를 글자수 보며 다듬기.
5. 미리보기 카드에서 **`📋 복사 + 업로드 창 열기`** → 열린 공식 업로드 화면에 붙여넣고 영상 선택 → 게시.
   - **YouTube는 자동으로(v1.3)**: `API 연동` 탭에서 Google OAuth 클라이언트 ID를 저장하고 `Google 계정 연결`을 하면, YouTube Shorts 카드의 **`🚀 유튜브에 바로 업로드`** 로 실제 유튜브 채널에 바로 올라갑니다. → [3-A](#3-a-youtube-자동-업로드-api-v13--브라우저-oauth)
6. 예약은 날짜·시간·상태(`예약됨`/`초안`/`API 연동 대기`)를 골라 **예약 큐**에 등록 → `발행 캘린더` 탭에서 주간/목록으로 관리.
7. **`⬇ post-pack.json` / `⬇ post-pack.txt`** 로 5개 플랫폼 문구 + 플랫폼별 분석 제안을 한 파일로 내보내기.

---

## 3. v1.1 영상 분석 → 플랫폼별 제목·해시태그 5개

### 2-1. 동작 흐름
1. 영상(내 파일 또는 샘플 프리셋) 준비 → 선택 입력 **'영상 핵심 한 줄 · 대사 키워드'** → **`✨ 영상 분석 → 제목·해시태그 5개 추출`**.
2. 브라우저 안에서 8%·28%·50%·72%·92% 지점으로 seek해 **320px JPEG 프레임 5장을 캔버스로 캡처**(썸네일 스트립 + 각 프레임의 밝기 % 표시). 샘플 프리셋은 같은 주소의 MP4를 한 번 fetch해 Blob으로 메모리에서 디코딩하므로 미리보기 재생·네트워크 버퍼링 상태와 무관하게 안정적으로 캡처되고, 업로드 파일은 이미 메모리(blob URL)라 네트워크를 전혀 쓰지 않습니다. 파일은 어디에도 전송되지 않습니다. 네트워크가 너무 느려 샘플을 받지 못하면 길이·해상도·파일명 기준 분석으로 자동 대체합니다(화면에 표시).
3. 캡처한 픽셀에서 평균 밝기·색온도(따뜻함)·채도·프레임 간 변화량(움직임/템포)·장면 변화 폭을 계산하고, 파일명·키워드에서 카테고리를 자동 감지합니다(`lotto/복채/로또` → 복채로또, `temple/용궁사/사찰/소원/연등` → 용궁사, `harudam/하루담/일기` → 하루담, 그 외 → 일반 영상).
4. 결과 카드(`#card-analysis`, 2단계)에 **분석 요약 칩**과 **5개 플랫폼 비교 카드**가 나옵니다. 카드마다:
   - **플랫폼 성향·전략 칩** (`검색 · 클릭률 · 시청 지속` / `호기심·질문형 + 검색 키워드` 등)
   - **추천 점수(55~99점)** + 이유 배지 (`길이 최적` · `질문형 훅` · `검색 키워드` · `저장 유도` · `초단문 훅` · `280자 안` · `금지어 0` …)
   - **제목/첫 줄 훅 편집 상자** + `↻ 다른 제목`(전략별 대안 후보 순환)
   - **해시태그 정확히 5개** — 역할 칩 `대형` 1 · `핵심` 2 · `틈새` 1 · `브랜드` 1. **태그를 누르면 같은 역할의 다른 추천 태그로 교체**, **✎로 직접 편집**
   - **`이 플랫폼에 적용`** 버튼(개별 적용)
5. 상단 **`✨ 5개 플랫폼 맞춤형 일괄 적용`** 또는 카드별 `이 플랫폼에 적용` → 3단계 원본 제목(YouTube 훅 기준)과 4단계 5개 플랫폼 문구·카운터·미리보기가 즉시 갱신됩니다. `맞춤 적용 해제`로 v1.0 공통 규칙으로 되돌릴 수 있습니다.

### 2-2. 플랫폼별 차별화 (서로 다른 제목/훅 · 서로 다른 태그 5개)

| 플랫폼 | 성향 (포커스) | 제목/훅 전략 | 해시태그 5개 배분 |
|---|---|---|---|
| **YouTube Shorts** | 검색 · 클릭률 · 시청 지속 | **호기심·질문형 + 검색 키워드** (`#Shorts` 포함, ≤100자) | 검색 의도·카테고리형 (대형 1 · 핵심 2 · 틈새 1 · 브랜드 1) — 설명에 5개 모두 |
| **Instagram Reels** | 저장 · 공감 · 감성 무드 | **공감·감성 무드형** — 첫 줄 훅 + `•` 짧은 호흡 2줄 + 저장 유도 | 감성·라이프스타일·커뮤니티 탐색형 — 본문에 5개 모두 |
| **TikTok** | 1초 훅 · 댓글 반응 | **반전·직설 초단문** 구어체 (≤70자, 댓글 유도) | 숏폼 트렌드·FYP·반응형 — 캡션에 5개 모두 |
| **X (Twitter)** | 실시간 · 촌철살인 한 줄 | **숫자·리스트형 한 줄** (담백·위트 1~2줄, 130자 이내) | 추천 태그 5개 중 **기본 2개 삽입** (가중 280자·원문 140자 안) · 카드의 스위치로 **5개 모두** 선택 가능 |
| **Threads** | 대화 · 공감 질문 | **대화·공유 유도형** — 진솔한 경험담 + 질문으로 끝나는 2~3줄 (≤500자) | 추천 태그 5개 중 **기본 토픽 태그 1개** · 스위치로 **5개 모두** 선택 가능 |

- 카테고리별 템플릿 4종(용궁사 · 복채로또 · 하루담 · 일반 영상)을 내장했고, **'핵심 한 줄/대사 키워드'를 적으면 5개 플랫폼 훅에 반영**됩니다(일반 영상은 키워드·파일명이 제목의 주제어).
- **금지어 12종 자동 필터**: `당첨 보장` · `당첨 확정` · `100% 당첨` · `무조건` · `100%` · `적중` · `보장` · `확정` · `당첨` · `예측` · `대박` · `인생역전` — 자동 추출 제목·해시태그, 직접 편집한 태그, AI 응답에도 들어오면 즉시 안전한 표현으로 순화하며, 결과 카드의 금지어 배지(`금지어 0`)로 확인할 수 있습니다. 복채로또 계열은 "재미로 보는 참고용" 문구를 유지합니다.
- **중복 최소화**: 카테고리마다 5개 플랫폼의 기본 태그 25개 중 서로 다른 태그가 21~23개가 되도록 배분했고, 어느 두 플랫폼도 같은 태그를 2개 이상 공유하지 않습니다(E2E에서 자동 검증).
- **EN 토글**: v1.0과 같이 UI 라벨만 영어로 바뀌고, 생성되는 문구·제안은 한국어 기준입니다.

### 2-3. 정직한 한계 (화면에도 표기)
- 이 분석은 **영상 속 글자(OCR)나 대사를 직접 듣고 읽는 것이 아니라**, 캡처한 프레임의 색감·밝기·채도·움직임(템포)·길이·해상도·파일명(+선택 입력 키워드)을 근거로 하는 **스마트 로컬 분석**입니다. 화면의 분석 카드 바로 아래에 같은 내용을 작게 표기합니다.
- 더 정밀한 판단이 필요하면 같은 카드의 **`AI 정밀 분석 (선택)`** 스위치를 켜세요. 기본값은 **꺼짐**이며, 켰을 때만 프레임 이미지 5장 + 프롬프트를 운영 중인 무료 AI 프록시(`harudam-aikey-proxy.uuyt556.workers.dev`, 하루담·아이키·쇼피메이트와 공유하는 Cloudflare Worker)로 POST합니다. 응답은 Gemini 구조를 그대로 받아 JSON으로 파싱하고, 금지어 필터·플랫폼 규격을 다시 적용합니다.
  - 요청 헤더: `X-Client-Id`(브라우저별 임의 ID) · `X-App: multipost` · `X-App-Version: 1.2.0` · `X-App-Token`(공개 JS에 쓰이는 앱 식별값 — 비밀 아님). **Gemini API 키는 워커 시크릿에만 있고 프론트엔드·요청 본문에 없습니다.**
  - 한도: 클라이언트당 하루 30회 · IP당 60회 · 전체 3,000회(공유 풀) — 429 `DAILY_LIMIT` / `BUSY`, 504 `TIMEOUT`, 네트워크 오류, 응답 파싱 실패 등 **어떤 실패에서도 로컬 엔진 결과로 자동 폴백**하고 카드에 이유를 표시합니다(`AI 정밀 분석에 연결하지 못해 스마트 로컬 분석으로 자동 전환했어요 (…)`).
  - 2026-12-28 배포 전 워커 상태 확인: `GET /` 200 · `OPTIONS` 프리플라이트 204(`access-control-allow-origin: https://woncheollab.com`) · 실호출 1회 200(`model: gemini-3.5-flash-lite`).
- 분석 프레임(JPEG dataURL 5장, ~100KB)과 분석 결과는 `localStorage`에 함께 저장되어 새로고침 후에도 남습니다. 내 업로드 영상의 원본 파일은 v1.0과 같이 메모리에서만 다뤄지므로 새로고침하면 영상 미리보기만 초기화됩니다(분석 결과·프레임은 유지).

---

## 3-A. YouTube 자동 업로드 API (v1.3 · 브라우저 OAuth)

별도 서버·유료 인프라 없이 **정적 웹(GitHub Pages)에서 바로** YouTube Data API v3로 실제 업로드합니다. 브라우저에서 받은 액세스 토큰(약 1시간)으로 **Resumable Upload**(세션 POST → 영상 PUT)를 진행하고, 진행률(%)을 실시간으로 표시합니다.

### 원철대표님이 Google Cloud Console에서 하실 일 — 딱 3단계
1. **프로젝트 + API 켜기** — `console.cloud.google.com` → 상단 프로젝트 선택 → `새 프로젝트`(예: Multipost Studio) → `API 및 서비스 → 라이브러리`에서 **YouTube Data API v3** 검색 → **사용(Enable)**
2. **OAuth 동의 화면** — `API 및 서비스 → OAuth 동의 화면` → `외부(External)` → 앱 이름·지원 이메일 입력 → **테스트 사용자(Test users)에 본인 Gmail 추가** → 저장
3. **OAuth 웹 클라이언트 ID 만들기** — `API 및 서비스 → 사용자 인증 정보 → + 사용자 인증 정보 만들기 → OAuth 클라이언트 ID` → 유형 **웹 애플리케이션** → **승인된 자바스크립트 원본(Authorized JavaScript origins)** 에 **`https://woncheollab.com`** 입력 → 만들기 → **클라이언트 ID**(`…apps.googleusercontent.com`)를 복사해 멀티포스트 스튜디오 `API 연동` 탭 → YouTube 카드 입력칸에 붙여넣고 **저장**

> **Client Secret은 필요 없습니다.** 이 앱은 공개 클라이언트 ID 하나만 쓰는 브라우저 토큰 흐름(GIS Token Client)이라, 비밀값을 입력받지도 저장하지도 않습니다. (로컬 테스트는 승인된 원본에 `http://localhost:8080` 을 함께 추가)

### 화면에서 쓰는 법
1. `API 연동` 탭 → YouTube 카드 → 클라이언트 ID 저장(이때만 `accounts.google.com/gsi/client` 스크립트를 **지연 로드**) → **`Google 계정 연결 (YouTube 권한)`** → Google 로그인·동의 → 연결된 **채널명·프로필·토큰 만료 시각** 표시 (`youtube.upload` + `youtube.readonly`)
2. `스튜디오` 탭 → YouTube Shorts 카드 하단 **`YouTube 바로 업로드`** 패널 → 공개 범위(**`비공개 (기본·안전)`** / `일부공개` / `공개`) · `아동용 콘텐츠 (Made for Kids)`(기본 꺼짐=false) → **`🚀 유튜브에 바로 업로드`**
3. 진행률(%) 바 → 완료 시 **`https://youtu.be/{id}`** 링크 + **`YouTube Studio에서 편집`** 링크. 미연결 상태에서는 안내 문구 + `API 연동 탭에서 연결 →` 바로가기.

### 업로드 요청 규격 (YouTube Data API v3)
- 세션 생성: `POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`
  - 헤더 `Authorization: Bearer {token}` · `Content-Type: application/json; charset=UTF-8` · `X-Upload-Content-Type` · `X-Upload-Content-Length`
  - 바디 `{"snippet":{"title","description","tags":[…설명의 #해시태그에서 추출],"categoryId":"22"},"status":{"privacyStatus":"private|unlisted|public","selfDeclaredMadeForKids":false}}`
- 영상 전송: 응답 `Location` 주소로 **PUT** (`XMLHttpRequest.upload.onprogress` → 진행률 %)
- 샘플 프리셋 영상도 같은 주소의 MP4를 Blob으로 만들어 업로드합니다(내 영상은 선택한 `File` 그대로). **실제 전송은 사용자가 `🚀 유튜브에 바로 업로드`를 누를 때만** 일어납니다.
- 안전망: 브라우저 CORS 정책상 응답의 `Location` 헤더를 읽을 수 없는 환경이면 자동으로 `uploadType=multipart`(메타+영상 한 번에, 같은 UploadServer)로 대체 업로드합니다(진행률 표시 동일).
- 오류는 친절한 한글로 변환: 할당량 초과(403 `quotaExceeded`) · 토큰 만료(401) · 채널 없음 · 권한 거부 · 형식 오류(400) · 네트워크 오류 등.

### 무료 쿼터 · 주의
| 항목 | 값 |
|---|---|
| YouTube Data API v3 무료 할당량 | **하루 10,000 유닛** (태평양시간 자정 리셋) |
| 업로드 1건 비용 | **1,600 유닛** → **약 6건/일** (그 외 `channels.list` 1유닛) |
| 할당량 증액 | Google Cloud Console에서 무료 신청 가능(심사) |
| 심사(audit) 전 프로젝트 | API 업로드 영상이 **비공개로만 저장**될 수 있음 → YouTube Studio에서 공개로 전환하거나 감사 신청 |
| 토큰 수명 | 약 1시간 · 이 탭의 `sessionStorage`에만 보관(브라우저를 닫으면 사라짐) → 만료 시 `다시 연결` |
| Client Secret | 사용하지 않음 · 입력칸 없음 · 저장 안 함 |

---

## 4. 파일 구조

```
deliverables/multipost-studio/
├── index.html                  # SPA 뼈대 (v1.2 프로 인트로 · 영상 분석 카드 v1.1 · 스튜디오 · 발행 캘린더 · API 연동 탭, KO/EN)
├── styles.css                  # 인디고/바이올렛 + 화이트 + 에메랄드 배지 · 모바일 390×844 우선 · v1.2 인트로 스타일
├── app.js                      # 상태(localStorage) · 인트로 5초 타이머 · 금지어 · 자동 변환 · 영상 분석 · 미리보기 · 캘린더 · API 탭
├── assets/logo-multipost-studio.png  # v1.2 전용 로고 512×512 (인트로 · 헤더 · 파비콘)
├── serve.py                    # 로컬 정적 서버 (Range 지원, 표준 라이브러리)
├── vendor/fonts/               # 자체 호스팅 Noto Sans KR woff2 (OFL 라이선스 포함)
├── samples/                    # 프리셋 미리보기용 무음 720×1280 클립 3종 (0.09~0.38MB)
│   ├── yonggungsa-sample.mp4   #   용궁사 숏폼광고에서 9초 발췌
│   ├── bokchae-lotto-sample.mp4#   복채로또 홍보 숏폼에서 12초 발췌
│   └── harudam-sample.mp4      #   하루담 숏폼에서 10초 발췌
├── screenshots/                # 검증 스크린샷 (01~15 v1.0 + v11-* v1.1 + v12-* v1.2)
├── e2e-report.json             # Playwright E2E 결과 (55/55)
├── tools/
│   ├── e2e_test.py             # Playwright E2E 55개 (v1.0 25 · v1.1 17 · v1.2 13 · 모바일 390×844 · 데스크톱 1280×800)
│   ├── e2e_youtube_test.py     # v1.3 YouTube 자동 업로드 E2E 31개 (GIS·YouTube API 모킹 · 390×844 · 1440×900)
│   └── fixtures/landscape-16x9.mp4  # 규격 경고·일반 영상 분석 검증용 16:9 테스트 클립
└── api-server/                 # ② 공식 API 자동 발행 스켈레톤
    ├── server.py               # stdlib HTTP 서버 · /health · /api/platforms · /api/validate · /api/publish
    ├── .env.example            # 5개 플랫폼 키 템플릿 (DRY_RUN=1 기본)
    ├── README-API.md           # 플랫폼별 API 신청 절차·권한·난이도·비용 한글 안내
    ├── adapters/               # base.py + youtube.py · instagram.py · tiktok.py · x.py · threads.py
    └── tests/test_server.py    # unittest 37개
```

---

## 5. 기능 체크리스트 (요구사항 대응)

### ⓥ v1.3 YouTube 자동 업로드 API 연동 (2026-12-30 추가 선택 대응)
- [x] `API 연동` 탭 YouTube 카드 — **Google OAuth 웹 클라이언트 ID** 입력칸(`localStorage` 저장, 공개 값만 · Client Secret 입력·저장 안 함)
- [x] **접이식 3분 설정 가이드** — `console.cloud.google.com` → YouTube Data API v3 사용 설정 → OAuth 동의 화면(테스트 사용자에 본인 Gmail) → 웹 애플리케이션 OAuth 클라이언트 ID(승인된 자바스크립트 원본 **`https://woncheollab.com`**)
- [x] **`Google 계정 연결 (YouTube 권한)`** / 연결 해제 · 연결된 **채널명·프로필·토큰 만료 시각** 표시 (`youtube.upload` + `youtube.readonly` · GSIS Token Client)
- [x] `스튜디오` 탭 YouTube Shorts 카드 — 연결됨일 때 **`🚀 유튜브에 바로 업로드`** 활성(공개 범위 `비공개(기본·안전)`/`일부공개`/`공개` · 아동용 여부 기본 `false`) · 미연결 시 안내 + `API 연동 탭에서 연결` 바로가기
- [x] **Resumable Upload** — `uploadType=resumable&part=snippet,status` 세션 POST(`title`·`description`·`tags`·`categoryId: "22"`·`privacyStatus`·`selfDeclaredMadeForKids`) → `Location`으로 영상 PUT → 진행률(%) 바 → 완료 시 `https://youtu.be/{id}` · `YouTube Studio에서 편집` 링크
- [x] 오류 한글 안내 — 할당량 초과 · 토큰 만료 · 채널 없음 · 권한 거부 · 형식 오류 · 네트워크 오류 · 로그인 취소/팝업 차단
- [x] `gis` 스크립트는 사용자가 저장/연결을 누를 때만 지연 로드 → 첫 로드 외부 요청 0건 유지 · v1.0~v1.2 기능 100% 보존

### ⓥ v1.2 프로 인트로 (스플래시 · 5초 자동 전환) (2026-12-28 추가 지시 대응)
- [x] 전용 로고 `assets/logo-multipost-studio.png`(512×512) — 인트로 중앙 · 헤더 좌측 · 파비콘(`<link rel="icon" type="image/png">`) 통일
- [x] 풀스크린 프로 인트로 — 깊은 인디고~바이올렛 다크 글래스 톤(오로라 그라데이션·그리드·비네트), `color-scheme: light only` 메타·CSS 유지, 모바일·삼성 인터넷 다크모드 반전에서도 고대비
- [x] 구성 — 로고 글로우·스케일/플로트 등장 애니메이션 · `MultiPost Studio` / `멀티포스트 스튜디오` + `PRO · v1.2` 앰버 배지 · `숏폼 1개로 5개 플랫폼, 알고리즘 맞춤 자동 완성` · 5개 플랫폼 미니 아이콘 필(YouTube·Instagram·TikTok·X·Threads, 한 줄) · `원철프로그램연구소` 워터마크(상단·하단)
- [x] **5초 카운트다운** — 원형 링(그라데이션 진행) + 숫자 5→1 + 프로그레스 바 + `5초 후 스튜디오로 이동…`
- [x] **정확히 5000ms 후** 페이드아웃(0.46s, opacity·scale)으로 인트로가 닫히고 스튜디오가 바로 열림 (E2E 실측: 5038ms에 페이드 시작 · 5494ms에 완전히 닫힘)
- [x] `지금 바로 시작 →` 클릭 시 즉시 전환 (E2E 실측: 클릭→닫힘 483ms, 페이드 시간 포함)
- [x] UX 배려 — 처음 열 때는 무조건 인트로 표시(세션 캐시로 숨기지 않음, 새로고침해도 다시 보임) · URL `#skip`이면 바로 스튜디오 · 헤더 로고를 누르면 인트로 재생(타이머 리셋) · Esc로 닫기 · `prefers-reduced-motion` 배려
- [x] v1.0·v1.1 기능 100% 유지 (영상 업로드·프레임 5장 캡처·플랫폼별 제목/훅·해시태그 5개·금지어 12종·AI 정밀 분석 토글·캘린더·API 탭·KO/EN·자체 호스팅 폰트, EN에서는 인트로 문구도 영어)
- [x] 인트로도 자체 호스팅 자원만 사용 — 외부 CDN·요청 0건

### ⓥ v1.1 영상 분석 → 플랫폼별 제목·해시태그 5개 (2026-12-28 추가 지시 대응)
- [x] `✨ 영상 분석 → 제목·해시태그 5개 추출` 버튼 → 프레임 5장 캔버스 캡처 + 썸네일 스트립(밝기 % 표시)
- [x] 키 없이 0원 스마트 로컬 엔진 — 파일명·길이·해상도·비율·프레임 밝기/색온도/채도/움직임 + 선택 키워드, 브랜드/카테고리 자동 감지
- [x] 정직한 한계 표기 + 바로 옆 '핵심 한 줄/대사 키워드' 입력칸 → 재추출
- [x] 선택형 AI 멀티모달 어댑터(운영 중인 무료 프록시) — 실패·한도·오프라인 시 로컬 자동 폴백, 프론트엔드에 API 키 없음
- [x] 플랫폼별로 **서로 다른** 제목/훅 5종(호기심·질문형 / 공감·감성 무드형 / 반전·직설 초단문 / 숫자·리스트 한 줄 / 대화·공유 유도형) + 점수·이유 배지 + `↻ 다른 제목` + 직접 편집 + `이 플랫폼에 적용`
- [x] 해시태그 정확히 5개(대형 1 · 핵심 2 · 틈새 1 · 브랜드 1) × 5플랫폼, 플랫폼 간 중복 최소화, 클릭 교체 · ✎ 직접 편집
- [x] X는 기본 2개(5개 토글) / Threads는 기본 1개(5개 토글) — 플랫폼 규격·스팸 방지 기준
- [x] 금지어 12종 자동 필터 — 자동 추출·직접 편집·AI 응답 모두
- [x] `✨ 5개 플랫폼 맞춤형 일괄 적용` / `맞춤 적용 해제` → 3단계 제목·4단계 5개 플랫폼 문구·카운터·미리보기 즉시 갱신
- [x] v1.0 기능 전부 유지 + v1.1 배지 · 모바일 390×844 터치 UI · KO/EN · `color-scheme: light only` · 외부 CDN 0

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
- **YouTube 카드 — 브라우저 OAuth 자동 업로드(v1.3)**: OAuth 웹 클라이언트 ID 입력·저장/삭제 · 접이식 3분 설정 가이드 · `Google 계정 연결` / `연결 해제` · 채널명·프로필·토큰 만료 시각
- **`.env` 템플릿** 실시간 생성 · 복사 · `.env.example` 다운로드 · 빠른 시작 명령 블록
- 언어(KO/EN) 전환 시 카드·템플릿·안내문까지 함께 번역

### ⑥ KO / EN 토글
- 헤더 우측 `한국어 | EN` — 정적 라벨, 플레이스홀더, 진단 문구, 편집 카드, 미리보기, 캘린더, API 카드, `.env` 주석까지 전환(기본 한국어)

---

## 6. 5개 플랫폼 API 연동 현실 안내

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

## 7. 백엔드 스켈레톤 (`api-server/`)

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

## 8. 품질 검증 결과

### Playwright E2E — **55 / 55 통과** (`e2e-report.json`) — v1.0 회귀 25 + v1.1 17 + v1.2 13 (v1.3 변경 후에도 그대로 통과·첫 로드 외부 요청 0건 유지)
- 환경: 모바일 `390×844`(DPR 2, is_mobile, 터치) · 데스크톱 `1280×800`, `ko-KR`, `Asia/Seoul`
- 전 구간 **콘솔 에러 0 · JS 예외 0 · HTTP 4xx/5xx 0 · 외부 요청 0**(로컬 서버 외 모든 요청 라우팅 차단·계수)
- **v1.0 모바일 19개**: 초기 로드/폰트/color-scheme, 가로 오버플로 없음, 용궁사·복채로또 프리셋 분석과 5개 플랫폼 진단, 금지어 5개 감지→자동 순화, 5개 플랫폼 자동 변환 제약(제목 100·#Shorts·해시태그 8/15/6/2/1·X 가중 280·원문 140·Threads 500·카운터 일치), IG 초과 경고→초기화, X 카운터 실시간 갱신, 클립보드 복사+업로드 URL 5종, post-pack JSON/TXT 다운로드 내용 검증, 토글 OFF 제외, 예약 5건 등록·중복 방지, 새로고침 후 상태 유지, 캘린더 목록/주간 보기·상태 변경·삭제·재로드 유지, API 카드 5종·링크·키 상태 토글·`.env` 복사/다운로드, KO↔EN 전환, 16:9 영상 업로드 시 경고 배지(초과 3·주의 2), 최종 네트워크 클린
- **v1.0 데스크톱 6개**: 탭/레이아웃, 프리셋 분석·에디터 다열 그리드, 미리보기 3열, 예약·주간 캘린더 기본 보기, API 탭 2열 그리드, 네트워크 클린
- **v1.1 모바일 15개** (새 컨텍스트 · `v11-mobile/*`):
  - `v01` 초기 UI(v1.1 배지, 분석 카드, AI 스위치 기본 꺼짐, 오버플로 없음)
  - `v02` 용궁사 프리셋 분석 → 프레임 5장 JPEG dataURL 썸네일 렌더 · 요약 칩 · 카드 5장 · 카드마다 점수·이유 배지·전략 칩 · 역할 배분(대형1·핵심2·틈새1·브랜드1) · **제목 5개 모두 다름** · **해시태그 정확히 5개×5플랫폼, 서로 다른 태그 ≥21/25, 두 플랫폼 쌍 중복 ≤1** · **금지어 0**
  - `v03` 복채로또 프리셋 — 금지어 0 · '재미로/참고' 톤 유지 · 무드(어둡고 차분한)/템포(보통)
  - `v04` 하루담 프리셋 — 무드(밝고 화사한)/템포(잔잔한) · 훅 5개 distinct
  - `v05` 일반 영상(16:9 fixture) + 핵심 키워드 `제주 감귤 30초 정리` — 카테고리 general · 키워드가 훅 ≥4곳에 반영 · 파생 태그 · 프레임 5장
  - `v06` `5개 플랫폼 맞춤형 일괄 적용` → 3단계 원본 제목 갱신, 5개 플랫폼 문구 자동 갱신(YT 5태그/IG 5/TikTok 5/X 2/Threads 1), 카운터·미리보기 동기화, 편집 문구 첫 줄 5개 모두 다름
  - `v07` X·Threads '5개 모두' 스위치 → 5개 삽입(가중 280·500자 안) ↔ 기본(2개/1개) 복귀
  - `v08` 해시태그 클릭 교체(중복 없이) · ✎ 직접 편집 → 편집 문구 반영 · 금지어 태그 편집 시 자동 순화
  - `v09` `↻ 다른 제목` 교체 · YouTube 훅 직접 편집 · `맞춤 적용 해제`(레거시 8/15 복귀) · 개별 `이 플랫폼에 적용`(1/5) · 재일괄 적용
  - `v10` 핵심 키워드 재분석 → 훅 변경·키워드 반영·금지어 0
  - `v11` AI 어댑터 모의 검증(page.route) — 요청 헤더(`X-App: multipost`·`X-App-Token`·`X-Client-Id`)와 프레임 `inlineData` 5장 확인, 금지어 섞인 AI 응답 자동 순화, `DAILY_LIMIT`·파싱 불가 응답→로컬 자동 폴백, API 키 없음 확인
  - `v12` KO↔EN 전환 시 분석 패널 라벨·전략·버튼 번역
  - `v13` 새로고침 후 분석 결과·프레임·적용 상태·편집 문구 유지
  - `v15` 느린 네트워크에서 프리셋 직후 곧바로 분석을 눌러도 프레임 5장 캡처(실사이트 버그 회귀 방지)
  - `v14` 콘솔·JS 예외·외부 요청·HTTP 오류 0, 가로 오버플로 없음
- **v1.1 데스크톱 2개** (`v11-desktop/*`): 분석 카드 3열 그리드·입력/버튼 한 줄 배치, 적용 후 문구·네트워크 클린
- **v1.2 모바일 8개** (새 컨텍스트 · 해시 없는 기본 URL 첫 로드 · `v12-mobile/*`):
  - `i01` 최초 로드 시 인트로가 먼저 표시 · 전용 로고 `naturalWidth=512`(인트로·헤더 `.brand-mark img`) · 파비콘 PNG · 타이틀/한글명/`PRO · v1.2`/서브 카피/플랫폼 필 5개/워터마크 · **카운트다운 5** · 링 진행 · 풀스크린 390×844 · 오버플로 없음
  - `i02` **`screenshots/v12-intro-mobile.png`** (390×844) 촬영 · 약 1.6초 시점에 카운트다운이 줄어드는 중(4) · 인트로 유지
  - `i03` **자동 전환 실측** — 로드 후 5038ms에 페이드 시작(`is-leaving`) → 5494ms에 `hidden` · 스크롤 잠금 해제 · 스튜디오 노출 (허용 범위 4900~5650 / 5200~6400ms)
  - `i04` 자동 전환 직후 스튜디오 동작 — 프리셋 클릭→`720×1280` 진단→편집 카드 5장 · `v12-studio-after-auto-mobile.png`
  - `i05` 새로고침 후 인트로가 다시 표시(세션 캐시 숨김 없음) · `지금 바로 시작` 클릭→닫힘 483ms(클릭 175ms 시점, 자동 타이머보다 먼저)
  - `i06` `#skip` 해시 — 로드 즉시 인트로 숨김(`html.intro-skip`) · 스크롤 잠금 없음 · 1.2초 뒤에도 숨김 유지
  - `i07` 헤더 로고(`#brandHome`) 클릭 → 인트로 재생(등장 애니메이션·카운트다운 5 리셋) → `지금 바로 시작`으로 다시 닫힘
  - `i08` v1.2 콘솔 에러 0 · JS 예외 0 · 외부 요청 0 · HTTP 4xx/5xx 0 · 요청 실패 0
- **v1.2 데스크톱 5개** (`v12-desktop/*`): 1280×800 인트로 풀커버·글래스 패널 중앙 정렬·플랫폼 필 한 줄·오버플로 없음 · **`screenshots/v12-intro-desktop.png`** · 자동 전환 실측(5050ms 페이드 시작 → 5532ms 닫힘) · 헤더 로고 재생 · 콘솔·네트워크 클린
- **v1.0·v1.1 회귀 42개**는 모두 `#skip` 해시로 인트로를 건너뛰고 기존 그대로 통과

### v1.3 YouTube 자동 업로드 E2E — **31 / 31 통과** (`deliverables/multipost-studio-qa/v130-local-youtube-results.json` · 라이브 `v130-live-youtube-results.json`)
`python3 tools/e2e_youtube_test.py` — Google Identity Services 스크립트 · YouTube Data API v3 · 채널 썸네일은 `page.route`로 모킹(실제 계정·실제 업로드는 하지 않음), 요청 헤더·바디를 캐처해 검증
- **모바일 390×844 27개**: 첫 로드 v1.3·외부 요청 0건(gis 미로드)·미연결 업로드 안내 / `API 연동 탭에서 연결` 바로가기 / 가이드 펼침(4단계·`https://woncheollab.com`) / 잘못된 클라이언트 ID 저장 거부 / 유효 ID 저장→localStorage·gis 1회 지연 로드·새로고침 유지(gis 재요청 없음) / 모킹 연결(initTokenClient client_id·scope `youtube.upload`+`youtube.readonly` · 채널명·프로필·토큰 만료 시각) / 스튜디오 연결됨 패널(비공개 기본·아동용 꺼짐·업로드 버튼 활성) / 옵션 선택→저장·새로고침 유지 / **Resumable Upload 모킹 검증** — 세션 POST URL·헤더(`Authorization`·`Content-Type`·`X-Upload-Content-Type: video/mp4`·`X-Upload-Content-Length`)·바디(`snippet.title`·`description`·`tags`·`categoryId: "22"`·`status.privacyStatus: "private"`·`selfDeclaredMadeForKids: false`), PUT 영상 바이트(394,163B 전액)·`video/mp4`, 진행률 바(`%`·aria)·버튼 비활성, 완료 링크 `https://youtu.be/MOCK_VID12345`·`https://studio.youtube.com/video/MOCK_VID12345/edit` / 할당량 초과 403 → 친절한 한글 안내 / `Location` 미노출 환경 → `uploadType=multipart` 대체 업로드 완료 / 연결 해제·클라이언트 ID 삭제 / 팝업 닫힘·access_denied 안내 / 콘솔·예외·예상 밖 외부 요청 0
- **데스크톱 1440×900 4개**: API 탭 가이드 펼침·연결됨·가로 넘침 0 → `screenshots/v130-youtube-api.png` / 스튜디오 YouTube 카드 업로드 패널 화면 안·가로 넘침 0 → `screenshots/v130-youtube-upload.png` / 모킹 업로드 완료 링크 2종 → `v130-youtube-done.png` / 콘솔·예외·외부 요청 0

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
| **`v11-01-analysis-yonggungsa-mobile.png`** | (v1.1) 모바일 — 분석 카드 상단: 키워드 입력·분석 버튼·AI 스위치·프레임 5장 썸네일·요약 칩·일괄 적용 버튼 |
| **`v11-02-analysis-cards-mobile.png`** | (v1.1) 모바일 — YouTube Shorts 카드(점수 99·이유 배지·전략 칩·제목 편집·역할 칩 해시태그 5개·다른 제목·적용 버튼) |
| **`v11-03-analysis-bokchae-mobile.png`** | (v1.1) 복채로또 프리셋 — 금지어 0 · 무드/템포 칩 · 프레임 5장 |
| **`v11-04-analysis-general-mobile.png`** | (v1.1) 일반 영상(16:9) + 핵심 키워드 — 일반 카테고리 분석 |
| **`v11-05-analysis-applied-mobile.png`** | (v1.1) `5개 플랫폼 맞춤형 일괄 적용` 후 — `적용됨 5/5 플랫폼` 칩·카드 강조 |
| **`v11-06-applied-editors-mobile.png`** | (v1.1) 적용 후 4단계 편집 카드 — 플랫폼별 맞춤 제목/훅·해시태그 5개·동적 규격 노트·카운터 |
| **`v11-07-analysis-keyword-mobile.png`** | (v1.1) 핵심 키워드 재분석 결과 |
| **`v11-08-analysis-en-mobile.png`** | (v1.1) 영어(EN) 모드의 분석 패널 |
| **`v11-09-analysis-desktop.png`** | (v1.1) 데스크톱 — 프레임 5장 + 5개 플랫폼 비교 카드 3열 그리드 |
| **`v11-10-studio-v11-desktop-full.png`** | (v1.1) 데스크톱 스튜디오 전체 페이지(1~5단계) |
| **`v11-11-applied-editors-desktop.png`** | (v1.1) 데스크톱 — 적용 후 플랫폼별 편집 카드 |
| **`v11-12-live-woncheollab-production.png`** | **라이브 `https://woncheollab.com/multipost-studio/` 실기기 검증** — v1.1.3 배포 후 실제 사이트에서 파일 업로드 → 영상 분석(프레임 5장 캡처·요약 칩) → `5개 플랫폼 맞춤형 일괄 적용`(`적용됨 5/5 플랫폼`) |
| **`v12-intro-mobile.png`** | (v1.2) 모바일 390×844 — 프로 인트로: 전용 로고·타이틀·`PRO · v1.2`·서브 카피·플랫폼 필 5개·원형 카운트다운·프로그레스 바·`지금 바로 시작 →`·워터마크 |
| **`v12-intro-desktop.png`** | (v1.2) 데스크톱 1280×800 — 인트로(글래스 패널 중앙 정렬·플랫폼 필 한 줄) |
| **`v12-studio-after-auto-mobile.png`** | (v1.2) 5초 자동 전환 직후 스튜디오 — 전용 로고 헤더 + 프리셋 로드 |
| **`v12-live-intro-mobile.png`** | **라이브 `https://woncheollab.com/multipost-studio/` 인트로 실측 스크린샷** |
| **`v130-youtube-api.png`** | (v1.3) 데스크톱 1440 API 탭 YouTube 카드 — `v1.3 NEW YouTube 자동 업로드 (브라우저 OAuth)` · 클라이언트 ID 저장됨 · 3분 설정 가이드 펼침(4단계·원본 `https://woncheollab.com`) · 채널명·프로필·토큰 만료 시각 연결 박스 |
| **`v130-youtube-upload.png`** | (v1.3) 데스크톱 1440 스튜디오 YouTube Shorts 카드 — `YouTube 바로 업로드` 패널(채널 칩 · 공개 범위 `비공개 (기본·안전)` · 아동용 콘텐츠 · `🚀 유튜브에 바로 업로드`) |
| `v130-youtube-done.png` / `v130-youtube-done-mobile.png` | (v1.3) 모킹 업로드 완료 — `✅ 업로드 완료!` · `https://youtu.be/{id}` · `YouTube Studio에서 편집` (데스크톱/모바일) |
| `v130-youtube-progress-mobile.png` | (v1.3) 모바일 390 — 업로드 진행률 바(%)와 `⏳ 업로드 중…` 상태 |

---

## 9. 데이터 저장 · 프라이버시

- 저장 키: `localStorage['multipost_studio_v1']` 하나 (`lang`, `tab`, `video`, `form`, `generated`, `enabled`, `queue`, `schedule`, `calView`, `calWeekStart`, `apiKeysSet`, v1.1: `analysis`, `analysisKeyword`, `analysisAutoDesc`, `aiAnalysis`, `aiClientId`, v1.3: `ytClientId`, `ytGranted`, `ytChannel`, `ytUploadOpts`)
- 업로드한 영상 파일은 **메모리(object URL)에서만** 다뤄지며 어디에도 전송·저장되지 않습니다. 그래서 새로고침하면 내 영상 미리보기는 초기화됩니다(폼·문구·예약은 유지). 샘플 프리셋은 새로고침 후에도 다시 연결됩니다.
- v1.1 영상 분석은 **기본적으로 전부 이 브라우저 안에서** 처리됩니다(프레임 캔버스 캡처·색감/템포 통계·문구 생성). 분석 결과와 캡처 프레임(JPEG dataURL 5장, 합계 100KB 안팎)은 같은 `localStorage` 키에 저장됩니다.
- **`AI 정밀 분석(선택)`을 켰을 때만** 캡처한 프레임 이미지 5장 + 프롬프트가 운영 중인 무료 AI 프록시(`harudam-aikey-proxy.uuyt556.workers.dev`)로 전송됩니다. 보내는 식별자는 브라우저별 임의 `X-Client-Id`(개인정보 아님)와 공개 앱 식별값뿐입니다. 켜기 전까지 외부 요청은 0건입니다.
- API 키 값은 브라우저에 저장하지 않습니다(체크 표시만 `apiKeysSet`에 저장). 실제 키는 `api-server/.env`에만 두세요. Gemini 키는 프록시 워커의 서버 시크릿에만 있습니다.
- **YouTube OAuth(v1.3)**: Google OAuth **웹 클라이언트 ID**(공개 값)만 `localStorage`의 `ytClientId`에 저장하고, **Client Secret은 입력칸도 저장도 없습니다**. 액세스 토큰(약 1시간)은 이 탭의 `sessionStorage['multipost_studio_yt_token']`에만 두며 브라우저를 닫으면 사라집니다. 채널 공개 정보(`ytChannel`: 채널 id·이름·프로필 URL)만 `localStorage`에 남고 `연결 해제` 시 즉시 삭제합니다. `accounts.google.com/gsi/client` 스크립트는 클라이언트 ID를 저장하거나 `Google 계정 연결`을 누를 때만 지연 로드합니다.
- 외부 CDN·분석·폰트·이미지 요청 0건. 모든 리소스가 같은 폴더 안에 있습니다.

---

## 10. 알려진 한계 · 다음 단계

- **영상 분석은 OCR/음성 인식이 아닙니다.** 프레임 색감·밝기·채도·움직임·길이·해상도·파일명(+입력 키워드)을 근거로 카테고리별 템플릿에 채워 넣는 방식이라, 영상 속 실제 대사·화면 문구를 자동으로 읽지 않습니다. 대신 '핵심 한 줄/대사 키워드'를 입력하면 5개 플랫폼 훅에 반영됩니다. 더 정밀한 판단이 필요하면 `AI 정밀 분석(선택)`을 켜세요.
- AI 정밀 분석은 공유 프록시(하루담·아이키·쇼피메이트와 같은 워커의 익명 버킷)를 씁니다 — 클라이언트당 하루 30회 · IP당 60회 · 전체 3,000회 공유. 별도 전용 버킷은 워커에 아직 없습니다(요청이 늘면 분리 필요).
- AI 분석 응답의 품질은 모델에 따라 달라집니다. 응답이 스키마를 벗어나거나 금지어가 섞이면 로컬 필터·규격을 다시 적용하고, 부족한 항목은 로컬 제안으로 채웁니다.
- 키워드/무드별 문구는 카테고리 4종(용궁사·복채로또·하루담·일반) 템플릿 기반입니다. 그 밖의 새 브랜드는 '일반 영상' + 키워드로 동작하며, 새 카테고리 템플릿은 `app.js`의 `AN_CATS`에 추가하면 됩니다.
- **실제 자동 게시 현황**: **YouTube는 v1.3부터 이 브라우저에서 바로 실제 업로드됩니다**(브라우저 OAuth + Data API v3, 공개 클라이언트 ID만 있으면 됨 · 쿼터 10,000유닛/일 ≈ 약 6건/일). `api-server`는 나머지 4개 플랫폼(Instagram·TikTok·X·Threads) 어댑터 스켈레톤으로, 플랫폼 개발자 앱 승인·OAuth·공개 영상 URL 호스팅이 있어야 live가 동작합니다.
- YouTube 업로드는 심사(audit) 전 Google Cloud 프로젝트면 비공개로만 저장될 수 있고, 액세스 토큰은 약 1시간 뒤 만료됩니다(만료·할당량 초과 시 친절한 안내 후 다시 연결/재시도).
- 예약 큐는 현재 **시뮬레이션**(로컬 저장)만 합니다. 예약 시각에 서버가 자동 실행되는 스케줄러(크론)는 아직 없습니다.
- X 어댑터는 텍스트 게시만 구현(동영상 첨부는 미디어 업로드 권한·구현 추가 필요). Instagram·TikTok·Threads 어댑터는 공개 영상 URL(`video_url`)이 필요합니다.
- 업로드 영상의 첫 프레임은 브라우저·코덱에 따라 다르게 보일 수 있습니다. MOV(HEVC)는 기기에 따라 재생·프레임 캡처가 안 될 수 있어 MP4(H.264) 권장.
- 플랫폼 규격 기준(YouTube 3분, IG 180초, TikTok 10분 권장 3분, X 140초·해상도, Threads 5분 등)은 2026년 말 공개 정보 기준입니다. 정책이 바뀌면 `app.js`의 `computeDiagnostics()`와 `api-server/adapters/*.py`의 `PlatformSpec`만 고치면 됩니다.
- 다음 확장 후보: ① ~~YouTube API 연결~~ → **v1.3에서 완료**(브라우저 OAuth Resumable Upload) → ② 프록시에 `multipost` 전용 한도 버킷 추가 → ③ X 연동 → ④ 예약 스케줄러(로컬 크론) → ⑤ 공개 영상 호스팅 연결로 IG·TikTok·Threads 자동화. 예약 시각에 자동으로 YouTube 업로드하는 스케줄러는 아직 없습니다(현재는 버튼을 누르는 즉시 업로드).

---

## 11. 테스트 다시 돌리기

```bash
cd deliverables/multipost-studio
python3 tools/e2e_test.py                              # 55 tests (v1.0 25 + v1.1 17 + v1.2 13) + screenshots + e2e-report.json
python3 tools/e2e_youtube_test.py                      # 31 tests (v1.3 YouTube OAuth · Resumable Upload 모킹) + screenshots + qa/v130-local-youtube-results.json
# 라이브 검증 (배포 후)
python3 tools/e2e_youtube_test.py --base https://woncheollab.com/multipost-studio --shot-prefix v130- --out v130-live-youtube-results.json
cd api-server && python3 -m unittest discover -s tests -v   # 37 tests
```

> E2E 스크립트는 이 작업 환경의 헤드리스 Chromium 라이브러리 경로(`/workspace/.local/chromedeps/...`)를 자동으로 잡습니다. 다른 PC에서는 그 줄이 없어도 Playwright가 설치돼 있으면 그대로 동작합니다.
