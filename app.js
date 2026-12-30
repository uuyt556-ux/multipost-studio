/*!
 * 멀티포스트 스튜디오 v1.3 — app.js
 * YouTube Shorts · Instagram Reels · TikTok · X · Threads
 * v1.3: YouTube Data API v3 실제 자동 업로드 — 브라우저 OAuth(Google Identity Services) + Resumable Upload
 *       (공개 클라이언트 ID만 사용 · Client Secret 저장 안 함 · gis 스크립트는 사용자가 연결/저장할 때만 지연 로드)
 * v1.2: 전용 로고 + 프리미엄 프로 인트로(스플래시 · 5초 카운트다운 자동 전환 · '지금 바로 시작' 즉시 전환 · #skip)
 * v1.1: 영상 프레임 분석 → 플랫폼별 제목/훅 + 해시태그 5개 자동 추출 (스마트 로컬 엔진 + 선택형 AI 정밀 분석)
 * 100% 로컬 실행: 외부 CDN/API 호출 없음 · localStorage['multipost_studio_v1'] 저장
 *   (선택형 AI 정밀 분석을 켰을 때만 운영 중인 무료 AI 프록시로 프레임 이미지를 보냅니다 — Gemini 키는 서버 시크릿에만 있음)
 */
(function () {
  'use strict';

  /* ════════════════════════════════════════════════════════════════
   * 1. 상수 · 플랫폼 메타 · 샘플 프리셋
   * ════════════════════════════════════════════════════════════════ */
  const STORAGE_KEY = 'multipost_studio_v1';
  const PLATFORM_IDS = ['youtube', 'instagram', 'tiktok', 'x', 'threads'];

  /* v1.2.1 — 플랫폼 배지: YouTube·TikTok·Instagram은 글자(YT·TT·IG) 대신 실제 로고 SVG를 인라인으로 표시 (외부 CDN 없음) */
  const TT_NOTE_PATH = 'M15.6 3.5c.4 2 1.8 3.4 3.9 3.7v2.7c-1.5 0-2.8-.5-3.9-1.3v5.7a5.4 5.4 0 1 1-5.4-5.4c.35 0 .7.03 1.05.1v2.75a2.65 2.65 0 1 0 1.85 2.55V3.5h2.5z';
  const PM_SVG = {
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.6 7.2l7.2 4.8-7.2 4.8z" fill="#fff"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.5"/><circle cx="17" cy="7" r="1.15" fill="#fff" stroke="none"/></svg>',
    tiktok: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${TT_NOTE_PATH}" fill="#25F4EE" transform="translate(-1.4 -1.1)"/><path d="${TT_NOTE_PATH}" fill="#FE2C55" transform="translate(1.4 1.1)"/><path d="${TT_NOTE_PATH}" fill="#fff"/></svg>`
  };
  const PLATFORM_META = {
    youtube: { name: 'YouTube Shorts', mark: 'pm-youtube', markText: 'YT', svg: PM_SVG.youtube, color: '#ef4444' },
    instagram: { name: 'Instagram Reels', mark: 'pm-instagram', markText: 'IG', svg: PM_SVG.instagram, color: '#dd2a7b' },
    tiktok: { name: 'TikTok', mark: 'pm-tiktok', markText: 'TT', svg: PM_SVG.tiktok, color: '#111827' },
    x: { name: 'X (Twitter)', mark: 'pm-x', markText: 'X', color: '#0f172a' },
    threads: { name: 'Threads', mark: 'pm-threads', markText: '@', color: '#111827' }
  };
  function markInner(m) { return m.svg || esc(m.markText); }

  const UPLOAD_STATIC = {
    youtube: 'https://www.youtube.com/upload',
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/tiktokstudio/upload?lang=ko-KR'
  };
  const UPLOAD_HOST = {
    youtube: 'youtube.com/upload',
    instagram: 'instagram.com',
    tiktok: 'tiktok.com/tiktokstudio',
    x: 'x.com/intent/post',
    threads: 'threads.net/intent/post'
  };

  const LIMITS = { youtube: 100, instagram: 2200, tiktok: 2200, x: 280, threads: 500 };
  const STATUS_KEY = { scheduled: 'stScheduled', draft: 'stDraft', api_pending: 'stApiPending' };

  /* v1.3 — YouTube Data API v3 실제 자동 업로드 (브라우저 OAuth · Resumable Upload)
     · 공개 OAuth 웹 클라이언트 ID만 사용한다 (Client Secret은 입력받지도 저장하지도 않음)
     · gis 스크립트(accounts.google.com/gsi/client)는 사용자가 '저장' 또는 'Google 계정 연결'을 누를 때만 지연 로드
     · 액세스 토큰(약 1시간)은 이 탭의 sessionStorage에만 보관, 채널 공개 정보(id·이름·프로필)만 localStorage에 저장 */
  const YT_OAUTH = {
    gisSrc: 'https://accounts.google.com/gsi/client',
    scopes: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
    uploadSessionUrl: 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    uploadMultipartUrl: 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
    channelsUrl: 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
    tokenKey: 'multipost_studio_yt_token',
    categoryId: '22',
    maxTitle: 100,
    maxDesc: 5000,
    maxTagsChars: 450
  };
  const YT_PRIVACY = ['private', 'unlisted', 'public'];

  /* 샘플 프리셋 — 실제 홍보 숏폼에서 잘라낸 720×1280 미리보기 클립(무음) */
  const PRESETS = {
    yonggungsa: {
      sample: 'samples/yonggungsa-sample.mp4',
      fileName: 'yonggungsa-sample.mp4',
      w: 720, h: 1280, duration: 9.0, bytes: 394163,
      nameKey: 'presetYonggungsa',
      form: {
        title: '소원 연등 띄우는 밤의 용궁사 🌙',
        description: '밤이 되면 은은한 경관조명이 켜지는 3D 온라인 사찰 용궁사. 소원 연등을 띄우고 108염주를 굴리며, 동자승 도반들과 마음을 나눠 보세요. 스마트폰에서 바로 만나는 마음 쉼터입니다.',
        link: 'https://woncheollab.com/online-temple/',
        brand: 'yonggungsa',
        customBrand: ''
      }
    },
    bokchae: {
      sample: 'samples/bokchae-lotto-sample.mp4',
      fileName: 'bokchae-lotto-sample.mp4',
      w: 720, h: 1280, duration: 12.0, bytes: 361161,
      nameKey: 'presetBokchae',
      form: {
        title: '이번 주 토요일, 복채로또 5조합 함께 골라요 🍀',
        description: '사주와 만세력으로 오늘의 행운 번호를 참고해 보는 복채로또. 매주 토요일 5조합을 함께 살펴보고 내 번호를 저장해 회차마다 대조해 보세요. 재미로 즐기는 참고용 콘텐츠입니다.',
        link: 'https://play.google.com/store/apps/details?id=com.bokchaelotto.app',
        brand: 'bokchae',
        customBrand: ''
      }
    },
    harudam: {
      sample: 'samples/harudam-sample.mp4',
      fileName: 'harudam-sample.mp4',
      w: 720, h: 1280, duration: 10.0, bytes: 86598,
      nameKey: 'presetHarudam',
      form: {
        title: '말로 남기는 1분 일기, 하루담 📝',
        description: '오늘 하루를 짧게 말하면 AI가 일기로 정리해 주는 하루담. 생각이 많아 글로 못 쓰는 날에도 30초면 충분해요. 음성으로 남기고 마음의 숨을 돌려 보세요.',
        link: 'https://play.google.com/store/apps/details?id=com.woncheol.harudam',
        brand: 'harudam',
        customBrand: ''
      }
    }
  };

  /* 브랜드 태그 사전 — 태그 8개(설명용) + 추가 7개 = 릴스 15개 */
  const BRANDS = {
    yonggungsa: {
      emoji: '🪷', isLotto: false,
      tags: ['용궁사', '온라인사찰', '소원연등', '마음쉼', '힐링', '사찰여행', '108염주', '3D사찰'],
      extra15: ['릴스', 'Reels', '숏폼', '일상기록', '힐링타임', '추천', '불교문화'],
      tt: ['용궁사', '온라인사찰', '소원연등', '힐링', '사찰여행', '불교문화'],
      x2: ['용궁사', '온라인사찰'],
      topic: '#용궁사'
    },
    bokchae: {
      emoji: '🍀', isLotto: true,
      tags: ['복채로또', '사주로또', '만세력', '행운번호', '로또앱', '토요일로또', '오늘의운세', '재미로'],
      extra15: ['릴스', 'Reels', '숏폼', '주말기분', '행운', '추천', '일상'],
      tt: ['복채로또', '사주로또', '행운번호', '로또앱', '오늘의운세', '재미로'],
      x2: ['복채로또', '사주로또'],
      topic: '#복채로또'
    },
    harudam: {
      emoji: '📝', isLotto: false,
      tags: ['하루담', '음성일기', 'AI일기', '마음기록', '하루정리', '습관', '감정기록', '일기앱'],
      extra15: ['릴스', 'Reels', '숏폼', '자기계발', '마음챙김', '루틴', '기록'],
      tt: ['하루담', '음성일기', 'AI일기', '마음기록', '하루정리', '습관'],
      x2: ['하루담', '음성일기'],
      topic: '#하루담'
    }
  };

  /* 복채로또 등 광고 심의에서 문제가 되는 금지어 — 긴 표현부터 검사 */
  const BANNED = [
    { label: '당첨 보장', re: /당첨\s*보장/g, replace: '행운 기원' },
    { label: '당첨 확정', re: /당첨\s*확정/g, replace: '행운 기원' },
    { label: '100% 당첨', re: /100\s*%\s*당첨/g, replace: '행운 기원' },
    { label: '무조건', re: /무조건/g, replace: '함께' },
    { label: '100%', re: /100\s*%/g, replace: '정성껏' },
    { label: '적중', re: /적중/g, replace: '참고' },
    { label: '보장', re: /보장/g, replace: '기원' },
    { label: '확정', re: /확정/g, replace: '기대' },
    { label: '당첨', re: /당첨/g, replace: '행운' },
    { label: '예측', re: /예측/g, replace: '이야기' },
    { label: '대박', re: /대박/g, replace: '설렘' },
    { label: '인생역전', re: /인생\s*역전/g, replace: '기분 전환' }
  ];

  /* ════════════════════════════════════════════════════════════════
   * v1.1 — 영상 분석 결과: 플랫폼별 제목/훅 + 해시태그 5개 (카테고리별 템플릿·태그 풀)
   *   · 기본: 스마트 로컬 엔진 (0원 · 오프라인) — 프레임 색감·템포·길이·파일명·키워드 기반
   *   · 선택: AI 정밀 분석 — 운영 중인 무료 AI 프록시(harudam-aikey-proxy)에 프레임 이미지를 보내
   *     더 정밀한 제목/태그를 받아옴. 실패·한도 초과·오프라인 시 로컬 엔진으로 자동 폴백.
   *     ※ appToken 은 공개 JS에 들어가는 앱 식별값(비밀 아님). Gemini API 키는 워커 서버 시크릿에만 있음.
   * ════════════════════════════════════════════════════════════════ */
  const AI_PROXY = {
    url: 'https://harudam-aikey-proxy.uuyt556.workers.dev',
    app: 'multipost',
    appToken: 'hd-ak-app-2026-1',
    timeoutMs: 26000
  };
  const AN_ROLES = ['large', 'core1', 'core2', 'niche', 'brand'];
  const AN_ROLE_LABEL = { large: 'anRoleLarge', core1: 'anRoleCore', core2: 'anRoleCore', niche: 'anRoleNiche', brand: 'anRoleBrand' };
  const AN_FOCUS_KEY = { youtube: 'anFocusYoutube', instagram: 'anFocusInstagram', tiktok: 'anFocusTiktok', x: 'anFocusX', threads: 'anFocusThreads' };
  const AN_STRAT_KEY = { youtube: 'anStratYoutube', instagram: 'anStratInstagram', tiktok: 'anStratTiktok', x: 'anStratX', threads: 'anStratThreads' };
  const AN_CAT_LABEL = { yonggungsa: 'anCatYonggungsa', bokchae: 'anCatBokchae', harudam: 'anCatHarudam', general: 'anCatGeneral' };

  /* 카테고리별 플랫폼 맞춤 템플릿.
     · 훅: 5개 플랫폼이 서로 다른 전략(호기심·질문형 / 공감·감성 / 반전·직설 초단문 / 숫자·리스트 한 줄 / 대화·공유 유도)을 쓰도록 따로 씀.
     · 태그: 플랫폼마다 [0]이 기본 선택, 나머지는 교체용 후보. 플랫폼끼리 겹침을 최소화하도록 배분. */
  const AN_CATS = {
    yonggungsa: {
      brand: 'yonggungsa', emoji: '🪷',
      desc: '밤이 되면 은은한 경관조명이 켜지는 3D 온라인 사찰 용궁사. 소원 연등을 띄우고 108염주를 굴리며, 동자승 도반들과 마음을 나눠 보세요. 스마트폰에서 바로 만나는 마음 쉼터입니다.',
      hooks: {
        youtube: (c) => {
          const tail = c.kw ? c.kw : '온라인 사찰';
          return [
            `밤이 되면 더 빛나는 용궁사, 소원 연등 띄워 보셨어요? | ${tail} #Shorts`,
            `스마트폰으로 만나는 3D 용궁사 | 108염주 굴리고 소원 빌어 봤어요 #Shorts`,
            `소원 연등 띄우는 밤의 용궁사 🌙 ${c.kw ? c.kw + ' ' : ''}#Shorts`
          ];
        },
        instagram: (c) => {
          const b = c.kw ? `\n• ${c.kw}` : '';
          return [
            `${c.moodEmoji} 마음이 지칠 때, 밤의 용궁사에서 소원 하나 띄워 보세요\n• 108염주 굴리며 하루 정리${b}\n• 저장해 두고 힘든 날 다시 꺼내 보기`,
            `✨ 불면의 밤, 나만의 작은 사찰이 필요할 때\n• 경관조명 켜진 3D 용궁사 산책${b}\n• 저장 각! 잠들기 전 3분 힐링`,
            `🪷 조용한 밤, 소원 하나 적어 두고 싶은 날\n• 소원 연등에 한 줄 소원 담기${b}\n• 마음에 드는 문장은 저장해 두기`
          ];
        },
        tiktok: (c) => [
          `잠 안 오는 밤엔 여기 와 봐 🌙 소원 연등 하나 띄우고 가라${c.kw ? '\n' + c.kw : ''}`,
          `이거 진짜 절이야?ㅋㅋ 스마트폰 속 용궁사 소원 빌고 감${c.kw ? '\n' + c.kw : ''}`,
          `소원 빌고 싶은데 절 갈 시간 없지? 🌙 10초면 됨${c.kw ? '\n' + c.kw : ''}`
        ],
        x: (c) => [
          `밤이 되면 경관조명이 켜지는 3D 온라인 사찰, 용궁사. 소원 연등 하나 띄우고 108염주를 굴리면 마음이 한결 가볍습니다.${c.kw ? '\n' + c.kw : ''}`,
          `스마트폰 속 3D 사찰 용궁사에서 소원 연등을 띄워 봤습니다. 화면인데도 은근히 진지해집니다.${c.kw ? '\n' + c.kw : ''}`,
          `용궁사에서 기억할 3가지: 108염주 굴리기 · 소원 연등 띄우기 · 동자승 도반과 한마디.${c.kw ? '\n' + c.kw : ''}`
        ],
        threads: (c) => [
          `요즘 잠들기 전에 3D 온라인 사찰 용궁사에 들어가서 소원 연등 하나 띄우고 자요. 화면 속인데도 묘하게 마음이 가라앉더라고요.${c.kw ? '\n' + c.kw : ''}\n여러분은 잠 안 오는 밤에 뭐 하세요?`,
          `오늘 처음으로 온라인 사찰에서 108염주 굴려 봤는데, 생각보다 집중이 잘 되네요.${c.kw ? '\n' + c.kw : ''}\n여러분은 마음 복잡할 때 어떻게 정리하세요?`,
          `용궁사에 소원 연등 띄우러 갔다가 경관조명에 반해서 한참 서 있었어요.${c.kw ? '\n' + c.kw : ''}\n여러분은 최근에 마음이 편해진 순간 있었나요?`
        ]
      },
      tags: {
        youtube: {
          large: ['불교', '사찰', '힐링', '종교'],
          core1: ['용궁사', '소원연등', '108염주', '용궁사앱'],
          core2: ['소원연등', '소원빌기', '연등', '108염주'],
          niche: ['온라인사찰', '3D사찰', '사찰체험', '스마트사찰'],
          brand: ['원철프로그램연구소', '용궁사앱', '원철랩']
        },
        instagram: {
          large: ['힐링스타그램', '감성스타그램', '여행스타그램', '데일리힐링'],
          core1: ['마음쉼', '마음쉼터', '휴식', '멘탈케어'],
          core2: ['사찰여행', '야경', '밤풍경', '조용한밤'],
          niche: ['108염주', '사찰스타그램', '야경스팟', '템플스테이'],
          brand: ['용궁사', '소원등', '불교문화']
        },
        tiktok: {
          large: ['fyp', '추천', '틱톡추천', '포유'],
          core1: ['소원연등', '용궁사', '소원빌기', '연등'],
          core2: ['힐링영상', '힐링타임', '밤루틴', '잠들기전'],
          niche: ['사찰브이로그', '사찰야경', '3D사찰', '온라인사찰'],
          brand: ['용궁사앱', '원철프로그램연구소', '원철랩']
        },
        x: {
          large: ['명상', '마음챙김', '휴식', '힐링'],
          core1: ['연등', '소원빌기', '용궁사', '108염주'],
          core2: ['사찰야경', '동자승', '3D사찰', '밤의사찰'],
          niche: ['마음치유', '밤산책', '불교이야기', '멘탈리셋'],
          brand: ['원철프로그램연구소', '원철랩', '용궁사앱']
        },
        threads: {
          large: ['힐링', '마음', '위로', '토닥토닥'],
          core1: ['도반', '동자승', '108염주', '소원빌기'],
          core2: ['마음쉼터', '사찰이야기', '잠들기전', '밤일기'],
          niche: ['밤의사찰', '소원이야기', '마음토닥', '사찰수다'],
          brand: ['용궁사', '원철프로그램연구소', '원철랩']
        }
      }
    },
    bokchae: {
      brand: 'bokchae', emoji: '🍀',
      desc: '사주와 만세력으로 오늘의 행운 번호를 참고해 보는 복채로또. 매주 토요일 5조합을 함께 살펴보고 내 번호를 저장해 회차마다 대조해 보세요. 재미로 즐기는 참고용 콘텐츠입니다.',
      hooks: {
        youtube: (c) => {
          const tail = c.kw ? c.kw : '복채로또 5조합 참고용';
          return [
            `이번 주 로또, 사주로 번호 골라봤어요 | ${tail} #Shorts`,
            `토요일 로또 번호 고민 끝 | 만세력으로 뽑은 5조합 공개 #Shorts`,
            `사주로 로또 번호를? 복채로또 5조합 같이 골라요 🍀 #Shorts`
          ];
        },
        instagram: (c) => {
          const b = c.kw ? `\n• ${c.kw}` : '';
          return [
            `🍀 토요일 전에 뽑아보는 나만의 행운 번호\n• 사주·만세력으로 참고 번호 뽑기${b}\n• 저장해 두고 토요일에 꺼내 보기`,
            `✨ 이번 주 내 번호, 같이 골라 볼래요?\n• 만세력으로 뽑은 참고용 5조합${b}\n• 마음에 드는 번호만 저장해 두기`,
            `🌙 토요일 밤, 혼자 조용히 번호 골라 보는 시간\n• 사주로 오늘의 행운 번호 참고${b}\n• 저장 각! 다음 주에 다시 비교하기`
          ];
        },
        tiktok: (c) => [
          `로또 번호 아직 안 샀지? 🍀 사주로 뽑은 5조합 참고해 봐${c.kw ? '\n' + c.kw : ''}`,
          `번호 고민 1초 컷 🍀 이번 주 5조합 같이 골라요${c.kw ? '\n' + c.kw : ''}`,
          `자동으로 살까 고민 중이면 잠깐 봐 👀 참고용 5조합 있음${c.kw ? '\n' + c.kw : ''}`
        ],
        x: (c) => [
          `사주와 만세력으로 이번 주 참고 번호 5조합을 뽑아봤습니다. 재미로 보는 참고용이에요.${c.kw ? '\n' + c.kw : ''}`,
          `매주 토요일, 복채로또로 5조합을 뽑아 저장해 둡니다. 이번 주는 이런 조합이에요.${c.kw ? '\n' + c.kw : ''}`,
          `이번 주 로또 번호, 3가지만 기억하세요: 사주 참고 · 5조합 저장 · 재미로 보기.${c.kw ? '\n' + c.kw : ''}`
        ],
        threads: (c) => [
          `매주 토요일마다 복채로또로 5조합 뽑아서 저장해 두는데, 마음에 드는 번호가 하나도 없을 때가 제일 억울해요 😂${c.kw ? '\n' + c.kw : ''}\n여러분은 로또 번호 그냥 자동으로 사나요, 직접 고르나요?`,
          `재미로 사주 보면서 로또 번호 뽑아 보는 게 요즘 소소한 낙이에요.${c.kw ? '\n' + c.kw : ''}\n여러분은 토요일 저녁에 뭐 하면서 쉬세요?`,
          `이번 주는 만세력 보고 번호를 골라 봤어요. 재미로만 보는 거 아시죠?${c.kw ? '\n' + c.kw : ''}\n여러분은 행운 번호 같은 거 믿는 편인가요?`
        ]
      },
      tags: {
        youtube: {
          large: ['로또', '로또번호', '주말', '복권'],
          core1: ['복채로또', '사주로또', '만세력', '사주'],
          core2: ['사주로또', '만세력', '행운번호', '번호참고'],
          niche: ['만세력', '번호참고', '로또앱', '사주풀이'],
          brand: ['복채로또앱', '원철프로그램연구소', '원철랩']
        },
        instagram: {
          large: ['오늘의운세', '운세스타그램', '주말스타그램', '데일리운세'],
          core1: ['행운번호', '오늘의행운', '행운', '행운기원'],
          core2: ['주말계획', '토요일', '주말기분', '토요일밤'],
          niche: ['사주이야기', '만세력이야기', '운세풀이', '재미로보기'],
          brand: ['복채로또', '복채로또앱', '원철랩']
        },
        tiktok: {
          large: ['fyp', '틱톡추천', '추천', '포유'],
          core1: ['로또번호', '이번주로또', '번호뽑기', '로또'],
          core2: ['재미로보는', '번호뽑기', '행운찾기', '이번주운세'],
          niche: ['토요일루틴', '주말루틴', '로또이야기', '번호고르기'],
          brand: ['원철프로그램연구소', '복채로또앱', '원철랩']
        },
        x: {
          large: ['사주', '운세', '명리', '오늘의운세'],
          core1: ['오늘의행운', '이번주운세', '행운번호', '사주이야기'],
          core2: ['로또이야기', '번호이야기', '로또번호', '번호참고'],
          niche: ['재미로', '참고용', '번호이야기', '운세이야기'],
          brand: ['원철프로그램연구소', '원철랩', '복채로또앱']
        },
        threads: {
          large: ['토요일', '주말', '수다', '주말수다'],
          core1: ['복채로또', '로또수다', '사주이야기', '로또이야기'],
          core2: ['행운기원', '번호이야기', '토요일밤', '행운번호'],
          niche: ['토요일밤', '주말수다', '로또수다', '사주수다'],
          brand: ['복채로또', '원철프로그램연구소', '원철랩']
        }
      }
    },
    harudam: {
      brand: 'harudam', emoji: '📝',
      desc: '오늘 하루를 짧게 말하면 AI가 일기로 정리해 주는 하루담. 생각이 많아 글로 못 쓰는 날에도 30초면 충분해요. 음성으로 남기고 마음의 숨을 돌려 보세요.',
      hooks: {
        youtube: (c) => {
          const tail = c.kw ? c.kw : '30초 음성일기';
          return [
            `말로 남기는 1분 일기, 하루담 📝 | ${tail} #Shorts`,
            `오늘 하루, 말로만 정리해 봤어요 | AI 일기 하루담 #Shorts`,
            `글 못 쓰는 날에도 괜찮아요 | 말하는 일기 하루담 📝 #Shorts`
          ];
        },
        instagram: (c) => {
          const b = c.kw ? `\n• ${c.kw}` : '';
          return [
            `📝 글 못 쓰는 날에도 30초면 충분해요\n• 오늘 하루 짧게 말로 남기기${b}\n• 저장해 두고 내일 아침 다시 읽기`,
            `🌙 잠들기 전 30초, 오늘을 말로 마무리해요\n• 생각나는 대로 편하게 말하기${b}\n• 저장해 두고 한 달 뒤에 다시 보기`,
            `✨ 일기 쓰다 포기했다면, 이번엔 말로 해보세요\n• 30초 음성으로 하루 정리${b}\n• 저장 각! 내일의 나에게 보내는 한마디`
          ];
        },
        tiktok: (c) => [
          `일기 쓰다 포기한 사람 여기 모여 👀 말로 30초면 끝${c.kw ? '\n' + c.kw : ''}`,
          `오늘 기분 말로 털어놨더니 일기가 됐어요 📝${c.kw ? '\n' + c.kw : ''}`,
          `일기 왜 못 쓰는지 아세요? 손이 아파서임 ㅋㅋ 말로 하면 됨${c.kw ? '\n' + c.kw : ''}`
        ],
        x: (c) => [
          `오늘 하루를 30초 말로 남기면 AI가 일기로 정리해 줍니다. 글 쓰기 부담스러운 날에 딱.${c.kw ? '\n' + c.kw : ''}`,
          `퇴근길에 오늘 있었던 일을 말로 남겼더니 일기 한 편이 완성됐어요. 하루담.${c.kw ? '\n' + c.kw : ''}`,
          `하루담 쓰는 3단계: 말하기 · AI 정리 · 저장. 30초면 오늘 하루가 기록으로 남습니다.${c.kw ? '\n' + c.kw : ''}`
        ],
        threads: (c) => [
          `요즘 하루담에 퇴근길에 오늘 있었던 일을 말로 남기는데, 글로 쓰는 것보다 훨씬 솔직해지더라고요.${c.kw ? '\n' + c.kw : ''}\n여러분은 하루 정리 어떻게 하세요?`,
          `일기 앱을 몇 번이나 지웠는지 모르는데, 말로 남기는 건 꾸준히 하게 되네요.${c.kw ? '\n' + c.kw : ''}\n여러분은 오늘 하루 어땠어요?`,
          `잠들기 전에 오늘 있었던 일을 30초쯤 중얼거려요. 그걸 AI가 일기로 정리해 주니까 내일의 제가 읽어요.${c.kw ? '\n' + c.kw : ''}\n여러분은 내일의 나에게 뭐라고 말해 주고 싶나요?`
        ]
      },
      tags: {
        youtube: {
          large: ['일기', '기록', '자기계발', '습관'],
          core1: ['하루담', '음성일기', '말로쓰는일기', '하루담앱'],
          core2: ['음성일기', 'AI일기', '30초일기', '한줄일기'],
          niche: ['AI일기', '일기앱', '마음기록', '음성기록'],
          brand: ['하루담앱', '원철프로그램연구소', '원철랩']
        },
        instagram: {
          large: ['기록스타그램', '일상스타그램', '자기계발스타그램', '데일리기록'],
          core1: ['하루정리', '오늘의기록', '마음정리', '하루마무리'],
          core2: ['감정기록', '마음챙김', '오늘하루', '내일의나'],
          niche: ['일기쓰기', '필사', '저장각', '감정일기'],
          brand: ['하루담', '하루담앱', '원철랩']
        },
        tiktok: {
          large: ['fyp', '틱톡추천', '추천', '포유'],
          core1: ['30초일기', '말하는일기', '음성일기', '일기'],
          core2: ['퇴근길일기', '하루마무리', '잠들기전', '오늘의한줄'],
          niche: ['일기앱추천', '마음관리', '루틴만들기', '말로쓰기'],
          brand: ['원철프로그램연구소', '하루담앱', '원철랩']
        },
        x: {
          large: ['마음챙김', '자기계발', '습관', '기록'],
          core1: ['한줄일기', '말로쓰는일기', '오늘의한줄', '하루담'],
          core2: ['감정정리', '하루마무리', '생각정리', '마음정리'],
          niche: ['마음기록', '기록습관', '일기습관', '퇴근길기록'],
          brand: ['하루담', '원철프로그램연구소', '원철랩']
        },
        threads: {
          large: ['위로', '수다', '공감', '토닥토닥'],
          core1: ['오늘하루', '하루이야기', '하루담', '오늘의기록'],
          core2: ['마음토닥', '내일의나', '잠들기전', '하루정리'],
          niche: ['밤일기', '일기이야기', '마음이야기', '수다일기'],
          brand: ['원철프로그램연구소', '하루담앱', '원철랩']
        }
      }
    },
    general: {
      brand: null, emoji: '✨',
      desc: '',
      hooks: {
        youtube: (c) => {
          const k = c.kwText;
          return [
            `${k} | 30초로 정리해 봤어요 #Shorts`,
            `${k} 이거 아셨어요? | 놓치면 아쉬운 포인트 #Shorts`,
            `${k} | 직접 해보고 느낀 점 #Shorts`
          ];
        },
        instagram: (c) => {
          const k = c.kwText;
          return [
            `✨ ${k}, 이렇게 해보세요\n• 짧게 정리한 핵심 포인트\n• 저장해 두고 필요할 때 다시 보기`,
            `🌿 오늘의 ${k}, 30초 안에 정리해 드려요\n• 놓치기 쉬운 포인트만 쏙\n• 저장 각! 나중에 다시 보기`,
            `💡 ${k} 궁금했던 분들께\n• 한눈에 보는 핵심 요약\n• 궁금한 점은 댓글로 남겨 주세요`
          ];
        },
        tiktok: (c) => {
          const k = c.kwText;
          return [
            `${k} 이거 모르면 아쉬워요 👀 진짜 쉬워요`,
            `${k} 해봤는데 반응이… 👀 댓글로 알려줘`,
            `${k} 30초 정리 들어가요 👀 끝까지 보면 남는 거 있음`
          ];
        },
        x: (c) => {
          const k = c.kwText;
          return [
            `${k}: 핵심만 한 줄로. 자세한 내용은 영상에서.`,
            `${k} 직접 해보고 남긴 짧은 메모. 생각보다 괜찮았습니다.`,
            `${k} — 3가지만 기억하면 됩니다. 이유는 영상에.`
          ];
        },
        threads: (c) => {
          const k = c.kwText;
          return [
            `${k} 해보신 적 있나요? 저는 최근에 처음 해봤는데 생각보다 괜찮더라고요.\n여러분은 어떠세요?`,
            `오늘 ${k}에 대해 새로 알게 된 건데, 은근 많이들 궁금해하더라고요.\n여러분은 어떻게 생각하세요?`,
            `${k} 짧게 정리해 봤어요. 틀린 부분 있으면 알려 주세요.\n여러분은 어떻게 하고 계세요?`
          ];
        }
      },
      tags: null
    }
  };

  function generalTags(k) {
    const kk = k || '숏폼';
    const K = (s) => cleanTag(kk + s);
    return {
      youtube: {
        large: ['꿀팁', '정보', '숏폼', '알아두면좋은'],
        core1: [kk, K('꿀팁'), K('정리'), K('후기')],
        core2: [K('꿀팁'), '핵심정리', '30초정리', K('정리')],
        niche: ['30초정리', '한눈에보기', '초보가이드', '핵심요약'],
        brand: ['원철프로그램연구소', '원철랩', '직접해봄']
      },
      instagram: {
        large: ['일상기록', '감성스타그램', '데일리', '일상스타그램'],
        core1: [K('일상'), '오늘의기록', K('이야기'), K('기록')],
        core2: ['오늘의팁', '소소한일상', K('이야기'), '오늘하루'],
        niche: ['저장각', '나중에볼것', '꿀정보', '저장필수'],
        brand: ['감성숏폼', '원철프로그램연구소', '원철랩']
      },
      tiktok: {
        large: ['fyp', '틱톡추천', '추천', '포유'],
        core1: [K('영상'), K('숏폼'), K('영상추천'), '숏폼추천'],
        core2: ['이거봐', '꿀정보', '한방에정리', '이거모르면'],
        niche: ['초간단', '꿀팁영상', '따라하기', '30초컷'],
        brand: ['숏폼추천', '원철프로그램연구소', '원철랩']
      },
      x: {
        large: ['오늘의이슈', '생각', '정보공유', '오늘의팁'],
        core1: [K('후기'), K('생각'), '한줄평', K('이야기')],
        core2: ['짧은메모', '핵심요약', '세줄요약', '한줄정리'],
        niche: ['정보공유', '읽을거리', '아는척', '공유용'],
        brand: ['원철프로그램연구소', '원철랩', '감성숏폼']
      },
      threads: {
        large: ['이야기', '수다', '공감', '오늘의수다'],
        core1: [K('이야기'), '오늘하루', '이야기', K('생각')],
        core2: ['오늘하루', '여러분은', '어떻게생각', '소소한이야기'],
        niche: ['일상수다', '생각나눔', '궁금해서', '여쭤봐요'],
        brand: ['원철프로그램연구소', '원철랩', '감성숏폼']
      }
    };
  }

  /* API 연동 카드 데이터 (2026년 말 공개 정보 기준) */
  const API_META = {
    youtube: {
      apiName: 'YouTube Data API v3',
      consoleUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
      difficulty: 'mid',
      scopes: { ko: 'youtube.upload (또는 youtube.force-ssl) · OAuth 2.0', en: 'youtube.upload (or youtube.force-ssl) · OAuth 2.0' },
      cost: { ko: '무료 · 하루 할당량 10,000 유닛 (업로드 1건 = 1,600 유닛, 약 6건/일)', en: 'Free · 10,000 quota units/day (1,600 per upload, ~6/day)' },
      tip: {
        ko: '할당량 증액 신청은 무료. 심사(audit) 전 프로젝트에서 API로 올린 영상은 비공개로만 게시되니, 공개 게시는 YouTube Studio에서 하거나 감사를 신청하세요.',
        en: 'Quota increase is free. Uploads from unaudited projects stay private — publish in YouTube Studio or apply for an audit.'
      },
      env: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET', 'YOUTUBE_REFRESH_TOKEN']
    },
    instagram: {
      apiName: 'Instagram Graph API (Content Publishing)',
      consoleUrl: 'https://developers.facebook.com/apps/',
      difficulty: 'hard',
      scopes: { ko: 'instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement', en: 'instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement' },
      cost: { ko: '무료 · 24시간 50건 한도', en: 'Free · 50 posts / 24h' },
      tip: {
        ko: '인스타그램을 프로페셔널(비즈니스·크리에이터) 계정으로 전환하고 Facebook 페이지와 연결해야 합니다. App Review와 비즈니스 인증이 필요하고, 영상은 공개 URL로 넘겨야 해서 외부 호스팅 주소도 있어야 해요.',
        en: 'Needs a Professional (Business/Creator) account linked to a Facebook Page, App Review, business verification, and a public video URL for the media container.'
      },
      env: ['META_APP_ID', 'META_APP_SECRET', 'IG_USER_ID', 'IG_ACCESS_TOKEN']
    },
    tiktok: {
      apiName: 'TikTok Content Posting API',
      consoleUrl: 'https://developers.tiktok.com/',
      difficulty: 'hard',
      scopes: { ko: 'user.info.basic, video.upload 또는 video.publish', en: 'user.info.basic, video.upload or video.publish' },
      cost: { ko: '무료', en: 'Free' },
      tip: {
        ko: 'Direct Post(바로 게시)는 앱 감사(audit)를 통과해야 하며, 감사 전에는 연동한 본인 계정에 비공개(SELF_ONLY)로만 올라갑니다. URL 업로드 방식은 도메인 소유 확인이 필요해요.',
        en: 'Direct Post requires an app audit; before that posts go out private (SELF_ONLY) to authorized accounts. URL-based upload needs domain verification.'
      },
      env: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET', 'TIKTOK_ACCESS_TOKEN']
    },
    x: {
      apiName: 'X API v2',
      consoleUrl: 'https://developer.x.com/en/portal/dashboard',
      difficulty: 'mid',
      scopes: { ko: 'tweet.read, tweet.write, users.read, offline.access (+ 미디어 업로드)', en: 'tweet.read, tweet.write, users.read, offline.access (+ media upload)' },
      cost: { ko: '무료 티어 월 약 500건 게시(읽기 거의 없음) · 유료 Basic 월 $200~', en: 'Free tier ~500 posts/month (almost no reads) · Basic from $200/month' },
      tip: {
        ko: '하루 1건씩 올려도 X는 월 30건 수준이라 무료 한도 안에 들어옵니다. 다만 무료 티어는 읽기 API가 거의 없고, 동영상 첨부는 미디어 업로드 권한이 따로 필요해요. 요금·한도는 자주 바뀌니 콘솔에서 확인하세요.',
        en: 'One post a day is ~30/month on X — inside the free limit. The free tier has almost no read access, and video needs media upload permission. Plans change often; check the console.'
      },
      env: ['X_API_KEY', 'X_API_SECRET', 'X_ACCESS_TOKEN', 'X_ACCESS_TOKEN_SECRET']
    },
    threads: {
      apiName: 'Threads API (Meta)',
      consoleUrl: 'https://developers.facebook.com/docs/threads',
      difficulty: 'mid',
      scopes: { ko: 'threads_basic, threads_content_publish', en: 'threads_basic, threads_content_publish' },
      cost: { ko: '무료 · 24시간 250건 한도', en: 'Free · 250 posts / 24h' },
      tip: {
        ko: 'Meta 개발자 앱과 App Review가 필요하고, 영상 게시는 인스타그램처럼 공개 URL(media container)을 거쳐야 합니다. 글만 올릴 때는 intent 링크로 바로 열 수 있어요.',
        en: 'Needs a Meta developer app and App Review; video posts use a public URL media container like Instagram. Text-only posts open via an intent link.'
      },
      env: ['THREADS_APP_ID', 'THREADS_APP_SECRET', 'THREADS_USER_ID', 'THREADS_ACCESS_TOKEN']
    }
  };

  /* ════════════════════════════════════════════════════════════════
   * 2. 다국어 (KO / EN)
   * ════════════════════════════════════════════════════════════════ */
  const I18N = {
    ko: {
      appTitle: '멀티포스트 스튜디오',
      appSub: '숏폼 하나로 5개 플랫폼',
      introSub: '숏폼 1개로 5개 플랫폼, 알고리즘 맞춤 자동 완성',
      introCountSuffix: '초 후 스튜디오로 이동…',
      introStart: '지금 바로 시작 →',
      introReplay: '인트로 다시 보기',
      modePill: '로컬 모드 · 외부 전송 없음',
      tabStudio: '스튜디오', tabCalendar: '발행 캘린더', tabApi: 'API 연동',
      secUploadTitle: '영상 업로드 & 규격 진단',
      secUploadSub: '파일은 이 브라우저 안에서만 읽습니다. 서버로 전송되지 않아요.',
      srcNone: '영상 없음', srcFile: '내 영상', srcSample: '샘플 영상',
      dropTitle: '영상을 끌어다 놓거나 눌러서 선택', dropSub: 'MP4 · MOV · WebM',
      presetsLabel: '샘플 프리셋으로 바로 체험',
      presetYonggungsa: '🪷 용궁사 소원 연등', presetBokchae: '🍀 복채로또 5조합', presetHarudam: '📝 하루담 음성일기',
      metaRes: '해상도', metaDur: '길이', metaSize: '용량', metaRatio: '비율', unitSec: '초',
      diagTitle: '5개 플랫폼 규격 자동 진단',
      diagNote: '기준: 세로 9:16 권장 · 공개 규격(플랫폼 정책에 따라 달라질 수 있음)',
      diagEmpty: '영상을 올리거나 샘플을 불러오면 5개 플랫폼 규격을 자동으로 진단해 드려요.',
      badgeOk: 'OK', badgeWarn: '주의', badgeFail: '초과',
      diagAspectOk: '9:16 OK', diagAspectWarn: '9:16 권장', diagAspectFail: '세로(9:16) 아님',
      diagDurYtOk: '≤3분 OK', diagDurYtFail: '3분 초과',
      diagDurIgOk: '3~180초 OK', diagDurIgOver: '3분 초과', diagDurIgShort: '3초 미만',
      diagDurTtOk: '≤3분 OK', diagDurTtWarn: '3~10분 · 3분↓ 권장', diagDurTtFail: '10분 초과',
      diagDurXOk: '≤2분20초 OK', diagDurXFail: '2분20초 초과',
      diagDurThOk: '≤5분 OK', diagDurThFail: '5분 초과',
      diagResOk: '해상도 OK', diagResWarn: '해상도 낮음(720p 권장)', diagResFail: '해상도 초과(1920↑)',
      diagSizeOk: '용량 OK', diagSizeFail: '용량 초과',
      presetToast: '{name} 프리셋을 불러왔어요.',
      videoLoadedToast: '영상을 분석했어요: {w}×{h} · {dur}',
      videoErrorToast: '이 브라우저에서 읽을 수 없는 영상이에요. MP4로 변환해 보세요.',
      secInputTitle: '원본 내용 → 5개 플랫폼 자동 변환',
      secInputSub: '한 번만 입력하면 플랫폼 규격에 맞게 문구를 다듬어 드려요.',
      fTitle: '원본 제목', fTitlePh: '예: 소원 연등 띄우는 밤의 용궁사',
      fDesc: '핵심 설명', fDescPh: '영상에서 전하고 싶은 내용을 2~3문장으로 적어 주세요.',
      fLink: '콜투액션 링크', fLinkPh: 'https://play.google.com/...',
      fBrand: '브랜드 태그',
      brandYonggungsa: '용궁사', brandBokchae: '복채로또', brandHarudam: '하루담', brandCustom: '직접입력',
      fCustomBrandPh: '브랜드명 (예: 원철프로그램연구소)',
      bannedClean: '금지어 없음 — 광고 심의에서 걸리기 쉬운 표현이 없어요.',
      bannedFound: '사용하면 안 되는 표현 {n}개를 감지했어요',
      bannedHint: '로또 당첨 보장·무조건·100%·적중 같은 표현은 스토어 심의와 플랫폼 정책에서 문제가 될 수 있어요. 자동 변환할 때도 안전한 표현으로 바꿔 드립니다.',
      btnSanitize: '안전 문구로 자동 순화',
      bannedWhereTitle: '원본 제목', bannedWhereDesc: '핵심 설명', bannedWhereCaption: '문구',
      sanitizedToast: '안전한 표현으로 바꿨어요.',
      btnConvert: '✨ 5개 플랫폼 자동 변환',
      titleRequiredToast: '원본 제목을 먼저 입력해 주세요.',
      convertedToast: '5개 플랫폼 문구를 만들었어요. 아래에서 다듬어 보세요.',
      secEditTitle: '플랫폼별 문구 다듬기',
      secEditSub: '실시간 글자수를 보며 직접 고칠 수 있어요. 수정 내용은 미리보기와 내보내기에 바로 반영됩니다.',
      editEmpty: "위에서 '5개 플랫폼 자동 변환'을 누르면 플랫폼별 문구가 여기에 채워집니다.",
      btnReset: '↺ 초기화',
      resetToast: '{platform} 문구를 새로 만들었어요.',
      lblTitle: '제목', lblDesc: '설명', lblCaption: '캡션',
      noteYt: '제목(≤100자, #Shorts 포함) + 설명(링크·해시태그 8개)',
      noteIg: '훅 1줄 + 본문 + CTA + 해시태그 15개 (≤2,200자)',
      noteTt: '짧은 캡션 + 해시태그 5~6개 (≤2,200자)',
      noteX: '링크 + 핵심 태그 2개 · 140자 안전 축약 (가중 280)',
      noteTh: '대화형 문체 + 토픽 태그 1개 (≤500자)',
      noteYtAn: '제목(≤100자, #Shorts 포함) + 설명(링크·맞춤 해시태그 5개)',
      noteIgAn: '맞춤 훅·본문 + CTA + 맞춤 해시태그 5개 (≤2,200자)',
      noteTtAn: '맞춤 캡션 + 맞춤 해시태그 5개 (≤2,200자)',
      noteXAn: '맞춤 한 줄 + 링크 + 해시태그 2개 (5개 토글 가능) · 가중 280',
      noteThAn: '맞춤 대화형 본문 + 토픽 태그 1개 (5개 토글 가능) · ≤500자',
      toggleAria: '사용',
      counterOver: '⚠ {n}자 초과 — 줄여 주세요',
      counterOverW: '⚠ 가중 {n} 초과 — 줄여 주세요',
      xCounter: '가중 {w}/280 · 원문 {r}/140자',
      xRawWarn: '원문 {r}자 — 안전 기준 140자 초과(게시는 가능)',
      secHubTitle: '5개 플랫폼 미리보기 & 원클릭 발행',
      secHubSub: '토글로 켜 둔 플랫폼만 예약·내보내기에 포함됩니다.',
      noCaption: '아직 문구가 없어요. 먼저 자동 변환을 눌러 주세요.',
      feedNoCopy: '자동 변환을 누르면 여기에 문구가 보여요.',
      btnCopyOpen: '복사 + 업로드 창 열기', btnCopyOnly: '복사만',
      copyOpenToast: '{platform} 문구를 복사했어요. 열린 업로드 창에 붙여넣으세요.',
      copyToast: '문구를 복사했어요.',
      copyFailToast: '복사가 막혔어요. 문구를 길게 눌러 직접 복사해 주세요.',
      uploadUrlNote: '업로드 주소: {url}',
      mediaTagNoVideo: '영상 미첨부',
      channelName: '원철프로그램연구소',
      igUser: 'woncheol.lab',
      igSub: '오리지널 오디오 · 원철프로그램연구소',
      thSub: '방금 전',
      xHandle: '@leewoncheol8',
      ttUser: '@woncheol.lab',
      ttMusic: '오리지널 사운드 - 원철프로그램연구소',
      igLikes: '좋아요 128개',
      avatarLetter: '원',
      schedTitle: '일괄 예약 · 시뮬레이션 등록',
      schedSub: '지금은 실제 업로드 없이 예약 큐(캘린더)에 저장합니다. API 키를 연결하면 api-server가 예약 시각에 자동 게시로 전환합니다.',
      fDate: '발행 날짜', fTime: '시간', fStatus: '상태',
      stScheduled: '예약됨', stDraft: '초안', stApiPending: 'API 연동 대기',
      queueBtn: '＋ 선택한 {n}개 플랫폼 예약 등록',
      noPlatformToast: '켜 둔 플랫폼이 없어요. 플랫폼 토글을 켜 주세요.',
      scheduleInvalidToast: '날짜와 시간을 확인해 주세요.',
      queuedToast: '예약 큐에 {n}개 등록했어요.',
      queuedPartialToast: '{added}개 등록 · 중복 {dup}개는 건너뛰었어요.',
      allDupToast: '이미 같은 플랫폼·시각에 예약이 있어요. (중복 {n}개)',
      exportTitle: '발행 패키지 내보내기',
      exportSub: '5개 플랫폼 문구 전체를 파일 하나로 저장합니다.',
      packEmptyToast: '먼저 문구를 자동 변환해 주세요.',
      exportedToast: '{file} 파일을 내려받았어요.',
      calTitle: '발행 캘린더 · 예약 큐',
      calSub: '예약은 이 브라우저(localStorage)에 저장됩니다.',
      viewWeek: '주간', viewList: '목록', btnToday: '이번 주',
      statScheduled: '예약됨', statDraft: '초안', statApi: 'API 대기', statTotal: '전체',
      calEmptyTitle: '아직 예약된 발행이 없어요',
      calEmptySub: '스튜디오에서 플랫폼과 시간을 골라 예약을 등록해 보세요.',
      btnGoStudio: '스튜디오로 가기',
      deletedToast: '예약을 삭제했어요.',
      statusChangedToast: "상태를 '{s}'(으)로 바꿨어요.",
      statusLabel: '상태 변경', btnDelete: '삭제',
      entryCopy: '문구 복사', entryCopiedToast: '예약 문구를 복사했어요.',
      untitled: '제목 없는 영상',
      weekdays: ['월', '화', '수', '목', '금', '토', '일'],
      apiTitle: 'API 연동 설정',
      apiSub: '완전 자동 발행은 각 플랫폼의 개발자 앱 심사·OAuth 동의가 필요합니다. YouTube는 아래 카드에서 Google 계정만 연결하면 이 브라우저에서 바로 업로드할 수 있고, 나머지 플랫폼은 api-server/.env에 입력하세요.',
      keyNotSet: '미설정 (시뮬레이션)', keySet: '입력됨 (로컬)',
      keyToggle: '로컬 .env에 입력 완료',
      keyToggleOnToast: '로컬 입력 표시를 켰어요. 실제 키 값은 브라우저에 저장하지 않습니다.',
      apiPerms: '필요 권한·스코프', apiDiff: '심사 난이도', apiCost: '비용', apiConsole: '발급 콘솔', apiEnv: '환경변수',
      diffEasy: '쉬움', diffMid: '보통', diffHard: '어려움',
      envTitle: '.env 템플릿', envSub: '복사해서 api-server/.env로 저장한 뒤 서버를 실행하세요.',
      btnCopyEnv: '복사', envCopiedToast: '.env 템플릿을 복사했어요.', envDownloadedToast: '.env.example 파일을 내려받았어요.',
      quickTitle: '빠른 시작 (로컬 서버)',
      quickNote: '키가 없으면 dry-run(시뮬레이션)으로 안전하게 응답합니다.',
      apiFooterNote: '플랫폼 정책·한도는 수시로 바뀝니다. 2026년 말 기준 공개 정보이며, 최종 조건은 각 콘솔에서 확인하세요.',
      /* ── v1.1 영상 분석 → 플랫폼별 제목/해시태그 5개 ── */
      anTitle: '영상 분석 → 플랫폼별 제목·해시태그 5개 추출',
      anSub: '프레임 색감·템포·길이·파일명을 분석해 5개 플랫폼 알고리즘 성향에 맞는 서로 다른 제목/훅과 해시태그 5개씩을 제안합니다.',
      anKwLabel: '영상 핵심 한 줄 · 대사 키워드 (선택)',
      anKwPh: '예: 소원 연등 10초면 띄운다 / 이번 주 행운 번호 5조합',
      anBtn: '✨ 영상 분석 → 제목·해시태그 5개 추출',
      anBtnBusy: '⏳ 프레임 캡처·분석 중…',
      anAiTitle: 'AI 정밀 분석 (선택)',
      anAiSub: '프레임 이미지를 무료 AI 프록시로 보내 더 정밀하게 분석합니다. 실패·한도 초과·오프라인이면 스마트 로컬 분석으로 자동 전환돼요. (Gemini 키는 서버에만 있고 브라우저에 넣지 않습니다)',
      anAiOnToast: 'AI 정밀 분석을 켰어요. 다음 영상 분석부터 프레임 이미지를 AI에 함께 보냅니다.',
      anHonest: "※ 실제 영상 속 글자/대사를 직접 듣고 읽는 게 아니라, 프레임 색감·템포·길이·파일명(＋선택 입력 키워드)을 근거로 하는 스마트 분석입니다. 위 '핵심 한 줄'을 적으면 더 정교해져요.",
      anEmpty: '영상을 올리거나 샘플 프리셋을 고른 뒤 위 버튼을 누르면 프레임 5장을 캡처해 플랫폼별 제목·해시태그 5개를 만들어 드려요.',
      anFramesTitle: '캡처한 핵심 프레임 5장',
      anFramesNone: '프레임을 캡처하지 못했어요 — 길이·해상도·파일명 기준으로 분석했어요.',
      anFrameAlt: '프레임 {n}',
      anFrameCap: '{t}초 · {b}%',
      anApplyAll: '✨ 5개 플랫폼 맞춤형 일괄 적용',
      anUnapply: '맞춤 적용 해제',
      anFoot: '해시태그 황금 배분: 대형 확산 1 · 핵심 2 · 틈새 1 · 브랜드 1 (정확히 5개) · 금지어 12종 자동 필터 · 태그를 누르면 다른 추천 태그로 교체, ✎로 직접 편집',
      anNoVideo: '먼저 영상을 올리거나 샘플 프리셋을 골라 주세요.',
      anDoneToast: '영상 분석 완료 — 플랫폼별 제목·해시태그 5개를 만들었어요.',
      anEngineLocal: '스마트 로컬 분석 · 0원 · 오프라인',
      anEngineAi: 'AI 정밀 분석 · {model}',
      anAiUsed: '프레임 이미지를 AI({model})가 함께 읽어 분석했어요.',
      anAiFallback: 'AI 정밀 분석에 연결하지 못해 스마트 로컬 분석으로 자동 전환했어요. ({reason})',
      anAiFailShort: '연결 실패',
      anAiLimit: '오늘 AI 무료 한도 초과',
      anAiBusy: 'AI 서버가 잠시 혼잡',
      anAiTimeout: '응답 시간 초과',
      anCatChip: '카테고리: {v}',
      anMoodChip: '무드: {v}',
      anToneChip: '색감: {v}',
      anTempoChip: '템포: {v}',
      anCatYonggungsa: '용궁사 · 온라인 사찰',
      anCatBokchae: '복채로또 · 사주 로또',
      anCatHarudam: '하루담 · 음성 일기',
      anCatGeneral: '일반 영상',
      anBrightDark: '어둡고 차분한', anBrightMid: '은은한', anBrightBright: '밝고 화사한',
      anToneWarm: '따뜻한 색감', anToneCool: '차가운 색감', anToneNeutral: '중립 색감',
      anSatVivid: '선명한', anSatSoft: '부드러운', anSatMono: '담백한',
      anTempoFast: '빠른 템포', anTempoMid: '보통 템포', anTempoSlow: '잔잔한 템포',
      anRoleLarge: '대형', anRoleCore: '핵심', anRoleNiche: '틈새', anRoleBrand: '브랜드',
      anFocusYoutube: '검색 · 클릭률 · 시청 지속',
      anFocusInstagram: '저장 · 공감 · 감성 무드',
      anFocusTiktok: '1초 훅 · 댓글 반응',
      anFocusX: '실시간 · 촌철살인 한 줄',
      anFocusThreads: '대화 · 공감 질문',
      anStratYoutube: '호기심·질문형 + 검색 키워드',
      anStratInstagram: '공감·감성 무드형',
      anStratTiktok: '반전·직설 초단문',
      anStratX: '숫자·리스트형 한 줄',
      anStratThreads: '대화·공유 유도형',
      anHookLabelYt: '제목 (제안)',
      anHookLabel: '첫 줄 훅 (제안)',
      anAltHook: '다른 제목',
      anAltHookToast: '다른 제목 후보로 바꿨어요.',
      anApplyOne: '이 플랫폼에 적용',
      anAppliedOne: '적용됨',
      anAppliedChip: '적용됨 {n}/5 플랫폼',
      anApplyAllToast: '5개 플랫폼 맞춤형 제목·해시태그를 적용했어요. 아래 5개 플랫폼 문구를 확인하세요.',
      anApplyOneToast: '{platform} 맞춤 제목·해시태그를 적용했어요.',
      anUnapplyToast: '맞춤 적용을 해제하고 공통 제목 기준으로 되돌렸어요.',
      anTagSwapToast: '해시태그를 교체했어요: {tag}',
      anTagNoAlt: '이 태그는 다른 추천 후보가 없어요. ✎로 직접 편집해 보세요.',
      anTagDupToast: '이미 같은 플랫폼에서 쓰고 있는 태그예요.',
      anTagSwapTitle: '눌러서 다른 추천 태그로 교체',
      anTagEditAria: '해시태그 직접 편집',
      anTagNote: '설명에 5개 모두 반영',
      anTagNoteX: '기본 2개 삽입 · 가중 280자 기준',
      anTagNoteTh: '토픽 태그 1개 기본 · 500자 안',
      anAllTagsX: 'X 본문에 5개 모두 넣기 (기본 2개)',
      anAllTagsTh: '스레드에 5개 모두 넣기 (기본 1개)',
      anScoreUnit: '점',
      anRLen: '길이 최적', anRQuestion: '질문형 훅', anRNumber: '숫자 활용', anRKeyword: '키워드 포함', anRNoBanned: '금지어 0',
      anRShorts: 'Shorts 최적', anRSave: '저장 유도', anRShort: '초단문 훅', anRXfit: '280자 안', anRComment: '댓글 유도', anRSearch: '검색 키워드',
      /* ── v1.3 YouTube 자동 업로드 (브라우저 OAuth · Resumable Upload) ── */
      ytSecTitle: 'YouTube 자동 업로드 (브라우저 OAuth)',
      ytSecSub: 'Google 계정으로 로그인해 이 브라우저에서 바로 유튜브에 올립니다. 공개 클라이언트 ID만 쓰고 Client Secret은 필요 없으며 저장하지 않습니다.',
      ytOAuthBadge: 'v1.3 NEW',
      ytClientLabel: 'Google OAuth 웹 클라이언트 ID',
      ytClientPh: '1234567890-xxxxxxxx.apps.googleusercontent.com',
      ytClientHint: '공개 클라이언트 ID만 붙여넣으세요. Client Secret(비밀값)은 절대 입력하지 마세요.',
      ytClientSave: '저장',
      ytClientClear: '삭제',
      ytClientSaved: '저장됨 · 이 브라우저(localStorage)에만 보관',
      ytClientSavedToast: 'Google OAuth 클라이언트 ID를 저장했어요.',
      ytClientClearedToast: '클라이언트 ID를 삭제하고 YouTube 연결을 해제했어요.',
      ytClientInvalid: '…apps.googleusercontent.com 으로 끝나는 웹 클라이언트 ID를 붙여넣어 주세요.',
      ytGuideSummary: '📖 3분 설정 가이드 — Google Cloud Console에서 클라이언트 ID 만들기',
      ytGuide1: 'console.cloud.google.com 접속 → 상단 프로젝트 선택 → 새 프로젝트 (예: Multipost Studio) → 만들기',
      ytGuide2: 'API 및 서비스 → 라이브러리 → "YouTube Data API v3" 검색 → 사용(Enable)',
      ytGuide3: 'API 및 서비스 → OAuth 동의 화면 → 외부(External) → 앱 이름·지원 이메일 입력 → 테스트 사용자에 본인 Gmail 추가 → 저장',
      ytGuide4: 'API 및 서비스 → 사용자 인증 정보 → + 사용자 인증 정보 만들기 → OAuth 클라이언트 ID → 애플리케이션 유형 "웹 애플리케이션" → 승인된 자바스크립트 원본에 https://woncheollab.com 입력 → 만들기 → 클라이언트 ID를 복사해 위 입력칸에 붙여넣기',
      ytGuideNote: '※ 로컬에서 시험할 때는 승인된 자바스크립트 원본에 http://localhost:8080 도 함께 추가하세요. Client Secret은 필요 없어요.',
      ytOriginLabel: '승인된 자바스크립트 원본',
      ytConnect: 'Google 계정 연결 (YouTube 권한)',
      ytReconnect: 'Google 계정 다시 연결',
      ytDisconnect: '연결 해제',
      ytConnecting: '⏳ Google 로그인 창 여는 중…',
      ytConnectedLabel: '연결됨',
      ytNoChannelName: 'YouTube 채널',
      ytExpires: '토큰 만료 {time} (약 1시간 유효 · 만료되면 다시 연결)',
      ytScopes: '요청 권한: youtube.upload (영상 업로드) · youtube.readonly (채널 이름 확인)',
      ytNeedClient: '먼저 위에 Google OAuth 웹 클라이언트 ID를 입력하고 저장해 주세요.',
      ytConnectedToast: 'YouTube 연결 완료 — {channel}',
      ytDisconnectedToast: 'YouTube 연결을 해제했어요.',
      ytCancelled: 'Google 계정 연결이 취소됐어요.',
      ytErrPopupClosed: 'Google 로그인 창을 닫아서 연결이 취소됐어요.',
      ytErrPopupBlocked: '로그인 팝업이 차단됐어요. 이 사이트의 팝업을 허용하고 다시 연결해 주세요.',
      ytAuthFailed: 'Google 로그인에 실패했어요 ({msg}).',
      ytGisFail: 'Google 로그인 스크립트를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.',
      ytNoChannel: '이 Google 계정에는 YouTube 채널이 없어요. 채널을 만든 뒤 다시 연결해 주세요.',
      ytAuthFail: 'YouTube 권한을 확인하지 못했어요 ({msg}). 다시 연결해 주세요.',
      ytLastConn: '지난 연결: {channel} · 토큰이 만료돼 다시 연결이 필요해요.',
      ytUploadTitle: 'YouTube 바로 업로드',
      ytUploadNotConn: 'YouTube 계정을 연결하면 여기서 영상까지 바로 올릴 수 있어요.',
      ytUploadGoApi: 'API 연동 탭에서 연결',
      ytPrivacyLabel: '공개 범위',
      ytPrivPrivate: '비공개 (기본·안전)',
      ytPrivUnlisted: '일부공개',
      ytPrivPublic: '공개',
      ytKidsLabel: '아동용 콘텐츠 (Made for Kids)',
      ytKidsHint: '어린이용이 아니면 꺼 두세요 (기본 꺼짐 = 아님).',
      ytUploadBtn: '🚀 유튜브에 바로 업로드',
      ytUploading: '⏳ 업로드 중… {p}%',
      ytUploadPrep: '⏳ 업로드 준비 중…',
      ytUploadDone: '✅ 업로드 완료!',
      ytUploadLink: '영상 링크',
      ytUploadStudioLink: 'YouTube Studio에서 편집',
      ytUploadAgain: '다시 업로드',
      ytUploadAgainConfirm: '이 영상을 YouTube에 새 영상으로 한 번 더 올릴까요?',
      ytUploadNoVideo: '먼저 영상을 올리거나 샘플 프리셋을 골라 주세요.',
      ytUploadNoCopy: '먼저 5개 플랫폼 자동 변환으로 제목·설명을 만들어 주세요.',
      ytUploadNeedsAuth: 'Google 계정 연결이 필요해요. API 연동 탭에서 연결해 주세요.',
      ytUploadTitleMissing: 'YouTube 제목이 비어 있어요. 4단계에서 제목을 먼저 적어 주세요.',
      ytUploadNote: '※ 심사(audit) 전 Google Cloud 프로젝트에서 API로 올린 영상은 YouTube가 비공개로 저장할 수 있어요. 그때는 YouTube Studio에서 공개로 바꾸세요.',
      ytUploadDoneToast: 'YouTube에 업로드했어요!',
      ytErrToast: '업로드에 실패했어요 — 아래 안내를 확인하세요.',
      ytErrQuota: '오늘 유튜브 업로드 할당량을 다 썼어요 (하루 10,000 유닛 ≈ 업로드 약 6개). 내일 다시 시도하거나 Google Cloud Console에서 할당량 증액을 신청하세요.',
      ytErrUploadLimit: '이 채널의 하루 업로드 한도에 도달했어요. 내일 다시 시도해 주세요.',
      ytErrAuth: '권한이 없거나 로그인 토큰이 만료됐어요. API 연동 탭에서 다시 연결해 주세요.',
      ytErrNoChannel: '이 Google 계정으로는 YouTube에 업로드할 수 없어요 (채널 없음 또는 권한 부족).',
      ytErrForbidden: 'YouTube가 이 업로드를 거부했어요 (권한·심사·정책 확인 필요).',
      ytErrBadRequest: '제목·설명·태그 형식이 YouTube 규칙에 맞지 않아요. ({msg})',
      ytErrTooLarge: '영상 파일이 너무 커서 YouTube가 받을 수 없어요.',
      ytErrServer: 'YouTube 서버에 일시적인 문제가 있어요. 잠시 뒤 다시 시도해 주세요.',
      ytErrNetwork: '네트워크 오류로 업로드하지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',
      ytErrFile: '영상 파일을 읽지 못했어요. 다시 선택해 주세요.',
      ytErrUnknown: '업로드에 실패했어요 ({msg}).'
    },
    en: {
      appTitle: 'Multipost Studio',
      appSub: 'One short video · five platforms',
      introSub: 'One short clip → 5 platforms, auto-tailored to each algorithm',
      introCountSuffix: 's until the studio opens…',
      introStart: 'Start now →',
      introReplay: 'Replay intro',
      modePill: 'Local mode · nothing sent out',
      tabStudio: 'Studio', tabCalendar: 'Calendar', tabApi: 'API Setup',
      secUploadTitle: 'Upload & platform checks',
      secUploadSub: 'Your file is read only inside this browser. Nothing is uploaded.',
      srcNone: 'No video', srcFile: 'My video', srcSample: 'Sample clip',
      dropTitle: 'Drop a video or tap to choose', dropSub: 'MP4 · MOV · WebM',
      presetsLabel: 'Try a sample preset',
      presetYonggungsa: '🪷 Yonggungsa lantern', presetBokchae: '🍀 Bokchae Lotto 5', presetHarudam: '📝 Harudam voice diary',
      metaRes: 'Resolution', metaDur: 'Duration', metaSize: 'Size', metaRatio: 'Ratio', unitSec: 's',
      diagTitle: 'Automatic check for 5 platforms',
      diagNote: 'Guide: 9:16 vertical · public limits (may change with platform policy)',
      diagEmpty: 'Upload a video or load a sample to check it against all five platforms.',
      badgeOk: 'OK', badgeWarn: 'Check', badgeFail: 'Over',
      diagAspectOk: '9:16 OK', diagAspectWarn: '9:16 recommended', diagAspectFail: 'Not vertical 9:16',
      diagDurYtOk: '≤3 min OK', diagDurYtFail: 'Over 3 min',
      diagDurIgOk: '3–180 s OK', diagDurIgOver: 'Over 3 min', diagDurIgShort: 'Under 3 s',
      diagDurTtOk: '≤3 min OK', diagDurTtWarn: '3–10 min · 3 min better', diagDurTtFail: 'Over 10 min',
      diagDurXOk: '≤2:20 OK', diagDurXFail: 'Over 2:20',
      diagDurThOk: '≤5 min OK', diagDurThFail: 'Over 5 min',
      diagResOk: 'Resolution OK', diagResWarn: 'Low res (720p advised)', diagResFail: 'Over 1920',
      diagSizeOk: 'Size OK', diagSizeFail: 'Too large',
      presetToast: 'Loaded the {name} preset.',
      videoLoadedToast: 'Video analyzed: {w}×{h} · {dur}',
      videoErrorToast: 'This browser could not read that video. Try MP4.',
      secInputTitle: 'Source copy → auto-fit for 5 platforms',
      secInputSub: 'Write once; we tailor the copy to each platform.',
      fTitle: 'Source title', fTitlePh: 'e.g. Lantern night at Yonggungsa',
      fDesc: 'Key message', fDescPh: 'What should viewers take away? 2–3 sentences.',
      fLink: 'Call-to-action link', fLinkPh: 'https://play.google.com/...',
      fBrand: 'Brand tag',
      brandYonggungsa: 'Yonggungsa', brandBokchae: 'Bokchae Lotto', brandHarudam: 'Harudam', brandCustom: 'Custom',
      fCustomBrandPh: 'Brand name (e.g. Woncheol Lab)',
      bannedClean: 'No restricted wording — nothing likely to trip ad review.',
      bannedFound: '{n} risky phrase(s) detected',
      bannedHint: 'Phrases like guaranteed wins, "unconditional", "100%" or "hit" can fail store review and platform policy. Auto-fit rewrites them safely too.',
      btnSanitize: 'Rewrite safely',
      bannedWhereTitle: 'title', bannedWhereDesc: 'description', bannedWhereCaption: 'copy',
      sanitizedToast: 'Rewrote risky phrases safely.',
      btnConvert: '✨ Auto-fit for 5 platforms',
      titleRequiredToast: 'Enter a source title first.',
      convertedToast: 'Copy created for all 5 platforms. Fine-tune it below.',
      secEditTitle: 'Fine-tune each platform',
      secEditSub: 'Edit with live counters; changes flow straight into previews and exports.',
      editEmpty: "Press 'Auto-fit for 5 platforms' above and the copy for each platform appears here.",
      btnReset: '↺ Reset',
      resetToast: 'Regenerated {platform} copy.',
      lblTitle: 'Title', lblDesc: 'Description', lblCaption: 'Caption',
      noteYt: 'Title (≤100, #Shorts) + description (link, 8 hashtags)',
      noteIg: 'Hook + body + CTA + 15 hashtags (≤2,200)',
      noteTt: 'Short caption + 5–6 hashtags (≤2,200)',
      noteX: 'Link + 2 tags · trimmed to 140 (weighted 280)',
      noteTh: 'Conversational + 1 topic tag (≤500)',
      noteYtAn: 'Title (≤100, #Shorts) + description (link, 5 tailored hashtags)',
      noteIgAn: 'Tailored hook + body + CTA + 5 tailored hashtags (≤2,200)',
      noteTtAn: 'Tailored caption + 5 tailored hashtags (≤2,200)',
      noteXAn: 'Tailored line + link + 2 hashtags (5-tag toggle) · weighted 280',
      noteThAn: 'Tailored conversational post + 1 topic tag (5-tag toggle) · ≤500',
      toggleAria: 'enabled',
      counterOver: '⚠ {n} over — trim it',
      counterOverW: '⚠ {n} weighted over — trim it',
      xCounter: 'Weighted {w}/280 · raw {r}/140',
      xRawWarn: 'Raw {r} — over the 140 safe guide (still postable)',
      secHubTitle: 'Previews & one-click publish',
      secHubSub: 'Only toggled-on platforms are queued and exported.',
      noCaption: 'No copy yet — run auto-fit first.',
      feedNoCopy: 'Run auto-fit to see the copy here.',
      btnCopyOpen: 'Copy + open upload', btnCopyOnly: 'Copy only',
      copyOpenToast: 'Copied. Paste it into the {platform} upload window.',
      copyToast: 'Copied.',
      copyFailToast: 'Copy was blocked. Long-press the text to copy manually.',
      uploadUrlNote: 'Upload page: {url}',
      mediaTagNoVideo: 'No video',
      channelName: 'Woncheol Lab',
      igUser: 'woncheol.lab',
      igSub: 'Original audio · Woncheol Lab',
      thSub: 'just now',
      xHandle: '@leewoncheol8',
      ttUser: '@woncheol.lab',
      ttMusic: 'original sound - Woncheol Lab',
      igLikes: '128 likes',
      avatarLetter: 'W',
      schedTitle: 'Batch schedule · simulation queue',
      schedSub: 'For now entries go to the queue (calendar) without uploading. With API keys, api-server publishes at the scheduled time.',
      fDate: 'Date', fTime: 'Time', fStatus: 'Status',
      stScheduled: 'Scheduled', stDraft: 'Draft', stApiPending: 'Waiting for API',
      queueBtn: '＋ Queue {n} selected platform(s)',
      noPlatformToast: 'No platforms are switched on. Turn at least one on.',
      scheduleInvalidToast: 'Check the date and time.',
      queuedToast: 'Queued {n} post(s).',
      queuedPartialToast: 'Queued {added} · skipped {dup} duplicate(s).',
      allDupToast: 'Already queued at that platform and time. ({n} duplicate(s))',
      exportTitle: 'Export post pack',
      exportSub: 'Save all platform copy as one file.',
      packEmptyToast: 'Run auto-fit first.',
      exportedToast: 'Downloaded {file}.',
      calTitle: 'Publish calendar · queue',
      calSub: 'Saved in this browser (localStorage).',
      viewWeek: 'Week', viewList: 'List', btnToday: 'This week',
      statScheduled: 'Scheduled', statDraft: 'Draft', statApi: 'API wait', statTotal: 'Total',
      calEmptyTitle: 'Nothing queued yet',
      calEmptySub: 'Pick platforms and a time in Studio to queue your first post.',
      btnGoStudio: 'Go to Studio',
      deletedToast: 'Entry deleted.',
      statusChangedToast: "Status set to '{s}'.",
      statusLabel: 'Change status', btnDelete: 'Delete',
      entryCopy: 'Copy text', entryCopiedToast: 'Entry copy copied.',
      weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      apiTitle: 'API setup',
      apiSub: 'Fully automatic posting needs each platform’s developer app review and OAuth consent. For YouTube, just connect your Google account in the card below to upload from this browser; for the others fill api-server/.env.',
      keyNotSet: 'Not set (dry-run)', keySet: 'Provided (local)',
      keyToggle: 'Added to my .env',
      keyToggleOnToast: 'Marked as provided. Actual secret values are never stored in this browser.',
      apiPerms: 'Permissions / scopes', apiDiff: 'Review difficulty', apiCost: 'Cost', apiConsole: 'Developer console', apiEnv: 'Env vars',
      diffEasy: 'Easy', diffMid: 'Moderate', diffHard: 'Hard',
      envTitle: '.env template', envSub: 'Copy into api-server/.env, then start the server.',
      btnCopyEnv: 'Copy', envCopiedToast: 'Copied the .env template.', envDownloadedToast: 'Downloaded .env.example.',
      quickTitle: 'Quick start (local server)',
      quickNote: 'Without keys the server answers safely in dry-run mode.',
      apiFooterNote: 'Policies and limits change often. This reflects public info as of late 2026; confirm final terms in each console.',
      /* ── v1.1 video analysis → per-platform hooks & 5 hashtags ── */
      anTitle: 'Video analysis → per-platform title & 5 hashtags',
      anSub: 'Analyzes frame color, tempo, length and file name to propose a different title/hook and 5 hashtags tuned to each of the five platforms.',
      anKwLabel: 'One-line essence / spoken keyword (optional)',
      anKwPh: 'e.g. Float a wish lantern in 10 seconds',
      anBtn: '✨ Analyze video → titles & 5 hashtags',
      anBtnBusy: '⏳ Capturing frames & analyzing…',
      anAiTitle: 'AI deep analysis (optional)',
      anAiSub: 'Sends the frame images to a free AI proxy for a sharper read. On failure, rate limit or offline it falls back to the smart local engine automatically. (The Gemini key lives only on the server, never in this browser.)',
      anAiOnToast: 'AI deep analysis is on. The next analysis will also send the frame images to the AI.',
      anHonest: '※ This is not reading on-screen text or speech. It is a smart local analysis based on frame color, tempo, length and file name (plus the keyword you type above). Add the one-line essence for a sharper result.',
      anEmpty: 'Upload a video or pick a sample preset, then press the button above. Five frames are captured and a title + 5 hashtags are proposed for each platform.',
      anFramesTitle: '5 captured key frames',
      anFramesNone: 'Could not capture frames — analyzed from length, resolution and file name only.',
      anFrameAlt: 'Frame {n}',
      anFrameCap: '{t}s · {b}%',
      anApplyAll: '✨ Apply the tailored set to all 5 platforms',
      anUnapply: 'Remove tailored apply',
      anFoot: 'Hashtag split: 1 broad reach · 2 core · 1 niche · 1 brand (exactly 5) · 12 restricted phrases auto-filtered · tap a tag to swap to another suggestion, ✎ to edit it yourself',
      anNoVideo: 'Upload a video or pick a sample preset first.',
      anDoneToast: 'Video analyzed — a title and 5 hashtags were proposed for each platform.',
      anEngineLocal: 'Smart local engine · free · offline',
      anEngineAi: 'AI deep analysis · {model}',
      anAiUsed: 'The AI ({model}) also read the frame images for this analysis.',
      anAiFallback: 'Could not reach AI deep analysis, so the smart local engine took over automatically. ({reason})',
      anAiFailShort: 'connection failed',
      anAiLimit: 'daily free AI limit reached',
      anAiBusy: 'AI server is busy',
      anAiTimeout: 'request timed out',
      anCatChip: 'Category: {v}',
      anMoodChip: 'Mood: {v}',
      anToneChip: 'Color: {v}',
      anTempoChip: 'Tempo: {v}',
      anCatYonggungsa: 'Yonggungsa · online temple',
      anCatBokchae: 'Bokchae Lotto · saju lotto',
      anCatHarudam: 'Harudam · voice diary',
      anCatGeneral: 'General video',
      anBrightDark: 'dark & calm', anBrightMid: 'soft', anBrightBright: 'bright',
      anToneWarm: 'warm tone', anToneCool: 'cool tone', anToneNeutral: 'neutral tone',
      anSatVivid: 'vivid', anSatSoft: 'soft', anSatMono: 'muted',
      anTempoFast: 'fast tempo', anTempoMid: 'steady tempo', anTempoSlow: 'calm tempo',
      anRoleLarge: 'broad', anRoleCore: 'core', anRoleNiche: 'niche', anRoleBrand: 'brand',
      anFocusYoutube: 'Search · CTR · watch time',
      anFocusInstagram: 'Saves · empathy · mood',
      anFocusTiktok: '1-second hook · comments',
      anFocusX: 'Real-time · one sharp line',
      anFocusThreads: 'Conversation · questions',
      anStratYoutube: 'Curiosity·question + search keyword',
      anStratInstagram: 'Empathy·mood hook',
      anStratTiktok: 'Twist·blunt short line',
      anStratX: 'Number·list one-liner',
      anStratThreads: 'Conversation·share prompt',
      anHookLabelYt: 'Title (proposal)',
      anHookLabel: 'Opening hook (proposal)',
      anAltHook: 'Another title',
      anAltHookToast: 'Switched to another title candidate.',
      anApplyOne: 'Apply to this platform',
      anAppliedOne: 'Applied',
      anAppliedChip: 'Applied {n}/5 platforms',
      anApplyAllToast: 'Applied the tailored titles and hashtags to all 5 platforms. Check the copy below.',
      anApplyOneToast: 'Applied the tailored title and hashtags to {platform}.',
      anUnapplyToast: 'Removed the tailored apply and returned to the shared title.',
      anTagSwapToast: 'Swapped the hashtag: {tag}',
      anTagNoAlt: 'No other suggestion for this slot — tap ✎ to edit it yourself.',
      anTagDupToast: 'That tag is already used on this platform.',
      anTagSwapTitle: 'Tap to swap to another suggestion',
      anTagEditAria: 'Edit hashtag directly',
      anTagNote: 'All 5 go into the description',
      anTagNoteX: '2 in the post by default · weighted 280',
      anTagNoteTh: '1 topic tag by default · under 500',
      anAllTagsX: 'Put all 5 into the X post (default 2)',
      anAllTagsTh: 'Put all 5 into the Threads post (default 1)',
      anScoreUnit: '',
      anRLen: 'Length fit', anRQuestion: 'Question hook', anRNumber: 'Uses a number', anRKeyword: 'Keyword in', anRNoBanned: '0 banned',
      anRShorts: 'Shorts-ready', anRSave: 'Save prompt', anRShort: 'Short hook', anRXfit: 'Within 280', anRComment: 'Comment prompt', anRSearch: 'Search keyword',
      /* ── v1.3 YouTube auto upload (browser OAuth · Resumable Upload) ── */
      ytSecTitle: 'YouTube auto upload (browser OAuth)',
      ytSecSub: 'Sign in with Google to upload straight to YouTube from this browser. Only the public client ID is used — a client secret is never needed or stored.',
      ytOAuthBadge: 'v1.3 NEW',
      ytClientLabel: 'Google OAuth web client ID',
      ytClientPh: '1234567890-xxxxxxxx.apps.googleusercontent.com',
      ytClientHint: 'Paste only the public client ID. Never enter a client secret or password.',
      ytClientSave: 'Save',
      ytClientClear: 'Delete',
      ytClientSaved: 'Saved · kept only in this browser (localStorage)',
      ytClientSavedToast: 'Saved the Google OAuth client ID.',
      ytClientClearedToast: 'Deleted the client ID and disconnected YouTube.',
      ytClientInvalid: 'Paste a web client ID ending with .apps.googleusercontent.com.',
      ytGuideSummary: '📖 3-minute setup guide — create a client ID in Google Cloud Console',
      ytGuide1: 'Go to console.cloud.google.com → project selector → New Project (e.g. Multipost Studio) → Create',
      ytGuide2: 'APIs & Services → Library → search "YouTube Data API v3" → Enable',
      ytGuide3: 'APIs & Services → OAuth consent screen → External → app name & support email → add your own Gmail under Test users → Save',
      ytGuide4: 'APIs & Services → Credentials → + Create credentials → OAuth client ID → Application type "Web application" → add https://woncheollab.com to Authorized JavaScript origins → Create → copy the Client ID into the box above',
      ytGuideNote: '※ For local testing add http://localhost:8080 to Authorized JavaScript origins too. A client secret is not needed.',
      ytOriginLabel: 'Authorized JavaScript origin',
      ytConnect: 'Connect Google account (YouTube permission)',
      ytReconnect: 'Reconnect Google account',
      ytDisconnect: 'Disconnect',
      ytConnecting: '⏳ Opening the Google sign-in window…',
      ytConnectedLabel: 'Connected',
      ytNoChannelName: 'YouTube channel',
      ytExpires: 'Token expires {time} (about 1 hour · reconnect when expired)',
      ytScopes: 'Scopes requested: youtube.upload (upload videos) · youtube.readonly (read channel name)',
      ytNeedClient: 'Enter and save your Google OAuth web client ID above first.',
      ytConnectedToast: 'YouTube connected — {channel}',
      ytDisconnectedToast: 'YouTube disconnected.',
      ytCancelled: 'Google sign-in was cancelled.',
      ytErrPopupClosed: 'The Google sign-in window was closed, so the connection was cancelled.',
      ytErrPopupBlocked: 'The sign-in popup was blocked. Allow popups for this site and press Connect again.',
      ytAuthFailed: 'Google sign-in failed ({msg}).',
      ytGisFail: 'Could not load the Google sign-in script. Check your internet connection.',
      ytNoChannel: 'This Google account has no YouTube channel. Create one and connect again.',
      ytAuthFail: 'Could not verify the YouTube permission ({msg}). Try connecting again.',
      ytLastConn: 'Last connection: {channel} · token expired — connect again.',
      ytUploadTitle: 'Upload straight to YouTube',
      ytUploadNotConn: 'Connect your YouTube account and you can upload the video right here.',
      ytUploadGoApi: 'Connect in the API tab',
      ytPrivacyLabel: 'Visibility',
      ytPrivPrivate: 'Private (default · safe)',
      ytPrivUnlisted: 'Unlisted',
      ytPrivPublic: 'Public',
      ytKidsLabel: 'Made for Kids',
      ytKidsHint: 'Leave off if this is not for children (default off = No).',
      ytUploadBtn: '🚀 Upload to YouTube now',
      ytUploading: '⏳ Uploading… {p}%',
      ytUploadPrep: '⏳ Preparing upload…',
      ytUploadDone: '✅ Uploaded!',
      ytUploadLink: 'Video link',
      ytUploadStudioLink: 'Edit in YouTube Studio',
      ytUploadAgain: 'Upload again',
      ytUploadAgainConfirm: 'Upload this video to YouTube again as a new video?',
      ytUploadNoVideo: 'Upload a video or pick a sample preset first.',
      ytUploadNoCopy: 'Create the title and description with the auto-convert first.',
      ytUploadNeedsAuth: 'Connect your Google account first (API tab).',
      ytUploadTitleMissing: 'The YouTube title is empty. Fill it in step 4 first.',
      ytUploadNote: '※ Before your Cloud project passes the audit, YouTube may store API uploads as private. Switch to public in YouTube Studio in that case.',
      ytUploadDoneToast: 'Uploaded to YouTube!',
      ytErrToast: 'Upload failed — see the message below.',
      ytErrQuota: 'The daily YouTube upload quota is used up (10,000 units/day ≈ about 6 uploads). Try again tomorrow or request a quota increase in Google Cloud Console.',
      ytErrUploadLimit: 'This channel reached its daily upload limit. Try again tomorrow.',
      ytErrAuth: 'Permission denied or the sign-in token expired. Reconnect in the API tab.',
      ytErrNoChannel: 'This Google account cannot upload to YouTube (no channel or missing permission).',
      ytErrForbidden: 'YouTube refused this upload (check permission, audit and policy).',
      ytErrBadRequest: 'The title, description or tags do not match YouTube rules. ({msg})',
      ytErrTooLarge: 'The video file is too large for YouTube.',
      ytErrServer: 'The YouTube server had a problem. Try again shortly.',
      ytErrNetwork: 'Network error during upload. Check your connection and try again.',
      ytErrFile: 'Could not read the video file. Choose it again.',
      ytErrUnknown: 'Upload failed ({msg}).'
    }
  };

  /* ════════════════════════════════════════════════════════════════
   * 3. 상태 · 유틸
   * ════════════════════════════════════════════════════════════════ */
  let state;
  let currentVideoSrc = null;
  let currentObjectUrl = null;
  let currentVideoFile = null; /* v1.3 — 업로드한 실제 File 객체(메모리, YouTube 업로드용) */
  let toastTimer = null;
  let els = {};

  const $ = (id) => document.getElementById(id);

  function emptyVideo() {
    return { source: 'none', sampleId: null, name: '', width: 0, height: 0, duration: 0, sizeMB: 0 };
  }

  function defaultState() {
    return {
      version: 2,
      lang: 'ko',
      tab: 'studio',
      video: emptyVideo(),
      form: { title: '', description: '', link: '', brand: 'yonggungsa', customBrand: '' },
      generated: null,
      enabled: { youtube: true, instagram: true, tiktok: true, x: true, threads: true },
      queue: [],
      schedule: { date: '', time: '19:00', status: 'scheduled' },
      calView: window.innerWidth >= 760 ? 'week' : 'list',
      calWeekStart: '',
      apiKeysSet: { youtube: false, instagram: false, tiktok: false, x: false, threads: false },
      /* v1.1 — 영상 분석 결과·키워드·선택형 AI 정밀 분석 설정 */
      analysis: null,
      analysisKeyword: '',
      analysisAutoDesc: false,
      aiAnalysis: false,
      aiClientId: '',
      /* v1.3 — YouTube 자동 업로드: 공개 클라이언트 ID · 채널 공개 정보 · 업로드 옵션 (토큰은 sessionStorage) */
      ytClientId: '',
      ytGranted: false,
      ytChannel: null,
      ytUploadOpts: { privacy: 'private', madeForKids: false }
    };
  }

  function loadState() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { saved = null; }
    const base = defaultState();
    if (saved && typeof saved === 'object') {
      state = Object.assign(base, saved);
      state.video = Object.assign(emptyVideo(), saved.video || {});
      state.form = Object.assign({ title: '', description: '', link: '', brand: 'yonggungsa', customBrand: '' }, saved.form || {});
      state.enabled = Object.assign({ youtube: true, instagram: true, tiktok: true, x: true, threads: true }, saved.enabled || {});
      state.schedule = Object.assign({ date: '', time: '19:00', status: 'scheduled' }, saved.schedule || {});
      state.apiKeysSet = Object.assign({ youtube: false, instagram: false, tiktok: false, x: false, threads: false }, saved.apiKeysSet || {});
      state.queue = Array.isArray(saved.queue) ? saved.queue : [];
      state.generated = (saved.generated && typeof saved.generated === 'object') ? saved.generated : null;
      state.analysisKeyword = typeof saved.analysisKeyword === 'string' ? saved.analysisKeyword : '';
      state.analysisAutoDesc = !!saved.analysisAutoDesc;
      state.aiAnalysis = !!saved.aiAnalysis;
      state.aiClientId = typeof saved.aiClientId === 'string' ? saved.aiClientId : '';
      state.ytClientId = typeof saved.ytClientId === 'string' ? saved.ytClientId.trim() : '';
      state.ytGranted = !!saved.ytGranted;
      state.ytChannel = (saved.ytChannel && typeof saved.ytChannel === 'object') ? saved.ytChannel : null;
      state.ytUploadOpts = Object.assign({ privacy: 'private', madeForKids: false }, saved.ytUploadOpts || {});
      if (YT_PRIVACY.indexOf(state.ytUploadOpts.privacy) < 0) state.ytUploadOpts.privacy = 'private';
      state.ytUploadOpts.madeForKids = !!state.ytUploadOpts.madeForKids;
      state.analysis = (saved.analysis && typeof saved.analysis === 'object' && saved.analysis.platforms) ? saved.analysis : null;
      if (state.analysis) {
        if (!state.analysis.applied) state.analysis.applied = { youtube: false, instagram: false, tiktok: false, x: false, threads: false };
        if (!Array.isArray(state.analysis.frames)) state.analysis.frames = [];
        if (!state.analysis.platforms || typeof state.analysis.platforms !== 'object') state.analysis.platforms = {};
        PLATFORM_IDS.forEach((p) => {
          const pl = state.analysis.platforms[p];
          if (!pl) { state.analysis.platforms[p] = { hook: '', hooks: [''], hookIdx: 0, tags: [], score: 0, reasons: [] }; return; }
          if (!Array.isArray(pl.hooks) || !pl.hooks.length) pl.hooks = [pl.hook || ''];
          if (!Array.isArray(pl.tags)) pl.tags = [];
        });
      }
      state.version = 2;
      if (state.calView !== 'week' && state.calView !== 'list') state.calView = window.innerWidth >= 760 ? 'week' : 'list';
      if (state.tab !== 'studio' && state.tab !== 'calendar' && state.tab !== 'api') state.tab = 'studio';
    } else {
      state = base;
    }
    if (state.lang !== 'ko' && state.lang !== 'en') state.lang = 'ko';
    if (!state.calWeekStart) state.calWeekStart = mondayOf(todayStr());
    if (!state.schedule.date) state.schedule.date = todayStr();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* quota / private mode */ }
  }

  function t(key, vars) {
    const dict = I18N[state && state.lang ? state.lang : 'ko'] || I18N.ko;
    let s = dict[key];
    if (s === undefined) s = I18N.ko[key];
    if (s === undefined) return key;
    if (vars && typeof s === 'string') {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
    }
    return s;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function chars(s) { return Array.from(String(s == null ? '' : s)); }

  function truncateChars(str, max) {
    const a = chars(str);
    if (a.length <= max) return str;
    if (max <= 1) return a.slice(0, max).join('');
    return a.slice(0, max - 1).join('').trimEnd() + '…';
  }

  function clampText(str, max) {
    const a = chars(str);
    if (a.length <= max) return str;
    return a.slice(0, max - 1).join('').trimEnd() + '…';
  }

  function gcd(a, b) { a = Math.abs(a || 0); b = Math.abs(b || 0); while (b) { const r = a % b; a = b; b = r; } return a || 1; }
  function ratioLabel(w, h) { const g = gcd(w, h); return `${w / g}:${h / g}`; }

  function compactUrl(u) {
    return String(u || '').replace(/^https?:\/\//i, '').replace(/\/$/, '');
  }

  function ymdLocal(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function todayStr() { return ymdLocal(new Date()); }
  function parseYmd(s) {
    const p = String(s || '').split('-').map(Number);
    return new Date(p[0] || 1970, (p[1] || 1) - 1, p[2] || 1);
  }
  function addDays(s, n) { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymdLocal(d); }
  function mondayOf(dateStr) {
    const d = parseYmd(dateStr);
    const offset = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - offset);
    return ymdLocal(d);
  }

  function formatDateTime(dtStr) {
    const parts = String(dtStr || '').split('T');
    const [y, m, d] = (parts[0] || '').split('-').map(Number);
    const time = parts[1] || '';
    const date = new Date(y || 1970, (m || 1) - 1, d || 1);
    if (state.lang === 'en') {
      const s = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      return time ? `${s} · ${time}` : s;
    }
    const wd = ['일', '월', '화', '수', '목', '금', '토'][date.getDay()];
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${wd})${time ? ' ' + time : ''}`;
  }

  function weekRangeLabel(start) {
    const s = parseYmd(start);
    const e = parseYmd(addDays(start, 6));
    if (state.lang === 'en') {
      const f = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `${f(s)} – ${f(e)}, ${e.getFullYear()}`;
    }
    const pad = (n) => String(n).padStart(2, '0');
    return `${s.getFullYear()}.${pad(s.getMonth() + 1)}.${pad(s.getDate())} ~ ${e.getFullYear()}.${pad(e.getMonth() + 1)}.${pad(e.getDate())}`;
  }

  /* ════════════════════════════════════════════════════════════════
   * 4. 금지어 감지 · 자동 순화
   * ════════════════════════════════════════════════════════════════ */
  function findBanned(text) {
    if (!text) return [];
    let work = String(text);
    const hits = [];
    for (const b of BANNED) {
      const m = work.match(b.re);
      if (m && m.length) {
        hits.push({ label: b.label, count: m.length });
        work = work.replace(b.re, (s) => ' '.repeat(s.length));
      }
    }
    return hits;
  }

  function sanitize(text) {
    let out = String(text == null ? '' : text);
    for (const b of BANNED) out = out.replace(b.re, b.replace);
    /* v1.2.1 — 조사 보정: 받침 없는 말(또는 ㄹ 받침) 뒤 '으로'는 '로'로 (예: 예측으로 → 이야기으로 → 이야기로) */
    out = out.replace(/([가-힣])으로/g, (m, ch) => {
      const jong = (ch.charCodeAt(0) - 0xAC00) % 28;
      return (jong === 0 || jong === 8) ? ch + '로' : m;
    });
    return out;
  }

  function collectBannedHits() {
    const out = [];
    const push = (where, text) => {
      if (!text) return;
      for (const h of findBanned(text)) out.push({ label: h.label, count: h.count, where });
    };
    push(t('bannedWhereTitle'), state.form.title);
    push(t('bannedWhereDesc'), state.form.description);
    if (state.analysis && state.analysis.platforms) {
      for (const p of PLATFORM_IDS) {
        const pl = state.analysis.platforms[p];
        if (!pl) continue;
        push(`${PLATFORM_META[p].name} ${t('bannedWhereTitle')}`, pl.hook || '');
        (pl.tags || []).forEach((tg) => push(`${PLATFORM_META[p].name} #`, tg.tag || ''));
      }
    }
    if (state.generated) {
      for (const p of PLATFORM_IDS) {
        const g = state.generated[p];
        if (!g) continue;
        const txt = p === 'youtube' ? `${g.title}\n${g.body}` : g.body;
        push(`${PLATFORM_META[p].name} ${t('bannedWhereCaption')}`, txt);
      }
    }
    return out;
  }

  function refreshBanned() {
    const box = els.bannedBox;
    if (!box) return;
    const hits = collectBannedHits();
    if (!hits.length) {
      box.className = 'banned-box clean';
      box.innerHTML = `<span aria-hidden="true">✅</span><span>${esc(t('bannedClean'))}</span>`;
      return;
    }
    const total = hits.reduce((s, h) => s + h.count, 0);
    box.className = 'banned-box warn';
    box.innerHTML = `
      <div class="banned-title">
        <span>⚠ ${esc(t('bannedFound', { n: total }))}</span>
        <button type="button" class="btn-sanitize" data-action="sanitize">${esc(t('btnSanitize'))}</button>
      </div>
      <div class="banned-chips">${hits.map((h) => `<span class="bhit">${esc(h.label)}${h.count > 1 ? ` ×${h.count}` : ''}<small>${esc(h.where)}</small></span>`).join('')}</div>
      <p class="banned-hint">${esc(t('bannedHint'))}</p>`;
  }

  function sanitizeAll() {
    state.form.title = sanitize(state.form.title);
    state.form.description = sanitize(state.form.description);
    els.inTitle.value = state.form.title;
    els.inDesc.value = state.form.description;
    if (state.analysis && state.analysis.platforms) {
      for (const p of PLATFORM_IDS) {
        const pl = state.analysis.platforms[p];
        if (!pl) continue;
        if (pl.hook) pl.hook = normalizeHook(p, pl.hook);
        if (Array.isArray(pl.hooks)) pl.hooks = pl.hooks.map((h) => normalizeHook(p, h));
        if (Array.isArray(pl.tags)) pl.tags.forEach((tg) => { tg.tag = cleanTag(tg.tag); });
      }
      renderAnalysis();
    }
    if (state.generated) {
      for (const p of PLATFORM_IDS) {
        const g = state.generated[p];
        if (!g) continue;
        if (p === 'youtube') { g.title = sanitize(g.title); g.body = sanitize(g.body); }
        else g.body = sanitize(g.body);
      }
      renderEditors();
      updatePreviewTexts();
    }
    save();
    refreshBanned();
    toast(t('sanitizedToast'));
  }

  /* ════════════════════════════════════════════════════════════════
   * 5. 5개 플랫폼 자동 맞춤 변환
   * ════════════════════════════════════════════════════════════════ */
  function getBrandInfo() {
    const key = state.form.brand;
    if (key === 'custom') {
      const raw = (state.form.customBrand || '').trim() || (state.lang === 'ko' ? '내 브랜드' : 'My Brand');
      const tag = raw.replace(/[^\p{L}\p{N}]/gu, '') || 'brand';
      return {
        emoji: '✨', isLotto: false, name: raw,
        tags: [tag, tag + '앱', '숏폼', '릴스', '신규출시', '앱추천', '추천', '일상'],
        extra15: ['릴스', 'Reels', '숏폼', '추천', '일상기록', '꿀팁', '신선한소식'],
        tt: [tag, '숏폼', '추천', '릴스', '앱추천', '일상'].slice(0, 6),
        x2: [tag, '숏폼'],
        topic: '#' + tag
      };
    }
    const def = BRANDS[key] || BRANDS.yonggungsa;
    return Object.assign({ name: t(key === 'bokchae' ? 'brandBokchae' : key === 'harudam' ? 'brandHarudam' : 'brandYonggungsa') }, def);
  }

  function tagString(arr) {
    return arr.map((x) => '#' + String(x).replace(/[\s#]+/g, '')).join(' ');
  }

  function xWeighted(text) {
    if (!text) return 0;
    const t2 = String(text).replace(/https?:\/\/\S+/g, () => 'x'.repeat(23));
    let w = 0;
    for (const ch of t2) {
      const cp = ch.codePointAt(0);
      const wide = (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) || (cp >= 0xAC00 && cp <= 0xD7A3) ||
        (cp >= 0xF900 && cp <= 0xFAFF) || (cp >= 0xFE30 && cp <= 0xFE4F) || (cp >= 0xFF00 && cp <= 0xFF60) ||
        (cp >= 0xFFE0 && cp <= 0xFFE6) || (cp >= 0x20000 && cp <= 0x3FFFD) || (cp >= 0x1F300 && cp <= 0x1FAFF) || cp === 0xFE0F;
      w += wide ? 2 : 1;
    }
    return w;
  }

  function fitX(title, desc, link, tags, tail) {
    let tt = title;
    let dd = desc.replace(/([.!?。])\s+/g, '$1 ').trim();
    const d0 = dd;
    const build = () => [tt, dd, [link, tags].filter(Boolean).join(' '), tail].filter(Boolean).join('\n');
    const fits = (s) => xWeighted(s) <= 280 && chars(s).length <= 140;
    let text = build();
    while (!fits(text) && chars(dd).length > 0) {
      dd = chars(dd).slice(0, -1).join('');
      text = build();
    }
    if (dd !== d0) { dd = dd.trimEnd(); text = build(); }
    while (!fits(text) && chars(tt).length > 0) {
      tt = chars(tt).slice(0, -1).join('');
      text = build();
    }
    tt = tt.trimEnd();
    return build().trim();
  }

  /* v1.1 — 분석에서 적용된 플랫폼은 그 플랫폼만 맞춤 훅/해시태그 5개로 대체. 적용 안 된 플랫폼은 v1.0 공통 규칙 그대로. */
  function fitXHook(hook, link, tags, rawGuide, tail) {
    let hh = String(hook || '');
    const build = () => [hh, link, tags, tail].filter(Boolean).join('\n');
    const fits = (s) => xWeighted(s) <= 280 && (!rawGuide || chars(s).length <= 140);
    let text = build();
    while (!fits(text) && chars(hh).length > 0) { hh = chars(hh).slice(0, -1).join(''); text = build(); }
    hh = hh.trimEnd();
    return build().trim();
  }

  function generateCopy(form) {
    const brand = getBrandInfo();
    const title = sanitize(form.title || '').trim() || (state.lang === 'ko' ? '제목을 입력해 주세요' : 'Add a title');
    const desc = sanitize(form.description || '').trim();
    const link = String(form.link || '').trim();
    const ko = state.lang === 'ko';
    const disclaimer = brand.isLotto ? (ko ? '\n\n※ 재미로 보는 참고용 콘텐츠입니다.' : '\n\n※ For fun only — not betting advice.') : '';
    /* v1.2.1 — X(가중 280·원문 140 한도)는 짧은 1줄 면책, Threads는 전체 문구 */
    const xDisclaimer = brand.isLotto ? (ko ? '※ 재미·참고용' : '※ Just for fun') : '';
    const thDisclaimer = disclaimer;

    /* v1.1 — 플랫폼별 맞춤 제목/훅 + 해시태그 5개 오버라이드 (분석 → 적용 시) */
    const ov = (p) => {
      const a = state.analysis;
      if (!a || !a.applied || !a.applied[p] || !a.platforms || !a.platforms[p]) return null;
      const pl = a.platforms[p];
      if (!pl.hook) return null;
      return pl;
    };
    const ovTags = (p, pl) => {
      const all = (pl.tags || []).map((x) => cleanTag(x.tag)).filter(Boolean);
      if (!all.length) return null;
      const five = all.slice(0, 5);
      if (p === 'x') return state.analysis.xAll ? five : five.slice(0, 2);
      if (p === 'threads') return state.analysis.thAll ? five : [five[1] || five[0]];
      return five;
    };
    const oy = ov('youtube'), oi = ov('instagram'), ot = ov('tiktok'), ox = ov('x'), oth = ov('threads');

    /* ── YouTube Shorts ── */
    const ytBase = oy ? sanitize(oy.hook).replace(/\s+/g, ' ').trim() : title;
    let ytTitle = ytBase.replace(/#Shorts/gi, '').trim();
    ytTitle = truncateChars(ytTitle, 100 - ' #Shorts'.length) + ' #Shorts';
    const ytCta = link ? (ko ? `👉 지금 확인하기: ${link}` : `👉 Check it out: ${link}`) : (ko ? '👉 프로필에서 확인하기' : '👉 Check the link in bio');
    const ytTagList = oy ? (ovTags('youtube', oy) || brand.tags.slice(0, 8)) : brand.tags.slice(0, 8);
    let ytBody = `${desc}${desc ? '\n\n' : ''}${ytCta}${disclaimer}\n\n${tagString(ytTagList)}`;
    ytBody = clampText(ytBody, 5000);

    /* ── Instagram Reels ── */
    const hook = oi ? sanitize(oi.hook) : `${brand.emoji} ${truncateChars(title, 60)}`;
    const bulletDesc = desc
      ? desc.replace(/([.!?。])\s+/g, '$1\n').split('\n').map((s) => s.trim()).filter(Boolean).map((s) => '• ' + s).join('\n')
      : '';
    const igCta = link ? (ko ? `📌 프로필 링크 확인 → ${link}` : `📌 Link in bio → ${link}`) : (ko ? '📌 프로필 링크 확인' : '📌 Check the link in bio');
    const igLegacyTags = brand.tags.concat(brand.extra15).filter((v, i, a) => a.indexOf(v) === i).slice(0, 15);
    const igTags = tagString(oi ? (ovTags('instagram', oi) || igLegacyTags) : igLegacyTags);
    let igBody = oi ? `${hook}${disclaimer}\n\n${igCta}\n\n${igTags}` : `${hook}\n\n${bulletDesc}${disclaimer}\n\n${igCta}\n\n${igTags}`;
    igBody = clampText(igBody, 2200);

    /* ── TikTok ── */
    const ttTitle = truncateChars(title, 34);
    const firstLine = desc ? (desc.replace(/([.!?。])\s+/g, '$1\n').split('\n').map((s) => s.trim()).filter(Boolean)[0] || '') : '';
    const ttDesc = truncateChars(firstLine, 52);
    const ttLinkLine = `${ko ? '👉 프로필 링크에서 확인' : '👉 Link in bio'}${brand.isLotto ? (ko ? '\n※ 재미로 보는 참고용' : '\n※ Just for fun') : ''}`;
    let ttBody;
    if (ot) {
      const ttTagList = ovTags('tiktok', ot) || brand.tt.slice(0, 6);
      ttBody = `${sanitize(ot.hook)}\n${ttLinkLine}\n${tagString(ttTagList)}`;
    } else {
      ttBody = `${ttTitle}\n${ttDesc}\n${ttLinkLine}\n${tagString(brand.tt.slice(0, 6))}`;
    }
    ttBody = clampText(ttBody, 2200);

    /* ── X (Twitter) ── */
    let xBody;
    if (ox) {
      const xt = ovTags('x', ox) || brand.x2.slice(0, 2);
      xBody = fitXHook(sanitize(ox.hook), link, tagString(xt), xt.length <= 2, xDisclaimer);
    } else {
      const xTags = tagString(brand.x2.slice(0, 2));
      xBody = fitX(title, desc, link, xTags, xDisclaimer);
    }

    /* ── Threads ── */
    let thBody;
    if (oth) {
      const thTagList = ovTags('threads', oth) || [brand.topic.replace(/^#/, '')];
      let thHook = sanitize(oth.hook);
      const buildTh2 = () => `${thHook}${thDisclaimer}\n\n${link ? '👉 ' + link : ''}\n\n${tagString(thTagList)}`.replace(/\n{3,}/g, '\n\n').trim();
      thBody = buildTh2();
      while (chars(thBody).length > 500 && chars(thHook).length > 0) {
        thHook = chars(thHook).slice(0, -1).join('');
        thBody = buildTh2();
      }
      if (chars(thBody).length > 500) thBody = clampText(thBody, 500);
    } else {
      const thOpen = ko ? '여러분, 이거 한번 봐 주세요 👀' : 'Hey everyone, take a look 👀';
      const thAsk = ko ? '어떻게 생각하세요? 댓글로 알려 주세요 💬' : 'What do you think? Tell us in the comments 💬';
      const thTitle = truncateChars(title, 60);
      let thDesc = desc;
      const buildTh = () => `${thOpen}\n${thTitle}\n\n${thDesc}${thDisclaimer}\n\n${link ? '👉 ' + link : ''}\n\n${thAsk}\n${brand.topic}`.replace(/\n{3,}/g, '\n\n').trim();
      thBody = buildTh();
      while (chars(thBody).length > 500 && chars(thDesc).length > 0) {
        thDesc = chars(thDesc).slice(0, -1).join('');
        thBody = buildTh();
      }
      if (chars(thBody).length > 500) thBody = clampText(thBody, 500);
    }

    return {
      youtube: { title: ytTitle, body: ytBody },
      instagram: { body: igBody },
      tiktok: { body: ttBody },
      x: { body: xBody },
      threads: { body: thBody }
    };
  }

  function runConvert() {
    if (!(state.form.title || '').trim()) {
      toast(t('titleRequiredToast'));
      try { els.inTitle.focus(); } catch (e) { /* noop */ }
      return;
    }
    state.generated = generateCopy(state.form);
    save();
    renderEditors();
    renderPreviews();
    refreshBanned();
    toast(t('convertedToast'));
  }

  /* ════════════════════════════════════════════════════════════════
   * 6. 영상 분석 · 5개 플랫폼 규격 진단
   * ════════════════════════════════════════════════════════════════ */
  function loadPreset(id) {
    const preset = PRESETS[id];
    if (!preset) return;
    if (currentObjectUrl) { URL.revokeObjectURL(currentObjectUrl); currentObjectUrl = null; }
    currentVideoFile = null;
    state.video = {
      source: 'sample', sampleId: id, name: preset.fileName,
      width: preset.w, height: preset.h, duration: preset.duration,
      sizeMB: preset.bytes / 1048576
    };
    currentVideoSrc = preset.sample;
    state.form = Object.assign({}, preset.form);
    /* v1.1 — 다른 영상으로 바뀌었으니 이전 분석 결과·키워드 초기화 */
    clearAnalysis();
    state.analysisKeyword = '';
    if (els.anKeyword) els.anKeyword.value = '';
    state.generated = generateCopy(state.form);
    syncFormInputs();
    applyVideoElement();
    save();
    renderVideoMeta();
    renderDiagnostics();
    refreshBanned();
    renderEditors();
    renderPreviews();
    renderQueueBtn();
    renderAnalysis();
    els.presetRow.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === id));
    toast(t('presetToast', { name: t(preset.nameKey) }));
  }

  function handleFile(file) {
    if (!file) return;
    const okType = (file.type && file.type.indexOf('video/') === 0) || /\.(mp4|mov|webm|m4v)$/i.test(file.name || '');
    if (!okType) { toast(t('videoErrorToast')); return; }
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(file);
    currentVideoFile = file;
    currentVideoSrc = currentObjectUrl;
    state.video = { source: 'file', sampleId: null, name: file.name, width: 0, height: 0, duration: 0, sizeMB: file.size / 1048576 };
    /* v1.1 — 새 영상: 이전 분석 결과 초기화 */
    clearAnalysis();
    els.presetRow.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
    applyVideoElement();
    save();
    renderVideoMeta();
    renderDiagnostics();
    renderPreviews();
    renderAnalysis();
  }

  function applyVideoElement() {
    const v = els.videoPreview;
    if (state.video.source === 'none' || !currentVideoSrc) {
      v.removeAttribute('src');
      try { v.load(); } catch (e) { /* noop */ }
      els.videoBox.classList.add('is-empty');
    } else {
      if (v.getAttribute('src') !== currentVideoSrc) {
        v.src = currentVideoSrc;
        try { v.load(); } catch (e) { /* noop */ }
      }
      els.videoBox.classList.remove('is-empty');
    }
    renderVideoMeta();
    playPreviewVideos();
  }

  function playPreviewVideos() {
    if (els.videoPreview && els.videoPreview.getAttribute('src')) {
      try { const p = els.videoPreview.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* noop */ }
    }
    document.querySelectorAll('#previewGrid video').forEach((v) => {
      try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* noop */ }
    });
  }

  function onVideoMeta() {
    const v = els.videoPreview;
    const w = v.videoWidth, h = v.videoHeight, d = v.duration;
    if (!w || !h || !isFinite(d) || state.video.source === 'none') return;
    const changed = state.video.width !== w || state.video.height !== h || Math.abs(state.video.duration - d) > 0.05;
    state.video.width = w;
    state.video.height = h;
    state.video.duration = Math.round(d * 10) / 10;
    if (state.video.source === 'sample' && PRESETS[state.video.sampleId]) {
      state.video.sizeMB = PRESETS[state.video.sampleId].bytes / 1048576;
    }
    save();
    renderVideoMeta();
    renderDiagnostics();
    renderPreviews();
    if (state.video.source === 'file' && changed) {
      toast(t('videoLoadedToast', { w, h, dur: `${state.video.duration.toFixed(1)}${t('unitSec')}` }));
    }
    try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* noop */ }
  }

  function renderVideoMeta() {
    const v = state.video;
    const has = v.source !== 'none' && !!v.width;
    els.videoBox.classList.toggle('is-empty', v.source === 'none');
    els.videoEmpty.hidden = v.source !== 'none';
    els.videoSrcBadge.hidden = v.source === 'none';
    els.videoName.hidden = v.source === 'none';
    if (v.source !== 'none') {
      els.videoSrcBadge.textContent = t(v.source === 'sample' ? 'srcSample' : 'srcFile');
      els.videoName.textContent = v.name || '';
    }
    els.statRes.textContent = has ? `${v.width}×${v.height}` : '–';
    els.statDur.textContent = has ? `${v.duration.toFixed(1)}${t('unitSec')}` : '–';
    els.statSize.textContent = v.source !== 'none' ? `${(v.sizeMB || 0).toFixed(2)} MB` : '–';
    els.statRatio.textContent = has ? `${ratioLabel(v.width, v.height)}${Math.abs(v.width / v.height - 9 / 16) <= 0.02 ? ' ✓' : ''}` : '–';
  }

  function computeDiagnostics() {
    const v = state.video;
    if (v.source === 'none' || !v.width || !v.height || !v.duration) return null;
    const w = v.width, h = v.height, d = v.duration, mb = v.sizeMB || 0;
    const vertical = h > w;
    const is916 = Math.abs(w / h - 9 / 16) <= 0.02;
    const rl = ratioLabel(w, h);
    const durTxt = `${d.toFixed(1)}${t('unitSec')}`;
    const item = (level, text) => ({ level, icon: level === 'ok' ? '✓' : level === 'warn' ? '!' : '✕', text });
    const strictAspect = () => {
      if (is916) return item('ok', t('diagAspectOk'));
      if (vertical) return item('warn', `${t('diagAspectWarn')} (${rl})`);
      return item('fail', `${t('diagAspectFail')} (${rl})`);
    };
    const softAspect = () => (is916 ? item('ok', t('diagAspectOk')) : item('warn', `${t('diagAspectWarn')} (${rl})`));
    const sizeItem = (limitMB) => (mb <= limitMB ? item('ok', t('diagSizeOk')) : item('fail', `${t('diagSizeFail')} (${mb.toFixed(1)} MB)`));
    const minDim = Math.min(w, h), maxDim = Math.max(w, h);

    const rows = [
      {
        id: 'youtube',
        items: [
          d <= 180 ? item('ok', t('diagDurYtOk')) : item('fail', `${t('diagDurYtFail')} (${durTxt})`),
          strictAspect()
        ]
      },
      {
        id: 'instagram',
        items: [
          d < 3 ? item('fail', t('diagDurIgShort')) : d <= 180 ? item('ok', t('diagDurIgOk')) : item('fail', `${t('diagDurIgOver')} (${durTxt})`),
          strictAspect()
        ]
      },
      {
        id: 'tiktok',
        items: [
          d <= 180 ? item('ok', t('diagDurTtOk')) : d <= 600 ? item('warn', `${t('diagDurTtWarn')} (${durTxt})`) : item('fail', `${t('diagDurTtFail')} (${durTxt})`),
          strictAspect(),
          sizeItem(1024)
        ]
      },
      {
        id: 'x',
        items: [
          d <= 140 ? item('ok', t('diagDurXOk')) : item('fail', `${t('diagDurXFail')} (${durTxt})`),
          (minDim >= 720 && maxDim <= 1920)
            ? item('ok', t('diagResOk'))
            : (minDim < 720 ? item('warn', `${t('diagResWarn')} (${w}×${h})`) : item('fail', `${t('diagResFail')} (${w}×${h})`)),
          sizeItem(512)
        ]
      },
      {
        id: 'threads',
        items: [
          d <= 300 ? item('ok', t('diagDurThOk')) : item('fail', `${t('diagDurThFail')} (${durTxt})`),
          sizeItem(1024),
          softAspect()
        ]
      }
    ];
    return rows.map((r) => {
      const level = r.items.some((i) => i.level === 'fail') ? 'fail' : r.items.some((i) => i.level === 'warn') ? 'warn' : 'ok';
      return Object.assign({ level }, r);
    });
  }

  function renderDiagnostics() {
    const rows = computeDiagnostics();
    if (!rows) {
      els.diagEmpty.hidden = false;
      els.diagList.hidden = true;
      els.diagList.innerHTML = '';
      return;
    }
    els.diagEmpty.hidden = true;
    els.diagList.hidden = false;
    els.diagList.innerHTML = rows.map((r) => {
      const m = PLATFORM_META[r.id];
      const badge = r.level === 'ok' ? 'badgeOk' : r.level === 'warn' ? 'badgeWarn' : 'badgeFail';
      return `<div class="diag-row" data-platform="${r.id}" data-level="${r.level}">
        <span class="diag-name"><span class="pmark ${m.mark}">${markInner(m)}</span>${esc(m.name)}</span>
        <span class="diag-items">${r.items.map((i) => `<span class="dchip ${i.level}">${i.icon} ${esc(i.text)}</span>`).join('')}</span>
        <span class="dbadge ${r.level}">${esc(t(badge))}</span>
      </div>`;
    }).join('');
  }

  /* ════════════════════════════════════════════════════════════════
   * 6.5 v1.1 — 영상 프레임 캡처 · 스마트 로컬 분석 · 선택형 AI 정밀 분석
   * ════════════════════════════════════════════════════════════════ */
  let analysisBusy = false;

  function r3(v) { return Math.round((Number(v) || 0) * 1000) / 1000; }

  function cleanTag(raw) {
    let s = sanitize(String(raw == null ? '' : raw)).replace(/^#+/, '');
    s = s.replace(/[^\p{L}\p{N}_]/gu, '');
    s = Array.from(s).slice(0, 18).join('');
    return s;
  }

  function tagFromKeyword(text) {
    const first = String(text || '').trim().split(/\s+/)[0] || '';
    let t2 = cleanTag(first);
    if (!t2) t2 = cleanTag(String(text || ''));
    t2 = Array.from(t2).slice(0, 8).join('');
    return t2 || '숏폼';
  }

  function fileNameSubject(name) {
    const base = String(name || '').replace(/\.[a-z0-9]{2,5}$/i, '');
    const toks = base.split(/[-_\s.()\[\]]+/).map((s) => s.trim()).filter((s) => s &&
      !/^(vid|video|movie|clip|final|output|export|sample|download|untitled|img|mov|mp4|webm|trim|edit|draft|new)$/i.test(s) &&
      !/^\d+$/.test(s));
    return toks.slice(0, 2).join(' ');
  }

  function moodLabels(s) {
    const m = s || {};
    return {
      bright: t(m.bright === 'dark' ? 'anBrightDark' : m.bright === 'bright' ? 'anBrightBright' : 'anBrightMid'),
      tone: t(m.tone === 'warm' ? 'anToneWarm' : m.tone === 'cool' ? 'anToneCool' : 'anToneNeutral'),
      sat: t(m.satLv === 'vivid' ? 'anSatVivid' : m.satLv === 'mono' ? 'anSatMono' : 'anSatSoft'),
      tempo: t(m.tempo === 'fast' ? 'anTempoFast' : m.tempo === 'mid' ? 'anTempoMid' : 'anTempoSlow')
    };
  }

  function detectCategory(sampleId, fileName, keyword) {
    if (sampleId && AN_CATS[sampleId]) return sampleId;
    const hay = `${fileName || ''} ${keyword || ''}`.toLowerCase();
    if (/lotto|복채|로또|bokchae|만세력|사주|행운\s*번호/.test(hay)) return 'bokchae';
    if (/temple|용궁사|사찰|소원|yonggung|gungsa|연등|108|불교/.test(hay)) return 'yonggungsa';
    if (/harudam|하루담|일기|diary|음성\s*일기|기록/.test(hay)) return 'harudam';
    return 'general';
  }

  function summarizeFrames(frames) {
    const f = frames || [];
    const avg = (k) => (f.length ? f.reduce((s, x) => s + (Number(x[k]) || 0), 0) / f.length : 0);
    const lum = avg('lum'), sat = avg('sat'), warm = avg('warm');
    const motion = f.length > 1 ? f.slice(1).reduce((s, x) => s + (Number(x.diff) || 0), 0) / (f.length - 1) : 0;
    const spread = f.length ? Math.max(...f.map((x) => x.lum)) - Math.min(...f.map((x) => x.lum)) : 0;
    const bright = lum < 0.25 ? 'dark' : lum > 0.62 ? 'bright' : 'mid';
    const tone = warm > 0.06 ? 'warm' : warm < 0 ? 'cool' : 'neutral';
    const satLv = sat > 0.35 ? 'vivid' : sat < 0.12 ? 'mono' : 'soft';
    const tempo = motion > 0.2 ? 'fast' : motion > 0.075 ? 'mid' : 'slow';
    return { lum, sat, warm, motion, spread, bright, tone, satLv, tempo };
  }

  function seekVideo(v, tm, timeoutMs) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; v.removeEventListener('seeked', finish); clearTimeout(timer); resolve(); };
      const timer = setTimeout(finish, timeoutMs || 3500);
      v.addEventListener('seeked', finish, { once: true });
      try { v.currentTime = tm; } catch (e) { finish(); }
    });
  }

  /* readyState >= 2(HAVE_CURRENT_DATA) 가 될 때까지 기다린다 — 원격 영상 seek 직후 drawImage 예외 방지 */
  function waitVideoData(v, timeoutMs) {
    if (v.readyState >= 2) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const fin = (ok) => { if (done) return; done = true; v.removeEventListener('loadeddata', onOk); v.removeEventListener('canplay', onOk); clearTimeout(tm); resolve(ok); };
      const onOk = () => fin(true);
      v.addEventListener('loadeddata', onOk);
      v.addEventListener('canplay', onOk);
      const tm = setTimeout(() => fin(v.readyState >= 2), timeoutMs || 2000);
    });
  }

  /* 주의: 여기서 v.load()를 부르면 진행 중이던 재생·버퍼링이 끊겨(preload=metadata 정지) 영원히 readyState 2에 못 미치는 브라우저가 있다.
     재생을 살짝 눌러 버퍼링을 당기고, loadeddata/canplay를 기다린다. */
  function ensureVideoReady(v) {
    if (v.readyState >= 2 && v.videoWidth) return Promise.resolve(true);
    try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* noop */ }
    return waitVideoData(v, 6000).then((ok) => ok && !!v.videoWidth);
  }

  /* 샘플 영상은 한 번 fetch 해서 Blob URL로 메모리에서 디코딩한다.
     → 미리보기 <video>의 재생·버퍼링 상태나 원격 seek 지연과 무관하게 프레임 5장을 안정적으로 캡처. */
  const captureBlobCache = {};
  async function sampleBlobUrl(src) {
    if (captureBlobCache[src]) return captureBlobCache[src];
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) { /* noop */ } }, 6000);
      let res;
      try { res = await fetch(src, { signal: ctrl ? ctrl.signal : undefined }); } finally { clearTimeout(timer); }
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || !blob.size) return null;
      const url = URL.createObjectURL(blob);
      captureBlobCache[src] = url;
      return url;
    } catch (e) { return null; }
  }

  /* 브라우저 안에서만: 핵심 프레임 5장을 캔버스로 캡처 + 색감·밝기·움직임 통계 */
  async function captureFrames(videoEl) {
    if (!videoEl || state.video.source === 'none' || !currentVideoSrc) return [];
    let v = videoEl;
    let helper = null;
    if (state.video.source === 'sample') {
      const burl = await sampleBlobUrl(currentVideoSrc);
      if (burl) {
        helper = document.createElement('video');
        helper.muted = true;
        helper.playsInline = true;
        helper.preload = 'auto';
        helper.setAttribute('playsinline', '');
        helper.src = burl;
        v = helper;
      }
    }
    try {
      const ready = await ensureVideoReady(v);
      if (!ready) return [];
      const w = v.videoWidth, h = v.videoHeight, dur = v.duration;
      if (!w || !h || !isFinite(dur) || dur <= 0) return [];
      const wasTime = v.currentTime || 0;
      /* 일시정지하면 Chrome이 미수신 구간의 네트워크 버퍼링을 멈춰, 원격 영상 seek가 끝나지 않고 이전 프레임만 그려진다.
         → 재생을 유지한 채 seek하고, 끝나면 원래 위치로 돌려 놓는다. */
      try { const pp = v.play(); if (pp && pp.catch) pp.catch(() => {}); } catch (e) { /* noop */ }
      const cw = Math.min(320, w), ch = Math.max(2, Math.round((cw * h) / w));
      const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      const sw = 32, sh = Math.max(8, Math.round((sw * h) / w));
      const sc = document.createElement('canvas'); sc.width = sw; sc.height = sh;
      const sctx = sc.getContext('2d', { willReadFrequently: true });
      const fracs = [0.08, 0.28, 0.5, 0.72, 0.92];
      const frames = [];
      let prev = null;
      const grab = (tm) => {
        if (v.readyState < 2) return null;
        ctx.drawImage(v, 0, 0, cw, ch);
        const dataUrl = cv.toDataURL('image/jpeg', 0.68);
        sctx.drawImage(cv, 0, 0, sw, sh);
        const d = sctx.getImageData(0, 0, sw, sh).data;
        const n = sw * sh;
        const arr = new Float32Array(n);
        let lum = 0, sat = 0, warm = 0, diff = 0;
        for (let i = 0; i < n; i++) {
          const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          arr[i] = l; lum += l; sat += mx > 0 ? (mx - mn) / mx : 0; warm += (r - b);
          if (prev) diff += Math.abs(l - prev[i]);
        }
        lum /= n; sat /= n; warm /= n; if (prev) diff /= n;
        prev = arr;
        return { t: Math.round(tm * 100) / 100, dataUrl, lum: r3(lum), sat: r3(sat), warm: r3(warm), diff: r3(diff) };
      };
      for (const f of fracs) {
        const tm = Math.min(Math.max(dur * f, 0.02), Math.max(0.02, dur - 0.05));
        await seekVideo(v, tm, 5000);
        if (v.readyState < 2) await waitVideoData(v, 2500);
        let fr = null;
        try { fr = grab(tm); } catch (e) { fr = null; }
        if (!fr) {
          /* 한 번 더 기다렸다가 재시도 (느린 네트워크·seek 지연 대비) */
          await waitVideoData(v, 2000);
          try { fr = grab(tm); } catch (e2) { fr = null; }
        }
        if (fr) frames.push(fr);
      }
      if (v === videoEl) {
        try {
          v.currentTime = wasTime;
          const p = v.play(); if (p && p.catch) p.catch(() => {});
        } catch (e) { /* noop */ }
      }
      return frames;
    } finally {
      if (helper) {
        try { helper.pause(); helper.removeAttribute('src'); helper.load(); } catch (e) { /* noop */ }
      }
    }
  }

  function normalizeHook(p, text) {
    let s = sanitize(String(text == null ? '' : text)).replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (p === 'youtube') {
      s = s.replace(/#Shorts/gi, '').replace(/\s+/g, ' ').trim();
      s = truncateChars(s, 100 - ' #Shorts'.length) + ' #Shorts';
    }
    return s;
  }

  function scoreHookFor(p, hook, catKey, keyword) {
    const len = chars(hook).length;
    let score = 70;
    const reasons = [];
    const add = (ok, key, pts) => { if (ok) { score += pts; if (reasons.indexOf(key) < 0) reasons.push(key); } };
    /* 플랫폼 고유 기준을 먼저 보여 준다 */
    if (p === 'youtube') {
      add(/#Shorts$/.test(hook), 'anRShorts', 4);
      add(/용궁사|로또|복채|하루담|일기|사찰|힐링|사주/.test(hook), 'anRSearch', 3);
    }
    if (p === 'instagram') add(/저장/.test(hook) && /•/.test(hook), 'anRSave', 6);
    if (p === 'tiktok') { add(len <= 60, 'anRShort', 5); add(/[?？👀]|알려줘|해 봐|봐|해봐/.test(hook), 'anRComment', 4); }
    if (p === 'x') { const w = xWeighted(hook + '\n' + 'x'.repeat(23) + '\n#태그 #태그'); add(w <= 280, 'anRXfit', 6); }
    if (p === 'threads') add(/[?？]\s*$/.test(hook.trim()), 'anRComment', 6);
    /* 공통 기준 */
    const ranges = { youtube: [30, 100], instagram: [40, 260], tiktok: [12, 70], x: [30, 130], threads: [40, 320] };
    const rg = ranges[p] || [20, 200];
    add(len >= rg[0] && len <= rg[1], 'anRLen', 8);
    add(/[?？]/.test(hook), 'anRQuestion', 5);
    add(/\d/.test(hook), 'anRNumber', 4);
    const kwHit = (keyword && keyword.length > 1 && hook.indexOf(keyword) >= 0) ||
      /용궁사|소원|연등|108|로또|복채|사주|만세력|행운|하루담|일기|음성|기록/.test(hook);
    add(kwHit, 'anRKeyword', 5);
    add(findBanned(hook).length === 0, 'anRNoBanned', 4);
    if (!reasons.length) reasons.push('anRLen');
    return { score: Math.max(55, Math.min(99, Math.round(score))), reasons: reasons.slice(0, 4) };
  }

  /* 스마트 로컬 엔진 — 카테고리·무드·키워드로 플랫폼별 훅/태그 5개 생성 */
  function buildAnalysis(catKey, summary, keyword, frames, engine, model) {
    const cat = AN_CATS[catKey] || AN_CATS.general;
    const kw = String(keyword || '').trim();
    const ko = state.lang === 'ko';
    const kwText = catKey === 'general' ? (kw || fileNameSubject(state.video.name) || (ko ? '이 영상' : 'this clip')) : kw;
    const c = {
      ko, kw, kwText,
      kwTag: tagFromKeyword(catKey === 'general' ? (kw || fileNameSubject(state.video.name) || '숏폼') : kw),
      mood: summary,
      moodEmoji: summary.bright === 'dark' ? '🌙' : summary.bright === 'bright' ? '🌤' : '✨',
      brightWord: summary.bright === 'dark' ? (ko ? '어두운' : 'dark') : summary.bright === 'bright' ? (ko ? '밝은' : 'bright') : (ko ? '은은한' : 'soft'),
      tempoWord: summary.tempo === 'fast' ? (ko ? '빠른' : 'fast') : summary.tempo === 'slow' ? (ko ? '잔잔한' : 'calm') : (ko ? '보통' : 'steady')
    };
    const tagDefs = catKey === 'general' ? generalTags(c.kwTag) : cat.tags;
    const platforms = {};
    for (const p of PLATFORM_IDS) {
      const fn = (cat.hooks && cat.hooks[p]) || AN_CATS.general.hooks[p];
      let hooks = (fn(c) || []).map((h) => normalizeHook(p, h)).filter(Boolean);
      hooks = hooks.filter((h, i) => hooks.indexOf(h) === i);
      if (!hooks.length) hooks = [normalizeHook(p, kwText)];
      const defs = tagDefs[p] || {};
      const used = new Set();
      const tags = AN_ROLES.map((role) => {
        const pool = (defs[role] || []).map(cleanTag).filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i);
        if (!pool.length) pool.push(cleanTag(role === 'brand' ? '원철프로그램연구소' : '숏폼'));
        let pick = 0;
        while (pick < pool.length && used.has(pool[pick])) pick++;
        if (pick >= pool.length) {
          let n = 2, cand = pool[0] + n;
          while (used.has(cand)) { n++; cand = pool[0] + n; }
          pool.push(cand); pick = pool.length - 1;
        }
        used.add(pool[pick]);
        return { role, tag: pool[pick], pool, idx: pick };
      });
      const sc = scoreHookFor(p, hooks[0], catKey, kw);
      platforms[p] = { hook: hooks[0], hooks, hookIdx: 0, tags, score: sc.score, reasons: sc.reasons };
    }
    return {
      at: new Date().toISOString(),
      lang: state.lang, engine: engine || 'local', model: model || '', note: '', noteKind: '',
      keyword: kw, cat: catKey,
      summary: { lum: r3(summary.lum), sat: r3(summary.sat), warm: r3(summary.warm), motion: r3(summary.motion), spread: r3(summary.spread), bright: summary.bright, tone: summary.tone, satLv: summary.satLv, tempo: summary.tempo },
      w: state.video.width, h: state.video.height, dur: state.video.duration, fileName: state.video.name,
      frames: (frames || []).map((f) => ({ t: f.t, lum: f.lum, sat: f.sat, warm: f.warm, diff: f.diff, dataUrl: f.dataUrl })),
      xAll: false, thAll: false,
      applied: { youtube: false, instagram: false, tiktok: false, x: false, threads: false },
      platforms
    };
  }

  /* ── 선택형 AI 정밀 분석 (운영 중인 무료 AI 프록시 · Gemini 키는 서버에만) ── */
  function extractJsonLoose(txt) {
    let s = String(txt || '').trim();
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    try { return JSON.parse(s); } catch (e) { /* fallthrough */ }
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch (e2) { /* noop */ } }
    return null;
  }

  function getAiClientId() {
    if (state.aiClientId && /^[A-Za-z0-9_-]{8,64}$/.test(state.aiClientId)) return state.aiClientId;
    let id = '';
    try {
      if (window.crypto && crypto.getRandomValues) {
        const a = new Uint8Array(10);
        crypto.getRandomValues(a);
        for (let i = 0; i < a.length; i++) id += ('0' + a[i].toString(16)).slice(-2);
      }
    } catch (e) { /* noop */ }
    if (!id) id = Math.random().toString(36).slice(2) + Date.now().toString(36);
    id = 'mp-' + String(id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
    state.aiClientId = id;
    save();
    return id;
  }

  function buildAiPrompt(summary, keyword, catKey) {
    const lab = moodLabels(summary);
    return [
      '너는 한국 숏폼 마케팅·알고리즘 전문가다. 아래 영상 정보와 프레임 이미지 5장을 보고, 5개 플랫폼에 각각 "서로 다른" 제목/첫 줄 훅과 해시태그 5개를 만들어라.',
      '',
      `[영상] 파일명: ${state.video.name || '-'} · ${state.video.width}×${state.video.height} · ${state.video.duration}초 · 카테고리 추정: ${t(AN_CAT_LABEL[catKey] || 'anCatGeneral')}`,
      `[프레임 분석] 밝기 ${Math.round(summary.lum * 100)}%(${lab.bright}) · ${lab.tone} · ${lab.sat} · ${lab.tempo}`,
      keyword ? `[핵심 한 줄/대사 키워드] ${keyword}` : '[핵심 한 줄/대사 키워드] 없음',
      '',
      '플랫폼별 규칙:',
      '1) youtube: 검색 키워드 + 호기심/질문형 제목, 끝에 #Shorts 포함, 100자 이내.',
      '2) instagram: 공감·감성 무드 첫 줄 + "• "로 시작하는 짧은 줄 2개(마지막은 저장 유도), 260자 이내.',
      '3) tiktok: 초단문 구어체 반전/질문형, 1~2줄, 60자 안팎, 댓글 유도.',
      '4) x: 담백·직설·위트 있는 1~2줄 요약, 130자 이내(해시태그 제외).',
      '5) threads: 진솔한 경험담/수다 톤 + 질문으로 끝나는 2~3줄, 300자 이내.',
      '해시태그 규칙: 각 플랫폼 정확히 5개, # 없이 단어만. 역할 배분 = 대형 확산 1 + 핵심 키워드 2 + 틈새 1 + 브랜드 1. 플랫폼끼리 태그가 겹치지 않게 최소화.',
      '금지어(절대 쓰지 마라): 당첨 보장, 당첨 확정, 100%, 무조건, 적중, 보장, 확정, 당첨, 예측, 대박, 인생역전. 복채로또 계열은 "재미로 보는 참고용" 톤 유지.',
      '반드시 아래 JSON 스키마만 출력:',
      '{"platforms":{"youtube":{"hook":"...","tags":["...","...","...","...","..."]},"instagram":{"hook":"...","tags":[...]},"tiktok":{"hook":"...","tags":[...]},"x":{"hook":"...","tags":[...]},"threads":{"hook":"...","tags":[...]}}}'
    ].join('\n');
  }

  function mergeAiPlatform(base, p, raw, catKey, kw) {
    const pl = base.platforms[p];
    if (!pl || !raw) return;
    const hook = normalizeHook(p, typeof raw.hook === 'string' ? raw.hook : '');
    if (hook) { pl.hooks[0] = hook; pl.hook = hook; pl.hookIdx = 0; }
    if (Array.isArray(raw.tags)) {
      const cleaned = raw.tags.map((x) => cleanTag(typeof x === 'string' ? x : (x && (x.tag || x.name)) || '')).filter(Boolean);
      const uniq = [];
      cleaned.forEach((x) => { if (uniq.indexOf(x) < 0 && uniq.length < 5) uniq.push(x); });
      const fallbackPool = pl.tags.map((t2) => t2.pool).reduce((a, b) => a.concat(b), []);
      for (let i = 0; i < fallbackPool.length && uniq.length < 5; i++) { if (uniq.indexOf(fallbackPool[i]) < 0) uniq.push(fallbackPool[i]); }
      if (uniq.length === 5) {
        pl.tags = pl.tags.map((tg, i) => ({ role: tg.role, tag: uniq[i], idx: 0, pool: [uniq[i]].concat(tg.pool.filter((x) => x !== uniq[i])) }));
      }
    }
    const sc = scoreHookFor(p, pl.hook, catKey, kw);
    pl.score = sc.score; pl.reasons = sc.reasons;
  }

  async function analyzeWithAI(frames, summary, keyword, catKey) {
    const cid = getAiClientId();
    const parts = [{ text: buildAiPrompt(summary, keyword, catKey) }];
    (frames || []).filter((f) => f.dataUrl).slice(0, 5).forEach((fr) => {
      const i = fr.dataUrl.indexOf(',');
      if (i > 0) parts.push({ inlineData: { mimeType: 'image/jpeg', data: fr.dataUrl.slice(i + 1) } });
    });
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.65, maxOutputTokens: 2048, responseMimeType: 'application/json' }
    };
    const err = (code, msg) => { const e = new Error(code); e.userMessage = msg; return e; };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { try { if (ctrl) ctrl.abort(); } catch (e) { /* noop */ } }, AI_PROXY.timeoutMs);
    let res, txt;
    try {
      res = await fetch(AI_PROXY.url, {
        method: 'POST',
        signal: ctrl ? ctrl.signal : undefined,
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Id': cid,
          'X-App': AI_PROXY.app,
          'X-App-Version': '1.2.0',
          'X-App-Token': AI_PROXY.appToken
        },
        body: JSON.stringify(body)
      });
      txt = await res.text();
    } catch (e) {
      clearTimeout(timer);
      const aborted = e && (e.name === 'AbortError' || /abort/i.test(String(e.message || '')));
      throw err('net', aborted ? t('anAiTimeout') : t('anAiFailShort'));
    }
    clearTimeout(timer);
    let j = null;
    try { j = JSON.parse(txt); } catch (e) { /* noop */ }
    if (!res.ok || !j || !j.ok) {
      const code = (j && j.error && j.error.code) || '';
      if (code === 'DAILY_LIMIT') throw err('limit', t('anAiLimit'));
      if (res.status === 429 || res.status === 503 || code === 'BUSY') throw err('busy', t('anAiBusy'));
      if (res.status === 504 || code === 'TIMEOUT') throw err('timeout', t('anAiTimeout'));
      throw err('http', `HTTP ${res.status}`);
    }
    const env = extractJsonLoose(j.text);
    const partsOut = ((((env || {}).candidates || [])[0] || {}).content || {}).parts || [];
    const answer = partsOut.map((p) => (p && p.text) || '').join('').trim();
    const data = extractJsonLoose(answer);
    if (!data || !data.platforms) throw err('parse', '응답 해석 실패');
    const base = buildAnalysis(catKey, summary, keyword, frames, 'ai', j.model || 'gemini');
    PLATFORM_IDS.forEach((p) => mergeAiPlatform(base, p, data.platforms[p], catKey, keyword));
    base.aiQuota = j.quota || null;
    base.engine = 'ai';
    return base;
  }

  function anyApplied() {
    const a = state.analysis;
    if (!a || !a.applied) return 0;
    return PLATFORM_IDS.filter((p) => a.applied[p]).length;
  }

  async function runAnalysis() {
    if (analysisBusy) return;
    if (state.video.source === 'none') { toast(t('anNoVideo')); return; }
    analysisBusy = true;
    const btn = els.btnAnalyze;
    const label = btn.querySelector('span');
    btn.disabled = true;
    btn.classList.add('busy');
    if (label) label.textContent = t('anBtnBusy');
    try {
      let frames = [];
      try { frames = await captureFrames(els.videoPreview); } catch (e) { frames = []; }
      const summary = summarizeFrames(frames);
      const kw = (els.anKeyword.value || '').trim();
      state.analysisKeyword = kw;
      const catKey = detectCategory(state.video.sampleId, state.video.name, kw);
      const prev = state.analysis;
      const prevApplied = prev && prev.applied ? Object.assign({}, prev.applied) : null;
      const prevXAll = prev ? !!prev.xAll : false;
      const prevThAll = prev ? !!prev.thAll : false;
      let result = buildAnalysis(catKey, summary, kw, frames, 'local', '');
      if (state.aiAnalysis) {
        try {
          const aiRes = await analyzeWithAI(frames, summary, kw, catKey);
          result = aiRes;
          result.note = t('anAiUsed', { model: aiRes.model || 'Gemini' });
          result.noteKind = 'ai';
        } catch (e2) {
          result.note = t('anAiFallback', { reason: (e2 && e2.userMessage) || t('anAiFailShort') });
          result.noteKind = 'fallback';
        }
      }
      result.xAll = prevXAll;
      result.thAll = prevThAll;
      if (prevApplied) PLATFORM_IDS.forEach((p) => { result.applied[p] = !!prevApplied[p]; });
      state.analysis = result;
      save();
      renderAnalysis();
      if (anyApplied()) { syncBaseTitleFromAnalysis(); syncFormInputs(); regenFromAnalysis(); }
      toast(t('anDoneToast'));
    } finally {
      btn.disabled = false;
      btn.classList.remove('busy');
      if (label) label.textContent = t('anBtn');
      analysisBusy = false;
    }
  }

  /* ── 분석 결과 렌더링 ── */
  function renderAnCard(p, a) {
    const m = PLATFORM_META[p];
    const pl = a.platforms[p];
    const isApplied = !!(a.applied && a.applied[p]);
    const tagHtml = (pl.tags || []).map((tg, i) => `<span class="an-tag${isApplied ? ' on' : ''}" data-role="${esc(tg.role)}" data-platform="${p}" data-idx="${i}">
        <button type="button" class="an-tag-main" data-action="an-swap-tag" data-platform="${p}" data-idx="${i}" title="${esc(t('anTagSwapTitle'))}"><span class="an-tag-hash">#</span><span class="an-tag-text">${esc(tg.tag)}</span><em class="an-role r-${esc(tg.role)}">${esc(t(AN_ROLE_LABEL[tg.role] || 'anRoleNiche'))}</em></button>
        <button type="button" class="an-tag-edit" data-action="an-edit-tag" data-platform="${p}" data-idx="${i}" aria-label="${esc(t('anTagEditAria'))}">✎</button>
      </span>`).join('');
    const isYt = p === 'youtube';
    const hookLabel = isYt ? t('anHookLabelYt') : t('anHookLabel');
    const hookLen = chars(pl.hook).length;
    const diffText = isYt ? `${hookLen}/100` : (p === 'x' ? t('xCounter', { w: xWeighted(pl.hook), r: hookLen }) : `${hookLen}`);
    let opt;
    if (p === 'x') {
      opt = `<label class="an-opt"><span class="switch sm"><input type="checkbox" data-action="an-all-tags" data-platform="x" ${a.xAll ? 'checked' : ''} aria-label="${esc(t('anAllTagsX'))}"><span></span></span><span>${esc(t('anAllTagsX'))}</span></label><span class="an-opt-note">${esc(t('anTagNoteX'))}</span>`;
    } else if (p === 'threads') {
      opt = `<label class="an-opt"><span class="switch sm"><input type="checkbox" data-action="an-all-tags" data-platform="threads" ${a.thAll ? 'checked' : ''} aria-label="${esc(t('anAllTagsTh'))}"><span></span></span><span>${esc(t('anAllTagsTh'))}</span></label><span class="an-opt-note">${esc(t('anTagNoteTh'))}</span>`;
    } else {
      opt = `<span class="an-opt-note">${esc(t('anTagNote'))}</span>`;
    }
    const hookField = `<textarea id="an-hook-${p}" class="an-hook" rows="${p === 'youtube' || p === 'x' ? 2 : 3}" data-action="an-hook" data-platform="${p}" spellcheck="false">${esc(pl.hook)}</textarea>`;
    return `<article class="an-card${isApplied ? ' applied' : ''}" id="an-card-${p}" data-platform="${p}">
      <div class="an-card-head">
        <span class="pmark ${m.mark}">${markInner(m)}</span>
        <div class="an-card-title">
          <span class="an-name">${esc(m.name)}</span>
          <span class="an-focus">${esc(t(AN_FOCUS_KEY[p]))}</span>
        </div>
        <span class="an-score" id="an-score-${p}"><b>${pl.score}</b>${esc(t('anScoreUnit'))}</span>
      </div>
      <div class="an-strat-row">
        <span class="an-strat">🎯 ${esc(t(AN_STRAT_KEY[p]))}</span>
        <span class="an-reasons" id="an-reasons-${p}">${(pl.reasons || []).map((r) => `<span class="an-reason">${esc(t(r))}</span>`).join('')}</span>
      </div>
      <div class="an-hook-wrap">
        <label class="an-lbl" for="an-hook-${p}">${esc(hookLabel)}</label>
        ${hookField}
        <div class="an-hook-meta">
          <span class="an-diff" id="an-diff-${p}">${esc(diffText)}</span>
          <button type="button" class="btn-ghost-mini" data-action="an-alt-hook" data-platform="${p}">↻ ${esc(t('anAltHook'))}</button>
        </div>
      </div>
      <div class="an-tags" role="group" aria-label="hashtags">${tagHtml}</div>
      <div class="an-card-foot">
        ${opt}
        <button type="button" class="btn-secondary an-apply-one${isApplied ? ' applied' : ''}" data-action="an-apply-one" data-platform="${p}">${isApplied ? '✓ ' + esc(t('anAppliedOne')) : esc(t('anApplyOne'))}</button>
      </div>
    </article>`;
  }

  function renderAnalysis() {
    const a = state.analysis;
    if (!els.anResult) return;
    if (!a) {
      els.anEmpty.hidden = false;
      els.anResult.hidden = true;
      els.anPlatforms.innerHTML = '';
      return;
    }
    els.anEmpty.hidden = true;
    els.anResult.hidden = false;
    els.anEngine.textContent = a.engine === 'ai'
      ? '🤖 ' + t('anEngineAi', { model: a.model || 'Gemini' })
      : '🎯 ' + t('anEngineLocal');
    const frames = a.frames || [];
    if (frames.length) {
      els.anFrames.innerHTML = frames.map((f, i) => `<figure class="an-frame">
          <img src="${esc(f.dataUrl)}" alt="${esc(t('anFrameAlt', { n: i + 1 }))}" loading="lazy">
          <figcaption>${esc(t('anFrameCap', { t: Number(f.t).toFixed(1), b: Math.round((Number(f.lum) || 0) * 100) }))}</figcaption>
        </figure>`).join('');
    } else {
      els.anFrames.innerHTML = `<p class="an-frames-none">${esc(t('anFramesNone'))}</p>`;
    }
    const lab = moodLabels(a.summary || {});
    const ratio = a.w && a.h ? ratioLabel(a.w, a.h) : '–';
    const chips = [
      '🏷 ' + t('anCatChip', { v: t(AN_CAT_LABEL[a.cat] || 'anCatGeneral') }),
      '🎨 ' + t('anMoodChip', { v: lab.bright + ' · ' + lab.tone }),
      '🌈 ' + t('anToneChip', { v: lab.sat }),
      '⚡ ' + t('anTempoChip', { v: lab.tempo }),
      '📐 ' + (a.w ? `${a.w}×${a.h} · ${ratio} · ${Number(a.dur || 0).toFixed(1)}${t('unitSec')}` : '–')
    ];
    els.anChips.innerHTML = chips.map((c) => `<span class="an-chip">${esc(c)}</span>`).join('');
    if (a.note) {
      els.anNote.hidden = false;
      els.anNote.textContent = a.note;
      els.anNote.className = 'an-note' + (a.noteKind === 'fallback' ? ' warn' : '');
    } else {
      els.anNote.hidden = true;
      els.anNote.textContent = '';
    }
    const napp = anyApplied();
    els.anAppliedChip.hidden = napp === 0;
    els.btnUnapply.hidden = napp === 0;
    if (napp) els.anAppliedChip.textContent = '✅ ' + t('anAppliedChip', { n: napp });
    els.anPlatforms.innerHTML = PLATFORM_IDS.map((p) => renderAnCard(p, a)).join('');
  }

  function updateAnalysisHookDom(p) {
    const a = state.analysis;
    if (!a) return;
    const pl = a.platforms[p];
    const diff = $('an-diff-' + p);
    if (diff) diff.textContent = p === 'youtube' ? `${chars(pl.hook).length}/100` : (p === 'x' ? t('xCounter', { w: xWeighted(pl.hook), r: chars(pl.hook).length }) : `${chars(pl.hook).length}`);
    const sc = scoreHookFor(p, pl.hook, a.cat, a.keyword);
    pl.score = sc.score; pl.reasons = sc.reasons;
    const scEl = $('an-score-' + p);
    if (scEl) scEl.innerHTML = `<b>${pl.score}</b>${esc(t('anScoreUnit'))}`;
    const rsEl = $('an-reasons-' + p);
    if (rsEl) rsEl.innerHTML = pl.reasons.map((r) => `<span class="an-reason">${esc(t(r))}</span>`).join('');
    const card = $('an-card-' + p);
    if (card) card.classList.toggle('applied', !!(a.applied && a.applied[p]));
  }

  function regenFromAnalysis() {
    if (!state.analysis) return;
    state.generated = generateCopy(state.form);
    save();
    renderEditors();
    renderPreviews();
    refreshBanned();
    renderQueueBtn();
  }

  function swapAnalysisTag(p, idx) {
    const a = state.analysis;
    if (!a) return;
    const pl = a.platforms[p];
    const cur = pl.tags[idx];
    if (!cur) return;
    const used = new Set(pl.tags.map((t2, i) => (i === idx ? null : t2.tag)).filter(Boolean));
    const pool = cur.pool && cur.pool.length ? cur.pool : [cur.tag];
    let next = cur.tag, nextIdx = cur.idx;
    for (let k = 1; k <= pool.length; k++) {
      const ci = (Math.max(0, cur.idx) + k) % pool.length;
      const cand = pool[ci];
      if (cand && cand !== cur.tag && !used.has(cand)) { next = cand; nextIdx = ci; break; }
    }
    if (next === cur.tag) { toast(t('anTagNoAlt')); return; }
    cur.tag = next; cur.idx = nextIdx;
    save();
    renderAnalysis();
    if (a.applied && a.applied[p]) regenFromAnalysis();
    toast(t('anTagSwapToast', { tag: '#' + next }));
  }

  function commitTagEdit(p, idx, raw) {
    const a = state.analysis;
    if (!a) return;
    const pl = a.platforms[p];
    const cur = pl.tags[idx];
    if (!cur) return;
    const tag = cleanTag(raw);
    if (!tag) { renderAnalysis(); return; }
    if (pl.tags.some((t2, i) => i !== idx && t2.tag === tag)) { toast(t('anTagDupToast')); renderAnalysis(); return; }
    cur.tag = tag;
    cur.idx = cur.pool.indexOf(tag);
    if (cur.idx < 0) cur.idx = 0;
    save();
    renderAnalysis();
    if (a.applied && a.applied[p]) regenFromAnalysis();
    toast(t('anTagSwapToast', { tag: '#' + tag }));
  }

  function openTagEdit(p, idx, btn) {
    const chip = btn.closest('.an-tag');
    const a = state.analysis;
    if (!chip || !a || !a.platforms[p] || !a.platforms[p].tags[idx]) return;
    const cur = a.platforms[p].tags[idx];
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'an-tag-input';
    input.maxLength = 24;
    input.value = '#' + cur.tag;
    input.setAttribute('data-action', 'an-tag-input');
    input.setAttribute('data-platform', p);
    input.setAttribute('data-idx', String(idx));
    input.setAttribute('aria-label', t('anTagEditAria'));
    chip.innerHTML = '';
    chip.appendChild(input);
    try { input.focus(); input.select(); } catch (e) { /* noop */ }
    let done = false;
    const commit = (ok) => {
      if (done) return;
      done = true;
      if (ok) commitTagEdit(p, idx, input.value); else renderAnalysis();
    };
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); commit(true); }
      else if (ev.key === 'Escape') { ev.preventDefault(); commit(false); }
    });
    input.addEventListener('blur', () => commit(true));
  }

  function cycleAnalysisHook(p) {
    const a = state.analysis;
    if (!a) return;
    const pl = a.platforms[p];
    if (!pl.hooks || pl.hooks.length < 2) { toast(t('anTagNoAlt')); return; }
    pl.hookIdx = (pl.hookIdx + 1) % pl.hooks.length;
    pl.hook = pl.hooks[pl.hookIdx];
    save();
    renderAnalysis();
    if (a.applied && a.applied[p]) regenFromAnalysis();
    toast(t('anAltHookToast'));
  }

  function syncBaseTitleFromAnalysis() {
    const a = state.analysis;
    if (!a) return;
    let src = '';
    if (a.applied && a.applied.youtube && a.platforms.youtube) src = a.platforms.youtube.hook;
    if (!src) {
      const first = PLATFORM_IDS.find((p) => a.applied && a.applied[p]);
      if (first && a.platforms[first]) src = a.platforms[first].hook;
    }
    if (!src) return;
    let base = sanitize(src).replace(/#Shorts/gi, '').split('\n')[0].trim();
    base = base.replace(/^[•\s]+/, '');
    state.form.title = clampText(base, 200);
  }

  function applyAnalysisCommon() {
    const a = state.analysis;
    const cat = AN_CATS[a.cat] || AN_CATS.general;
    if (a.cat !== 'general' && cat.brand) state.form.brand = cat.brand;
    if (cat.desc && (!state.form.description.trim() || state.analysisAutoDesc)) {
      state.form.description = cat.desc;
      state.analysisAutoDesc = true;
    }
    syncBaseTitleFromAnalysis();
    syncFormInputs();
    regenFromAnalysis();
    renderAnalysis();
  }

  function applyAnalysisAll() {
    const a = state.analysis;
    if (!a) { toast(t('anEmpty')); return; }
    PLATFORM_IDS.forEach((p) => { a.applied[p] = true; });
    applyAnalysisCommon();
    toast(t('anApplyAllToast'));
  }

  function applyAnalysisPlatform(p) {
    const a = state.analysis;
    if (!a) { toast(t('anEmpty')); return; }
    a.applied[p] = true;
    applyAnalysisCommon();
    toast(t('anApplyOneToast', { platform: PLATFORM_META[p].name }));
  }

  function unapplyAnalysis() {
    const a = state.analysis;
    if (!a) return;
    PLATFORM_IDS.forEach((p) => { a.applied[p] = false; });
    regenFromAnalysis();
    renderAnalysis();
    toast(t('anUnapplyToast'));
  }

  function clearAnalysis() {
    if (!state.analysis) return;
    state.analysis = null;
  }

  /* ════════════════════════════════════════════════════════════════
   * 7. 폼 · 브랜드 UI
   * ════════════════════════════════════════════════════════════════ */
  function syncFormInputs() {
    els.inTitle.value = state.form.title || '';
    els.inDesc.value = state.form.description || '';
    els.inLink.value = state.form.link || '';
    els.inCustomBrand.value = state.form.customBrand || '';
    syncBrandUI();
  }

  function syncBrandUI() {
    els.brandRow.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b.dataset.brand === state.form.brand));
    els.inCustomBrand.hidden = state.form.brand !== 'custom';
  }

  /* ════════════════════════════════════════════════════════════════
   * 8. 플랫폼별 문구 편집 카드
   * ════════════════════════════════════════════════════════════════ */
  const EDITOR_NOTE = { youtube: 'noteYt', instagram: 'noteIg', tiktok: 'noteTt', x: 'noteX', threads: 'noteTh' };
  const EDITOR_NOTE_AN = { youtube: 'noteYtAn', instagram: 'noteIgAn', tiktok: 'noteTtAn', x: 'noteXAn', threads: 'noteThAn' };

  function editorNoteKey(p) {
    const a = state.analysis;
    if (a && a.applied && a.applied[p] && a.platforms && a.platforms[p] && a.platforms[p].hook) return EDITOR_NOTE_AN[p];
    return EDITOR_NOTE[p];
  }

  function renderEditors() {
    const g = state.generated;
    if (!g) {
      els.editEmpty.hidden = false;
      els.editorGrid.hidden = true;
      els.editorGrid.innerHTML = '';
      return;
    }
    els.editEmpty.hidden = true;
    els.editorGrid.hidden = false;
    els.editorGrid.innerHTML = PLATFORM_IDS.map((p) => {
      const m = PLATFORM_META[p];
      const on = !!state.enabled[p];
      const data = g[p];
      const titleField = p === 'youtube'
        ? `<div class="ed-field">
            <label class="ed-lbl" for="ed-youtube-title"><span>${esc(t('lblTitle'))}</span></label>
            <input id="ed-youtube-title" type="text" data-field="title" data-platform="youtube" value="${esc(data.title)}" autocomplete="off">
            <div class="counter-row"><span class="over-msg" id="over-youtube-title"></span><span class="counter" id="counter-youtube-title"></span></div>
          </div>`
        : '';
      const taClass = p === 'instagram' ? 'ta-ig' : p === 'threads' ? 'ta-th' : '';
      const bodyLabel = p === 'youtube' ? t('lblDesc') : t('lblCaption');
      const bodyField = `<div class="ed-field ${taClass}">
          <label class="ed-lbl" for="ed-${p}-body"><span>${esc(bodyLabel)}</span></label>
          <textarea id="ed-${p}-body" data-field="body" data-platform="${p}" rows="4" spellcheck="false">${esc(data.body)}</textarea>
          <div class="counter-row"><span class="over-msg" id="over-${p}"></span><span class="counter" id="counter-${p}"></span></div>
        </div>`;
      return `<article class="editor-card ${on ? '' : 'off'}" id="ed-${p}" data-platform="${p}">
        <div class="editor-head">
          <div class="editor-title">
            <span class="pmark ${m.mark}">${markInner(m)}</span>
            <div class="editor-title-text">
              <span class="editor-name">${esc(m.name)}</span>
              <span class="editor-note">${esc(t(editorNoteKey(p)))}</span>
            </div>
          </div>
          <label class="switch" title="${esc(t('toggleAria'))}"><input type="checkbox" data-action="toggle" data-platform="${p}" ${on ? 'checked' : ''} aria-label="${esc(m.name)} ${esc(t('toggleAria'))}"><span></span></label>
          <button type="button" class="btn-reset" data-action="reset" data-platform="${p}">${esc(t('btnReset'))}</button>
        </div>
        <div class="editor-fields">${titleField}${bodyField}</div>
      </article>`;
    }).join('');
    PLATFORM_IDS.forEach(updateCounter);
  }

  function updateCounter(p) {
    const g = state.generated;
    if (!g || !g[p]) return;
    const setEl = (id, text, cls) => {
      const el = $(id);
      if (!el) return;
      el.textContent = text;
      el.className = 'counter' + (cls ? ' ' + cls : '');
    };
    const setOver = (id, text) => {
      const el = $(id);
      if (el) el.textContent = text || '';
    };
    if (p === 'youtube') {
      const tl = chars(g.youtube.title).length;
      setEl('counter-youtube-title', `${tl}/100`, tl > 100 ? 'over' : tl > 90 ? 'warn' : '');
      setOver('over-youtube-title', tl > 100 ? t('counterOver', { n: tl - 100 }) : '');
      const bl = chars(g.youtube.body).length;
      setEl('counter-youtube', `${bl}/5000`, bl > 5000 ? 'over' : bl > 4500 ? 'warn' : '');
      setOver('over-youtube', bl > 5000 ? t('counterOver', { n: bl - 5000 }) : '');
    } else if (p === 'x') {
      const body = g.x.body;
      const w = xWeighted(body), r = chars(body).length;
      setEl('counter-x', t('xCounter', { w, r }), w > 280 ? 'over' : r > 140 ? 'warn' : '');
      setOver('over-x', w > 280 ? t('counterOverW', { n: w - 280 }) : r > 140 ? t('xRawWarn', { r }) : '');
    } else {
      const max = p === 'threads' ? 500 : 2200;
      const len = chars(g[p].body).length;
      setEl(`counter-${p}`, `${len}/${max}`, len > max ? 'over' : len > max * 0.9 ? 'warn' : '');
      setOver(`over-${p}`, len > max ? t('counterOver', { n: len - max }) : '');
    }
  }

  /* ════════════════════════════════════════════════════════════════
   * 9. 미리보기 & 원클릭 발행
   * ════════════════════════════════════════════════════════════════ */
  function mediaTagText() {
    if (state.video.width) return `${ratioLabel(state.video.width, state.video.height)} · ${state.video.duration.toFixed(1)}${t('unitSec')}`;
    return t('mediaTagNoVideo');
  }

  function buildMedia() {
    const brand = getBrandInfo();
    const hasVideo = !!(currentVideoSrc && state.video.source !== 'none');
    const inner = hasVideo
      ? `<video muted loop playsinline preload="metadata" src="${esc(currentVideoSrc)}"></video>`
      : `<div class="media-fallback brand-${esc(state.form.brand)}">${brand.emoji}</div>`;
    return `<div class="media">${inner}<span class="media-tag">${esc(mediaTagText())}</span><span class="media-play" aria-hidden="true">▶</span></div>`;
  }

  function feedHtml(p) {
    const g = state.generated;
    if (p === 'youtube') {
      return `<div class="pv-feed yt">
        ${buildMedia()}
        <div class="yt-title" id="pv-yt-title">${esc(g ? g.youtube.title : t('noCaption'))}</div>
        <div class="yt-meta">${esc(t('channelName'))} · Shorts</div>
        <div class="yt-desc" id="pv-yt-desc">${esc(g ? g.youtube.body : t('feedNoCopy'))}</div>
      </div>`;
    }
    if (p === 'instagram') {
      return `<div class="pv-feed ig">
        <div class="ig-head"><span class="ig-avatar">${esc(t('avatarLetter'))}</span><div><div class="ig-user">${esc(t('igUser'))}</div><div class="ig-sub">${esc(t('igSub'))}</div></div></div>
        ${buildMedia()}
        <div class="ig-actions" aria-hidden="true"><span>♡</span><span>💬</span><span>➤</span></div>
        <div class="ig-cap"><b>${esc(t('igUser'))}</b> <span id="pv-ig-cap">${esc(g ? g.instagram.body : t('feedNoCopy'))}</span></div>
        <div class="ig-likes">${esc(t('igLikes'))}</div>
      </div>`;
    }
    if (p === 'tiktok') {
      return `<div class="pv-feed tt">
        <div class="tt-stage">
          ${buildMedia()}
          <div class="tt-top"><span>Following</span><span class="on">For You</span></div>
          <div class="tt-overlay">
            <div class="tt-user">${esc(t('ttUser'))}</div>
            <div class="tt-text" id="pv-tt-text">${esc(g ? g.tiktok.body : t('feedNoCopy'))}</div>
            <div class="tt-music">♪ ${esc(t('ttMusic'))}</div>
          </div>
          <div class="tt-rail" aria-hidden="true"><span>♥<small>1.2k</small></span><span>💬<small>34</small></span><span>↗<small>Share</small></span></div>
        </div>
      </div>`;
    }
    if (p === 'x') {
      return `<div class="pv-feed x">
        <div class="x-head"><span class="x-avatar">${esc(t('avatarLetter'))}</span><div><div class="x-name">${esc(t('channelName'))}</div><div class="x-handle">${esc(t('xHandle'))}</div></div></div>
        <div class="x-text" id="pv-x-text">${esc(g ? g.x.body : t('feedNoCopy'))}</div>
        <div class="x-linkcard" id="pv-x-linkcard">
          <div class="x-linktop" id="pv-x-linktop">${esc(getBrandInfo().name)}</div>
          <div class="x-linkbot" id="pv-x-linkbot">${esc(compactUrl(state.form.link))}</div>
        </div>
        <div class="x-actions" aria-hidden="true"><span>💬 12</span><span>↺ 8</span><span>♡ 46</span><span>↗</span></div>
      </div>`;
    }
    return `<div class="pv-feed th">
      <div class="th-head"><span class="x-avatar">${esc(t('avatarLetter'))}</span><div><div class="x-name">${esc(t('igUser'))}</div><div class="x-handle">${esc(t('thSub'))}</div></div></div>
      <div class="th-text" id="pv-th-text">${esc(g ? g.threads.body : t('feedNoCopy'))}</div>
      <div class="th-topic" id="pv-th-topic">${esc(getBrandInfo().topic)}</div>
      <div class="th-actions" aria-hidden="true"><span>♡ 24</span><span>💬 6</span><span>↺ 3</span><span>↗</span></div>
    </div>`;
  }

  function renderPreviews() {
    const hasCopy = !!state.generated;
    els.previewGrid.innerHTML = PLATFORM_IDS.map((p) => {
      const m = PLATFORM_META[p];
      const on = !!state.enabled[p];
      return `<article class="pv-card ${on ? '' : 'off'}" data-platform="${p}" id="pv-${p}">
        <div class="pv-head">
          <span class="pmark ${m.mark}">${markInner(m)}</span>
          <span class="pv-name">${esc(m.name)}</span>
          <label class="switch" title="${esc(t('toggleAria'))}"><input type="checkbox" data-action="toggle" data-platform="${p}" ${on ? 'checked' : ''} aria-label="${esc(m.name)} ${esc(t('toggleAria'))}"><span></span></label>
        </div>
        ${feedHtml(p)}
        <div class="pv-foot">
          <div class="pv-btns">
            <button type="button" class="btn-copy-open" data-action="copy-open" data-platform="${p}" ${hasCopy ? '' : 'disabled'}>📋 ${esc(t('btnCopyOpen'))}</button>
            <button type="button" class="btn-copy-only" data-action="copy-only" data-platform="${p}" ${hasCopy ? '' : 'disabled'}>${esc(t('btnCopyOnly'))}</button>
          </div>
          <div class="pv-url">${esc(t('uploadUrlNote', { url: UPLOAD_HOST[p] }))}</div>
          ${p === 'youtube' ? '<div class="yt-up" id="ytUploadPanel"></div>' : ''}
        </div>
      </article>`;
    }).join('');
    if (els.hubEmpty) els.hubEmpty.hidden = true;
    updatePreviewTexts();
    renderYtUploadPanel();
    playPreviewVideos();
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text == null ? '' : text;
  }

  function updatePreviewTexts() {
    const g = state.generated;
    if (!g) return;
    setText('pv-yt-title', g.youtube.title);
    setText('pv-yt-desc', g.youtube.body);
    setText('pv-ig-cap', g.instagram.body);
    setText('pv-tt-text', g.tiktok.body);
    setText('pv-x-text', g.x.body);
    setText('pv-th-text', g.threads.body);
    setText('pv-x-linktop', truncateChars((g.x.body.split('\n')[0] || getBrandInfo().name), 28));
    setText('pv-x-linkbot', compactUrl(state.form.link));
    const topicMatch = (g.threads.body.match(/#[^\s#]+/g) || []).slice(-1)[0] || getBrandInfo().topic;
    setText('pv-th-topic', topicMatch);
    const linkCard = $('pv-x-linkcard');
    if (linkCard) linkCard.hidden = !state.form.link;
  }

  function renderQueueBtn() {
    const n = PLATFORM_IDS.filter((p) => state.enabled[p]).length;
    els.btnQueue.textContent = t('queueBtn', { n });
  }

  function setEnabled(p, val) {
    state.enabled[p] = !!val;
    save();
    renderEditors();
    renderPreviews();
    renderQueueBtn();
  }

  function getCopyText(p) {
    if (!state.generated) return '';
    if (p === 'youtube') return `${state.generated.youtube.title}\n\n${state.generated.youtube.body}`;
    return state.generated[p].body;
  }

  function getUploadUrl(p) {
    if (p === 'x') return 'https://x.com/intent/post?text=' + encodeURIComponent(state.generated ? state.generated.x.body : '');
    if (p === 'threads') return 'https://www.threads.net/intent/post?text=' + encodeURIComponent(state.generated ? state.generated.threads.body : '');
    return UPLOAD_STATIC[p];
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fall through to execCommand */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  async function copyOpen(p) {
    if (!state.generated) { toast(t('packEmptyToast')); return; }
    const text = getCopyText(p);
    const ok = await copyText(text);
    const url = getUploadUrl(p);
    try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) { /* popup blocked */ }
    toast(ok ? t('copyOpenToast', { platform: PLATFORM_META[p].name }) : t('copyFailToast'));
  }

  async function copyOnly(p) {
    if (!state.generated) { toast(t('packEmptyToast')); return; }
    const ok = await copyText(getCopyText(p));
    toast(ok ? t('copyToast') : t('copyFailToast'));
  }

  /* ════════════════════════════════════════════════════════════════
   * 10. 예약 큐 · 내보내기
   * ════════════════════════════════════════════════════════════════ */
  function queueSelected() {
    const enabledList = PLATFORM_IDS.filter((p) => state.enabled[p]);
    if (!enabledList.length) { toast(t('noPlatformToast')); return; }
    const date = els.schedDate.value;
    const time = els.schedTime.value;
    if (!date || !time) { toast(t('scheduleInvalidToast')); return; }
    const title = (state.form.title || '').trim() || (state.video.name || '').trim();
    if (!title) { toast(t('titleRequiredToast')); return; }
    const dt = `${date}T${time}`;
    let added = 0, dup = 0;
    for (const p of enabledList) {
      if (state.queue.some((e) => e.platform === p && e.datetime === dt)) { dup++; continue; }
      state.queue.push({
        id: 'q_' + Date.now().toString(36) + '_' + p + '_' + Math.random().toString(36).slice(2, 6),
        platform: p,
        title: title,
        datetime: dt,
        status: state.schedule.status,
        caption: state.generated ? getCopyText(p) : '',
        link: state.form.link || '',
        brand: state.form.brand,
        videoName: state.video.source !== 'none' ? state.video.name : '',
        createdAt: new Date().toISOString()
      });
      added++;
    }
    save();
    renderCalendar();
    if (added === 0) toast(t('allDupToast', { n: dup }));
    else if (dup > 0) toast(t('queuedPartialToast', { added, dup }));
    else toast(t('queuedToast', { n: added }));
  }

  function buildPack() {
    const brand = getBrandInfo();
    const v = state.video;
    const pack = {
      app: '멀티포스트 스튜디오 v1.2',
      exportedAt: new Date().toISOString(),
      language: state.lang,
      mode: 'manual-copy + simulation queue (no upload performed)',
      source: {
        title: state.form.title,
        description: state.form.description,
        link: state.form.link,
        brand: state.form.brand,
        brandName: brand.name
      },
      video: v.source === 'none' ? null : {
        source: v.source,
        name: v.name,
        width: v.width,
        height: v.height,
        durationSec: v.duration,
        sizeMB: Math.round((v.sizeMB || 0) * 100) / 100,
        ratio: v.width ? ratioLabel(v.width, v.height) : null,
        is9x16: v.width ? Math.abs(v.width / v.height - 9 / 16) <= 0.02 : null
      },
      analysis: state.analysis ? {
        engine: state.analysis.engine || 'local',
        model: state.analysis.model || '',
        category: state.analysis.cat || 'general',
        keyword: state.analysis.keyword || '',
        summary: state.analysis.summary || null,
        applied: state.analysis.applied || null,
        xAll: !!state.analysis.xAll,
        thAll: !!state.analysis.thAll,
        honestNote: 'smart local analysis from captured frame color/tempo, length and file name (not OCR/speech recognition)',
        platforms: PLATFORM_IDS.reduce((o, p) => {
          const pl = state.analysis.platforms && state.analysis.platforms[p];
          if (pl) o[p] = { hook: pl.hook, tags: (pl.tags || []).map((x) => '#' + x.tag), score: pl.score };
          return o;
        }, {})
      } : null,
      platforms: {}
    };
    for (const p of PLATFORM_IDS) {
      if (!state.enabled[p] || !state.generated || !state.generated[p]) continue;
      const g = state.generated[p];
      const entry = {
        name: PLATFORM_META[p].name,
        uploadUrl: getUploadUrl(p),
        copyText: getCopyText(p),
        caption: g.body
      };
      if (p === 'youtube') entry.title = g.title;
      entry.limits = p === 'youtube' ? { titleMax: 100, descriptionMax: 5000 } : (p === 'x' ? { weightedMax: 280, safeRawMax: 140 } : { maxChars: LIMITS[p] });
      if (p === 'x') entry.weightedChars = xWeighted(g.body);
      entry.chars = chars(p === 'youtube' ? g.title : g.body).length;
      pack.platforms[p] = entry;
    }
    return pack;
  }

  function buildTxt(pack) {
    const ko = state.lang === 'ko';
    const L = [];
    L.push('▶ 멀티포스트 스튜디오 v1.2 — ' + (ko ? '발행 패키지' : 'Post pack'));
    L.push((ko ? '내보낸 시각' : 'Exported') + ': ' + new Date().toLocaleString(ko ? 'ko-KR' : 'en-US'));
    L.push((ko ? '원본 제목' : 'Source title') + ': ' + pack.source.title);
    L.push((ko ? '브랜드' : 'Brand') + ': ' + pack.source.brandName + ' (' + pack.source.brand + ')');
    L.push((ko ? '링크' : 'Link') + ': ' + (pack.source.link || '-'));
    if (pack.video) {
      L.push((ko ? '영상' : 'Video') + `: ${pack.video.name} · ${pack.video.width}×${pack.video.height} · ${pack.video.durationSec}${t('unitSec')} · ${pack.video.sizeMB} MB · ${pack.video.ratio}`);
    }
    L.push((ko ? '모드' : 'Mode') + ': ' + (ko ? '문구 복사 + 업로드 창 열기(반자동) · 예약은 시뮬레이션' : 'Copy + open upload page (semi-auto) · queue is simulated'));
    if (pack.analysis) {
      L.push('');
      L.push('── ' + (ko ? '영상 분석 — 플랫폼별 맞춤 제목·해시태그 5개' : 'Video analysis — per-platform title & 5 hashtags') + ' ──');
      for (const p of PLATFORM_IDS) {
        const d = pack.analysis.platforms[p];
        if (!d) continue;
        L.push(`[${PLATFORM_META[p].name}] ${String(d.hook || '').split('\n')[0]}`);
        L.push('  ' + (d.tags || []).join(' '));
      }
    }
    L.push('');
    for (const p of PLATFORM_IDS) {
      const d = pack.platforms[p];
      if (!d) continue;
      L.push('────────────────────────────────');
      L.push('■ ' + d.name);
      if (p === 'youtube') {
        L.push('[' + (ko ? '제목' : 'Title') + '] ' + d.title);
        L.push('[' + (ko ? '설명' : 'Description') + ']');
        L.push(d.caption);
      } else {
        L.push('[' + (ko ? '게시 문구' : 'Caption') + ']');
        L.push(d.caption);
      }
      L.push('[' + (ko ? '업로드 화면' : 'Upload page') + '] ' + d.uploadUrl.split('?')[0]);
      L.push('');
    }
    return L.join('\n');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* noop */ } }, 2000);
  }

  function exportPack(kind) {
    if (!state.generated) { toast(t('packEmptyToast')); return; }
    const pack = buildPack();
    if (kind === 'json') {
      downloadFile('post-pack.json', JSON.stringify(pack, null, 2), 'application/json;charset=utf-8');
      toast(t('exportedToast', { file: 'post-pack.json' }));
    } else {
      downloadFile('post-pack.txt', buildTxt(pack), 'text/plain;charset=utf-8');
      toast(t('exportedToast', { file: 'post-pack.txt' }));
    }
  }

  /* ════════════════════════════════════════════════════════════════
   * 11. 캘린더 · 예약 큐
   * ════════════════════════════════════════════════════════════════ */
  function renderCalendar() {
    const q = state.queue.slice().sort((a, b) => String(a.datetime).localeCompare(String(b.datetime)));
    const counts = { scheduled: 0, draft: 0, api_pending: 0 };
    q.forEach((e) => { if (counts[e.status] !== undefined) counts[e.status]++; else counts.draft++; });

    els.calSummary.innerHTML = `
      <div class="cal-stat c-scheduled"><b>${counts.scheduled}</b><span>${esc(t('statScheduled'))}</span></div>
      <div class="cal-stat c-draft"><b>${counts.draft}</b><span>${esc(t('statDraft'))}</span></div>
      <div class="cal-stat c-api"><b>${counts.api_pending}</b><span>${esc(t('statApi'))}</span></div>
      <div class="cal-stat c-total"><b>${q.length}</b><span>${esc(t('statTotal'))}</span></div>`;

    els.calViewSeg.querySelectorAll('button[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === state.calView));
    els.weekRange.textContent = weekRangeLabel(state.calWeekStart);

    const empty = q.length === 0;
    els.calEmpty.hidden = !empty;
    els.calWeekWrap.hidden = empty || state.calView !== 'week';
    els.calListView.hidden = empty || state.calView !== 'list';
    if (empty) { els.weekGrid.innerHTML = ''; els.calListView.innerHTML = ''; return; }

    const today = todayStr();
    const wd = t('weekdays');
    let wg = '';
    for (let i = 0; i < 7; i++) {
      const day = addDays(state.calWeekStart, i);
      const dObj = parseYmd(day);
      const dayEntries = q.filter((e) => String(e.datetime).slice(0, 10) === day);
      wg += `<div class="week-day ${day === today ? 'today' : ''}" data-date="${day}">
        <div class="wd-head"><span>${esc(wd[i])}</span><span class="wd-num">${dObj.getDate()}</span></div>
        ${dayEntries.map((e) => {
          const m = PLATFORM_META[e.platform] || PLATFORM_META.youtube;
          return `<div class="week-chip" style="--pc:${m.color}">
            <div class="wc-top"><span class="pmark ${m.mark}" style="width:16px;height:16px;border-radius:5px;font-size:7px">${markInner(m)}</span><span class="wc-time">${esc(String(e.datetime).slice(11, 16))}</span></div>
            <div class="wc-title">${esc(e.title)}</div>
            <div class="wc-status st-${esc(e.status)}">${esc(t(STATUS_KEY[e.status] || 'stDraft'))}</div>
          </div>`;
        }).join('')}
      </div>`;
    }
    els.weekGrid.innerHTML = wg;

    els.calListView.innerHTML = q.map((e) => {
      const m = PLATFORM_META[e.platform] || PLATFORM_META.youtube;
      const statusOpts = ['scheduled', 'draft', 'api_pending'].map((s) => `<option value="${s}" ${e.status === s ? 'selected' : ''}>${esc(t(STATUS_KEY[s]))}</option>`).join('');
      const cap = e.caption ? String(e.caption).replace(/\s+/g, ' ').trim() : '';
      return `<article class="queue-item" data-id="${esc(e.id)}">
        <span class="pmark ${m.mark}">${markInner(m)}</span>
        <div class="qi-main">
          <div class="qi-title">${esc(e.title)}</div>
          <div class="qi-meta"><span>${esc(formatDateTime(e.datetime))}</span><span>·</span><span>${esc(m.name)}</span>${e.videoName ? `<span>·</span><span>${esc(e.videoName)}</span>` : ''}</div>
          ${cap ? `<div class="qi-caption">${esc(cap)}</div>` : ''}
        </div>
        <div class="qi-actions">
          <select class="status-select" data-action="status" data-id="${esc(e.id)}" aria-label="${esc(t('statusLabel'))}">${statusOpts}</select>
          ${cap ? `<button type="button" class="btn-ghost-mini" data-action="copy-entry" data-id="${esc(e.id)}">${esc(t('entryCopy'))}</button>` : ''}
          <button type="button" class="btn-del" data-action="delete" data-id="${esc(e.id)}">${esc(t('btnDelete'))}</button>
        </div>
      </article>`;
    }).join('');
  }

  /* ════════════════════════════════════════════════════════════════
   * 12. API 연동 탭
   * ════════════════════════════════════════════════════════════════ */
  function diffKey(d) { return d === 'easy' ? 'diffEasy' : d === 'hard' ? 'diffHard' : 'diffMid'; }

  function renderApi() {
    const lang = state.lang === 'ko' ? 'ko' : 'en';
    els.apiGrid.innerHTML = PLATFORM_IDS.map((p) => {
      const m = PLATFORM_META[p];
      const meta = API_META[p];
      const isSet = !!state.apiKeysSet[p];
      return `<article class="api-card" data-platform="${p}">
        <div class="api-top">
          <span class="pmark ${m.mark}">${markInner(m)}</span>
          <div class="api-title">
            <div class="api-name">${esc(m.name)}</div>
            <div class="api-api-name">${esc(meta.apiName)}</div>
          </div>
          <span class="key-badge ${isSet ? 'set' : 'unset'}">${esc(t(isSet ? 'keySet' : 'keyNotSet'))}</span>
        </div>
        <div class="api-rows">
          <div class="api-row"><span class="ar-label">${esc(t('apiPerms'))}</span><span class="ar-val">${esc(meta.scopes[lang])}</span></div>
          <div class="api-row"><span class="ar-label">${esc(t('apiDiff'))}</span><span class="ar-val"><span class="pill ${meta.difficulty}">${esc(t(diffKey(meta.difficulty)))}</span></span></div>
          <div class="api-row"><span class="ar-label">${esc(t('apiCost'))}</span><span class="ar-val">${esc(meta.cost[lang])}</span></div>
          <div class="api-row"><span class="ar-label">${esc(t('apiEnv'))}</span><span class="ar-val env-vars">${meta.env.map((k) => `<code>${esc(k)}</code>`).join('')}</span></div>
        </div>
        <div class="api-tip">${esc(meta.tip[lang])}</div>
        <div class="api-links">
          <a class="btn-link" href="${esc(meta.consoleUrl)}" target="_blank" rel="noopener noreferrer">${esc(t('apiConsole'))} ↗</a>
          <label class="key-toggle"><span class="switch sm"><input type="checkbox" data-action="key-toggle" data-platform="${p}" ${isSet ? 'checked' : ''} aria-label="${esc(t('keyToggle'))}"><span></span></span><span>${esc(t('keyToggle'))}</span></label>
        </div>
        ${p === 'youtube' ? ytOAuthHtml() : ''}
      </article>`;
    }).join('');
  }

  function buildEnvTemplate() {
    const ko = state.lang === 'ko';
    const lines = [];
    lines.push(ko ? '# 멀티포스트 스튜디오 v1.2 — API 키 템플릿' : '# Multipost Studio v1.2 — API key template');
    lines.push(ko ? '# 이 파일을 api-server/.env 로 복사한 뒤 값을 채우세요. 비워 두면 dry-run(시뮬레이션)으로 동작합니다.' : '# Copy this file to api-server/.env and fill the values. Leave blank for dry-run mode.');
    lines.push('');
    for (const p of PLATFORM_IDS) {
      const meta = API_META[p];
      lines.push(`# ── ${PLATFORM_META[p].name} · ${meta.apiName} ──`);
      lines.push(`# ${ko ? '난이도' : 'Difficulty'}: ${t(diffKey(meta.difficulty))} · ${ko ? '콘솔' : 'Console'}: ${meta.consoleUrl}`);
      for (const k of meta.env) lines.push(`${k}=`);
      lines.push('');
    }
    lines.push('# ── Server ──');
    lines.push('PORT=8787');
    lines.push('DRY_RUN=1');
    lines.push(ko ? '# DRY_RUN=1 이면 키가 있어도 실제 게시하지 않고 시뮬레이션 응답만 돌려줍니다.' : '# With DRY_RUN=1 the server only simulates and never publishes.');
    return lines.join('\n');
  }

  function renderEnv() {
    els.envTemplate.value = buildEnvTemplate();
  }

  function quickCodeText() {
    const ko = state.lang === 'ko';
    return [
      'cd deliverables/multipost-studio/api-server',
      ko ? 'cp .env.example .env          # 키 입력 (비워 두면 dry-run)' : 'cp .env.example .env          # fill keys (blank = dry-run)',
      'python3 server.py --port 8787',
      '',
      'curl -s http://127.0.0.1:8787/health',
      'curl -s -X POST http://127.0.0.1:8787/api/publish \\',
      '  -H "Content-Type: application/json" \\',
      '  -d \'{"dry_run": true, "platforms": ["youtube", "x"], "title": "테스트", "caption": "테스트 문구"}\'',
      '',
      'python3 -m unittest discover -s tests -v'
    ].join('\n');
  }

  function renderQuickCode() {
    els.quickCode.textContent = quickCodeText();
  }

  /* ════════════════════════════════════════════════════════════════
   * 12.5 v1.3 — YouTube 자동 업로드 (Google Identity Services OAuth · Data API v3 Resumable Upload)
   *   · 공개 OAuth 웹 클라이언트 ID만 사용 — Client Secret은 입력·저장하지 않는다
   *   · gis 스크립트(accounts.google.com/gsi/client)는 '저장' 또는 'Google 계정 연결'을 누를 때만 지연 로드
   *   · 액세스 토큰(약 1시간)은 이 탭의 sessionStorage에만, 채널 공개 정보만 localStorage에 저장
   *   · 실제 업로드는 사용자가 '🚀 유튜브에 바로 업로드'를 누를 때만 실행된다
   * ════════════════════════════════════════════════════════════════ */
  let ytToken = null;
  let ytTokenClient = null;
  let ytConnecting = false;
  let ytAuthMsg = { text: '', error: false };
  let ytUpload = { status: 'idle', percent: 0, videoId: '', error: '', xhr: null };
  let gisPromise = null;
  const YT_PRIVACY_KEYS = { private: 'ytPrivPrivate', unlisted: 'ytPrivUnlisted', public: 'ytPrivPublic' };

  function isValidGoogleClientId(id) {
    return /^[0-9A-Za-z_-]{10,}\.apps\.googleusercontent\.com$/.test(String(id || '').trim());
  }

  function loadYtToken() {
    try {
      const t = JSON.parse(sessionStorage.getItem(YT_OAUTH.tokenKey) || 'null');
      if (t && t.accessToken && Number(t.expiresAt) > Date.now() + 15000) return t;
    } catch (e) { /* noop */ }
    return null;
  }

  function saveYtToken(t) {
    try {
      if (t) sessionStorage.setItem(YT_OAUTH.tokenKey, JSON.stringify(t));
      else sessionStorage.removeItem(YT_OAUTH.tokenKey);
    } catch (e) { /* noop */ }
  }

  function ytConnected() {
    if (!ytToken) ytToken = loadYtToken();
    if (ytToken && Number(ytToken.expiresAt) <= Date.now() + 15000) { ytToken = null; saveYtToken(null); }
    return !!ytToken;
  }

  function formatYtExpiry(ms) {
    const d = new Date(Number(ms) || Date.now());
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (ymdLocal(d) === todayStr()) return `${hh}:${mm}`;
    return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
  }

  /* gis 스크립트는 이 함수를 통해서만, 사용자가 저장/연결을 누를 때 지연 로드한다
     (첫 로드 외부 요청 0건 · 오프라인 동작 원칙 유지) */
  function loadGis() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) return Promise.resolve(true);
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = YT_OAUTH.gisSrc;
      s.async = true;
      s.defer = true;
      s.dataset.ytGis = '1';
      s.onload = () => {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) resolve(true);
        else { gisPromise = null; reject(new Error('gis-missing')); }
      };
      s.onerror = () => { gisPromise = null; try { s.remove(); } catch (e) { /* noop */ } reject(new Error('gis-load-failed')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  function setYtClientErr(text) {
    const el = $('ytClientErr');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
  }

  function setYtAuthMsg(text, isError) {
    ytAuthMsg = { text: text || '', error: !!isError };
  }

  function ytOAuthHtml() {
    const cid = state.ytClientId || '';
    return `<div class="yt-oauth" id="ytOAuth">
        <div class="yt-oauth-head">
          <span class="yt-oauth-badge">${esc(t('ytOAuthBadge'))}</span>
          <h3>${esc(t('ytSecTitle'))}</h3>
        </div>
        <p class="yt-oauth-sub">${esc(t('ytSecSub'))}</p>
        <div class="field yt-client-field">
          <label for="ytClientId">${esc(t('ytClientLabel'))}</label>
          <input id="ytClientId" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(cid)}" placeholder="${esc(t('ytClientPh'))}">
          <p class="yt-client-hint" id="ytClientHint">${esc(t('ytClientHint'))}</p>
          <div class="yt-client-actions">
            <button type="button" class="btn-primary btn-yt-sm" id="btnYtSaveId" data-yt-action="save">${esc(t('ytClientSave'))}</button>
            <button type="button" class="btn-secondary btn-yt-sm" id="btnYtClearId" data-yt-action="clear" ${cid ? '' : 'hidden'}>${esc(t('ytClientClear'))}</button>
            <span class="yt-saved-chip" id="ytClientSaved" ${isValidGoogleClientId(cid) ? '' : 'hidden'}>✓ ${esc(t('ytClientSaved'))}</span>
          </div>
          <p class="yt-client-err" id="ytClientErr" role="alert" hidden></p>
        </div>
        <details class="yt-guide" id="ytGuide">
          <summary>${esc(t('ytGuideSummary'))}</summary>
          <ol class="yt-guide-steps">
            <li>${esc(t('ytGuide1'))}</li>
            <li>${esc(t('ytGuide2'))}</li>
            <li>${esc(t('ytGuide3'))}</li>
            <li>${esc(t('ytGuide4'))}</li>
          </ol>
          <p class="yt-origin"><span>${esc(t('ytOriginLabel'))}</span><code>https://woncheollab.com</code></p>
          <p class="yt-guide-note">${esc(t('ytGuideNote'))}</p>
        </details>
        <div class="yt-conn-area" id="ytConnArea">${ytConnAreaHtml()}</div>
        <p class="yt-scopes">${esc(t('ytScopes'))}</p>
      </div>`;
  }

  function ytConnAreaHtml() {
    const conn = ytConnected();
    const ch = state.ytChannel;
    const msg = ytAuthMsg.text
      ? `<p class="yt-auth-msg ${ytAuthMsg.error ? 'err' : 'ok'}" id="ytAuthMsg" role="${ytAuthMsg.error ? 'alert' : 'status'}">${esc(ytAuthMsg.text)}</p>`
      : '';
    if (conn) {
      const exp = formatYtExpiry(ytToken.expiresAt);
      const title = (ch && ch.title) || t('ytNoChannelName');
      const thumb = (ch && ch.thumb)
        ? `<img class="yt-conn-thumb" src="${esc(ch.thumb)}" alt="" referrerpolicy="no-referrer">`
        : `<span class="yt-conn-thumb yt-conn-fallback" aria-hidden="true">▶</span>`;
      return `<div class="yt-conn-box" id="ytConnBox">
          ${thumb}
          <div class="yt-conn-text">
            <div class="yt-conn-name"><b id="ytChannelTitle">${esc(title)}</b><span class="yt-conn-badge">✓ ${esc(t('ytConnectedLabel'))}</span></div>
            <div class="yt-conn-exp" id="ytTokenExp">${esc(t('ytExpires', { time: exp }))}</div>
          </div>
        </div>
        ${msg}
        <div class="yt-conn-btns">
          <button type="button" class="btn-secondary btn-yt-sm" data-yt-action="connect" ${ytConnecting ? 'disabled' : ''}>${esc(t('ytReconnect'))}</button>
          <button type="button" class="btn-ghost-mini btn-yt-disconnect" data-yt-action="disconnect">${esc(t('ytDisconnect'))}</button>
        </div>`;
    }
    const last = ch ? `<p class="yt-last-conn" id="ytLastConn">${esc(t('ytLastConn', { channel: ch.title || '' }))}</p>` : '';
    return `<div class="yt-conn-off">
        ${last}
        <button type="button" class="btn-primary btn-yt-connect" id="btnYtConnect" data-yt-action="connect" ${ytConnecting ? 'disabled' : ''}>${ytConnecting ? esc(t('ytConnecting')) : esc(t('ytConnect'))}</button>
      </div>${msg}`;
  }

  /* API 카드 안 YouTube OAuth 영역만 다시 그린다 (입력칸 포커스 유지) */
  function updateYtOAuthDom() {
    const area = $('ytConnArea');
    if (area) area.innerHTML = ytConnAreaHtml();
    const savedChip = $('ytClientSaved');
    if (savedChip) savedChip.hidden = !isValidGoogleClientId(state.ytClientId || '');
    const clearBtn = $('btnYtClearId');
    if (clearBtn) clearBtn.hidden = !(state.ytClientId || '');
    const input = $('ytClientId');
    if (input && document.activeElement !== input) input.value = state.ytClientId || '';
    renderYtUploadPanel();
  }

  function scrollToYtOAuth() {
    setTimeout(() => {
      const el = $('ytOAuth');
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 80);
  }

  function ytSaveClientId(silent) {
    const input = $('ytClientId');
    const val = String(input ? input.value : state.ytClientId || '').trim();
    if (!isValidGoogleClientId(val)) {
      setYtClientErr(t('ytClientInvalid'));
      if (!silent) toast(t('ytClientInvalid'));
      return false;
    }
    state.ytClientId = val;
    save();
    setYtClientErr('');
    updateYtOAuthDom();
    /* Client ID를 저장한 시점부터 gis 스크립트를 미리 받아 둔다 (지연 로드) */
    loadGis().catch(() => {});
    if (!silent) toast(t('ytClientSavedToast'));
    return true;
  }

  function ytClearClientId() {
    state.ytClientId = '';
    save();
    if (ytConnected() || state.ytChannel) ytDisconnect(true);
    const input = $('ytClientId');
    if (input) input.value = '';
    ytAuthMsg = { text: '', error: false };
    setYtClientErr('');
    updateYtOAuthDom();
    toast(t('ytClientClearedToast'));
  }

  function ytAuthErrorText(err) {
    if (!err) return t('ytCancelled');
    const type = String((err && err.type) || (err && err.error) || '');
    const desc = String((err && err.error_description) || (err && err.message) || '');
    if (type === 'popup_closed' || type === 'popup_closed_by_user') return t('ytErrPopupClosed');
    if (type === 'popup_failed_to_open') return t('ytErrPopupBlocked');
    if (type === 'access_denied') return t('ytCancelled');
    return t('ytAuthFailed', { msg: truncateChars(desc || type || 'unknown', 80) });
  }

  function ytApiError(status, json) {
    const err = (json && json.error) || {};
    const first = (err.errors && err.errors[0]) || {};
    return {
      ytApi: true,
      status: Number(status) || 0,
      reason: String(first.reason || err.status || ''),
      apiMessage: String(err.message || (json && json.error_description) || '')
    };
  }

  /* YouTube API 오류를 친절한 한글 안내로 변환 (할당량 초과 · 권한 부족 · 토큰 만료 등) */
  function ytErrorText(e) {
    const status = Number((e && e.status) || 0);
    const reason = String((e && e.reason) || '').toLowerCase();
    const msg = String((e && e.apiMessage) || (e && e.message) || '').trim();
    if (status === 401 || reason === 'authexpired' || reason === 'unauthorized' || /invalid credentials|invalid_grant/i.test(msg)) return t('ytErrAuth');
    if (status === 403 && (reason === 'quotaexceeded' || reason === 'dailylimitexceeded' || /quota/i.test(reason + ' ' + msg))) return t('ytErrQuota');
    if (reason === 'uploadlimitexceeded') return t('ytErrUploadLimit');
    if (reason === 'youtubesignuprequired') return t('ytErrNoChannel');
    if (status === 403 || status === 401) return t('ytErrForbidden') + (reason ? ' (' + reason + ')' : '');
    if (status === 413) return t('ytErrTooLarge');
    if (status === 400 || status === 404) return t('ytErrBadRequest', { msg: truncateChars(msg || reason || ('HTTP ' + status), 140) });
    if (status === 0) return t('ytErrNetwork');
    if (status >= 500) return t('ytErrServer') + ' (HTTP ' + status + ')';
    return t('ytErrUnknown', { msg: truncateChars(msg || reason || ('HTTP ' + status), 140) });
  }

  async function fetchYtChannel() {
    let res;
    try {
      res = await fetch(YT_OAUTH.channelsUrl, { headers: { 'Authorization': 'Bearer ' + ytToken.accessToken } });
    } catch (e) { throw ytApiError(0, null); }
    let j = null;
    try { j = await res.json(); } catch (e) { j = null; }
    if (!res.ok) throw ytApiError(res.status, j);
    const it = j && j.items && j.items[0];
    if (!it) return null;
    const sn = it.snippet || {};
    const th = sn.thumbnails || {};
    return {
      id: String(it.id || ''),
      title: String(sn.title || ''),
      thumb: String((th.default && th.default.url) || (th.medium && th.medium.url) || '')
    };
  }

  function ytConnect() {
    if (ytConnecting) return;
    /* 입력칸에 유효한 ID가 아직 저장 전이면 먼저 저장해 준다 */
    const input = $('ytClientId');
    const typed = String(input ? input.value : '').trim();
    if (typed && typed !== state.ytClientId && isValidGoogleClientId(typed)) {
      state.ytClientId = typed;
      save();
      updateYtOAuthDom();
      loadGis().catch(() => {});
    }
    const cid = state.ytClientId || '';
    if (!isValidGoogleClientId(cid)) {
      setYtClientErr(t('ytClientInvalid'));
      toast(t('ytNeedClient'));
      if (input) { try { input.focus(); } catch (e) { /* noop */ } }
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setYtAuthMsg(t('ytGisFail'), true);
      updateYtOAuthDom();
      return;
    }
    ytConnecting = true;
    ytAuthMsg = { text: '', error: false };
    updateYtOAuthDom();
    loadGis().then(() => {
      try {
        ytTokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: cid,
          scope: YT_OAUTH.scopes,
          callback: (resp) => { handleYtTokenResponse(resp); },
          error_callback: (err) => {
            ytConnecting = false;
            setYtAuthMsg(ytAuthErrorText(err), true);
            updateYtOAuthDom();
            toast(ytAuthMsg.text);
          }
        });
        ytTokenClient.requestAccessToken({ prompt: state.ytGranted ? '' : 'consent' });
      } catch (e) {
        ytConnecting = false;
        setYtAuthMsg(t('ytGisFail'), true);
        updateYtOAuthDom();
        toast(ytAuthMsg.text);
      }
    }).catch(() => {
      ytConnecting = false;
      setYtAuthMsg(t('ytGisFail'), true);
      updateYtOAuthDom();
      toast(ytAuthMsg.text);
    });
  }

  async function handleYtTokenResponse(resp) {
    if (!resp || resp.error || !resp.access_token) {
      ytConnecting = false;
      setYtAuthMsg(ytAuthErrorText(resp), true);
      updateYtOAuthDom();
      toast(ytAuthMsg.text);
      return;
    }
    const expiresIn = Number(resp.expires_in) || 3599;
    ytToken = { accessToken: resp.access_token, expiresAt: Date.now() + expiresIn * 1000, scope: resp.scope || YT_OAUTH.scopes };
    saveYtToken(ytToken);
    state.ytGranted = true;
    save();
    try {
      const ch = await fetchYtChannel();
      ytConnecting = false;
      if (ch === null) {
        ytToken = null;
        saveYtToken(null);
        state.ytChannel = null;
        save();
        setYtAuthMsg(t('ytNoChannel'), true);
        updateYtOAuthDom();
        toast(t('ytNoChannel'));
        return;
      }
      state.ytChannel = ch;
      save();
      setYtAuthMsg('', false);
      updateYtOAuthDom();
      toast(t('ytConnectedToast', { channel: ch.title || t('ytNoChannelName') }));
    } catch (e) {
      ytConnecting = false;
      if (e && e.status === 401) { ytToken = null; saveYtToken(null); setYtAuthMsg(t('ytErrAuth'), true); }
      else setYtAuthMsg(t('ytAuthFail', { msg: truncateChars((e && e.apiMessage) || ('HTTP ' + ((e && e.status) || 0)), 60) }), true);
      updateYtOAuthDom();
      toast(ytAuthMsg.text);
    }
  }

  function ytDisconnect(silent) {
    if (ytUpload && ytUpload.xhr) { try { ytUpload.xhr.abort(); } catch (e) { /* noop */ } }
    ytToken = null;
    saveYtToken(null);
    state.ytChannel = null;
    save();
    ytAuthMsg = { text: '', error: false };
    ytUpload = { status: 'idle', percent: 0, videoId: '', error: '', xhr: null };
    updateYtOAuthDom();
    if (!silent) toast(t('ytDisconnectedToast'));
  }

  /* ── 업로드 메타데이터: 4단계 YouTube 제목·설명에서 태그 추출 ── */
  function buildYtTags(description) {
    const tags = [];
    const re = /#([^\s#<>]{1,40})/g;
    let m;
    while ((m = re.exec(description || ''))) {
      const tag = m[1].replace(/[.,!?~:;'"()\[\]{}]/g, '').trim();
      if (!tag || tags.indexOf(tag) >= 0) continue;
      tags.push(tag);
    }
    return tags;
  }

  function buildYtMetadata() {
    const g = state.generated && state.generated.youtube;
    if (!g) return null;
    const title = truncateChars(String(g.title || '').replace(/[<>]/g, '').trim(), YT_OAUTH.maxTitle);
    const description = chars(String(g.body || '').replace(/[<>]/g, '')).slice(0, YT_OAUTH.maxDesc).join('');
    const all = buildYtTags(description);
    const tags = [];
    let total = 0;
    all.forEach((tg) => {
      const add = tg.length + (tags.length ? 1 : 0);
      if (total + add <= YT_OAUTH.maxTagsChars) { tags.push(tg); total += add; }
    });
    return {
      snippet: { title: title, description: description, tags: tags, categoryId: YT_OAUTH.categoryId },
      status: { privacyStatus: state.ytUploadOpts.privacy, selfDeclaredMadeForKids: !!state.ytUploadOpts.madeForKids }
    };
  }

  async function getVideoBlobForUpload() {
    if (state.video.source === 'none') return null;
    if (state.video.source === 'file') return currentVideoFile || null;
    if (state.video.source === 'sample') {
      const preset = PRESETS[state.video.sampleId];
      if (!preset) return null;
      const res = await fetch(preset.sample);
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || !blob.size) return null;
      return new File([blob], preset.fileName, { type: blob.type || 'video/mp4' });
    }
    return null;
  }

  /* 1단계: Resumable Upload 세션 생성 → 업로드 URL(Location) 받기 */
  async function createYtUploadSession(meta, blob) {
    let res;
    try {
      res = await fetch(YT_OAUTH.uploadSessionUrl, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + ytToken.accessToken,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': blob.type || 'video/mp4',
          'X-Upload-Content-Length': String(blob.size)
        },
        body: JSON.stringify(meta)
      });
    } catch (e) { throw ytApiError(0, null); }
    if (!res.ok) {
      let j = null;
      try { j = await res.json(); } catch (e) { j = null; }
      throw ytApiError(res.status, j);
    }
    const loc = res.headers.get('Location') || res.headers.get('location');
    /* Location 헤더를 CORS로 읽을 수 없는 환경이면 빈 문자열을 돌려주고 multipart 업로드로 대체한다 */
    return loc || '';
  }

  /* 2단계 대체 경로: Location을 읽을 수 없을 때만 uploadType=multipart(메타데이터+영상 한 번에)로 업로드.
     같은 UploadServer 엔드포인트를 쓰며 XMLHttpRequest.upload.onprogress로 진행률을 동일하게 표시한다. */
  function uploadYtMultipart(meta, blob) {
    return new Promise((resolve, reject) => {
      const boundary = '----multipoststudio' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const type = blob.type || 'video/mp4';
      const head = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`;
      const tail = `\r\n--${boundary}--\r\n`;
      const body = new Blob([head, blob, tail]);
      const xhr = new XMLHttpRequest();
      ytUpload.xhr = xhr;
      xhr.open('POST', YT_OAUTH.uploadMultipartUrl, true);
      xhr.setRequestHeader('Authorization', 'Bearer ' + ytToken.accessToken);
      xhr.setRequestHeader('Content-Type', 'multipart/related; boundary=' + boundary);
      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable || !ev.total) return;
        const pct = Math.max(0, Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
        if (pct !== ytUpload.percent) { ytUpload.percent = pct; updateYtProgressDom(); }
      };
      xhr.onload = () => {
        let j = null;
        try { j = JSON.parse(xhr.responseText || 'null'); } catch (e) { j = null; }
        if (xhr.status >= 200 && xhr.status < 300 && j && j.id) resolve(j);
        else reject(ytApiError(xhr.status, j));
      };
      xhr.onerror = () => reject(ytApiError(0, null));
      xhr.onabort = () => reject(ytApiError(0, null));
      xhr.ontimeout = () => reject(ytApiError(0, null));
      try { xhr.send(body); } catch (e) { reject(ytApiError(0, null)); }
    });
  }

  /* 2단계: 영상 Blob을 PUT 전송 (XMLHttpRequest.upload.onprogress로 진행률 표시) */
  function putYtVideo(loc, blob) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      ytUpload.xhr = xhr;
      xhr.open('PUT', loc, true);
      xhr.setRequestHeader('Content-Type', blob.type || 'video/mp4');
      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable || !ev.total) return;
        const pct = Math.max(0, Math.min(100, Math.round((ev.loaded / ev.total) * 100)));
        if (pct !== ytUpload.percent) { ytUpload.percent = pct; updateYtProgressDom(); }
      };
      xhr.onload = () => {
        let j = null;
        try { j = JSON.parse(xhr.responseText || 'null'); } catch (e) { j = null; }
        if (xhr.status >= 200 && xhr.status < 300 && j && j.id) resolve(j);
        else reject(ytApiError(xhr.status, j));
      };
      xhr.onerror = () => reject(ytApiError(0, null));
      xhr.onabort = () => reject(ytApiError(0, null));
      xhr.ontimeout = () => reject(ytApiError(0, null));
      try { xhr.send(blob); } catch (e) { reject(ytApiError(0, null)); }
    });
  }

  function updateYtProgressDom() {
    const box = $('ytUploadPanel');
    if (!box) return;
    const bar = box.querySelector('.yt-prog-bar span');
    if (bar) bar.style.width = ytUpload.percent + '%';
    const pct = box.querySelector('.yt-prog-pct');
    if (pct) pct.textContent = ytUpload.percent + '%';
    const prog = box.querySelector('.yt-prog');
    if (prog) prog.setAttribute('aria-valuenow', String(ytUpload.percent));
    const msg = box.querySelector('.yt-prog-msg');
    if (msg) msg.textContent = t('ytUploading', { p: ytUpload.percent });
    const btn = box.querySelector('[data-action="yt-upload"]');
    if (btn) btn.textContent = t('ytUploading', { p: ytUpload.percent });
  }

  function ytUploadPanelHtml() {
    if (!ytConnected()) {
      return `<div class="yt-up-off" id="ytUpOff">
          <div class="yt-up-head"><span class="yt-up-ico" aria-hidden="true">▶</span><strong>${esc(t('ytUploadTitle'))}</strong></div>
          <p class="yt-up-note" id="ytUploadNote">${esc(t('ytUploadNotConn'))}</p>
          <button type="button" class="btn-yt-goapi" id="btnYtGoApi" data-action="yt-go-api">${esc(t('ytUploadGoApi'))} →</button>
        </div>`;
    }
    const u = ytUpload;
    const opts = state.ytUploadOpts;
    const busy = u.status === 'preparing' || u.status === 'uploading';
    const pct = busy ? u.percent : (u.status === 'done' ? 100 : 0);
    const selOpts = YT_PRIVACY.map((v) => `<option value="${v}" ${opts.privacy === v ? 'selected' : ''}>${esc(t(YT_PRIVACY_KEYS[v]))}</option>`).join('');
    let prog = '';
    if (busy) {
      prog = `<div class="yt-prog" id="ytProg" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(t('ytUploadTitle'))}">
            <div class="yt-prog-bar"><span style="width:${pct}%"></span></div>
            <span class="yt-prog-pct" id="ytProgPct">${pct}%</span>
          </div>
          <p class="yt-prog-msg" id="ytProgMsg">${esc(u.status === 'preparing' ? t('ytUploadPrep') : t('ytUploading', { p: pct }))}</p>`;
    }
    let res = '';
    if (u.status === 'done' && u.videoId) {
      const vid = esc(u.videoId);
      res = `<div class="yt-result" id="ytResult">
            <div class="yt-result-head">${esc(t('ytUploadDone'))}</div>
            <div class="yt-result-row"><span class="yt-result-l">${esc(t('ytUploadLink'))}</span>
              <a class="yt-result-link" id="ytVideoLink" href="https://youtu.be/${vid}" target="_blank" rel="noopener noreferrer">https://youtu.be/${vid}</a>
            </div>
            <a class="yt-studio-link" id="ytStudioLink" href="https://studio.youtube.com/video/${vid}/edit" target="_blank" rel="noopener noreferrer">${esc(t('ytUploadStudioLink'))} ↗</a>
          </div>`;
    }
    let err = '';
    if (u.status === 'error' && u.error) {
      err = `<p class="yt-up-err" id="ytUploadErr" role="alert">${esc(u.error)}</p>`;
    }
    const btnLabel = busy ? t('ytUploading', { p: pct }) : (u.status === 'done' ? t('ytUploadAgain') : t('ytUploadBtn'));
    const chan = (state.ytChannel && state.ytChannel.title) || t('ytConnectedLabel');
    return `<div class="yt-up-on" id="ytUpOn">
        <div class="yt-up-head"><span class="yt-up-ico" aria-hidden="true">▶</span><strong>${esc(t('ytUploadTitle'))}</strong><span class="yt-up-conn" title="${esc(chan)}">${esc(chan)}</span></div>
        <div class="yt-up-opts">
          <div class="field yt-up-field">
            <label for="ytPrivacy">${esc(t('ytPrivacyLabel'))}</label>
            <select id="ytPrivacy" data-action="yt-privacy" ${busy ? 'disabled' : ''}>${selOpts}</select>
          </div>
        </div>
        <label class="yt-kids" for="ytKids"><input type="checkbox" id="ytKids" data-action="yt-kids" ${opts.madeForKids ? 'checked' : ''} ${busy ? 'disabled' : ''}><span>${esc(t('ytKidsLabel'))}</span></label>
        <p class="yt-kids-hint">${esc(t('ytKidsHint'))}</p>
        ${prog}${res}${err}
        <button type="button" class="btn-yt-upload" id="btnYtUpload" data-action="yt-upload" ${busy ? 'disabled' : ''}>${esc(btnLabel)}</button>
        <p class="yt-up-honest">${esc(t('ytUploadNote'))}</p>
      </div>`;
  }

  function renderYtUploadPanel() {
    const box = $('ytUploadPanel');
    if (!box) return;
    box.innerHTML = ytUploadPanelHtml();
  }

  async function startYtUpload() {
    if (ytUpload.status === 'preparing' || ytUpload.status === 'uploading') return;
    if (ytUpload.status === 'done' && !window.confirm(t('ytUploadAgainConfirm'))) return;
    if (!ytConnected()) { toast(t('ytUploadNeedsAuth')); renderYtUploadPanel(); return; }
    const g = state.generated && state.generated.youtube;
    if (!g) { toast(t('ytUploadNoCopy')); return; }
    const meta = buildYtMetadata();
    if (!meta || !meta.snippet.title) { toast(t('ytUploadTitleMissing')); return; }
    if (state.video.source === 'none') { toast(t('ytUploadNoVideo')); return; }
    ytUpload = { status: 'preparing', percent: 0, videoId: '', error: '', xhr: null };
    renderYtUploadPanel();
    try {
      const blob = await getVideoBlobForUpload();
      if (!blob || !blob.size) { ytUpload.status = 'error'; ytUpload.error = t('ytErrFile'); renderYtUploadPanel(); toast(t('ytErrToast')); return; }
      const loc = await createYtUploadSession(meta, blob);
      ytUpload.status = 'uploading';
      ytUpload.percent = 0;
      renderYtUploadPanel();
      const data = loc ? await putYtVideo(loc, blob) : await uploadYtMultipart(meta, blob);
      ytUpload.status = 'done';
      ytUpload.percent = 100;
      ytUpload.videoId = String(data.id || '');
      ytUpload.xhr = null;
      renderYtUploadPanel();
      toast(t('ytUploadDoneToast'));
    } catch (err) {
      ytUpload.xhr = null;
      ytUpload.status = 'error';
      ytUpload.error = ytErrorText(err);
      renderYtUploadPanel();
      toast(t('ytErrToast'));
    }
  }

  /* ════════════════════════════════════════════════════════════════
   * 12.9 v1.2 — 프로 인트로(스플래시) · 5초 카운트다운 → 자동 전환
   *   · 처음 열 때는 매번 표시(세션 캐시로 숨기지 않음) · URL #skip이면 건너뜀
   *   · 정확히 5000ms 후 페이드아웃 → 스튜디오 · '지금 바로 시작' 클릭 시 즉시 전환
   *   · 헤더 로고를 누르면 인트로를 다시 볼 수 있음
   * ════════════════════════════════════════════════════════════════ */
  const INTRO_MS = 5000;
  const INTRO_FADE_MS = 460;
  const INTRO_RING_LEN = 150.8;
  const introFx = { el: null, ring: null, ringNum: null, count: null, bar: null, startBtn: null, raf: 0, hideTimer: 0, startedAt: 0, active: false };

  function introEls() {
    if (!introFx.el) {
      introFx.el = document.getElementById('intro');
      introFx.ring = document.getElementById('introRing');
      introFx.ringNum = document.getElementById('introRingNum');
      introFx.count = document.getElementById('introCount');
      introFx.bar = document.getElementById('introBar');
      introFx.startBtn = document.getElementById('introStart');
    }
    return introFx.el;
  }

  function paintIntro(elapsed) {
    const p = Math.max(0, Math.min(1, elapsed / INTRO_MS));
    const sec = Math.max(1, Math.ceil((INTRO_MS - elapsed) / 1000));
    if (introFx.ring) introFx.ring.style.strokeDashoffset = String((INTRO_RING_LEN * (1 - p)).toFixed(2));
    if (introFx.ringNum) introFx.ringNum.textContent = String(sec);
    if (introFx.count) introFx.count.textContent = String(sec);
    if (introFx.bar) introFx.bar.style.width = (p * 100).toFixed(1) + '%';
  }

  function stopIntroTimers() {
    cancelAnimationFrame(introFx.raf);
    clearTimeout(introFx.hideTimer);
    introFx.raf = 0;
    introFx.hideTimer = 0;
  }

  function tickIntro() {
    if (!introFx.active) return;
    const elapsed = performance.now() - introFx.startedAt;
    paintIntro(elapsed);
    if (elapsed >= INTRO_MS) { closeIntro(false); return; }
    introFx.raf = requestAnimationFrame(tickIntro);
  }

  function openIntro() {
    const el = introEls();
    if (!el) return;
    stopIntroTimers();
    document.documentElement.classList.remove('intro-skip');
    document.documentElement.classList.add('intro-lock');
    el.hidden = false;
    el.removeAttribute('aria-hidden');
    el.classList.remove('is-leaving', 'is-playing');
    void el.offsetWidth; /* 등장 애니메이션 재시작 */
    el.classList.add('is-playing');
    introFx.active = true;
    introFx.startedAt = performance.now();
    paintIntro(0);
    introFx.raf = requestAnimationFrame(tickIntro);
  }

  function closeIntro(immediate) {
    const el = introEls();
    if (!el || el.hidden) return;
    const wasActive = introFx.active;
    introFx.active = false;
    stopIntroTimers();
    document.documentElement.classList.remove('intro-lock');
    el.setAttribute('aria-hidden', 'true');
    el.classList.remove('is-leaving');
    if (immediate === true || !wasActive) {
      el.hidden = true;
      el.classList.remove('is-playing');
      return;
    }
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    void el.offsetWidth;
    el.classList.add('is-leaving');
    introFx.hideTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove('is-leaving', 'is-playing');
    }, reduced ? 1 : INTRO_FADE_MS);
  }

  function bindIntro() {
    const el = introEls();
    if (!el || el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    if (introFx.startBtn) introFx.startBtn.addEventListener('click', () => closeIntro(false));
    const brand = document.getElementById('brandHome');
    if (brand) {
      brand.addEventListener('click', () => openIntro());
      brand.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIntro(); }
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && introFx.active) closeIntro(false);
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#skip' && introFx.active) {
        document.documentElement.classList.add('intro-skip');
        closeIntro(true);
      }
    });
  }

  /* ════════════════════════════════════════════════════════════════
   * 13. 탭 · 언어 · 토스트
   * ════════════════════════════════════════════════════════════════ */
  function switchTab(tab) {
    if (tab !== 'studio' && tab !== 'calendar' && tab !== 'api') return;
    state.tab = tab;
    save();
    document.querySelectorAll('.tab-panel').forEach((sec) => { sec.hidden = sec.dataset.panel !== tab; });
    document.querySelectorAll('[data-tab]').forEach((btn) => btn.classList.toggle('active', btn.dataset.tab === tab));
    if (tab === 'calendar') renderCalendar();
    if (tab === 'api') { renderApi(); renderEnv(); renderQuickCode(); }
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  function updateStaticTexts() {
    document.documentElement.lang = state.lang === 'ko' ? 'ko' : 'en';
    document.title = state.lang === 'ko' ? '멀티포스트 스튜디오 v1.3' : 'Multipost Studio v1.3';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    document.querySelectorAll('.lang-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.lang === state.lang));
    const brandHome = document.getElementById('brandHome');
    if (brandHome) {
      brandHome.setAttribute('aria-label', t('introReplay'));
      brandHome.setAttribute('title', t('introReplay'));
    }
  }

  function setLang(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    state.lang = lang;
    save();
    updateStaticTexts();
    renderVideoMeta();
    renderDiagnostics();
    renderAnalysis();
    refreshBanned();
    renderEditors();
    renderPreviews();
    renderQueueBtn();
    renderCalendar();
    renderApi();
    renderEnv();
    renderQuickCode();
  }

  function toast(msg) {
    const el = els.toast;
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ════════════════════════════════════════════════════════════════
   * 14. 이벤트 바인딩 · 초기화
   * ════════════════════════════════════════════════════════════════ */
  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    document.querySelectorAll('.lang-btn').forEach((btn) => btn.addEventListener('click', () => setLang(btn.dataset.lang)));

    /* 업로드 · 프리셋 */
    els.dropzone.addEventListener('click', () => els.fileInput.click());
    els.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.fileInput.click(); }
    });
    els.fileInput.addEventListener('change', () => {
      const f = els.fileInput.files && els.fileInput.files[0];
      if (f) handleFile(f);
      els.fileInput.value = '';
    });
    ['dragenter', 'dragover'].forEach((ev) => els.dropzone.addEventListener(ev, (e) => {
      e.preventDefault(); e.stopPropagation(); els.dropzone.classList.add('dragover');
    }));
    ['dragleave', 'dragend'].forEach((ev) => els.dropzone.addEventListener(ev, () => els.dropzone.classList.remove('dragover')));
    els.dropzone.addEventListener('drop', (e) => {
      e.preventDefault(); e.stopPropagation(); els.dropzone.classList.remove('dragover');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) handleFile(f);
    });
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', (e) => e.preventDefault());
    els.videoPreview.addEventListener('loadedmetadata', onVideoMeta);
    els.videoPreview.addEventListener('error', () => {
      if (state.video.source !== 'none') toast(t('videoErrorToast'));
    });
    els.presetRow.addEventListener('click', (e) => {
      const b = e.target.closest('.preset-btn');
      if (b) loadPreset(b.dataset.preset);
    });

    /* v1.1 영상 분석 → 플랫폼별 제목/해시태그 5개 */
    els.anKeyword.addEventListener('input', () => { state.analysisKeyword = els.anKeyword.value; save(); });
    els.anKeyword.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); runAnalysis(); }
    });
    els.btnAnalyze.addEventListener('click', runAnalysis);
    els.anAiToggle.addEventListener('change', () => {
      state.aiAnalysis = els.anAiToggle.checked;
      save();
      if (state.aiAnalysis) toast(t('anAiOnToast'));
    });
    els.btnApplyAll.addEventListener('click', applyAnalysisAll);
    els.btnUnapply.addEventListener('click', unapplyAnalysis);
    els.anPlatforms.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      const p = b.dataset.platform;
      const idx = Number(b.dataset.idx);
      if (b.dataset.action === 'an-swap-tag') swapAnalysisTag(p, idx);
      else if (b.dataset.action === 'an-edit-tag') openTagEdit(p, idx, b);
      else if (b.dataset.action === 'an-alt-hook') cycleAnalysisHook(p);
      else if (b.dataset.action === 'an-apply-one') applyAnalysisPlatform(p);
    });
    els.anPlatforms.addEventListener('input', (e) => {
      const el = e.target;
      if (!el || !el.dataset || el.dataset.action !== 'an-hook') return;
      const a = state.analysis;
      if (!a || !a.platforms[el.dataset.platform]) return;
      const p = el.dataset.platform;
      a.platforms[p].hook = el.value;
      updateAnalysisHookDom(p);
      save();
      if (a.applied && a.applied[p]) regenFromAnalysis();
    });
    els.anPlatforms.addEventListener('change', (e) => {
      const el = e.target;
      if (!el || !el.dataset) return;
      const a = state.analysis;
      if (!a) return;
      if (el.dataset.action === 'an-all-tags') {
        const p = el.dataset.platform;
        if (p === 'x') a.xAll = el.checked; else if (p === 'threads') a.thAll = el.checked;
        save();
        if (a.applied && a.applied[p]) regenFromAnalysis();
        renderAnalysis();
      } else if (el.dataset.action === 'an-hook') {
        const p = el.dataset.platform;
        if (!a.platforms[p]) return;
        const norm = normalizeHook(p, el.value);
        if (norm && norm !== el.value) {
          a.platforms[p].hook = norm;
          save();
          renderAnalysis();
          if (a.applied && a.applied[p]) regenFromAnalysis();
        }
      }
    });

    /* 입력 폼 */
    els.inTitle.addEventListener('input', () => { state.form.title = els.inTitle.value; save(); refreshBanned(); });
    els.inDesc.addEventListener('input', () => { state.form.description = els.inDesc.value; state.analysisAutoDesc = false; save(); refreshBanned(); });
    els.inLink.addEventListener('input', () => { state.form.link = els.inLink.value; save(); });
    els.inCustomBrand.addEventListener('input', () => { state.form.customBrand = els.inCustomBrand.value; save(); });
    els.brandRow.addEventListener('click', (e) => {
      const b = e.target.closest('.chip-btn');
      if (!b) return;
      state.form.brand = b.dataset.brand;
      save();
      syncBrandUI();
    });
    els.bannedBox.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="sanitize"]')) sanitizeAll();
    });
    els.btnConvert.addEventListener('click', runConvert);

    /* 편집 카드 */
    els.editorGrid.addEventListener('input', (e) => {
      const node = e.target;
      if (!node || !node.dataset || !node.dataset.field) return;
      const p = node.dataset.platform;
      if (!state.generated || !state.generated[p]) return;
      state.generated[p][node.dataset.field] = node.value;
      save();
      updateCounter(p);
      updatePreviewTexts();
      refreshBanned();
    });
    els.editorGrid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action="reset"]');
      if (!b || !state.generated) return;
      const p = b.dataset.platform;
      const fresh = generateCopy(state.form);
      state.generated[p] = fresh[p];
      save();
      renderEditors();
      updatePreviewTexts();
      refreshBanned();
      toast(t('resetToast', { platform: PLATFORM_META[p].name }));
    });
    els.editorGrid.addEventListener('change', (e) => {
      const c = e.target.closest('input[data-action="toggle"]');
      if (c) setEnabled(c.dataset.platform, c.checked);
    });

    /* 미리보기 */
    els.previewGrid.addEventListener('change', (e) => {
      const tgt = e.target;
      if (!tgt || !tgt.dataset) return;
      if (tgt.dataset.action === 'toggle') { setEnabled(tgt.dataset.platform, tgt.checked); return; }
      /* v1.3 — YouTube 업로드 옵션 (공개 범위 · 아동용 여부) */
      if (tgt.dataset.action === 'yt-privacy') {
        state.ytUploadOpts.privacy = YT_PRIVACY.indexOf(tgt.value) >= 0 ? tgt.value : 'private';
        save();
        return;
      }
      if (tgt.dataset.action === 'yt-kids') {
        state.ytUploadOpts.madeForKids = !!tgt.checked;
        save();
      }
    });
    els.previewGrid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      const act = b.dataset.action;
      if (act === 'copy-open') copyOpen(b.dataset.platform);
      else if (act === 'copy-only') copyOnly(b.dataset.platform);
      else if (act === 'yt-go-api') { switchTab('api'); scrollToYtOAuth(); }
      else if (act === 'yt-upload') startYtUpload();
    });

    /* 예약 · 내보내기 */
    els.schedDate.addEventListener('change', () => { state.schedule.date = els.schedDate.value; save(); });
    els.schedTime.addEventListener('change', () => { state.schedule.time = els.schedTime.value; save(); });
    els.schedStatus.addEventListener('change', () => { state.schedule.status = els.schedStatus.value; save(); });
    els.btnQueue.addEventListener('click', queueSelected);
    els.btnExportJson.addEventListener('click', () => exportPack('json'));
    els.btnExportTxt.addEventListener('click', () => exportPack('txt'));

    /* 캘린더 */
    els.calViewSeg.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-view]');
      if (!b) return;
      state.calView = b.dataset.view;
      save();
      renderCalendar();
    });
    els.btnPrevWeek.addEventListener('click', () => { state.calWeekStart = addDays(state.calWeekStart, -7); save(); renderCalendar(); });
    els.btnNextWeek.addEventListener('click', () => { state.calWeekStart = addDays(state.calWeekStart, 7); save(); renderCalendar(); });
    els.btnToday.addEventListener('click', () => { state.calWeekStart = mondayOf(todayStr()); save(); renderCalendar(); });
    els.btnGoStudio.addEventListener('click', () => switchTab('studio'));
    els.calListView.addEventListener('change', (e) => {
      const s = e.target.closest('select[data-action="status"]');
      if (!s) return;
      const item = state.queue.find((q) => q.id === s.dataset.id);
      if (!item) return;
      item.status = s.value;
      save();
      renderCalendar();
      toast(t('statusChangedToast', { s: t(STATUS_KEY[item.status] || 'stDraft') }));
    });
    els.calListView.addEventListener('click', (e) => {
      const del = e.target.closest('[data-action="delete"]');
      if (del) {
        state.queue = state.queue.filter((q) => q.id !== del.dataset.id);
        save();
        renderCalendar();
        toast(t('deletedToast'));
        return;
      }
      const cp = e.target.closest('[data-action="copy-entry"]');
      if (cp) {
        const item = state.queue.find((q) => q.id === cp.dataset.id);
        if (item) copyText(item.caption || item.title).then((ok) => toast(ok ? t('entryCopiedToast') : t('copyFailToast')));
      }
    });

    /* API 탭 */
    els.apiGrid.addEventListener('change', (e) => {
      const c = e.target.closest('input[data-action="key-toggle"]');
      if (!c) return;
      state.apiKeysSet[c.dataset.platform] = c.checked;
      save();
      renderApi();
      if (c.checked) toast(t('keyToggleOnToast'));
    });
    /* v1.3 — YouTube OAuth: 클라이언트 ID 저장/삭제 · Google 계정 연결/해제 */
    els.apiGrid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-yt-action]');
      if (!b) return;
      const act = b.dataset.ytAction;
      if (act === 'save') ytSaveClientId(false);
      else if (act === 'clear') ytClearClientId();
      else if (act === 'connect') ytConnect();
      else if (act === 'disconnect') ytDisconnect(false);
    });
    els.apiGrid.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'ytClientId') {
        setYtClientErr('');
        const chip = $('ytClientSaved');
        if (chip) chip.hidden = !(state.ytClientId && String(e.target.value || '').trim() === state.ytClientId);
      }
    });
    els.apiGrid.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'ytClientId' && e.key === 'Enter') { e.preventDefault(); ytSaveClientId(false); }
    });
    els.apiGrid.addEventListener('error', (e) => {
      const tgt = e.target;
      if (tgt && tgt.classList && tgt.classList.contains('yt-conn-thumb')) tgt.style.visibility = 'hidden';
    }, true);
    els.btnCopyEnv.addEventListener('click', async () => {
      const ok = await copyText(buildEnvTemplate());
      toast(ok ? t('envCopiedToast') : t('copyFailToast'));
    });
    els.btnDownloadEnv.addEventListener('click', () => {
      downloadFile('.env.example', buildEnvTemplate(), 'text/plain;charset=utf-8');
      toast(t('envDownloadedToast'));
    });
  }

  function init() {
    els = {
      dropzone: $('dropzone'), fileInput: $('fileInput'), videoBox: $('videoBox'), videoPreview: $('videoPreview'),
      videoEmpty: $('videoEmpty'), videoSrcBadge: $('videoSrcBadge'), videoName: $('videoName'), presetRow: $('presetRow'),
      statRes: $('statRes'), statDur: $('statDur'), statSize: $('statSize'), statRatio: $('statRatio'),
      diagEmpty: $('diagEmpty'), diagList: $('diagList'),
      anKeyword: $('anKeyword'), btnAnalyze: $('btnAnalyze'), anAiToggle: $('anAiToggle'), anEmpty: $('anEmpty'), anResult: $('anResult'),
      anEngine: $('anEngine'), anFrames: $('anFrames'), anChips: $('anChips'), anNote: $('anNote'),
      btnApplyAll: $('btnApplyAll'), anAppliedChip: $('anAppliedChip'), btnUnapply: $('btnUnapply'), anPlatforms: $('anPlatforms'),
      inTitle: $('inTitle'), inDesc: $('inDesc'), inLink: $('inLink'), inCustomBrand: $('inCustomBrand'), brandRow: $('brandRow'),
      bannedBox: $('bannedBox'), btnConvert: $('btnConvert'),
      editEmpty: $('editEmpty'), editorGrid: $('editorGrid'),
      previewGrid: $('previewGrid'), hubEmpty: $('hubEmpty'),
      schedDate: $('schedDate'), schedTime: $('schedTime'), schedStatus: $('schedStatus'), btnQueue: $('btnQueue'),
      btnExportJson: $('btnExportJson'), btnExportTxt: $('btnExportTxt'),
      calSummary: $('calSummary'), calViewSeg: $('calViewSeg'), btnPrevWeek: $('btnPrevWeek'), btnNextWeek: $('btnNextWeek'),
      weekRange: $('weekRange'), btnToday: $('btnToday'), calWeekWrap: $('calWeekWrap'), weekGrid: $('weekGrid'),
      calListView: $('calListView'), calEmpty: $('calEmpty'), btnGoStudio: $('btnGoStudio'),
      apiGrid: $('apiGrid'), envTemplate: $('envTemplate'), btnCopyEnv: $('btnCopyEnv'), btnDownloadEnv: $('btnDownloadEnv'),
      quickCode: $('quickCode'), toast: $('toast')
    };

    loadState();
    ytToken = loadYtToken();
    bindEvents();
    updateStaticTexts();

    /* 폼·예약 입력 복원 */
    syncFormInputs();
    els.anKeyword.value = state.analysisKeyword || '';
    els.anAiToggle.checked = !!state.aiAnalysis;
    els.schedDate.value = state.schedule.date || todayStr();
    els.schedTime.value = state.schedule.time || '19:00';
    els.schedStatus.value = state.schedule.status || 'scheduled';

    /* 영상 복원 — 샘플은 다시 연결, 업로드 파일은 새로고침 후 재연결 불가 */
    if (state.video.source === 'sample' && PRESETS[state.video.sampleId]) {
      currentVideoSrc = PRESETS[state.video.sampleId].sample;
      els.presetRow.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === state.video.sampleId));
      applyVideoElement();
    } else if (state.video.source === 'file') {
      state.video = emptyVideo();
      save();
      applyVideoElement();
    } else {
      applyVideoElement();
    }

    renderDiagnostics();
    renderAnalysis();
    refreshBanned();
    renderEditors();
    renderPreviews();
    renderQueueBtn();
    renderCalendar();
    renderApi();
    renderEnv();
    renderQuickCode();
    switchTab(state.tab || 'studio');

    /* v1.2 — 프로 인트로: 처음 열 때는 무조건 5초 표시 후 자동 전환. #skip이면 바로 스튜디오. */
    bindIntro();
    if (location.hash === '#skip') {
      document.documentElement.classList.add('intro-skip');
      closeIntro(true);
    } else {
      openIntro();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
