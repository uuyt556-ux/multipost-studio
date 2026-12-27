/*!
 * 멀티포스트 스튜디오 v1.0 — app.js
 * YouTube Shorts · Instagram Reels · TikTok · X · Threads
 * 100% 로컬 실행: 외부 CDN/API 호출 없음 · localStorage['multipost_studio_v1'] 저장
 */
(function () {
  'use strict';

  /* ════════════════════════════════════════════════════════════════
   * 1. 상수 · 플랫폼 메타 · 샘플 프리셋
   * ════════════════════════════════════════════════════════════════ */
  const STORAGE_KEY = 'multipost_studio_v1';
  const PLATFORM_IDS = ['youtube', 'instagram', 'tiktok', 'x', 'threads'];

  const PLATFORM_META = {
    youtube: { name: 'YouTube Shorts', mark: 'pm-youtube', markText: 'YT', color: '#ef4444' },
    instagram: { name: 'Instagram Reels', mark: 'pm-instagram', markText: 'IG', color: '#dd2a7b' },
    tiktok: { name: 'TikTok', mark: 'pm-tiktok', markText: 'TT', color: '#111827' },
    x: { name: 'X (Twitter)', mark: 'pm-x', markText: 'X', color: '#0f172a' },
    threads: { name: 'Threads', mark: 'pm-threads', markText: '@', color: '#111827' }
  };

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
      apiSub: '완전 자동 발행은 각 플랫폼의 개발자 앱 심사·OAuth 동의가 필요합니다. 아래 카드에서 필요한 키와 난이도를 확인하고 api-server/.env에 입력하세요.',
      keyNotSet: '미설정 (시뮬레이션)', keySet: '입력됨 (로컬)',
      keyToggle: '로컬 .env에 입력 완료',
      keyToggleOnToast: '로컬 입력 표시를 켰어요. 실제 키 값은 브라우저에 저장하지 않습니다.',
      apiPerms: '필요 권한·스코프', apiDiff: '심사 난이도', apiCost: '비용', apiConsole: '발급 콘솔', apiEnv: '환경변수',
      diffEasy: '쉬움', diffMid: '보통', diffHard: '어려움',
      envTitle: '.env 템플릿', envSub: '복사해서 api-server/.env로 저장한 뒤 서버를 실행하세요.',
      btnCopyEnv: '복사', envCopiedToast: '.env 템플릿을 복사했어요.', envDownloadedToast: '.env.example 파일을 내려받았어요.',
      quickTitle: '빠른 시작 (로컬 서버)',
      quickNote: '키가 없으면 dry-run(시뮬레이션)으로 안전하게 응답합니다.',
      apiFooterNote: '플랫폼 정책·한도는 수시로 바뀝니다. 2026년 말 기준 공개 정보이며, 최종 조건은 각 콘솔에서 확인하세요.'
    },
    en: {
      appTitle: 'Multipost Studio',
      appSub: 'One short video · five platforms',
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
      apiSub: 'Fully automatic posting needs each platform’s developer app review and OAuth consent. Check keys and difficulty below, then fill api-server/.env.',
      keyNotSet: 'Not set (dry-run)', keySet: 'Provided (local)',
      keyToggle: 'Added to my .env',
      keyToggleOnToast: 'Marked as provided. Actual secret values are never stored in this browser.',
      apiPerms: 'Permissions / scopes', apiDiff: 'Review difficulty', apiCost: 'Cost', apiConsole: 'Developer console', apiEnv: 'Env vars',
      diffEasy: 'Easy', diffMid: 'Moderate', diffHard: 'Hard',
      envTitle: '.env template', envSub: 'Copy into api-server/.env, then start the server.',
      btnCopyEnv: 'Copy', envCopiedToast: 'Copied the .env template.', envDownloadedToast: 'Downloaded .env.example.',
      quickTitle: 'Quick start (local server)',
      quickNote: 'Without keys the server answers safely in dry-run mode.',
      apiFooterNote: 'Policies and limits change often. This reflects public info as of late 2026; confirm final terms in each console.'
    }
  };

  /* ════════════════════════════════════════════════════════════════
   * 3. 상태 · 유틸
   * ════════════════════════════════════════════════════════════════ */
  let state;
  let currentVideoSrc = null;
  let currentObjectUrl = null;
  let toastTimer = null;
  let els = {};

  const $ = (id) => document.getElementById(id);

  function emptyVideo() {
    return { source: 'none', sampleId: null, name: '', width: 0, height: 0, duration: 0, sizeMB: 0 };
  }

  function defaultState() {
    return {
      version: 1,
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
      apiKeysSet: { youtube: false, instagram: false, tiktok: false, x: false, threads: false }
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

  function fitX(title, desc, link, tags) {
    let tt = title;
    let dd = desc.replace(/([.!?。])\s+/g, '$1 ').trim();
    const d0 = dd;
    const build = () => [tt, dd, [link, tags].filter(Boolean).join(' ')].filter(Boolean).join('\n');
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

  function generateCopy(form) {
    const brand = getBrandInfo();
    const title = sanitize(form.title || '').trim() || (state.lang === 'ko' ? '제목을 입력해 주세요' : 'Add a title');
    const desc = sanitize(form.description || '').trim();
    const link = String(form.link || '').trim();
    const ko = state.lang === 'ko';
    const disclaimer = brand.isLotto ? (ko ? '\n\n※ 재미로 보는 참고용 콘텐츠입니다.' : '\n\n※ For fun only — not betting advice.') : '';

    /* ── YouTube Shorts ── */
    let ytTitle = title.replace(/#Shorts/gi, '').trim();
    ytTitle = truncateChars(ytTitle, 100 - ' #Shorts'.length) + ' #Shorts';
    const ytCta = link ? (ko ? `👉 지금 확인하기: ${link}` : `👉 Check it out: ${link}`) : (ko ? '👉 프로필에서 확인하기' : '👉 Check the link in bio');
    let ytBody = `${desc}${desc ? '\n\n' : ''}${ytCta}${disclaimer}\n\n${tagString(brand.tags.slice(0, 8))}`;
    ytBody = clampText(ytBody, 5000);

    /* ── Instagram Reels ── */
    const hook = `${brand.emoji} ${truncateChars(title, 60)}`;
    const bulletDesc = desc
      ? desc.replace(/([.!?。])\s+/g, '$1\n').split('\n').map((s) => s.trim()).filter(Boolean).map((s) => '• ' + s).join('\n')
      : '';
    const igCta = link ? (ko ? `📌 프로필 링크 확인 → ${link}` : `📌 Link in bio → ${link}`) : (ko ? '📌 프로필 링크 확인' : '📌 Check the link in bio');
    const igTags = tagString(brand.tags.concat(brand.extra15).filter((v, i, a) => a.indexOf(v) === i).slice(0, 15));
    let igBody = `${hook}\n\n${bulletDesc}${disclaimer}\n\n${igCta}\n\n${igTags}`;
    igBody = clampText(igBody, 2200);

    /* ── TikTok ── */
    const ttTitle = truncateChars(title, 34);
    const firstLine = desc ? (desc.replace(/([.!?。])\s+/g, '$1\n').split('\n').map((s) => s.trim()).filter(Boolean)[0] || '') : '';
    const ttDesc = truncateChars(firstLine, 52);
    const ttTags = tagString(brand.tt.slice(0, 6));
    let ttBody = `${ttTitle}\n${ttDesc}\n${ko ? '👉 프로필 링크에서 확인' : '👉 Link in bio'}${brand.isLotto ? (ko ? '\n※ 재미로 보는 참고용' : '\n※ Just for fun') : ''}\n${ttTags}`;
    ttBody = clampText(ttBody, 2200);

    /* ── X (Twitter) ── */
    const xTags = tagString(brand.x2.slice(0, 2));
    const xBody = fitX(title, desc, link, xTags);

    /* ── Threads ── */
    const thOpen = ko ? '여러분, 이거 한번 봐 주세요 👀' : 'Hey everyone, take a look 👀';
    const thAsk = ko ? '어떻게 생각하세요? 댓글로 알려 주세요 💬' : 'What do you think? Tell us in the comments 💬';
    const thTitle = truncateChars(title, 60);
    let thDesc = desc;
    const buildTh = () => `${thOpen}\n${thTitle}\n\n${thDesc}\n\n${link ? '👉 ' + link : ''}\n\n${thAsk}\n${brand.topic}`.replace(/\n{3,}/g, '\n\n').trim();
    let thBody = buildTh();
    while (chars(thBody).length > 500 && chars(thDesc).length > 0) {
      thDesc = chars(thDesc).slice(0, -1).join('');
      thBody = buildTh();
    }
    if (chars(thBody).length > 500) thBody = clampText(thBody, 500);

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
    state.video = {
      source: 'sample', sampleId: id, name: preset.fileName,
      width: preset.w, height: preset.h, duration: preset.duration,
      sizeMB: preset.bytes / 1048576
    };
    currentVideoSrc = preset.sample;
    state.form = Object.assign({}, preset.form);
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
    els.presetRow.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === id));
    toast(t('presetToast', { name: t(preset.nameKey) }));
  }

  function handleFile(file) {
    if (!file) return;
    const okType = (file.type && file.type.indexOf('video/') === 0) || /\.(mp4|mov|webm|m4v)$/i.test(file.name || '');
    if (!okType) { toast(t('videoErrorToast')); return; }
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(file);
    currentVideoSrc = currentObjectUrl;
    state.video = { source: 'file', sampleId: null, name: file.name, width: 0, height: 0, duration: 0, sizeMB: file.size / 1048576 };
    els.presetRow.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
    applyVideoElement();
    save();
    renderVideoMeta();
    renderDiagnostics();
    renderPreviews();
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
        <span class="diag-name"><span class="pmark ${m.mark}">${m.markText}</span>${esc(m.name)}</span>
        <span class="diag-items">${r.items.map((i) => `<span class="dchip ${i.level}">${i.icon} ${esc(i.text)}</span>`).join('')}</span>
        <span class="dbadge ${r.level}">${esc(t(badge))}</span>
      </div>`;
    }).join('');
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
            <span class="pmark ${m.mark}">${m.markText}</span>
            <div class="editor-title-text">
              <span class="editor-name">${esc(m.name)}</span>
              <span class="editor-note">${esc(t(EDITOR_NOTE[p]))}</span>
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
          <span class="pmark ${m.mark}">${m.markText}</span>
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
        </div>
      </article>`;
    }).join('');
    if (els.hubEmpty) els.hubEmpty.hidden = true;
    updatePreviewTexts();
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
      app: '멀티포스트 스튜디오 v1.0',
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
    L.push('▶ 멀티포스트 스튜디오 v1.0 — ' + (ko ? '발행 패키지' : 'Post pack'));
    L.push((ko ? '내보낸 시각' : 'Exported') + ': ' + new Date().toLocaleString(ko ? 'ko-KR' : 'en-US'));
    L.push((ko ? '원본 제목' : 'Source title') + ': ' + pack.source.title);
    L.push((ko ? '브랜드' : 'Brand') + ': ' + pack.source.brandName + ' (' + pack.source.brand + ')');
    L.push((ko ? '링크' : 'Link') + ': ' + (pack.source.link || '-'));
    if (pack.video) {
      L.push((ko ? '영상' : 'Video') + `: ${pack.video.name} · ${pack.video.width}×${pack.video.height} · ${pack.video.durationSec}${t('unitSec')} · ${pack.video.sizeMB} MB · ${pack.video.ratio}`);
    }
    L.push((ko ? '모드' : 'Mode') + ': ' + (ko ? '문구 복사 + 업로드 창 열기(반자동) · 예약은 시뮬레이션' : 'Copy + open upload page (semi-auto) · queue is simulated'));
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
            <div class="wc-top"><span class="pmark ${m.mark}" style="width:16px;height:16px;border-radius:5px;font-size:7px">${m.markText}</span><span class="wc-time">${esc(String(e.datetime).slice(11, 16))}</span></div>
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
        <span class="pmark ${m.mark}">${m.markText}</span>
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
          <span class="pmark ${m.mark}">${m.markText}</span>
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
      </article>`;
    }).join('');
  }

  function buildEnvTemplate() {
    const ko = state.lang === 'ko';
    const lines = [];
    lines.push(ko ? '# 멀티포스트 스튜디오 v1.0 — API 키 템플릿' : '# Multipost Studio v1.0 — API key template');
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
    document.title = state.lang === 'ko' ? '멀티포스트 스튜디오 v1.0' : 'Multipost Studio v1.0';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    document.querySelectorAll('.lang-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.lang === state.lang));
  }

  function setLang(lang) {
    if (lang !== 'ko' && lang !== 'en') return;
    state.lang = lang;
    save();
    updateStaticTexts();
    renderVideoMeta();
    renderDiagnostics();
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

    /* 입력 폼 */
    els.inTitle.addEventListener('input', () => { state.form.title = els.inTitle.value; save(); refreshBanned(); });
    els.inDesc.addEventListener('input', () => { state.form.description = els.inDesc.value; save(); refreshBanned(); });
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
      const c = e.target.closest('input[data-action="toggle"]');
      if (c) setEnabled(c.dataset.platform, c.checked);
    });
    els.previewGrid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      const p = b.dataset.platform;
      if (b.dataset.action === 'copy-open') copyOpen(p);
      else if (b.dataset.action === 'copy-only') copyOnly(p);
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
    bindEvents();
    updateStaticTexts();

    /* 폼·예약 입력 복원 */
    syncFormInputs();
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
    refreshBanned();
    renderEditors();
    renderPreviews();
    renderQueueBtn();
    renderCalendar();
    renderApi();
    renderEnv();
    renderQuickCode();
    switchTab(state.tab || 'studio');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
