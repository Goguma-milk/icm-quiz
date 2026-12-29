(function () {
  "use strict";

  const APP_VERSION = "v1.18";
  const CORE_CACHE_NAME = "icm-quiz-core-" + APP_VERSION;
  const MEDIA_CACHE_NAME = "icm-quiz-media-v1";
  const PATCH_NOTES = [
    { version: "v1.18", title: "홈 화면 패치노트 추가", desc: "홈 화면 버전 표시 옆에 '패치노트' 버튼을 추가해, 각 버전별 주요 변경 사항을 한눈에 볼 수 있게 했습니다." },
    { version: "v1.17", title: "3·4주차 강의록 5개 반영 (누적 70/74)", desc: "안전수혈·동맥혈·K-MMSE-2·혈액배양·유방진찰 강의록으로 2025년 14문항 해설을 업그레이드하고, 2025-61 구판 K-MMSE 오기를 정정했습니다." },
    { version: "v1.16", title: "태블릿·아이패드 오프라인 모드(PWA)", desc: "홈 화면에 추가 후 이미지 366장을 오프라인 저장해 인터넷 없이 풀 수 있으며, 업데이트 시 해설·코드만 가볍게 갱신됩니다." },
    { version: "v1.15", title: "3주차 강의록 4개 반영 · 매트릭스 완료 색 표시", desc: "BLS·말초신경·ACLS·기관삽관 2025년 12문항 해설을 업그레이드(2025-26 정답 정정)하고, 출제 현황 완료 셀 색상 표시를 추가했습니다." },
    { version: "v1.14", title: "2·3주차 강의록 6개 반영 (누적 44/74)", desc: "이비인후과·복부·항문직장·도뇨관·외과술기·순환기 2025년 14문항 해설을 업그레이드하고, 2025-43 정답과 2025-44 바늘 표기를 정정했습니다." },
    { version: "v1.13", title: "유사 기출 클러스터 전수 개선 (84개)", desc: "이미지 유사도(dHash) 매칭과 전 강의 검수 규칙을 도입해 동일 사진·케이스 문항 263개를 연결하고, 2025-10·12 분류를 복구했습니다." },
    { version: "v1.12", title: "'찍맞' 표시 및 오답노트 자동 연동", desc: "찍어서 맞춘 문항을 🎲 찍맞(단축키 G)으로 표시하고 오답노트에 자동 포함해 복습할 수 있도록 추가했습니다." },
    { version: "v1.11", title: "재진입 시 기출 재풀이 지원", desc: "누적 풀이 기록과 정답률은 보존하면서, 홈에서 다시 진입하면 답을 가린 채 새로 풀 수 있도록 개선했습니다." },
    { version: "v1.10", title: "해설 마크다운 서식 렌더링", desc: "해설의 굵게(**) 및 코드(`) 표기를 실제 서식으로 렌더링하고, '강의록 반영 해설 (2025)' 배지를 구분했습니다." },
    { version: "v1.9", title: "1·2주차 강의록 13개 반영 (2025년 30문항)", desc: "공식 강의록 근거로 2025년 30문항 해설을 업그레이드하고, 2025-10 및 2025-38 정답을 강의록 원문대로 정정했습니다." },
    { version: "v1.8", title: "태블릿 가로모드 1단 UI 원복", desc: "시험 적용했던 2단 분할을 해제하고 1단 컴팩트 레이아웃으로 되돌렸으며, 모바일 상단 바 개선은 유지했습니다." },
    { version: "v1.7", title: "모바일 상단 바 겹침 수정 · 캐시 방지", desc: "휴대폰 화면의 상단 메뉴 겹침을 수정하고, 배포 시 최신 파일이 바로 반영되도록 버전 쿼리를 적용했습니다." },
    { version: "v1.6", title: "태블릿·모바일 한 화면 최적화", desc: "터치 기기용 컴팩트 문제 카드, 썸네일 높이 조절, 접이식 메모, 하단 고정 네비게이션 바를 추가했습니다." },
    { version: "v1.5", title: "마우스 측면 뒤로가기 · 버전 표기", desc: "마우스 뒤로가기 버튼으로 홈 화면 복귀를 지원하고, 상단 제목 옆 버전 표기와 프로젝트 히스토리 문서를 추가했습니다." },
    { version: "v1.4", title: "홈 화면 '출제 현황' 매트릭스 탭 추가", desc: "강의 × 연도별 출제 문항 수와 당시 출제 교수 표를 추가해 셀 클릭 즉시 풀 수 있게 하고, 2021-64 번호 오기를 교정했습니다." },
    { version: "v1.3", title: "전용 홈 화면(블럭 탐색형 UI) 개편", desc: "강의별·교수별·연도별 블럭 카드와 실시간 검색, 전체 진도율 히어로 카드를 도입했습니다." },
    { version: "v1.2", title: "전면 무결성 감사 · #7·8 통합 (338문항)", desc: "누락된 2021-18 분리 복원, #7·8 산부인과 강의 통합, 2017–2023 시간표 기준 전 연도 출제 교수를 확정했습니다." },
    { version: "v1.1", title: "시간표 대조 · 이중 교수명 표기", desc: "2023–2025 공식 시간표로 오분류 50여 건을 교정하고, 출제 당시 교수와 2026 담당 교수를 함께 표기했습니다." },
    { version: "v1.0", title: "2021–2025 족보 퀴즈 앱 최초 구축", desc: "5개년 기출·이미지 통합, 유사 기출 비교, 이미지 확대, 오답노트·북마크·메모·JSON 백업/복원·다크 모드를 구현했습니다." },
  ];
  const BASE_QUESTIONS = window.ICM_QUESTIONS || [];
  const TOPICS = window.ICM_TOPICS || [];
  const CLUSTERS = window.ICM_CLUSTERS || [];

  const TOPIC_MAP = new Map(TOPICS.map((t) => [t.id, t]));
  const CLUSTER_MAP = new Map(CLUSTERS.map((c) => [c.id, c]));

  const STORAGE_KEYS = {
    STATE: "icm_quiz_user_state_v1",
    EDITS: "icm_quiz_edits_v1",
    PREFS: "icm_quiz_prefs_v1",
  };

  // Persistent user state
  let userState = loadJson(STORAGE_KEYS.STATE, {
    progress: {}, // qid -> { attempts, wrongCount, inWrongNote, lastSelected: [], lastCorrect: bool|null, revealed: bool }
    bookmarks: {}, // qid -> true
    guessed: {}, // qid -> true (찍맞 표기, 오답노트 자동 포함)
    memos: {}, // qid -> string
  });
  if (!userState.guessed) userState.guessed = {};
  let userEdits = loadJson(STORAGE_KEYS.EDITS, {}); // qid -> partial overrides
  let prefs = loadJson(STORAGE_KEYS.PREFS, {
    theme: "light",
    shuffleChoices: false,
    randomOrder: false,
    sidebarOpen: true,
  });

  // Active filters & session state
  let filters = {
    search: "",
    status: "all", // all | unsolved | wrong | weak | guessed | bookmarked | frequent
    year: "all", // all | 2021..2025
    topicId: "all",
    professor: "all",
    includedTags: new Set(["영상누락/정답없음", "복수정답", "AI 추정", "2026 미편성"]),
  };

  let filteredIds = [];
  let randomSeedOrder = [];
  let currentIdx = 0;
  let currentSelections = {}; // qid -> number[] (session selection before submit for multi-select, or currently shown)
  let choicePerms = {}; // qid -> number[] (original indices in displayed order)
  let sessionAnswered = {}; // qid -> { selected: number[], isCorrect: boolean|null, revealed: boolean }
  let clusterOpen = false;
  let currentView = "home"; // "home" | "quiz"
  let homeTab = "topics"; // "topics" | "professors" | "years"
  let homeSearch = "";
  let memoMobileExpanded = false;
  let offlineSyncing = false;

  // Lightbox state
  let lbImages = []; // [{ src, caption }]
  let lbIndex = 0;
  let lbScale = 1;
  let lbPanX = 0;
  let lbPanY = 0;
  let lbDragging = false;
  let lbDragStart = { x: 0, y: 0 };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return structuredClone(fallback);
      return Object.assign(structuredClone(fallback), JSON.parse(raw));
    } catch {
      return structuredClone(fallback);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(userState));
  }
  function saveEdits() {
    localStorage.setItem(STORAGE_KEYS.EDITS, JSON.stringify(userEdits));
  }
  function savePrefs() {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
  }

  function getMergedQuestions() {
    return BASE_QUESTIONS.map((q) => {
      const ed = userEdits[q.id];
      if (!ed) return q;
      return { ...q, ...ed, _isEdited: true };
    });
  }

  function getQuestionById(qid) {
    const base = BASE_QUESTIONS.find((q) => q.id === qid);
    if (!base) return null;
    const ed = userEdits[qid];
    return ed ? { ...base, ...ed, _isEdited: true } : base;
  }

  function getProg(qid) {
    return userState.progress[qid] || {
      attempts: 0,
      wrongCount: 0,
      inWrongNote: false,
      lastSelected: [],
      lastCorrect: null,
      revealed: false,
    };
  }

  function setProg(qid, patch) {
    const cur = getProg(qid);
    userState.progress[qid] = { ...cur, ...patch };
    saveState();
  }

  function isInWrongNote(qid) {
    return Boolean(getProg(qid).inWrongNote || userState.guessed[qid]);
  }

  function arraysEqualAsSet(a, b) {
    if (a.length !== b.length) return false;
    const sa = new Set(a);
    return b.every((x) => sa.has(x));
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getChoiceOrder(q) {
    const n = q.choices.length;
    if (!prefs.shuffleChoices || n <= 1) {
      return Array.from({ length: n }, (_, i) => i);
    }
    if (!choicePerms[q.id] || choicePerms[q.id].length !== n) {
      choicePerms[q.id] = shuffleArray(Array.from({ length: n }, (_, i) => i));
    }
    return choicePerms[q.id];
  }

  function isCompactViewport() {
    return window.matchMedia("(max-width: 1024px), (hover: none) and (pointer: coarse)").matches;
  }

  // Initialization
  function init() {
    $("appVersionBadge").textContent = APP_VERSION;
    applyTheme(prefs.theme);
    $("chkShuffleChoices").checked = prefs.shuffleChoices;
    updateOrderBtnUI();
    if (!prefs.sidebarOpen && !isCompactViewport()) {
      $("sidebar").classList.add("collapsed");
    }

    populateDropdowns();
    bindEvents();
    rebuildFilteredList(true);
    showHomeView({ fromPopstate: true });
    replaceHistorySafe({ view: "home" }, "#home");
    registerServiceWorker();
    refreshOfflineStatus();
  }

  function isOfflineSupported() {
    return (
      "serviceWorker" in navigator &&
      "caches" in window &&
      (window.location.protocol === "https:" ||
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1")
    );
  }

  function getCoreAssetUrls() {
    return [
      "./",
      "./index.html",
      `./styles.css?v=${APP_VERSION.slice(1)}`,
      `./data/topics.js?v=${APP_VERSION.slice(1)}`,
      `./data/questions.js?v=${APP_VERSION.slice(1)}`,
      `./app.js?v=${APP_VERSION.slice(1)}`,
      `./manifest.json?v=${APP_VERSION.slice(1)}`,
      "./icons/icon-180.png",
      "./icons/icon-192.png",
      "./icons/icon-512.png",
    ];
  }

  function collectAllImagePaths() {
    const set = new Set();
    for (const q of BASE_QUESTIONS) {
      (q.questionImages || []).forEach((p) => { if (p) set.add(p); });
      (q.explanationImages || []).forEach((p) => { if (p) set.add(p); });
      (q.choices || []).forEach((c) => { if (c && c.image) set.add(c.image); });
    }
    return Array.from(set);
  }

  async function registerServiceWorker() {
    if (!isOfflineSupported()) return;
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch {
      // Ignore registration failure gracefully (app still works online)
    }
  }

  async function refreshOfflineStatus() {
    const bar = $("homeOfflineBar");
    const homeBtn = $("btnHomeOffline");
    const statusEl = $("offlineStatusText");
    const syncBtn = $("btnOfflineSync");
    const clearBtn = $("btnOfflineClear");

    if (!isOfflineSupported()) {
      bar.classList.add("hidden");
      statusEl.textContent = "HTTPS(GitHub Pages) 또는 로컬 서버 접속 시 지원";
      statusEl.classList.remove("is-ready");
      syncBtn.disabled = true;
      clearBtn.disabled = true;
      return;
    }

    bar.classList.remove("hidden");
    const allImgs = collectAllImagePaths();
    let cachedImgCnt = 0;
    let hasCore = false;
    try {
      const coreCache = await caches.open(CORE_CACHE_NAME);
      hasCore = Boolean(await coreCache.match("./index.html", { ignoreSearch: true }));
      const mediaCache = await caches.open(MEDIA_CACHE_NAME);
      const keys = await mediaCache.keys();
      const keySet = new Set(keys.map((req) => new URL(req.url).pathname));
      for (const rel of allImgs) {
        const targetPath = new URL(rel, window.location.href).pathname;
        if (keySet.has(targetPath)) cachedImgCnt++;
      }
    } catch {
      // Fall back to uncached indicator
    }

    const total = allImgs.length;
    const isReady = hasCore && total > 0 && cachedImgCnt === total;
    const isOfflineNow = !navigator.onLine;

    homeBtn.classList.toggle("is-ready", isReady && !isOfflineNow);
    homeBtn.classList.toggle("is-offline", isOfflineNow);
    if (isOfflineNow) {
      homeBtn.textContent = isReady
        ? "✈️ 오프라인 모드 실행 중 (전체 저장됨)"
        : `✈️ 오프라인 모드 (${cachedImgCnt}/${total} 이미지)`;
    } else if (isReady) {
      homeBtn.textContent = "✓ 오프라인 사용 가능 (전체 저장됨)";
    } else if (cachedImgCnt > 0) {
      homeBtn.textContent = `📶 오프라인 저장 (${cachedImgCnt}/${total})`;
    } else {
      homeBtn.textContent = "📶 오프라인 저장하기 (약 34MB)";
    }

    statusEl.classList.toggle("is-ready", isReady);
    if (isReady) {
      statusEl.textContent = `준비 완료 · 이미지 ${cachedImgCnt}/${total}장 저장됨`;
      syncBtn.textContent = "🔄 오프라인 캐시 다시 확인";
    } else {
      statusEl.textContent = `이미지 ${cachedImgCnt}/${total}장 저장됨`;
      syncBtn.textContent = cachedImgCnt > 0 ? "📥 남은 파일 이어서 저장" : "📥 오프라인용 전체 저장 (약 34MB)";
    }
    syncBtn.disabled = offlineSyncing;
    clearBtn.disabled = offlineSyncing || cachedImgCnt === 0;
  }

  async function syncAllOfflineAssets() {
    if (!isOfflineSupported() || offlineSyncing) return;
    offlineSyncing = true;
    const statusEl = $("offlineStatusText");
    const syncBtn = $("btnOfflineSync");
    const clearBtn = $("btnOfflineClear");
    const progWrap = $("offlineProgressWrap");
    const progFill = $("offlineProgressFill");

    syncBtn.disabled = true;
    clearBtn.disabled = true;
    progWrap.classList.remove("hidden");
    progFill.style.width = "2%";
    statusEl.classList.remove("is-ready");
    statusEl.textContent = "앱 파일 저장 중...";

    try {
      const coreCache = await caches.open(CORE_CACHE_NAME);
      for (const url of getCoreAssetUrls()) {
        try {
          const res = await fetch(url, { cache: "no-cache" });
          if (res && res.ok) await coreCache.put(url, res);
        } catch {
          // Skip individual core failure if already cached
        }
      }

      const mediaCache = await caches.open(MEDIA_CACHE_NAME);
      const allImgs = collectAllImagePaths();
      const existingKeys = await mediaCache.keys();
      const existingPaths = new Set(existingKeys.map((req) => new URL(req.url).pathname));
      const missing = allImgs.filter((rel) => !existingPaths.has(new URL(rel, window.location.href).pathname));

      let done = allImgs.length - missing.length;
      let failed = 0;
      const total = allImgs.length;
      const updateProgress = () => {
        const pct = total > 0 ? Math.round((done / total) * 100) : 100;
        progFill.style.width = `${pct}%`;
        statusEl.textContent = `저장 중... ${done}/${total} (${pct}%)`;
      };
      updateProgress();

      const BATCH = 6;
      for (let i = 0; i < missing.length; i += BATCH) {
        const slice = missing.slice(i, i + BATCH);
        await Promise.all(
          slice.map(async (rel) => {
            try {
              const res = await fetch(rel);
              if (res && res.ok) {
                await mediaCache.put(rel, res);
                done++;
              } else {
                failed++;
              }
            } catch {
              failed++;
            }
          })
        );
        updateProgress();
      }

      await refreshOfflineStatus();
      if (failed > 0) {
        statusEl.classList.remove("is-ready");
        statusEl.textContent = `${failed}개 실패 — 다시 누르면 남은 파일만 이어서 저장합니다`;
      }
    } finally {
      offlineSyncing = false;
      progWrap.classList.add("hidden");
      refreshOfflineStatus();
    }
  }

  async function clearOfflineMediaCache() {
    if (!isOfflineSupported() || offlineSyncing) return;
    if (!confirm("기기에 저장된 오프라인 이미지 캐시를 비울까요? (풀이 기록·오답노트·메모는 유지됩니다)")) return;
    try {
      await caches.delete(MEDIA_CACHE_NAME);
    } catch {
      // ignore
    }
    await refreshOfflineStatus();
  }

  function snapshotFilters() {
    return {
      search: filters.search,
      status: filters.status,
      year: filters.year,
      topicId: filters.topicId,
      professor: filters.professor,
      includedTags: Array.from(filters.includedTags),
    };
  }

  function restoreFiltersSnapshot(snap) {
    if (!snap) return;
    filters.search = snap.search || "";
    filters.status = snap.status || "all";
    filters.year = snap.year || "all";
    filters.topicId = snap.topicId || "all";
    filters.professor = snap.professor || "all";
    filters.includedTags = new Set(
      Array.isArray(snap.includedTags)
        ? snap.includedTags
        : ["영상누락/정답없음", "복수정답", "AI 추정", "2026 미편성"]
    );
    syncFilterControlsFromState();
  }

  function pushHistorySafe(state, hash) {
    try {
      history.pushState(state, "", hash);
    } catch {
      if (window.location.hash !== hash) window.location.hash = hash;
    }
  }

  function replaceHistorySafe(state, hash) {
    try {
      history.replaceState(state, "", hash);
    } catch {
      // Ignore if replaceState is restricted
    }
  }

  function computeGroupStats(questionsSubset) {
    const total = questionsSubset.length;
    let gradable = 0;
    let solved = 0;
    let correct = 0;
    let wrongNote = 0;
    let guessed = 0;
    let bookmarked = 0;
    let frequent = 0;

    for (const q of questionsSubset) {
      const p = getProg(q.id);
      if (isInWrongNote(q.id)) wrongNote++;
      if (userState.guessed[q.id]) guessed++;
      if (userState.bookmarks[q.id]) bookmarked++;
      if (q.clusterId) frequent++;
      if (!q.noAnswer) {
        gradable++;
        if (p.attempts > 0) {
          solved++;
          if (p.lastCorrect) correct++;
        }
      }
    }

    const pctSolved = gradable > 0 ? Math.round((solved / gradable) * 100) : 0;
    const accuracy = solved > 0 ? Math.round((correct / solved) * 100) : null;
    return { total, gradable, solved, correct, wrongNote, guessed, bookmarked, frequent, pctSolved, accuracy };
  }

  function resetQuizColumnScroll() {
    $("quizColLeft").scrollTop = 0;
    $("quizColRight").scrollTop = 0;
  }

  function resetQuizSession() {
    sessionAnswered = {};
    currentSelections = {};
    choicePerms = {};
  }

  function showHomeView(opts = {}) {
    closeLightbox();
    document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));

    if (
      !opts.fromPopstate &&
      currentView === "quiz" &&
      ((history.state && history.state.view === "quiz") || window.location.hash === "#quiz")
    ) {
      history.back();
      return;
    }

    currentView = "home";
    resetQuizSession();
    document.body.classList.add("view-home");
    document.body.classList.remove("view-quiz");
    closeMobileSidebar();
    $("homeView").classList.remove("hidden");
    $("quizLayout").classList.add("hidden");
    $("btnToggleSidebar").classList.add("hidden");
    $("btnBackHome").classList.add("hidden");
    renderHomeView();
    updateCountersOnly();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function showQuizView(opts = {}) {
    const wasHome = currentView !== "quiz";
    currentView = "quiz";
    if (wasHome) {
      resetQuizSession();
    }
    document.body.classList.add("view-quiz");
    document.body.classList.remove("view-home");
    $("homeView").classList.add("hidden");
    $("quizLayout").classList.remove("hidden");
    $("btnToggleSidebar").classList.remove("hidden");
    $("btnBackHome").classList.remove("hidden");
    updateQuizContextBar();
    if (!opts.fromPopstate) {
      if (wasHome) {
        pushHistorySafe({ view: "quiz", filters: snapshotFilters() }, "#quiz");
      } else {
        replaceHistorySafe({ view: "quiz", filters: snapshotFilters() }, "#quiz");
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function syncFilterControlsFromState() {
    $("searchInput").value = filters.search;
    $("topicSelect").value = filters.topicId;
    $("profSelect").value = filters.professor;
    document.querySelectorAll("#statusTabs .status-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.status === filters.status);
    });
    document.querySelectorAll("#yearFilterRow .chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.year === filters.year);
    });
    document.querySelectorAll('#specialTagFilters input[type="checkbox"]').forEach((c) => {
      c.checked = filters.includedTags.has(c.dataset.tag);
    });
  }

  function enterQuizWithFilter(opts = {}) {
    filters.search = "";
    filters.status = opts.status || "all";
    filters.year = opts.year || "all";
    filters.topicId = opts.topicId || "all";
    filters.professor = opts.professor || "all";
    filters.includedTags = new Set(["영상누락/정답없음", "복수정답", "AI 추정", "2026 미편성"]);

    syncFilterControlsFromState();
    clusterOpen = false;
    memoMobileExpanded = false;
    resetQuizSession();
    showQuizView();
    rebuildFilteredList(true);
    resetQuizColumnScroll();
  }

  function updateQuizContextBar() {
    const parts = [];
    if (filters.topicId !== "all") {
      const t = TOPIC_MAP.get(Number(filters.topicId));
      if (t) parts.push(`${t.numLabel}. ${t.title} (${t.professor})`);
    }
    if (filters.professor !== "all") {
      parts.push(`${filters.professor} 교수님`);
    }
    if (filters.year !== "all") {
      parts.push(`${filters.year}년 기출`);
    }
    const statusLabels = {
      unsolved: "미풀이",
      wrong: "오답노트",
      weak: "취약 문항",
      guessed: "찍맞 🎲",
      bookmarked: "북마크 ★",
      frequent: "고빈도 기출(2회+)",
    };
    if (filters.status !== "all" && statusLabels[filters.status]) {
      parts.push(statusLabels[filters.status]);
    }
    if (filters.search.trim()) {
      parts.push(`검색: "${filters.search.trim()}"`);
    }

    $("quizContextTitle").textContent = parts.length > 0 ? parts.join(" · ") : "전체 문항";
    const subsetQs = filteredIds.map((id) => getQuestionById(id)).filter(Boolean);
    const st = computeGroupStats(subsetQs);
    const meta = [`총 ${st.total}문항`];
    if (st.gradable > 0) meta.push(`풀이 ${st.solved}/${st.gradable}`);
    if (st.accuracy !== null) meta.push(`정답률 ${st.accuracy}%`);
    if (st.wrongNote > 0) meta.push(`오답 ${st.wrongNote}`);
    $("quizContextMeta").textContent = meta.join(" · ");
  }

  function createBlockCard({ leftBadgeHtml, deptText, statusPill, title, subHtml, tags, stats, emptyLabel, onClick }) {
    const isEmpty = stats.total === 0;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "block-card" + (isEmpty ? " is-empty" : "");
    if (isEmpty) card.disabled = true;

    const pillHtml = statusPill
      ? `<span class="block-status-pill ${statusPill.cls}">${escapeHtml(statusPill.text)}</span>`
      : "";

    const tagsHtml =
      tags && tags.length
        ? `<div class="block-tags">${tags.map((tag) => `<span class="block-tag">${escapeHtml(tag)}</span>`).join("")}</div>`
        : "";

    let footerHtml = "";
    if (isEmpty) {
      footerHtml = `
        <div class="block-footer">
          <div class="block-stats">
            <span class="block-stats-count">0문항</span>
            <span>${escapeHtml(emptyLabel || "기출 문항 없음")}</span>
          </div>
        </div>
      `;
    } else {
      const progressText =
        stats.gradable > 0
          ? `풀이 ${stats.solved}/${stats.gradable}${stats.accuracy !== null ? ` · 정답률 ${stats.accuracy}%` : ""}`
          : "정답 미확정 문항";
      const fillCls = stats.gradable > 0 && stats.pctSolved === 100 ? "progress-fill is-complete" : "progress-fill";
      footerHtml = `
        <div class="block-footer">
          <div class="progress-track">
            <div class="${fillCls}" style="width: ${stats.pctSolved}%"></div>
          </div>
          <div class="block-stats">
            <span class="block-stats-count">총 ${stats.total}문항</span>
            <span>${progressText}</span>
          </div>
        </div>
      `;
    }

    card.innerHTML = `
      <div class="block-card-top">
        <div class="block-card-id">
          ${leftBadgeHtml}
          ${deptText ? `<span class="block-dept">${escapeHtml(deptText)}</span>` : ""}
        </div>
        ${pillHtml}
      </div>
      <div class="block-body">
        <h3 class="block-title">${escapeHtml(title)}</h3>
        ${subHtml ? `<div class="block-sub">${subHtml}</div>` : ""}
        ${tagsHtml}
      </div>
      ${footerHtml}
    `;

    if (!isEmpty && typeof onClick === "function") {
      card.addEventListener("click", onClick);
    }
    return card;
  }

  function resolveCardStatusPill(stats, emptyText = "기출 없음") {
    if (stats.total === 0) return { cls: "block-badge-empty", text: emptyText };
    if (stats.wrongNote > 0) return { cls: "block-badge-wrong", text: `오답 ${stats.wrongNote}` };
    if (stats.gradable > 0 && stats.solved === stats.gradable) return { cls: "block-badge-done", text: "완료 ✓" };
    return null;
  }

  function renderHomeView() {
    const allQs = getMergedQuestions();
    const overall = computeGroupStats(allQs);
    const unsolvedCount = allQs.filter((q) => {
      const p = getProg(q.id);
      return p.attempts === 0 && !p.revealed;
    }).length;

    const accStr = overall.accuracy !== null ? ` · 정답률 ${overall.accuracy}%` : "";
    $("homeProgressText").textContent = `전체 ${overall.total}문항 중 ${overall.solved}/${overall.gradable}문항 풀이 (${overall.pctSolved}%${accStr})`;
    $("homeProgressFill").style.width = `${overall.pctSolved}%`;
    $("homeProgressFill").classList.toggle("is-complete", overall.gradable > 0 && overall.pctSolved === 100);

    $("hqAllCnt").textContent = String(overall.total);
    $("hqUnsolvedCnt").textContent = String(unsolvedCount);
    $("hqWrongCnt").textContent = String(overall.wrongNote);
    $("hqGuessedCnt").textContent = String(overall.guessed);
    $("hqBookmarkedCnt").textContent = String(overall.bookmarked);
    $("hqFrequentCnt").textContent = String(overall.frequent);

    $("homeQuickUnsolved").disabled = unsolvedCount === 0;
    $("homeQuickWrong").disabled = overall.wrongNote === 0;
    $("homeQuickWrong").classList.toggle("has-wrong", overall.wrongNote > 0);
    $("homeQuickGuessed").disabled = overall.guessed === 0;
    $("homeQuickGuessed").classList.toggle("has-guessed", overall.guessed > 0);
    $("homeQuickBookmarked").disabled = overall.bookmarked === 0;
    $("homeQuickFrequent").disabled = overall.frequent === 0;

    // Group questions by topic and professor
    const byTopic = new Map();
    const byProf = new Map();
    const byYear = new Map();
    for (const q of allQs) {
      if (!byTopic.has(q.topicId)) byTopic.set(q.topicId, []);
      byTopic.get(q.topicId).push(q);

      if (q.professor) {
        if (!byProf.has(q.professor)) byProf.set(q.professor, []);
        byProf.get(q.professor).push(q);
      }
      if (!byYear.has(q.year)) byYear.set(q.year, []);
      byYear.get(q.year).push(q);
    }

    const activeTopics = TOPICS.filter((t) => t.id !== 0 || (byTopic.get(0) || []).length > 0);
    const profMap = new Map();
    for (const t of TOPICS) {
      if (t.id === 0) continue;
      if (!profMap.has(t.professor)) {
        profMap.set(t.professor, { professor: t.professor, dept: t.dept, topics: [] });
      }
      profMap.get(t.professor).topics.push(t);
    }
    const sortedProfs = Array.from(profMap.values()).sort((a, b) => a.professor.localeCompare(b.professor, "ko"));
    const yearsList = [2025, 2024, 2023, 2022, 2021];

    $("htTopicCnt").textContent = String(activeTopics.length);
    $("htProfCnt").textContent = String(sortedProfs.length);
    $("htYearCnt").textContent = String(yearsList.length);

    const kw = homeSearch.trim().toLowerCase();
    const grid = $("homeGrid");
    const matrixWrap = $("homeMatrixWrap");
    grid.innerHTML = "";

    if (homeTab === "matrix") {
      grid.classList.add("hidden");
      renderHomeMatrix(activeTopics, byTopic, kw);
      return;
    }

    matrixWrap.classList.add("hidden");
    grid.classList.remove("hidden");

    if (homeTab === "topics") {
      for (const t of activeTopics) {
        const items = byTopic.get(t.id) || [];
        const pastProfs = Array.from(
          new Set(items.map((q) => q.examProfessor).filter((ep) => ep && ep !== t.professor))
        );
        const hay = `${t.numLabel} ${t.title} ${t.professor} ${t.dept} ${pastProfs.join(" ")}`.toLowerCase();
        if (kw && !hay.includes(kw)) continue;

        const stats = computeGroupStats(items);
        let subHtml = `담당 <strong>${escapeHtml(t.professor)} 교수님</strong>`;
        if (pastProfs.length > 0) {
          subHtml += ` <span title="과거 연도 기출 출제 교수님">(과거: ${escapeHtml(pastProfs.join(", "))})</span>`;
        }
        const statusPill = resolveCardStatusPill(stats, "2026 신설");
        grid.appendChild(
          createBlockCard({
            leftBadgeHtml: `<span class="block-num">${escapeHtml(t.numLabel)}강</span>`,
            deptText: t.dept,
            statusPill,
            title: t.title,
            subHtml,
            tags: [],
            stats,
            emptyLabel: "2026 신설 · 기출 없음",
            onClick: () => enterQuizWithFilter({ topicId: String(t.id) }),
          })
        );
      }
    } else if (homeTab === "professors") {
      for (const entry of sortedProfs) {
        const items = byProf.get(entry.professor) || [];
        const topicTitles = entry.topics.map((t) => `${t.numLabel}. ${t.title}`);
        const pastProfs = Array.from(
          new Set(items.map((q) => q.examProfessor).filter((ep) => ep && ep !== entry.professor))
        );
        const hay = `${entry.professor} ${entry.dept} ${topicTitles.join(" ")} ${pastProfs.join(" ")}`.toLowerCase();
        if (kw && !hay.includes(kw)) continue;

        const stats = computeGroupStats(items);
        const shortTags = entry.topics.map((t) => {
          const clean = t.title.length > 22 ? t.title.slice(0, 22) + "…" : t.title;
          return `${t.numLabel}. ${clean}`;
        });
        const subHtml = `담당 강의 ${entry.topics.length}개` + (pastProfs.length ? ` · 과거 출제: ${escapeHtml(pastProfs.join(", "))}` : "");
        const statusPill = resolveCardStatusPill(stats, "기출 없음");
        grid.appendChild(
          createBlockCard({
            leftBadgeHtml: `<span class="prof-avatar">${escapeHtml(entry.professor.slice(0, 1))}</span>`,
            deptText: entry.dept,
            statusPill,
            title: `${entry.professor} 교수님`,
            subHtml,
            tags: shortTags,
            stats,
            emptyLabel: "2026 신설 · 기출 없음",
            onClick: () => enterQuizWithFilter({ professor: entry.professor }),
          })
        );
      }
    } else {
      for (const yr of yearsList) {
        const items = byYear.get(yr) || [];
        const topicCount = new Set(items.map((q) => q.topicId)).size;
        const isAi = yr === 2025;
        const desc = isAi ? "복원 문항 · AI 추정 정답/해설 수록" : "원본 족보 정답 및 풀이 수록";
        const hay = `${yr} ${yr}년 ${desc}`.toLowerCase();
        if (kw && !hay.includes(kw)) continue;

        const stats = computeGroupStats(items);
        const statusPill = resolveCardStatusPill(stats) || (isAi ? { cls: "block-badge-ai", text: "AI 해설" } : null);
        grid.appendChild(
          createBlockCard({
            leftBadgeHtml: `<span class="block-num">${yr}</span>`,
            deptText: `${topicCount}개 강의 출제`,
            statusPill,
            title: `${yr}학년도 임상의학입문`,
            subHtml: escapeHtml(desc),
            tags: [],
            stats,
            emptyLabel: "문항 없음",
            onClick: () => enterQuizWithFilter({ year: String(yr) }),
          })
        );
      }
    }

    $("homeEmptyState").classList.toggle("hidden", grid.children.length > 0);
  }

  function renderHomeMatrix(activeTopics, byTopic, kw) {
    const wrap = $("homeMatrixWrap");
    const years = [2021, 2022, 2023, 2024, 2025];
    const rows = activeTopics.filter((t) => {
      if (!kw) return true;
      const items = byTopic.get(t.id) || [];
      const pastProfs = Array.from(new Set(items.map((q) => q.examProfessor).filter(Boolean)));
      const hay = `${t.numLabel} ${t.title} ${t.professor} ${t.dept} ${pastProfs.join(" ")}`.toLowerCase();
      return hay.includes(kw);
    });

    if (rows.length === 0) {
      wrap.classList.add("hidden");
      $("homeEmptyState").classList.remove("hidden");
      return;
    }

    $("homeEmptyState").classList.add("hidden");
    wrap.classList.remove("hidden");

    const yearTotals = { 2021: 0, 2022: 0, 2023: 0, 2024: 0, 2025: 0 };
    const yearItems = { 2021: [], 2022: [], 2023: [], 2024: [], 2025: [] };
    const allDisplayedItems = [];
    let grandTotal = 0;

    function getMatrixCellStatus(qsList) {
      if (!qsList.length) return { cls: "", done: 0, wrong: 0 };
      let done = 0;
      let wrong = 0;
      for (const q of qsList) {
        const p = getProg(q.id);
        if (q.noAnswer ? p.revealed : p.attempts > 0) done++;
        if (isInWrongNote(q.id)) wrong++;
      }
      if (done === qsList.length) {
        return { cls: wrong > 0 ? "is-complete-warn" : "is-complete", done, wrong };
      }
      return { cls: "", done, wrong };
    }

    const bodyRows = rows
      .map((t) => {
        const items = byTopic.get(t.id) || [];
        let rowTotal = 0;
        const cells = years
          .map((yr) => {
            const sub = items.filter((q) => q.year === yr);
            const cnt = sub.length;
            rowTotal += cnt;
            yearTotals[yr] += cnt;
            grandTotal += cnt;
            if (cnt === 0) {
              return `<td><span class="matrix-zero">-</span></td>`;
            }
            yearItems[yr].push(...sub);
            allDisplayedItems.push(...sub);
            const st = getMatrixCellStatus(sub);
            const exProfs = Array.from(
              new Set(sub.map((q) => q.examProfessor).filter((ep) => ep && ep !== t.professor))
            );
            const exHtml = exProfs.length
              ? `<span class="matrix-exprof" title="당시 출제 교수님">${escapeHtml(exProfs.join("/"))}</span>`
              : "";
            const titleMeta = `${yr}년 ${cnt}문항 · 풀이 ${st.done}/${cnt}${st.wrong ? ` · 오답/찍맞 ${st.wrong}` : ""}`;
            return `<td><button type="button" class="matrix-cell-btn ${st.cls}" data-matrix-topic="${t.id}" data-matrix-year="${yr}" title="${escapeHtml(t.title)} (${titleMeta})"><span class="matrix-cell-cnt">${cnt}</span>${exHtml}</button></td>`;
          })
          .join("");

        const rowSt = getMatrixCellStatus(items);
        const rowTitle = rowTotal > 0
          ? `${t.title} 전체 (풀이 ${rowSt.done}/${rowTotal}${rowSt.wrong ? ` · 오답/찍맞 ${rowSt.wrong}` : ""})`
          : "";

        return `
          <tr>
            <td class="col-num">${escapeHtml(t.numLabel)}</td>
            <td class="col-topic">
              <button type="button" class="matrix-topic-btn" data-matrix-topic="${t.id}" ${rowTotal === 0 ? "disabled" : ""}>
                <span class="matrix-topic-name">${escapeHtml(t.title)}</span>
                <span class="matrix-topic-prof">${escapeHtml(t.professor)} · ${escapeHtml(t.dept)}</span>
              </button>
            </td>
            ${cells}
            <td><button type="button" class="matrix-total-btn ${rowSt.cls}" data-matrix-topic="${t.id}" title="${escapeHtml(rowTitle)}" ${rowTotal === 0 ? "disabled" : ""}>${rowTotal}</button></td>
          </tr>
        `;
      })
      .join("");

    const yearHeaders = years
      .map((yr) => {
        const label = yr === 2022 || yr === 2024 ? `${yr}*` : String(yr);
        return `<th><button type="button" class="matrix-year-btn" data-matrix-year="${yr}" title="${yr}년 전체 문항 풀기">${label}</button></th>`;
      })
      .join("");

    const footerCells = years
      .map((yr) => {
        const yrSt = getMatrixCellStatus(yearItems[yr]);
        const yrTitle = yearTotals[yr] > 0
          ? `${yr}년 합계 (풀이 ${yrSt.done}/${yearTotals[yr]}${yrSt.wrong ? ` · 오답/찍맞 ${yrSt.wrong}` : ""})`
          : "";
        return `<td><button type="button" class="matrix-total-btn ${yrSt.cls}" data-matrix-year="${yr}" title="${escapeHtml(yrTitle)}" ${yearTotals[yr] === 0 ? "disabled" : ""}>${yearTotals[yr]}</button></td>`;
      })
      .join("");

    const grandSt = getMatrixCellStatus(allDisplayedItems);
    const grandTitle = grandTotal > 0
      ? `전체 합계 (풀이 ${grandSt.done}/${grandTotal}${grandSt.wrong ? ` · 오답/찍맞 ${grandSt.wrong}` : ""})`
      : "";

    wrap.innerHTML = `
      <div class="matrix-header">
        <h3 class="matrix-title">연도별 · 강의별 출제 문항 수 매트릭스 (${rows.length}개 강의)</h3>
        <div class="matrix-legend">
          <span class="matrix-legend-item"><span class="matrix-legend-dot is-complete"></span>풀이 완료</span>
          <span class="matrix-legend-item"><span class="matrix-legend-dot is-complete-warn"></span>완료 · 오답/찍맞 남음</span>
          <span class="matrix-hint">셀·강의명 클릭 시 바로 풀기</span>
        </div>
      </div>
      <div class="matrix-scroll">
        <table class="matrix-table">
          <thead>
            <tr>
              <th class="col-num">#</th>
              <th class="col-topic">2026 강의명 (담당 교수)</th>
              ${yearHeaders}
              <th>합계</th>
            </tr>
          </thead>
          <tbody>${bodyRows}</tbody>
          <tfoot>
            <tr>
              <td class="col-num">합계</td>
              <td class="col-topic">표시된 강의 전체 합계</td>
              ${footerCells}
              <td><button type="button" class="matrix-total-btn ${grandSt.cls}" data-matrix-all="1" title="${escapeHtml(grandTitle)}">${grandTotal}</button></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div class="matrix-footnote">
        <div>* 2022년 원본 PDF는 69번까지만 수록되어 있어 뒷부분(원래 70~74번 추정)이 소실된 상태입니다.</div>
        <div>* 2024년 풀이 PDF는 35문항 부분 복원본입니다. 셀 안의 작은 청록색 이름은 2026 담당과 다른 당시 출제 교수님입니다.</div>
      </div>
    `;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("themeIcon").textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function updateOrderBtnUI() {
    $("orderLabel").textContent = prefs.randomOrder ? "랜덤 출제" : "순서대로";
    $("btnReshuffle").classList.toggle("hidden", !prefs.randomOrder);
  }

  function populateDropdowns() {
    const qs = getMergedQuestions();
    const topicCounts = new Map();
    const profCounts = new Map();
    for (const q of qs) {
      topicCounts.set(q.topicId, (topicCounts.get(q.topicId) || 0) + 1);
      if (q.professor) {
        profCounts.set(q.professor, (profCounts.get(q.professor) || 0) + 1);
      }
    }

    // Topic filter select
    const topicSel = $("topicSelect");
    topicSel.innerHTML = `<option value="all">전체 주제 (${qs.length}문항)</option>`;
    for (const t of TOPICS) {
      const cnt = topicCounts.get(t.id) || 0;
      const opt = document.createElement("option");
      opt.value = String(t.id);
      opt.textContent = `${t.numLabel}. ${t.title} (${t.professor}) — ${cnt}`;
      topicSel.appendChild(opt);
    }

    // Editor topic select
    const edTopicSel = $("edTopic");
    edTopicSel.innerHTML = "";
    for (const t of TOPICS) {
      const opt = document.createElement("option");
      opt.value = String(t.id);
      opt.textContent = `${t.numLabel}. ${t.title} (${t.professor})`;
      edTopicSel.appendChild(opt);
    }

    // Professor filter select
    const profSel = $("profSelect");
    profSel.innerHTML = `<option value="all">전체 교수님</option>`;
    const sortedProfs = Array.from(profCounts.keys()).sort((a, b) => a.localeCompare(b, "ko"));
    for (const p of sortedProfs) {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = `${p} (${profCounts.get(p)})`;
      profSel.appendChild(opt);
    }
  }

  function matchesBaseFilters(q) {
    if (filters.year !== "all" && String(q.year) !== filters.year) return false;
    if (filters.topicId !== "all" && String(q.topicId) !== filters.topicId) return false;
    if (filters.professor !== "all" && q.professor !== filters.professor) return false;

    for (const tag of q.tags || []) {
      if (!filters.includedTags.has(tag)) return false;
    }

    if (filters.search.trim()) {
      const kw = filters.search.trim().toLowerCase();
      const topic = TOPIC_MAP.get(q.topicId);
      const memo = userState.memos[q.id] || "";
      const hay = [
        q.id,
        String(q.year),
        q.professor,
        q.examProfessor || "",
        topic ? topic.title : "",
        q.question,
        ...(q.choices || []).map((c) => c.text),
        q.explanation,
        memo,
      ]
        .join("\n")
        .toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  }

  function rebuildFilteredList(resetIdx = false) {
    const allQs = getMergedQuestions();

    // Update topbar global stats
    let solvedCnt = 0;
    let correctCnt = 0;
    let wrongNoteCnt = 0;
    for (const q of allQs) {
      const p = getProg(q.id);
      if (isInWrongNote(q.id)) wrongNoteCnt++;
      if (!q.noAnswer && p.attempts > 0) {
        solvedCnt++;
        if (p.lastCorrect) correctCnt++;
      }
    }
    const gradableTotal = allQs.filter((q) => !q.noAnswer).length;
    $("statSolved").textContent = `풀이 ${solvedCnt}/${gradableTotal}`;
    $("statAccuracy").textContent = solvedCnt > 0 ? `정답률 ${Math.round((correctCnt / solvedCnt) * 100)}%` : "정답률 -%";
    $("statWrongCount").textContent = `오답 ${wrongNoteCnt}`;

    // Base matches for status tab counters
    const baseMatches = allQs.filter(matchesBaseFilters);
    const counts = {
      all: baseMatches.length,
      unsolved: 0,
      wrong: 0,
      weak: 0,
      guessed: 0,
      bookmarked: 0,
      frequent: 0,
    };

    for (const q of baseMatches) {
      const p = getProg(q.id);
      if (p.attempts === 0 && !p.revealed) counts.unsolved++;
      if (isInWrongNote(q.id)) counts.wrong++;
      if (p.wrongCount > 0) counts.weak++;
      if (userState.guessed[q.id]) counts.guessed++;
      if (userState.bookmarks[q.id]) counts.bookmarked++;
      if (q.clusterId) counts.frequent++;
    }

    document.querySelectorAll("#statusTabs .cnt").forEach((el) => {
      const key = el.getAttribute("data-cnt");
      el.textContent = counts[key] ?? 0;
    });

    // Apply status filter
    let list = baseMatches.filter((q) => {
      const p = getProg(q.id);
      switch (filters.status) {
        case "unsolved":
          return p.attempts === 0 && !p.revealed;
        case "wrong":
          return isInWrongNote(q.id);
        case "weak":
          return p.wrongCount > 0;
        case "guessed":
          return Boolean(userState.guessed[q.id]);
        case "bookmarked":
          return Boolean(userState.bookmarks[q.id]);
        case "frequent":
          return Boolean(q.clusterId);
        default:
          return true;
      }
    });

    // Order
    if (filters.status === "weak" && !prefs.randomOrder) {
      list.sort((a, b) => getProg(b.id).wrongCount - getProg(a.id).wrongCount || a.id.localeCompare(b.id));
    } else if (prefs.randomOrder) {
      const existingSet = new Set(randomSeedOrder);
      const listIds = list.map((q) => q.id);
      if (randomSeedOrder.length === 0 || listIds.some((id) => !existingSet.has(id))) {
        randomSeedOrder = shuffleArray(listIds);
      }
      const rank = new Map(randomSeedOrder.map((id, idx) => [id, idx]));
      list.sort((a, b) => (rank.get(a.id) ?? 99999) - (rank.get(b.id) ?? 99999));
    }

    const prevCurrentId = filteredIds[currentIdx];
    filteredIds = list.map((q) => q.id);
    $("filteredCountLabel").textContent = String(filteredIds.length);

    if (resetIdx) {
      currentIdx = 0;
    } else if (prevCurrentId) {
      const found = filteredIds.indexOf(prevCurrentId);
      currentIdx = found >= 0 ? found : Math.min(currentIdx, Math.max(0, filteredIds.length - 1));
    } else {
      currentIdx = 0;
    }

    renderQuestionGrid();
    renderCurrentQuestion();
    updateQuizContextBar();
    if (currentView === "quiz") {
      replaceHistorySafe({ view: "quiz", filters: snapshotFilters() }, "#quiz");
    }
  }

  function renderQuestionGrid() {
    const grid = $("questionGrid");
    grid.innerHTML = "";
    filteredIds.forEach((qid, idx) => {
      const p = getProg(qid);
      const btn = document.createElement("button");
      btn.className = "q-grid-item";
      if (idx === currentIdx) btn.classList.add("is-current");
      if (p.lastCorrect === true) btn.classList.add("is-correct");
      else if (p.lastCorrect === false) btn.classList.add("is-wrong");
      if (userState.guessed[qid]) btn.classList.add("is-guessed");
      if (userState.bookmarks[qid]) btn.classList.add("is-bookmarked");

      const parts = qid.split("-");
      btn.textContent = `${parts[0].slice(2)}-${parts[1]}`;
      btn.title = `${qid}`;
      btn.addEventListener("click", () => {
        currentIdx = idx;
        clusterOpen = false;
        memoMobileExpanded = false;
        renderQuestionGrid();
        renderCurrentQuestion();
        resetQuizColumnScroll();
        closeMobileSidebar();
      });
      grid.appendChild(btn);
    });
  }

  function renderCurrentQuestion() {
    const hasItems = filteredIds.length > 0;
    $("emptyState").classList.toggle("hidden", hasItems);
    $("quizCard").classList.toggle("hidden", !hasItems);
    if (!hasItems) return;

    const qid = filteredIds[currentIdx];
    const q = getQuestionById(qid);
    const prog = getProg(qid);
    const topic = TOPIC_MAP.get(q.topicId) || TOPIC_MAP.get(0);

    // Badges
    const badges = [];
    badges.push(`<span class="badge badge-year">${q.year} #${q.number}</span>`);
    if (q.examProfessor && q.examProfessor !== q.professor) {
      const inf = q.examProfessorInferred ? "(추정)" : "";
      badges.push(
        `<span class="badge badge-prof-change" title="출제 당시 교수님 → 2026년 현재 담당 교수님">출제: ${escapeHtml(q.examProfessor)}${inf} → 2026: ${escapeHtml(q.professor)}</span>`
      );
    } else if (q.professor) {
      badges.push(`<span class="badge">${escapeHtml(q.professor)} 교수님</span>`);
    }
    if (q.isAiGenerated) badges.push(`<span class="badge badge-ai">AI 추정</span>`);
    if (q.multiSelect) badges.push(`<span class="badge badge-multi">복수정답</span>`);
    if (q.noAnswer) badges.push(`<span class="badge badge-warn">영상누락/정답없음</span>`);
    if (q.topicId === 0) badges.push(`<span class="badge badge-warn">2026 미편성</span>`);
    if (q._isEdited) badges.push(`<span class="badge badge-edited">✏️ 수정됨</span>`);
    $("cardBadges").innerHTML = badges.join("");

    // Guessed & Bookmark
    const gs = Boolean(userState.guessed[qid]);
    $("btnGuessed").classList.toggle("active", gs);
    $("btnGuessed").textContent = gs ? "🎲 찍맞 ✓" : "🎲 찍맞";

    const bm = Boolean(userState.bookmarks[qid]);
    $("btnBookmark").textContent = bm ? "★" : "☆";
    $("btnBookmark").classList.toggle("active", bm);

    // Topic & Cluster button
    $("cardTopicLabel").textContent = `${topic.numLabel}. ${topic.title}`;
    const cluster = q.clusterId ? CLUSTER_MAP.get(q.clusterId) : null;
    const btnCluster = $("btnClusterToggle");
    if (cluster) {
      btnCluster.classList.remove("hidden");
      btnCluster.textContent = `🔥 ${cluster.questionIds.length}회 출제 (유사 기출 보기)`;
    } else {
      btnCluster.classList.add("hidden");
      clusterOpen = false;
    }
    renderClusterPanel(cluster, qid);

    // Progress & History meta
    $("qCounter").textContent = `${currentIdx + 1} / ${filteredIds.length}`;
    const histParts = [];
    if (prog.attempts > 0) {
      const lastLabel = prog.lastCorrect === true ? "직전 정답" : prog.lastCorrect === false ? "직전 오답" : "";
      histParts.push(`시도 ${prog.attempts}회${lastLabel ? ` (${lastLabel})` : ""}`);
    }
    if (prog.wrongCount > 0) histParts.push(`누적 오답 ${prog.wrongCount}회`);
    $("qHistoryMeta").textContent = histParts.join(" · ");

    // Question stem & images
    $("questionText").textContent = q.question || "(이미지로 제시된 문항입니다. 아래 이미지를 확인하세요.)";
    renderImageGallery($("questionImages"), q.questionImages || [], `${q.id} 문제 이미지`);

    // No-answer banner
    $("noAnswerBanner").classList.toggle("hidden", !q.noAnswer);
    $("noAnswerReasonText").textContent = q.noAnswerReason || "원본 자료에 정답 정보가 누락되어 있습니다.";

    // Choices (locked/revealed per current quiz session so revisiting from Home allows re-solving)
    const sess = sessionAnswered[qid];
    const isAnswered = !q.noAnswer && Boolean(sess && sess.revealed && sess.selected && sess.selected.length > 0);
    const isNoAnsRevealed = q.noAnswer && Boolean(sess && sess.revealed);

    const order = getChoiceOrder(q);
    const choicesHint = $("choicesHint");
    if (q.multiSelect && !q.noAnswer) {
      choicesHint.classList.remove("hidden");
      choicesHint.textContent = "복수정답 문항입니다. 해당하는 보기를 모두 선택한 뒤 [정답 확인]을 누르세요.";
    } else if (prefs.shuffleChoices && q.choices.length > 1) {
      choicesHint.classList.remove("hidden");
      choicesHint.textContent = "선지 순서 섞기 적용 중";
    } else {
      choicesHint.classList.add("hidden");
    }

    const pendingSel = currentSelections[qid] || [];
    const activeSel = isAnswered ? sess.selected : pendingSel;
    const ansSet = new Set(q.answers || []);

    const listEl = $("choicesList");
    listEl.innerHTML = "";
    order.forEach((origIdx, dispIdx) => {
      const ch = q.choices[origIdx];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.disabled = isAnswered || q.noAnswer;

      const isSel = activeSel.includes(origIdx);
      const isCorr = ansSet.has(origIdx);

      if (isAnswered) {
        if (isCorr) btn.classList.add("correct");
        else if (isSel && !isCorr) btn.classList.add("wrong");
      } else if (isSel) {
        btn.classList.add("selected");
      }

      const numSpan = document.createElement("span");
      numSpan.className = "choice-num";
      numSpan.textContent = String(dispIdx + 1);

      const contentDiv = document.createElement("div");
      contentDiv.className = "choice-content";
      if (ch.text) {
        const txtDiv = document.createElement("div");
        txtDiv.textContent = ch.text;
        contentDiv.appendChild(txtDiv);
      }
      if (ch.image) {
        const img = document.createElement("img");
        img.src = ch.image;
        img.alt = `보기 ${dispIdx + 1} 이미지`;
        img.className = "choice-img";
        img.addEventListener("click", (e) => {
          e.stopPropagation();
          openLightboxForQuestion(q, ch.image);
        });
        contentDiv.appendChild(img);
      }

      btn.appendChild(numSpan);
      btn.appendChild(contentDiv);

      btn.addEventListener("click", () => handleChoiceClick(q, origIdx));
      listEl.appendChild(btn);
    });

    // Multi-select submit & No-answer reveal buttons
    $("multiSubmitWrap").classList.toggle("hidden", !(q.multiSelect && !q.noAnswer && !isAnswered));
    $("revealNoAnsWrap").classList.toggle("hidden", !(q.noAnswer && !isNoAnsRevealed));

    // Explanation section
    const showExp = isAnswered || isNoAnsRevealed;
    $("explanationSection").classList.toggle("hidden", !showExp);
    if (showExp) {
      const resBanner = $("resultBanner");
      if (q.noAnswer) {
        resBanner.className = "result-banner neutral";
        resBanner.textContent = "참고 해설 및 강의록 슬라이드";
      } else {
        const dispCorrectNums = order
          .map((origIdx, dispIdx) => (ansSet.has(origIdx) ? dispIdx + 1 : null))
          .filter((x) => x !== null)
          .join(", ");
        if (sess && sess.isCorrect) {
          resBanner.className = "result-banner ok";
          resBanner.textContent = `✓ 정답입니다! (정답: ${dispCorrectNums}번)`;
        } else {
          resBanner.className = "result-banner fail";
          resBanner.textContent = `✕ 오답입니다. (정답: ${dispCorrectNums}번)`;
        }
      }
      const isLectureVerified = q.isAiGenerated && (q.explanation || "").startsWith("[강의록 반영]");
      $("expSourceBadge").textContent = q.isAiGenerated
        ? (isLectureVerified ? "강의록 반영 해설 (2025)" : "AI 추정 해설 (2025)")
        : "원본 풀이/교수님 해설";
      $("expSourceBadge").className = q.isAiGenerated ? "badge badge-ai" : "badge";
      $("explanationText").innerHTML = formatExplanationHtml(
        q.explanation || "별도의 텍스트 해설이 없습니다. 아래 첨부 이미지를 참고하세요."
      );
      renderImageGallery($("explanationImages"), q.explanationImages || [], `${q.id} 해설/강의록 이미지`);
    }

    // Memo
    $("memoTextarea").value = userState.memos[qid] || "";
    $("memoStatus").textContent = "";

    // Footer buttons
    $("btnPrev").disabled = currentIdx <= 0;
    $("btnNext").disabled = currentIdx >= filteredIds.length - 1;
    $("btnRetryCurrent").classList.toggle("hidden", !(isAnswered || isNoAnsRevealed));
    $("btnClearWrong").classList.toggle("hidden", !isInWrongNote(qid));
    $("sourceRefText").textContent = q.sourceRef || "";
    updateMemoCollapseUI(qid);
  }

  function updateMemoCollapseUI(qid) {
    const hasMemo = Boolean((userState.memos[qid] || "").trim());
    $("memoSection").classList.toggle("is-collapsed-mobile", !memoMobileExpanded);
    $("btnToggleMemo").textContent = memoMobileExpanded
      ? "접기 ▴"
      : hasMemo
      ? "작성됨 · 펼치기 ▾"
      : "펼치기 ▾";
  }

  function renderClusterPanel(cluster, currentQid) {
    const panel = $("clusterPanel");
    if (!cluster || !clusterOpen) {
      panel.classList.add("hidden");
      return;
    }
    panel.classList.remove("hidden");
    $("clusterPanelTitle").textContent = `동일·유사 기출 (${cluster.questionIds.length}회 출제)`;
    const listEl = $("clusterList");
    listEl.innerHTML = "";
    for (const qid of cluster.questionIds) {
      const cq = getQuestionById(qid);
      if (!cq) continue;
      const cp = getProg(qid);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cluster-item" + (qid === currentQid ? " is-current" : "");

      let statusTxt = "미풀이";
      if (cq.noAnswer) statusTxt = "정답없음";
      else if (cp.lastCorrect === true) statusTxt = "정답 ✓";
      else if (cp.lastCorrect === false) statusTxt = "오답 ✕";
      if (userState.guessed[qid]) {
        statusTxt = statusTxt === "미풀이" ? "찍맞 🎲" : `${statusTxt} · 🎲`;
      }

      btn.innerHTML = `
        <span class="cluster-item-id">${cq.year} #${cq.number}</span>
        <span class="cluster-item-text">${escapeHtml(cq.question.replace(/\n/g, " "))}</span>
        <span class="cluster-item-status">${statusTxt}</span>
      `;
      btn.addEventListener("click", () => jumpToQuestionId(qid));
      listEl.appendChild(btn);
    }
  }

  function jumpToQuestionId(qid) {
    let idx = filteredIds.indexOf(qid);
    if (idx === -1) {
      // Reset filters to show all if target is hidden by current filter
      resetAllFilters();
      idx = filteredIds.indexOf(qid);
    }
    if (idx >= 0) {
      currentIdx = idx;
      memoMobileExpanded = false;
      renderQuestionGrid();
      renderCurrentQuestion();
      resetQuizColumnScroll();
    }
  }

  function renderImageGallery(container, imgs, captionPrefix) {
    container.innerHTML = "";
    const q = getQuestionById(filteredIds[currentIdx]);
    for (let i = 0; i < imgs.length; i++) {
      const src = imgs[i];
      const wrap = document.createElement("div");
      wrap.className = "thumb-wrap";
      const img = document.createElement("img");
      img.src = src;
      img.alt = `${captionPrefix} ${i + 1}`;
      const hint = document.createElement("span");
      hint.className = "thumb-zoom-hint";
      hint.textContent = "🔍 클릭 확대";
      wrap.appendChild(img);
      wrap.appendChild(hint);
      wrap.addEventListener("click", () => openLightboxForQuestion(q, src));
      container.appendChild(wrap);
    }
  }

  function handleChoiceClick(q, origIdx) {
    const qid = q.id;
    const sess = sessionAnswered[qid];
    if (q.noAnswer || (sess && sess.revealed && sess.selected && sess.selected.length > 0)) return;

    if (q.multiSelect) {
      const cur = currentSelections[qid] ? [...currentSelections[qid]] : [];
      const pos = cur.indexOf(origIdx);
      if (pos >= 0) cur.splice(pos, 1);
      else cur.push(origIdx);
      currentSelections[qid] = cur;
      renderCurrentQuestion();
    } else {
      gradeQuestion(q, [origIdx]);
    }
  }

  function gradeQuestion(q, selectedIndices) {
    if (!selectedIndices.length) return;
    const isCorrect = arraysEqualAsSet(selectedIndices, q.answers || []);
    const prev = getProg(q.id);
    sessionAnswered[q.id] = {
      selected: selectedIndices.slice(),
      isCorrect,
      revealed: true,
    };
    setProg(q.id, {
      attempts: prev.attempts + 1,
      wrongCount: isCorrect ? prev.wrongCount : prev.wrongCount + 1,
      inWrongNote: isCorrect ? false : true,
      lastSelected: selectedIndices.slice(),
      lastCorrect: isCorrect,
      revealed: true,
    });
    delete currentSelections[q.id];
    renderQuestionGrid();
    renderCurrentQuestion();
    updateCountersOnly();
  }

  function updateCountersOnly() {
    // Recompute topbar + sidebar status counts without changing filteredIds mid-question
    // (So solving a question in '미풀이' or '오답노트' lets the student read the explanation before moving on!)
    const allQs = getMergedQuestions();
    let solvedCnt = 0;
    let correctCnt = 0;
    let wrongNoteCnt = 0;
    for (const q of allQs) {
      const p = getProg(q.id);
      if (isInWrongNote(q.id)) wrongNoteCnt++;
      if (!q.noAnswer && p.attempts > 0) {
        solvedCnt++;
        if (p.lastCorrect) correctCnt++;
      }
    }
    const gradableTotal = allQs.filter((q) => !q.noAnswer).length;
    $("statSolved").textContent = `풀이 ${solvedCnt}/${gradableTotal}`;
    $("statAccuracy").textContent = solvedCnt > 0 ? `정답률 ${Math.round((correctCnt / solvedCnt) * 100)}%` : "정답률 -%";
    $("statWrongCount").textContent = `오답 ${wrongNoteCnt}`;

    const baseMatches = allQs.filter(matchesBaseFilters);
    const counts = {
      all: baseMatches.length,
      unsolved: 0,
      wrong: 0,
      weak: 0,
      guessed: 0,
      bookmarked: 0,
      frequent: 0,
    };
    for (const q of baseMatches) {
      const p = getProg(q.id);
      if (p.attempts === 0 && !p.revealed) counts.unsolved++;
      if (isInWrongNote(q.id)) counts.wrong++;
      if (p.wrongCount > 0) counts.weak++;
      if (userState.guessed[q.id]) counts.guessed++;
      if (userState.bookmarks[q.id]) counts.bookmarked++;
      if (q.clusterId) counts.frequent++;
    }
    document.querySelectorAll("#statusTabs .cnt").forEach((el) => {
      const key = el.getAttribute("data-cnt");
      el.textContent = counts[key] ?? 0;
    });

    if (currentView === "home") {
      renderHomeView();
    }
  }

  // Lightbox with Mouse-Wheel Zoom & Drag Pan
  function collectQuestionImages(q) {
    const list = [];
    (q.questionImages || []).forEach((src, i) => list.push({ src, caption: `${q.id} 문제 이미지 ${i + 1}` }));
    (q.choices || []).forEach((ch, i) => {
      if (ch.image) list.push({ src: ch.image, caption: `${q.id} 보기 ${i + 1} 이미지` });
    });
    (q.explanationImages || []).forEach((src, i) => list.push({ src, caption: `${q.id} 해설/강의록 이미지 ${i + 1}` }));
    return list;
  }

  function openLightboxForQuestion(q, targetSrc) {
    lbImages = collectQuestionImages(q);
    lbIndex = Math.max(0, lbImages.findIndex((x) => x.src === targetSrc));
    resetLightboxTransform();
    renderLightbox();
    $("lightboxModal").classList.remove("hidden");
  }

  function resetLightboxTransform() {
    lbScale = 1;
    lbPanX = 0;
    lbPanY = 0;
    applyLightboxTransform();
  }

  function applyLightboxTransform() {
    $("lightboxImg").style.transform = `translate(${lbPanX}px, ${lbPanY}px) scale(${lbScale})`;
    $("zoomLevelText").textContent = `${Math.round(lbScale * 100)}%`;
  }

  function renderLightbox() {
    const item = lbImages[lbIndex];
    if (!item) return;
    $("lightboxImg").src = item.src;
    $("lightboxCaption").textContent = `${item.caption} (${lbIndex + 1}/${lbImages.length})`;
    $("btnLbPrev").classList.toggle("hidden", lbImages.length <= 1);
    $("btnLbNext").classList.toggle("hidden", lbImages.length <= 1);
  }

  function closeLightbox() {
    $("lightboxModal").classList.add("hidden");
  }

  // Inline Editor Modal
  function openEditorModal() {
    if (!filteredIds.length) return;
    const q = getQuestionById(filteredIds[currentIdx]);
    $("editorQid").textContent = q.id;
    $("edTopic").value = String(q.topicId);
    $("edProf").value = q.professor || "";
    $("edExamProf").value = q.examProfessor || "";
    $("edQuestion").value = q.question || "";
    $("edMultiSelect").checked = Boolean(q.multiSelect);
    $("edNoAnswer").checked = Boolean(q.noAnswer);
    $("edExplanation").value = q.explanation || "";

    const container = $("edChoicesList");
    container.innerHTML = "";
    const ansSet = new Set(q.answers || []);
    (q.choices || []).forEach((ch, idx) => {
      const row = document.createElement("div");
      row.className = "ed-choice-row";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = ansSet.has(idx);
      chk.dataset.idx = String(idx);
      chk.title = "정답 여부";

      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "input";
      inp.value = ch.text || "";
      inp.placeholder = `보기 ${idx + 1}`;
      inp.dataset.idx = String(idx);

      row.appendChild(chk);
      row.appendChild(inp);
      container.appendChild(row);
    });

    $("btnEditorRestore").classList.toggle("hidden", !userEdits[q.id]);
    $("editorModal").classList.remove("hidden");
  }

  function saveEditorChanges() {
    const qid = $("editorQid").textContent;
    const base = BASE_QUESTIONS.find((q) => q.id === qid);
    if (!base) return;

    const newTopicId = Number($("edTopic").value);
    const newProf = $("edProf").value.trim();
    const newExamProf = $("edExamProf").value.trim();
    const newQuestion = $("edQuestion").value;
    const newMulti = $("edMultiSelect").checked;
    const newNoAns = $("edNoAnswer").checked;
    const newExp = $("edExplanation").value;

    const choiceInputs = $("edChoicesList").querySelectorAll('input[type="text"]');
    const choiceChecks = $("edChoicesList").querySelectorAll('input[type="checkbox"]');

    const newChoices = base.choices.map((origCh, i) => ({
      ...origCh,
      text: choiceInputs[i] ? choiceInputs[i].value : origCh.text,
    }));
    const newAnswers = [];
    choiceChecks.forEach((chk, i) => {
      if (chk.checked) newAnswers.push(i);
    });

    const newTags = (base.tags || []).filter((t) => t !== "복수정답" && t !== "영상누락/정답없음" && t !== "2026 미편성");
    if (newMulti || newAnswers.length > 1) newTags.push("복수정답");
    if (newNoAns) newTags.push("영상누락/정답없음");
    if (newTopicId === 0) newTags.push("2026 미편성");

    userEdits[qid] = {
      topicId: newTopicId,
      professor: newProf,
      examProfessor: newExamProf,
      examProfessorInferred: newExamProf === base.examProfessor ? Boolean(base.examProfessorInferred) : false,
      question: newQuestion,
      multiSelect: newMulti || newAnswers.length > 1,
      noAnswer: newNoAns,
      answers: newNoAns ? [] : newAnswers,
      choices: newChoices,
      explanation: newExp,
      tags: newTags,
    };
    saveEdits();
    $("editorModal").classList.add("hidden");
    populateDropdowns();
    rebuildFilteredList(false);
    if (currentView === "home") renderHomeView();
  }

  // Backup / Restore Modal
  function openBackupModal() {
    const progKeys = Object.keys(userState.progress);
    const wrongCnt = getMergedQuestions().filter((q) => isInWrongNote(q.id)).length;
    const guessedCnt = Object.keys(userState.guessed).length;
    const bmCnt = Object.keys(userState.bookmarks).length;
    const memoCnt = Object.values(userState.memos).filter((v) => v && v.trim()).length;
    const editCnt = Object.keys(userEdits).length;
    $("backupSummary").innerHTML = `
      <div>풀이 기록 문항: <strong>${progKeys.length}</strong></div>
      <div>현재 오답노트: <strong>${wrongCnt}</strong></div>
      <div>찍맞 문항: <strong>${guessedCnt}</strong></div>
      <div>북마크 문항: <strong>${bmCnt}</strong></div>
      <div>작성한 메모: <strong>${memoCnt}</strong></div>
      <div>편집된 문항: <strong>${editCnt}</strong></div>
    `;
    $("backupModal").classList.remove("hidden");
    refreshOfflineStatus();
  }

  function exportJsonBackup() {
    const payload = {
      app: "icm-quiz",
      appVersion: APP_VERSION,
      version: 1,
      exportedAt: new Date().toISOString(),
      userState,
      userEdits,
      prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `icm-quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJsonBackup(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || parsed.app !== "icm-quiz") {
          alert("올바른 ICM 퀴즈 백업 JSON 파일이 아닙니다.");
          return;
        }
        if (parsed.userState) {
          userState = { progress: {}, bookmarks: {}, guessed: {}, memos: {}, ...parsed.userState };
        }
        if (parsed.userEdits) userEdits = parsed.userEdits;
        if (parsed.prefs) prefs = { ...prefs, ...parsed.prefs };
        saveState();
        saveEdits();
        savePrefs();
        applyTheme(prefs.theme);
        $("chkShuffleChoices").checked = prefs.shuffleChoices;
        updateOrderBtnUI();
        populateDropdowns();
        resetQuizSession();
        rebuildFilteredList(false);
        if (currentView === "home") renderHomeView();
        $("backupModal").classList.add("hidden");
        alert("백업을 성공적으로 불러왔습니다.");
      } catch {
        alert("JSON 파일을 읽는 중 오류가 발생했습니다.");
      }
    };
    reader.readAsText(file);
  }

  function resetAllFilters() {
    filters.search = "";
    filters.status = "all";
    filters.year = "all";
    filters.topicId = "all";
    filters.professor = "all";
    filters.includedTags = new Set(["영상누락/정답없음", "복수정답", "AI 추정", "2026 미편성"]);

    syncFilterControlsFromState();
    rebuildFilteredList(true);
  }

  function closeMobileSidebar() {
    $("sidebar").classList.remove("mobile-open");
    $("sidebarBackdrop").classList.add("hidden");
  }

  function bindEvents() {
    // Browser Back / Forward (mouse side button support)
    window.addEventListener("popstate", (e) => {
      const targetView = (e.state && e.state.view) || (window.location.hash === "#quiz" ? "quiz" : "home");
      if (targetView === "quiz") {
        if (e.state && e.state.filters) {
          restoreFiltersSnapshot(e.state.filters);
        }
        showQuizView({ fromPopstate: true });
        rebuildFilteredList(true);
      } else {
        showHomeView({ fromPopstate: true });
      }
    });

    // Home navigation
    $("btnBackHome").addEventListener("click", () => showHomeView());
    $("btnContextHome").addEventListener("click", () => showHomeView());
    $("btnBrandHome").addEventListener("click", () => showHomeView());
    $("btnBrandHome").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        showHomeView();
      }
    });

    // Home quick-start actions
    $("homeQuickAll").addEventListener("click", () => enterQuizWithFilter({ status: "all" }));
    $("homeQuickUnsolved").addEventListener("click", () => enterQuizWithFilter({ status: "unsolved" }));
    $("homeQuickWrong").addEventListener("click", () => enterQuizWithFilter({ status: "wrong" }));
    $("homeQuickGuessed").addEventListener("click", () => enterQuizWithFilter({ status: "guessed" }));
    $("homeQuickBookmarked").addEventListener("click", () => enterQuizWithFilter({ status: "bookmarked" }));
    $("homeQuickFrequent").addEventListener("click", () => enterQuizWithFilter({ status: "frequent" }));

    // Home tabs & search
    $("homeTabRow").addEventListener("click", (e) => {
      const btn = e.target.closest(".home-tab");
      if (!btn) return;
      homeTab = btn.dataset.homeTab;
      document.querySelectorAll("#homeTabRow .home-tab").forEach((b) => b.classList.toggle("active", b === btn));
      renderHomeView();
    });
    $("homeSearchInput").addEventListener("input", (e) => {
      homeSearch = e.target.value;
      renderHomeView();
    });
    $("btnHomeResetSearch").addEventListener("click", () => {
      homeSearch = "";
      $("homeSearchInput").value = "";
      renderHomeView();
    });
    $("homeMatrixWrap").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || btn.disabled) return;
      if (btn.dataset.matrixAll) {
        enterQuizWithFilter({ status: "all" });
        return;
      }
      const tid = btn.dataset.matrixTopic;
      const yr = btn.dataset.matrixYear;
      if (tid || yr) {
        enterQuizWithFilter({
          topicId: tid || "all",
          year: yr || "all",
        });
      }
    });

    // Sidebar toggle
    $("btnToggleSidebar").addEventListener("click", () => {
      if (isCompactViewport()) {
        const opening = !$("sidebar").classList.contains("mobile-open");
        $("sidebar").classList.toggle("mobile-open", opening);
        $("sidebarBackdrop").classList.toggle("hidden", !opening);
      } else {
        prefs.sidebarOpen = !prefs.sidebarOpen;
        $("sidebar").classList.toggle("collapsed", !prefs.sidebarOpen);
        savePrefs();
      }
    });
    $("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    // Theme toggle
    $("btnThemeToggle").addEventListener("click", () => {
      prefs.theme = prefs.theme === "dark" ? "light" : "dark";
      applyTheme(prefs.theme);
      savePrefs();
    });

    // Choice shuffle toggle
    $("chkShuffleChoices").addEventListener("change", (e) => {
      prefs.shuffleChoices = e.target.checked;
      choicePerms = {};
      savePrefs();
      renderCurrentQuestion();
    });

    // Question order toggle
    $("btnOrderToggle").addEventListener("click", () => {
      prefs.randomOrder = !prefs.randomOrder;
      if (prefs.randomOrder) randomSeedOrder = [];
      savePrefs();
      updateOrderBtnUI();
      rebuildFilteredList(true);
    });
    $("btnReshuffle").addEventListener("click", () => {
      randomSeedOrder = [];
      rebuildFilteredList(true);
    });

    // Search
    let searchTimer = null;
    $("searchInput").addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        filters.search = e.target.value;
        rebuildFilteredList(true);
      }, 160);
    });

    // Status tabs
    $("statusTabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".status-btn");
      if (!btn) return;
      filters.status = btn.dataset.status;
      document.querySelectorAll("#statusTabs .status-btn").forEach((b) => b.classList.toggle("active", b === btn));
      rebuildFilteredList(true);
    });

    // Year chips
    $("yearFilterRow").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      filters.year = btn.dataset.year;
      document.querySelectorAll("#yearFilterRow .chip").forEach((b) => b.classList.toggle("active", b === btn));
      rebuildFilteredList(true);
    });

    // Topic & Prof selects
    $("topicSelect").addEventListener("change", (e) => {
      filters.topicId = e.target.value;
      rebuildFilteredList(true);
    });
    $("profSelect").addEventListener("change", (e) => {
      filters.professor = e.target.value;
      rebuildFilteredList(true);
    });

    // Special tags
    $("specialTagFilters").addEventListener("change", (e) => {
      const chk = e.target;
      if (!chk.dataset.tag) return;
      if (chk.checked) filters.includedTags.add(chk.dataset.tag);
      else filters.includedTags.delete(chk.dataset.tag);
      rebuildFilteredList(true);
    });

    $("btnResetFilters").addEventListener("click", resetAllFilters);
    $("btnEmptyReset").addEventListener("click", resetAllFilters);

    // Card actions
    $("btnGuessed").addEventListener("click", () => {
      if (!filteredIds.length) return;
      const qid = filteredIds[currentIdx];
      if (userState.guessed[qid]) delete userState.guessed[qid];
      else userState.guessed[qid] = true;
      saveState();
      renderQuestionGrid();
      updateCountersOnly();
      renderCurrentQuestion();
    });

    $("btnBookmark").addEventListener("click", () => {
      if (!filteredIds.length) return;
      const qid = filteredIds[currentIdx];
      if (userState.bookmarks[qid]) delete userState.bookmarks[qid];
      else userState.bookmarks[qid] = true;
      saveState();
      renderQuestionGrid();
      updateCountersOnly();
      renderCurrentQuestion();
    });

    $("btnClusterToggle").addEventListener("click", () => {
      clusterOpen = !clusterOpen;
      renderCurrentQuestion();
    });
    $("btnCloseCluster").addEventListener("click", () => {
      clusterOpen = false;
      renderCurrentQuestion();
    });

    $("btnSubmitMulti").addEventListener("click", () => {
      const q = getQuestionById(filteredIds[currentIdx]);
      const sel = currentSelections[q.id] || [];
      if (!sel.length) {
        alert("하나 이상의 보기를 선택하세요.");
        return;
      }
      gradeQuestion(q, sel);
    });

    $("btnRevealNoAns").addEventListener("click", () => {
      const q = getQuestionById(filteredIds[currentIdx]);
      sessionAnswered[q.id] = {
        selected: [],
        isCorrect: null,
        revealed: true,
      };
      setProg(q.id, { revealed: true });
      updateCountersOnly();
      renderCurrentQuestion();
    });

    $("btnRetryCurrent").addEventListener("click", () => {
      const q = getQuestionById(filteredIds[currentIdx]);
      delete sessionAnswered[q.id];
      delete choicePerms[q.id];
      delete currentSelections[q.id];
      renderCurrentQuestion();
    });

    $("btnClearWrong").addEventListener("click", () => {
      const qid = filteredIds[currentIdx];
      setProg(qid, { inWrongNote: false });
      if (userState.guessed[qid]) {
        delete userState.guessed[qid];
        saveState();
      }
      renderQuestionGrid();
      updateCountersOnly();
      renderCurrentQuestion();
    });

    $("btnPrev").addEventListener("click", () => {
      if (currentIdx > 0) {
        currentIdx--;
        clusterOpen = false;
        memoMobileExpanded = false;
        renderQuestionGrid();
        renderCurrentQuestion();
        resetQuizColumnScroll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    $("btnNext").addEventListener("click", () => {
      if (currentIdx < filteredIds.length - 1) {
        currentIdx++;
        clusterOpen = false;
        memoMobileExpanded = false;
        renderQuestionGrid();
        renderCurrentQuestion();
        resetQuizColumnScroll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    $("btnToggleMemo").addEventListener("click", () => {
      if (!filteredIds.length) return;
      memoMobileExpanded = !memoMobileExpanded;
      updateMemoCollapseUI(filteredIds[currentIdx]);
      if (memoMobileExpanded) {
        $("memoTextarea").focus();
      }
    });

    // Memo auto-save
    let memoTimer = null;
    $("memoTextarea").addEventListener("input", (e) => {
      if (!filteredIds.length) return;
      const qid = filteredIds[currentIdx];
      userState.memos[qid] = e.target.value;
      clearTimeout(memoTimer);
      memoTimer = setTimeout(() => {
        saveState();
        $("memoStatus").textContent = "자동 저장됨";
      }, 250);
    });

    // Editor modal
    $("btnEditQuestion").addEventListener("click", openEditorModal);
    $("btnEditorSave").addEventListener("click", saveEditorChanges);
    $("btnEditorRestore").addEventListener("click", () => {
      const qid = $("editorQid").textContent;
      if (confirm("이 문항의 수정 내역을 삭제하고 원본으로 되돌리시겠습니까?")) {
        delete userEdits[qid];
        saveEdits();
        $("editorModal").classList.add("hidden");
        populateDropdowns();
        rebuildFilteredList(false);
        if (currentView === "home") renderHomeView();
      }
    });

    // Backup & Shortcuts modals
    $("btnOpenBackup").addEventListener("click", openBackupModal);
    $("btnHomeOffline").addEventListener("click", openBackupModal);
    $("btnOfflineSync").addEventListener("click", syncAllOfflineAssets);
    $("btnOfflineClear").addEventListener("click", clearOfflineMediaCache);
    window.addEventListener("online", refreshOfflineStatus);
    window.addEventListener("offline", refreshOfflineStatus);
    $("btnExportJson").addEventListener("click", exportJsonBackup);
    $("inputImportJson").addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        importJsonBackup(e.target.files[0]);
        e.target.value = "";
      }
    });
    $("btnResetProgressOnly").addEventListener("click", () => {
      if (confirm("풀이 기록, 오답노트, 찍맞, 북마크를 모두 초기화할까요? (개인 메모와 문항 편집은 유지됩니다)")) {
        userState.progress = {};
        userState.bookmarks = {};
        userState.guessed = {};
        saveState();
        resetQuizSession();
        $("backupModal").classList.add("hidden");
        rebuildFilteredList(true);
        if (currentView === "home") renderHomeView();
      }
    });
    $("btnResetAllUserData").addEventListener("click", () => {
      if (confirm("풀이 기록, 오답노트, 찍맞, 북마크, 개인 메모, 문항 편집을 전부 삭제하고 초기화할까요?")) {
        userState = { progress: {}, bookmarks: {}, guessed: {}, memos: {} };
        userEdits = {};
        saveState();
        saveEdits();
        resetQuizSession();
        $("backupModal").classList.add("hidden");
        populateDropdowns();
        rebuildFilteredList(true);
        if (currentView === "home") renderHomeView();
      }
    });

    $("btnOpenShortcuts").addEventListener("click", () => $("shortcutsModal").classList.remove("hidden"));

    $("btnOpenChangelog").addEventListener("click", (e) => {
      e.stopPropagation();
      openChangelogModal();
    });
    $("btnOpenChangelog").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.stopPropagation();
      }
    });
    $("appVersionBadge").addEventListener("click", (e) => {
      if (currentView === "home") {
        e.stopPropagation();
        openChangelogModal();
      }
    });

    document.querySelectorAll(".modal-close").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-close");
        if (target) $(target).classList.add("hidden");
      });
    });
    document.querySelectorAll(".modal").forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.add("hidden");
      });
    });

    // Lightbox controls (Mouse wheel zoom + pan + prev/next)
    $("btnLbClose").addEventListener("click", closeLightbox);
    $("btnZoomIn").addEventListener("click", () => {
      lbScale = Math.min(5, +(lbScale + 0.25).toFixed(2));
      applyLightboxTransform();
    });
    $("btnZoomOut").addEventListener("click", () => {
      lbScale = Math.max(0.5, +(lbScale - 0.25).toFixed(2));
      applyLightboxTransform();
    });
    $("btnZoomReset").addEventListener("click", resetLightboxTransform);
    $("btnLbPrev").addEventListener("click", () => {
      if (lbImages.length > 1) {
        lbIndex = (lbIndex - 1 + lbImages.length) % lbImages.length;
        resetLightboxTransform();
        renderLightbox();
      }
    });
    $("btnLbNext").addEventListener("click", () => {
      if (lbImages.length > 1) {
        lbIndex = (lbIndex + 1) % lbImages.length;
        resetLightboxTransform();
        renderLightbox();
      }
    });

    const vp = $("lightboxViewport");
    vp.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.18 : -0.18;
      lbScale = Math.min(5, Math.max(0.5, +(lbScale + delta).toFixed(2)));
      applyLightboxTransform();
    }, { passive: false });

    vp.addEventListener("dblclick", () => {
      if (lbScale === 1) lbScale = 2;
      else resetLightboxTransform();
      applyLightboxTransform();
    });

    vp.addEventListener("mousedown", (e) => {
      if (e.target === vp && lbScale === 1) {
        closeLightbox();
        return;
      }
      lbDragging = true;
      vp.classList.add("dragging");
      lbDragStart = { x: e.clientX - lbPanX, y: e.clientY - lbPanY };
    });
    window.addEventListener("mousemove", (e) => {
      if (!lbDragging) return;
      lbPanX = e.clientX - lbDragStart.x;
      lbPanY = e.clientY - lbDragStart.y;
      applyLightboxTransform();
    });
    window.addEventListener("mouseup", () => {
      lbDragging = false;
      vp.classList.remove("dragging");
    });

    // Global Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      const lbOpen = !$("lightboxModal").classList.contains("hidden");
      const anyModalOpen = Array.from(document.querySelectorAll(".modal")).some((m) => !m.classList.contains("hidden"));

      if (e.key === "Escape") {
        if (lbOpen) closeLightbox();
        document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
        return;
      }

      if (lbOpen) {
        if (e.key === "ArrowLeft") $("btnLbPrev").click();
        else if (e.key === "ArrowRight") $("btnLbNext").click();
        return;
      }
      if (anyModalOpen) return;

      const tag = document.activeElement ? document.activeElement.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "?") {
        e.preventDefault();
        $("shortcutsModal").classList.remove("hidden");
        return;
      }
      if (currentView !== "quiz") return;
      if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        showHomeView();
        return;
      }
      if (!filteredIds.length) return;

      const q = getQuestionById(filteredIds[currentIdx]);
      const sess = sessionAnswered[q.id];
      const isAnswered = !q.noAnswer && Boolean(sess && sess.revealed && sess.selected && sess.selected.length > 0);
      const isNoAnsRevealed = q.noAnswer && Boolean(sess && sess.revealed);

      if (e.key >= "1" && e.key <= "5") {
        const dispIdx = Number(e.key) - 1;
        const order = getChoiceOrder(q);
        if (dispIdx < order.length) {
          e.preventDefault();
          handleChoiceClick(q, order[dispIdx]);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (q.multiSelect && !q.noAnswer && !isAnswered) {
          $("btnSubmitMulti").click();
        } else if (q.noAnswer && !isNoAnsRevealed) {
          $("btnRevealNoAns").click();
        } else if (currentIdx < filteredIds.length - 1) {
          $("btnNext").click();
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        $("btnPrev").click();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        $("btnNext").click();
      } else if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        $("btnBookmark").click();
      } else if (e.key.toLowerCase() === "g") {
        e.preventDefault();
        $("btnGuessed").click();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        memoMobileExpanded = true;
        updateMemoCollapseUI(q.id);
        $("memoTextarea").focus();
      }
    });
  }

  function renderChangelog() {
    $("changelogHeaderVer").textContent = APP_VERSION;
    const list = $("changelogList");
    list.innerHTML = PATCH_NOTES.map((item) => {
      const isLatest = item.version === APP_VERSION;
      return `
        <li class="changelog-item${isLatest ? " is-latest" : ""}">
          <div class="changelog-head">
            <span class="changelog-ver">${escapeHtml(item.version)}</span>
            ${isLatest ? `<span class="changelog-latest-tag">최신</span>` : ""}
            <span class="changelog-title">${escapeHtml(item.title)}</span>
          </div>
          <p class="changelog-desc">${escapeHtml(item.desc)}</p>
        </li>
      `;
    }).join("");
  }

  function openChangelogModal() {
    renderChangelog();
    $("changelogModal").classList.remove("hidden");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatExplanationHtml(str) {
    let html = escapeHtml(str || "");
    html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    html = html.replace(/\*\*([^\n]+?)\*\*/g, "<strong>$1</strong>");
    return html;
  }

  init();
})();
