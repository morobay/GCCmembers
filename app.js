/* =========================================================
   과천영광교회 교적 관리 앱 - 1단계 (보안 로그인 + 교인 탭)
   ========================================================= */

(function () {
  'use strict';

  var STORAGE_KEYS = {
    SCRIPT_URL: 'gyg_script_url',
    TOKEN: 'gyg_auth_token',
    USER: 'gyg_auth_user',
    MEMBERS_CACHE: 'gyg_members_cache',
    MEMOS_CACHE: 'gyg_memos_cache',
    MEMBERS_HASH: 'gyg_members_hash',
    MEMOS_HASH: 'gyg_memos_hash',
    LAST_SYNC: 'gyg_last_sync',
    THEME: 'gyg_theme'
  };

  var THEME_COLORS = {
    classic: '#27375c',
    fresh: '#2563eb',
    sky: '#0284c7',
    sun: '#d97706'
  };

  var MEMO_PAGE_SIZE = 5;

  var CHOSUNG = [
    'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
    'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
  ];

  var state = {
    scriptUrl: '',
    token: '',
    user: null,
    members: [],
    memos: [],
    users: [],
    membersHash: '',
    memosHash: '',
    currentTab: 'today',
    showAllMembers: false,
    statusFilter: '전체',
    searchQuery: '',
    todaySearchQuery: '',
    memoTab: '메모',
    memoVisibleCount: MEMO_PAGE_SIZE,
    selectedMemberId: null,
    familySelection: {}, // { memberId: relationString }
    deferredInstallPrompt: null
  };

  /* -------------------- DOM 요소 -------------------- */
  var els = {};

  function cacheElements() {
    els.churchTitle = document.getElementById('churchTitle');
    els.headerActions = document.getElementById('headerActions');
    els.btnQuickRefresh = document.getElementById('btnQuickRefresh');

    els.loginView = document.getElementById('loginView');
    els.appView = document.getElementById('appView');
    els.bottomNav = document.getElementById('bottomNav');

    els.loginForm = document.getElementById('loginForm');
    els.scriptUrlGroup = document.getElementById('scriptUrlGroup');
    els.inputScriptUrl = document.getElementById('inputScriptUrl');
    els.inputEmail = document.getElementById('inputEmail');
    els.inputPassword = document.getElementById('inputPassword');
    els.loginError = document.getElementById('loginError');
    els.btnLoginSubmit = document.getElementById('btnLoginSubmit');

    els.memberSearchInput = document.getElementById('memberSearchInput');
    els.btnClearSearch = document.getElementById('btnClearSearch');
    els.btnToggleAllMembers = document.getElementById('btnToggleAllMembers');
    els.btnOpenFamilyModal = document.getElementById('btnOpenFamilyModal');
    els.btnAddMember = document.getElementById('btnAddMember');
    els.memberListTitle = document.getElementById('memberListTitle');
    els.memberListCount = document.getElementById('memberListCount');
    els.statusFilterRow = document.getElementById('statusFilterRow');
    els.memberLoading = document.getElementById('memberLoading');
    els.memberList = document.getElementById('memberList');

    els.settingsUserName = document.getElementById('settingsUserName');
    els.settingsUserRole = document.getElementById('settingsUserRole');
    els.settingsUserEmail = document.getElementById('settingsUserEmail');
    els.syncStatusText = document.getElementById('syncStatusText');
    els.btnSettingsRefresh = document.getElementById('btnSettingsRefresh');
    els.btnOpenUserMgmt = document.getElementById('btnOpenUserMgmt');
    els.themeGrid = document.getElementById('themeGrid');
    els.btnInstallPwa = document.getElementById('btnInstallPwa');
    els.btnLogout = document.getElementById('btnLogout');

    els.userMgmtModal = document.getElementById('userMgmtModal');
    els.userAdminNotice = document.getElementById('userAdminNotice');
    els.userAddForm = document.getElementById('userAddForm');
    els.uEmail = document.getElementById('uEmail');
    els.uName = document.getElementById('uName');
    els.uRole = document.getElementById('uRole');
    els.userFormError = document.getElementById('userFormError');
    els.btnSaveUser = document.getElementById('btnSaveUser');
    els.userListLoading = document.getElementById('userListLoading');
    els.userList = document.getElementById('userList');

    els.todayDateText = document.getElementById('todayDateText');
    els.todaySearchInput = document.getElementById('todaySearchInput');
    els.btnClearTodaySearch = document.getElementById('btnClearTodaySearch');
    els.todaySearchResults = document.getElementById('todaySearchResults');
    els.memoForm = document.getElementById('memoForm');
    els.memoContentInput = document.getElementById('memoContentInput');
    els.btnAddMemo = document.getElementById('btnAddMemo');
    els.memoLoading = document.getElementById('memoLoading');
    els.memoList = document.getElementById('memoList');
    els.btnMemoMore = document.getElementById('btnMemoMore');

    els.memberDetailModal = document.getElementById('memberDetailModal');
    els.detailName = document.getElementById('detailName');
    els.memberDetailBody = document.getElementById('memberDetailBody');
    els.btnEditMember = document.getElementById('btnEditMember');
    els.btnDeleteMember = document.getElementById('btnDeleteMember');

    els.memberFormModal = document.getElementById('memberFormModal');
    els.memberFormTitle = document.getElementById('memberFormTitle');
    els.memberForm = document.getElementById('memberForm');
    els.memberFormError = document.getElementById('memberFormError');
    els.btnSaveMember = document.getElementById('btnSaveMember');

    els.familyModal = document.getElementById('familyModal');
    els.familyForm = document.getElementById('familyForm');
    els.familyIdMode = document.getElementById('familyIdMode');
    els.familySearchInput = document.getElementById('familySearchInput');
    els.familyCandidateList = document.getElementById('familyCandidateList');
    els.familySelectedCount = document.getElementById('familySelectedCount');
    els.familySelectedList = document.getElementById('familySelectedList');
    els.familyFormError = document.getElementById('familyFormError');
    els.btnSaveFamily = document.getElementById('btnSaveFamily');

    els.toast = document.getElementById('toast');
  }

  /* -------------------- 초기화 -------------------- */
  function init() {
    cacheElements();

    var cfg = window.APP_CONFIG || {};
    if (cfg.CHURCH_NAME) {
      els.churchTitle.textContent = cfg.CHURCH_NAME;
    }

    // 저장된 화면 스타일 적용 (기본: 하늘)
    var savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'sky';
    applyTheme(savedTheme, false);

    // 안드로이드 크롬 등 홈 화면 설치 버튼 지원
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      if (els.btnInstallPwa) els.btnInstallPwa.hidden = false;
    });

    window.addEventListener('appinstalled', function () {
      state.deferredInstallPrompt = null;
      if (els.btnInstallPwa) els.btnInstallPwa.hidden = true;
      showToast('홈 화면에 앱이 설치되었습니다!');
    });

    var savedUrl = localStorage.getItem(STORAGE_KEYS.SCRIPT_URL) || '';
    state.scriptUrl = (cfg.SCRIPT_URL || savedUrl || '').trim();

    if (cfg.SCRIPT_URL) {
      els.scriptUrlGroup.hidden = true;
    } else if (savedUrl) {
      els.inputScriptUrl.value = savedUrl;
    }

    bindEvents();

    // 저장된 로그인 세션 확인
    var token = localStorage.getItem(STORAGE_KEYS.TOKEN) || '';
    var userRaw = localStorage.getItem(STORAGE_KEYS.USER);
    if (token && userRaw && state.scriptUrl) {
      try {
        state.token = token;
        state.user = JSON.parse(userRaw);
        enterApp();
        return;
      } catch (e) {
        clearAllLocalData();
      }
    }

    showLoginView();
  }

  /* -------------------- 이벤트 연결 -------------------- */
  function bindEvents() {
    els.loginForm.addEventListener('submit', handleLoginSubmit);
    els.btnLogout.addEventListener('click', handleLogout);
    els.btnQuickRefresh.addEventListener('click', function () {
      syncAllData(true, true);
    });
    els.btnSettingsRefresh.addEventListener('click', function () {
      syncAllData(true, true);
    });

    // 설정 탭 - 화면 스타일 선택
    els.themeGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.theme-option');
      if (!btn) return;
      applyTheme(btn.dataset.themeChoice, true);
    });

    // 설정 탭 - 사용자 관리 & PWA 설치 버튼
    els.btnOpenUserMgmt.addEventListener('click', openUserMgmtModal);
    els.userAddForm.addEventListener('submit', handleSaveUser);
    els.btnInstallPwa.addEventListener('click', handleInstallPwa);

    // 오늘 탭 - 교인 빠르게 찾기
    els.todaySearchInput.addEventListener('input', function () {
      state.todaySearchQuery = els.todaySearchInput.value.trim();
      els.btnClearTodaySearch.hidden = !state.todaySearchQuery;
      renderTodaySearchResults();
    });

    els.btnClearTodaySearch.addEventListener('click', function () {
      els.todaySearchInput.value = '';
      state.todaySearchQuery = '';
      els.btnClearTodaySearch.hidden = true;
      renderTodaySearchResults();
      els.todaySearchInput.focus();
    });

    // 오늘 탭 - 메모장 세 갈래 탭
    document.querySelectorAll('.memo-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.memoTab = btn.dataset.memoType;
        state.memoVisibleCount = MEMO_PAGE_SIZE;
        document.querySelectorAll('.memo-tab').forEach(function (t) {
          var active = t === btn;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        updateMemoPlaceholder();
        renderMemoList();
      });
    });

    // 오늘 탭 - 메모 쓰기 & 더보기
    els.memoForm.addEventListener('submit', handleAddMemo);
    els.btnMemoMore.addEventListener('click', function () {
      state.memoVisibleCount += MEMO_PAGE_SIZE;
      renderMemoList();
    });

    // 하단 탭 이동
    var navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.tab);
      });
    });

    // 교인 검색
    els.memberSearchInput.addEventListener('input', function () {
      state.searchQuery = els.memberSearchInput.value.trim();
      els.btnClearSearch.hidden = !state.searchQuery;
      renderMemberList();
    });

    els.btnClearSearch.addEventListener('click', function () {
      els.memberSearchInput.value = '';
      state.searchQuery = '';
      els.btnClearSearch.hidden = true;
      renderMemberList();
      els.memberSearchInput.focus();
    });

    // 전체 명단 토글
    els.btnToggleAllMembers.addEventListener('click', function () {
      state.showAllMembers = !state.showAllMembers;
      els.btnToggleAllMembers.classList.toggle('active', state.showAllMembers);
      els.btnToggleAllMembers.textContent = state.showAllMembers ? '최근 등록 보기' : '전체 명단';
      renderMemberList();
    });

    // 상태 필터 칩
    els.statusFilterRow.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.statusFilter = chip.dataset.status;
      els.statusFilterRow.querySelectorAll('.chip').forEach(function (c) {
        c.classList.toggle('active', c === chip);
      });
      renderMemberList();
    });

    // 교인 추가 / 가족 등록 버튼
    els.btnAddMember.addEventListener('click', function () {
      openMemberFormModal(null);
    });
    els.btnOpenFamilyModal.addEventListener('click', openFamilyModal);

    // 상세 모달 수정 / 삭제
    els.btnEditMember.addEventListener('click', function () {
      var member = findMemberById(state.selectedMemberId);
      if (!member) return;
      closeModal('memberDetailModal');
      openMemberFormModal(member);
    });

    els.btnDeleteMember.addEventListener('click', handleDeleteMember);

    // 교인 저장 폼
    els.memberForm.addEventListener('submit', handleSaveMember);

    // 가족 등록 모달
    els.familySearchInput.addEventListener('input', renderFamilyCandidates);
    els.familyForm.addEventListener('submit', handleSaveFamily);

    // 모달 닫기 버튼 및 바깥 영역 클릭
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(btn.dataset.closeModal);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) {
          backdrop.hidden = true;
        }
      });
    });
  }

  /* -------------------- 화면 전환 -------------------- */
  function showLoginView() {
    els.loginView.hidden = false;
    els.appView.hidden = true;
    els.bottomNav.hidden = true;
    els.headerActions.hidden = true;
  }

  function enterApp() {
    els.loginView.hidden = true;
    els.appView.hidden = false;
    els.bottomNav.hidden = false;
    els.headerActions.hidden = false;

    renderTodayDate();
    updateMemoPlaceholder();
    updateSettingsUserInfo();
    switchTab('today');

    // 빠른 화면: 기기에 저장된 데이터를 먼저 즉시 보여 준 뒤, 뒤에서 바뀐 것만 가져옵니다.
    var hasCache = loadFromLocalCache();
    if (hasCache) {
      renderMemberList();
      renderTodaySearchResults();
      renderMemoList();
      updateSyncStatusText();
    }
    syncAllData(false, false);
  }

  function switchTab(tabName) {
    state.currentTab = tabName;
    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      panel.hidden = panel.id !== 'tab-' + tabName;
    });
    document.querySelectorAll('.nav-item').forEach(function (item) {
      item.classList.toggle('active', item.dataset.tab === tabName);
    });
  }

  function updateSettingsUserInfo() {
    if (!state.user) return;
    els.settingsUserName.textContent = state.user.이름 || '사용자';
    els.settingsUserRole.textContent = state.user.권한 || '일반';
    els.settingsUserEmail.textContent = state.user.이메일 || '';
  }

  /* -------------------- 서버 통신 (CORS 막힘 방지) -------------------- */
  function apiPost(payload) {
    if (!state.scriptUrl) {
      return Promise.reject(new Error('연결 주소(구글 앱스 스크립트 웹 앱 URL)가 설정되지 않았습니다.'));
    }

    return fetch(state.scriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('서버 응답 오류 (' + res.status + ')');
        }
        return res.json();
      })
      .then(function (data) {
        if (!data.ok) {
          if (data.code === 'UNAUTHORIZED') {
            clearAllLocalData();
            showLoginView();
          }
          throw new Error(data.error || '요청을 처리하지 못했습니다.');
        }
        return data;
      });
  }

  /* -------------------- 로그인 / 로그아웃 -------------------- */
  function handleLoginSubmit(e) {
    e.preventDefault();
    els.loginError.hidden = true;

    var cfgUrl = (window.APP_CONFIG && window.APP_CONFIG.SCRIPT_URL) || '';
    var inputUrl = els.inputScriptUrl.value.trim();
    var scriptUrl = (cfgUrl || inputUrl).trim();
    var email = els.inputEmail.value.trim();
    var password = els.inputPassword.value;

    if (!scriptUrl) {
      showLoginError('구글 앱스 스크립트 웹 앱 주소를 입력해 주세요.');
      return;
    }
    if (!email || !password) {
      showLoginError('이메일과 교회 비밀번호를 모두 입력해 주세요.');
      return;
    }

    state.scriptUrl = scriptUrl;
    els.btnLoginSubmit.disabled = true;
    els.btnLoginSubmit.textContent = '확인하는 중...';

    apiPost({ action: 'login', email: email, password: password })
      .then(function (data) {
        state.token = data.token;
        state.user = data.user;

        if (!cfgUrl) {
          localStorage.setItem(STORAGE_KEYS.SCRIPT_URL, scriptUrl);
        }
        localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));

        els.inputPassword.value = '';
        enterApp();
        showToast((data.user.이름 || '목사님') + '님, 환영합니다!');
      })
      .catch(function (err) {
        showLoginError(err.message || '로그인에 실패했습니다. 연결 주소와 비밀번호를 확인해 주세요.');
      })
      .finally(function () {
        els.btnLoginSubmit.disabled = false;
        els.btnLoginSubmit.textContent = '들어가기';
      });
  }

  function showLoginError(msg) {
    els.loginError.textContent = msg;
    els.loginError.hidden = false;
  }

  function handleLogout() {
    if (!confirm('로그아웃하시겠습니까?\n이 기기에 저장된 교인 정보도 모두 지워집니다.')) {
      return;
    }
    clearAllLocalData();
    showLoginView();
    showToast('로그아웃되어 기기 내 교인 정보가 모두 삭제되었습니다.');
  }

  function clearAllLocalData() {
    state.token = '';
    state.user = null;
    state.members = [];
    state.memos = [];
    state.users = [];
    state.membersHash = '';
    state.memosHash = '';
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS_CACHE);
    localStorage.removeItem(STORAGE_KEYS.MEMOS_CACHE);
    localStorage.removeItem(STORAGE_KEYS.MEMBERS_HASH);
    localStorage.removeItem(STORAGE_KEYS.MEMOS_HASH);
    localStorage.removeItem(STORAGE_KEYS.LAST_SYNC);
  }

  /* -------------------- 3단계: 빠른 화면 (로컬 캐시 + 변경분 동기화) -------------------- */
  function loadFromLocalCache() {
    try {
      var mRaw = localStorage.getItem(STORAGE_KEYS.MEMBERS_CACHE);
      var memoRaw = localStorage.getItem(STORAGE_KEYS.MEMOS_CACHE);
      if (!mRaw && !memoRaw) return false;

      state.members = mRaw ? JSON.parse(mRaw) : [];
      state.memos = memoRaw ? JSON.parse(memoRaw) : [];
      state.membersHash = localStorage.getItem(STORAGE_KEYS.MEMBERS_HASH) || '';
      state.memosHash = localStorage.getItem(STORAGE_KEYS.MEMOS_HASH) || '';
      return true;
    } catch (e) {
      return false;
    }
  }

  function saveMembersCache() {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMBERS_CACHE, JSON.stringify(state.members));
      if (state.membersHash) {
        localStorage.setItem(STORAGE_KEYS.MEMBERS_HASH, state.membersHash);
      }
    } catch (e) { /* 저장 공간 부족 시 무시 */ }
  }

  function saveMemosCache() {
    try {
      localStorage.setItem(STORAGE_KEYS.MEMOS_CACHE, JSON.stringify(state.memos));
      if (state.memosHash) {
        localStorage.setItem(STORAGE_KEYS.MEMOS_HASH, state.memosHash);
      }
    } catch (e) { /* 저장 공간 부족 시 무시 */ }
  }

  function updateSyncStatusText(customText) {
    if (!els.syncStatusText) return;
    if (customText) {
      els.syncStatusText.textContent = customText;
      return;
    }
    var last = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
    els.syncStatusText.textContent = last ? '마지막 새로 고침: ' + last : '아직 동기화되지 않음';
  }

  function formatCurrentTimeLabel() {
    var d = new Date();
    var h = d.getHours();
    var ampm = h < 12 ? '오전' : '오후';
    var h12 = h % 12 || 12;
    var min = String(d.getMinutes()).padStart(2, '0');
    return ampm + ' ' + h12 + ':' + min;
  }

  function syncAllData(forceFull, showDoneToast) {
    var hasLocal = state.members.length > 0 || state.memos.length > 0;
    if (!hasLocal) {
      els.memberLoading.hidden = false;
      els.memoLoading.hidden = false;
    }
    updateSyncStatusText('바뀐 내용을 확인하는 중...');

    apiPost({
      action: 'syncAll',
      token: state.token,
      membersHash: forceFull ? '' : state.membersHash,
      memosHash: forceFull ? '' : state.memosHash
    })
      .then(function (data) {
        var updatedAnything = false;

        if (data.user) {
          state.user = data.user;
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
          updateSettingsUserInfo();
        }

        if (data.membersChanged && Array.isArray(data.members)) {
          state.members = data.members;
          state.membersHash = data.membersHash || '';
          saveMembersCache();
          renderMemberList();
          renderTodaySearchResults();
          updatedAnything = true;
        } else if (data.membersHash) {
          state.membersHash = data.membersHash;
        }

        if (data.memosChanged && Array.isArray(data.memos)) {
          state.memos = data.memos;
          state.memosHash = data.memosHash || '';
          saveMemosCache();
          renderMemoList();
          updatedAnything = true;
        } else if (data.memosHash) {
          state.memosHash = data.memosHash;
        }

        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, formatCurrentTimeLabel());
        updateSyncStatusText();

        if (showDoneToast) {
          showToast(updatedAnything ? '최신 정보로 새로 고침했습니다.' : '이미 최신 상태입니다.');
        }
      })
      .catch(function (err) {
        updateSyncStatusText('연결 확인 필요');
        if (showDoneToast || !hasLocal) {
          showToast(err.message || '최신 정보를 불러오지 못했습니다.');
        }
      })
      .finally(function () {
        els.memberLoading.hidden = true;
        els.memoLoading.hidden = true;
      });
  }

  /* -------------------- 교인 데이터 불러오기 -------------------- */
  function loadMembers(showDoneToast) {
    els.memberLoading.hidden = false;
    apiPost({ action: 'getMembers', token: state.token })
      .then(function (data) {
        state.members = data.members || [];
        if (data.user) {
          state.user = data.user;
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
          updateSettingsUserInfo();
        }
        renderMemberList();
        renderTodaySearchResults();
        if (showDoneToast) {
          showToast('최신 정보를 불러왔습니다.');
        }
      })
      .catch(function (err) {
        showToast(err.message || '명단을 불러오지 못했습니다.');
      })
      .finally(function () {
        els.memberLoading.hidden = true;
      });
  }

  /* -------------------- 한글 초성 검색 -------------------- */
  function extractChosung(text) {
    var result = '';
    var str = String(text || '');
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code >= 0xac00 && code <= 0xd7a3) {
        var idx = Math.floor((code - 0xac00) / 588);
        result += CHOSUNG[idx];
      } else {
        result += str[i];
      }
    }
    return result;
  }

  function isChosungOnly(text) {
    return /^[ㄱ-ㅎ\s]+$/.test(text);
  }

  function matchesSearch(member, query) {
    if (!query) return true;
    var q = query.toLowerCase().replace(/\s+/g, '');
    var name = String(member.이름 || '');
    var phone = String(member.연락처 || '');
    var phoneDigits = phone.replace(/[^0-9]/g, '');
    var qDigits = q.replace(/[^0-9]/g, '');

    // 이름 직접 일치
    if (name.toLowerCase().replace(/\s+/g, '').indexOf(q) !== -1) {
      return true;
    }

    // 초성 검색 (예: ㄱㅇㅎ -> 김은혜)
    if (isChosungOnly(q)) {
      var chosung = extractChosung(name).replace(/\s+/g, '');
      if (chosung.indexOf(q) !== -1) return true;
    }

    // 전화번호 검색 (하이픈 없이도 가능)
    if (qDigits && phoneDigits.indexOf(qDigits) !== -1) {
      return true;
    }
    if (phone.toLowerCase().indexOf(q) !== -1) {
      return true;
    }

    return false;
  }

  /* -------------------- 교인 목록 렌더링 -------------------- */
  function getFamilyMembers(familyId) {
    if (!familyId) return [];
    return state.members.filter(function (m) {
      return m['세대 번호'] === familyId;
    });
  }

  function getFamilySummary(member) {
    var fid = member['세대 번호'];
    if (!fid) return '세대 미지정';
    var fam = getFamilyMembers(fid);
    var rel = member['세대 관계'] ? member['세대 관계'] + ' · ' : '';
    if (fam.length <= 1) {
      return rel + '1인 세대 (' + fid + ')';
    }
    var head = fam.find(function (f) { return f['세대 관계'] === '세대주'; }) || fam[0];
    return rel + '가족 ' + fam.length + '명 (' + head.이름 + ' 세대)';
  }

  function renderMemberList() {
    var list = state.members.slice();

    // 상태 필터
    if (state.statusFilter !== '전체') {
      list = list.filter(function (m) {
        return (m.상태 || '현재 교인') === state.statusFilter;
      });
    }

    // 검색 필터
    if (state.searchQuery) {
      list = list.filter(function (m) {
        return matchesSearch(m, state.searchQuery);
      });
    }

    // 정렬: 검색 중이거나 전체 명단이면 이름 가나다순, 기본(최근 등록)은 등록일 최신순
    if (state.searchQuery) {
      els.memberListTitle.textContent = '검색 결과';
      list.sort(function (a, b) {
        return String(a.이름 || '').localeCompare(String(b.이름 || ''), 'ko');
      });
    } else if (state.showAllMembers) {
      els.memberListTitle.textContent = '전체 교인 명단';
      list.sort(function (a, b) {
        return String(a.이름 || '').localeCompare(String(b.이름 || ''), 'ko');
      });
    } else {
      els.memberListTitle.textContent = '최근 등록한 교인';
      list.sort(function (a, b) {
        var da = String(a.등록일 || '');
        var db = String(b.등록일 || '');
        if (da !== db) return db.localeCompare(da);
        return Number(b.번호 || 0) - Number(a.번호 || 0);
      });
      list = list.slice(0, 15);
    }

    els.memberListCount.textContent = list.length + '명';
    els.memberList.innerHTML = '';

    if (list.length === 0) {
      var emptyDiv = document.createElement('div');
      emptyDiv.className = 'card status-card';
      emptyDiv.textContent = state.searchQuery
        ? '검색 결과가 없습니다. 이름·전화번호·초성을 다시 확인해 주세요.'
        : '등록된 교인이 없습니다. 위의 [+ 교인 추가] 버튼을 눌러 시작해 보세요.';
      els.memberList.appendChild(emptyDiv);
      return;
    }

    list.forEach(function (member) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'member-card';
      btn.addEventListener('click', function () {
        openMemberDetail(member.번호);
      });

      var firstChar = (member.이름 || '?').trim().charAt(0) || '?';
      var positionBadge = member.직분
        ? '<span class="badge">' + escapeHtml(member.직분) + '</span>'
        : '';
      var statusBadge = (member.상태 && member.상태 !== '현재 교인')
        ? '<span class="badge badge-status">' + escapeHtml(member.상태) + '</span>'
        : '';

      btn.innerHTML =
        '<div class="avatar-circle">' + escapeHtml(firstChar) + '</div>' +
        '<div class="member-info">' +
          '<div class="member-top-line">' +
            '<span class="member-name">' + escapeHtml(member.이름) + '</span>' +
            positionBadge +
            statusBadge +
          '</div>' +
          '<div class="member-sub">' + escapeHtml(getFamilySummary(member)) + '</div>' +
        '</div>' +
        '<span class="member-chevron" aria-hidden="true">›</span>';

      els.memberList.appendChild(btn);
    });
  }

  /* -------------------- 교인 상세 모달 -------------------- */
  function openMemberDetail(memberId) {
    var member = findMemberById(memberId);
    if (!member) return;

    state.selectedMemberId = member.번호;
    els.detailName.textContent = member.이름 + (member.직분 ? ' ' + member.직분 : '');

    var phoneHtml = member.연락처
      ? '<a class="phone-link" href="tel:' + escapeHtml(member.연락처.replace(/[^0-9+]/g, '')) + '">' + escapeHtml(member.연락처) + '</a>'
      : '-';

    var rows = [
      ['번호', escapeHtml(member.번호 || '-')],
      ['성별', escapeHtml(member.성별 || '-')],
      ['생년월일', escapeHtml(member.생년월일 || '-')],
      ['연락처', phoneHtml],
      ['주소', escapeHtml(member.주소 || '-')],
      ['직분', escapeHtml(member.직분 || '-')],
      ['세례 여부', escapeHtml(member['세례 여부'] || '-')],
      ['등록일', escapeHtml(member.등록일 || '-')],
      ['상태', escapeHtml(member.상태 || '현재 교인')],
      ['세대 정보', escapeHtml((member['세대 번호'] || '미지정') + (member['세대 관계'] ? ' (' + member['세대 관계'] + ')' : ''))],
      ['메모', escapeHtml(member.메모 || '-').replace(/\n/g, '<br />')]
    ];

    var detailRowsHtml = rows.map(function (r) {
      return (
        '<div class="detail-row">' +
          '<div class="detail-label">' + r[0] + '</div>' +
          '<div class="detail-value">' + r[1] + '</div>' +
        '</div>'
      );
    }).join('');

    // 가족 목록
    var famList = getFamilyMembers(member['세대 번호']);
    var famHtml = '';
    if (!member['세대 번호'] || famList.length === 0) {
      famHtml = '<p class="helper-text">아직 가족(세대 번호)이 묶여 있지 않습니다. 교인 탭의 [가족 등록]에서 묶을 수 있습니다.</p>';
    } else {
      famHtml = '<div class="family-list">' + famList.map(function (f) {
        var isCurrent = f.번호 === member.번호;
        return (
          '<button type="button" class="family-item-btn ' + (isCurrent ? 'is-current' : '') + '" data-jump-member="' + escapeHtml(f.번호) + '">' +
            '<span><strong>' + escapeHtml(f.이름) + '</strong> ' + escapeHtml(f.직분 || '') + '</span>' +
            '<span class="badge">' + escapeHtml(f['세대 관계'] || '가족') + '</span>' +
          '</button>'
        );
      }).join('') + '</div>';
    }

    els.memberDetailBody.innerHTML =
      '<div class="detail-section">' +
        '<h3>기본 정보</h3>' +
        '<div class="detail-grid">' + detailRowsHtml + '</div>' +
      '</div>' +
      '<div class="detail-section">' +
        '<h3>가족 정보' + (member['세대 번호'] ? ' (' + escapeHtml(member['세대 번호']) + ')' : '') + '</h3>' +
        famHtml +
      '</div>';

    // 가족 구성원 클릭 시 해당 교인 상세로 바로 이동
    els.memberDetailBody.querySelectorAll('[data-jump-member]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openMemberDetail(btn.dataset.jumpMember);
      });
    });

    openModal('memberDetailModal');
  }

  /* -------------------- 교인 추가 / 수정 / 삭제 -------------------- */
  function openMemberFormModal(member) {
    els.memberFormError.hidden = true;
    els.memberForm.reset();

    if (member) {
      els.memberFormTitle.textContent = '교인 정보 수정';
      document.getElementById('fMemberId').value = member.번호 || '';
      document.getElementById('fName').value = member.이름 || '';
      document.getElementById('fGender').value = member.성별 || '';
      document.getElementById('fBirth').value = member.생년월일 || '';
      document.getElementById('fPhone').value = member.연락처 || '';
      document.getElementById('fAddress').value = member.주소 || '';
      document.getElementById('fPosition').value = member.직분 || '';
      document.getElementById('fBaptism').value = member['세례 여부'] || '';
      document.getElementById('fRegDate').value = member.등록일 || '';
      document.getElementById('fStatus').value = member.상태 || '현재 교인';
      document.getElementById('fFamilyId').value = member['세대 번호'] || '';
      document.getElementById('fFamilyRel').value = member['세대 관계'] || '';
      document.getElementById('fMemo').value = member.메모 || '';
    } else {
      els.memberFormTitle.textContent = '새 교인 추가';
      document.getElementById('fMemberId').value = '';
      document.getElementById('fRegDate').value = getTodayStr();
      document.getElementById('fStatus').value = '현재 교인';
    }

    openModal('memberFormModal');
  }

  function handleSaveMember(e) {
    e.preventDefault();
    els.memberFormError.hidden = true;

    var name = document.getElementById('fName').value.trim();
    if (!name) {
      els.memberFormError.textContent = '이름은 꼭 입력해 주세요.';
      els.memberFormError.hidden = false;
      return;
    }

    var memberPayload = {
      번호: document.getElementById('fMemberId').value.trim(),
      이름: name,
      성별: document.getElementById('fGender').value,
      생년월일: document.getElementById('fBirth').value,
      연락처: document.getElementById('fPhone').value.trim(),
      주소: document.getElementById('fAddress').value.trim(),
      직분: document.getElementById('fPosition').value.trim(),
      '세례 여부': document.getElementById('fBaptism').value,
      등록일: document.getElementById('fRegDate').value || getTodayStr(),
      상태: document.getElementById('fStatus').value || '현재 교인',
      '세대 번호': document.getElementById('fFamilyId').value.trim(),
      '세대 관계': document.getElementById('fFamilyRel').value.trim(),
      메모: document.getElementById('fMemo').value.trim()
    };

    els.btnSaveMember.disabled = true;
    els.btnSaveMember.textContent = '저장하는 중...';

    apiPost({ action: 'saveMember', token: state.token, member: memberPayload })
      .then(function (data) {
        state.members = data.members || state.members;
        state.membersHash = '';
        saveMembersCache();
        closeModal('memberFormModal');
        renderMemberList();
        renderTodaySearchResults();
        showToast(memberPayload.번호 ? '교인 정보를 수정했습니다.' : '새 교인을 등록했습니다.');
      })
      .catch(function (err) {
        els.memberFormError.textContent = err.message || '저장에 실패했습니다.';
        els.memberFormError.hidden = false;
      })
      .finally(function () {
        els.btnSaveMember.disabled = false;
        els.btnSaveMember.textContent = '저장하기';
      });
  }

  function handleDeleteMember() {
    var member = findMemberById(state.selectedMemberId);
    if (!member) return;

    var ok = confirm(
      '정말 "' + member.이름 + '" 교인을 삭제하시겠습니까?\n' +
      '삭제하면 구글 시트에서도 바로 지워지며 되돌릴 수 없습니다.'
    );
    if (!ok) return;

    els.btnDeleteMember.disabled = true;
    apiPost({ action: 'deleteMember', token: state.token, memberId: member.번호 })
      .then(function (data) {
        state.members = data.members || [];
        state.membersHash = '';
        saveMembersCache();
        closeModal('memberDetailModal');
        renderMemberList();
        renderTodaySearchResults();
        showToast('"' + member.이름 + '" 교인을 삭제했습니다.');
      })
      .catch(function (err) {
        showToast(err.message || '삭제에 실패했습니다.');
      })
      .finally(function () {
        els.btnDeleteMember.disabled = false;
      });
  }

  /* -------------------- 가족 등록 (같은 세대 번호로 묶기) -------------------- */
  function openFamilyModal() {
    els.familyFormError.hidden = true;
    els.familySearchInput.value = '';
    state.familySelection = {};

    // 기존 세대 번호 목록 채우기
    var familyMap = {};
    state.members.forEach(function (m) {
      var fid = m['세대 번호'];
      if (!fid) return;
      if (!familyMap[fid]) familyMap[fid] = [];
      familyMap[fid].push(m.이름);
    });

    els.familyIdMode.innerHTML = '<option value="NEW">새 세대 번호 자동 만들기 (추천)</option>';
    Object.keys(familyMap).sort().forEach(function (fid) {
      var opt = document.createElement('option');
      opt.value = fid;
      opt.textContent = '기존 세대에 합치기: ' + fid + ' (' + familyMap[fid].join(', ') + ')';
      els.familyIdMode.appendChild(opt);
    });

    renderFamilyCandidates();
    renderFamilySelected();
    openModal('familyModal');
  }

  function renderFamilyCandidates() {
    var q = els.familySearchInput.value.trim();
    var candidates = state.members
      .filter(function (m) { return matchesSearch(m, q); })
      .sort(function (a, b) {
        return String(a.이름 || '').localeCompare(String(b.이름 || ''), 'ko');
      });

    els.familyCandidateList.innerHTML = '';
    if (candidates.length === 0) {
      els.familyCandidateList.innerHTML = '<div style="padding:12px;color:#6b7280;text-align:center;">찾는 교인이 없습니다.</div>';
      return;
    }

    candidates.forEach(function (m) {
      var isSelected = Object.prototype.hasOwnProperty.call(state.familySelection, m.번호);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'candidate-item' + (isSelected ? ' selected' : '');
      btn.innerHTML =
        '<span>' + escapeHtml(m.이름) + (m.직분 ? ' (' + escapeHtml(m.직분) + ')' : '') + '</span>' +
        '<span>' + (isSelected ? '✓ 선택됨' : '+ 선택') + '</span>';

      btn.addEventListener('click', function () {
        if (isSelected) {
          delete state.familySelection[m.번호];
        } else {
          var defaultRel = Object.keys(state.familySelection).length === 0
            ? (m['세대 관계'] || '세대주')
            : (m['세대 관계'] || '가족');
          state.familySelection[m.번호] = defaultRel;
        }
        renderFamilyCandidates();
        renderFamilySelected();
      });

      els.familyCandidateList.appendChild(btn);
    });
  }

  function renderFamilySelected() {
    var ids = Object.keys(state.familySelection);
    els.familySelectedCount.textContent = String(ids.length);
    els.familySelectedList.innerHTML = '';

    if (ids.length === 0) {
      els.familySelectedList.innerHTML = '<div style="font-size:15px;color:#6b7280;">위 목록에서 가족을 선택해 주세요.</div>';
      return;
    }

    ids.forEach(function (id) {
      var m = findMemberById(id);
      if (!m) return;

      var row = document.createElement('div');
      row.className = 'selected-family-row';

      var nameSpan = document.createElement('span');
      nameSpan.innerHTML = '<strong>' + escapeHtml(m.이름) + '</strong>';

      var relInput = document.createElement('input');
      relInput.type = 'text';
      relInput.setAttribute('list', 'relationSuggestions');
      relInput.placeholder = '세대 관계';
      relInput.value = state.familySelection[id] || '';
      relInput.addEventListener('input', function () {
        state.familySelection[id] = relInput.value;
      });

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn-remove-small';
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', function () {
        delete state.familySelection[id];
        renderFamilyCandidates();
        renderFamilySelected();
      });

      row.appendChild(nameSpan);
      row.appendChild(relInput);
      row.appendChild(removeBtn);
      els.familySelectedList.appendChild(row);
    });
  }

  function handleSaveFamily(e) {
    e.preventDefault();
    els.familyFormError.hidden = true;

    var ids = Object.keys(state.familySelection);
    if (ids.length === 0) {
      els.familyFormError.textContent = '가족으로 묶을 교인을 한 명 이상 선택해 주세요.';
      els.familyFormError.hidden = false;
      return;
    }

    var mode = els.familyIdMode.value;
    var requestedFamilyId = mode === 'NEW' ? '' : mode;
    var assignments = ids.map(function (id) {
      return {
        memberId: id,
        relation: (state.familySelection[id] || '').trim()
      };
    });

    els.btnSaveFamily.disabled = true;
    els.btnSaveFamily.textContent = '저장하는 중...';

    apiPost({
      action: 'registerFamily',
      token: state.token,
      familyId: requestedFamilyId,
      assignments: assignments
    })
      .then(function (data) {
        state.members = data.members || state.members;
        state.membersHash = '';
        saveMembersCache();
        closeModal('familyModal');
        renderMemberList();
        renderTodaySearchResults();
        showToast('세대 번호 ' + data.familyId + '로 가족이 묶였습니다.');
      })
      .catch(function (err) {
        els.familyFormError.textContent = err.message || '가족 등록에 실패했습니다.';
        els.familyFormError.hidden = false;
      })
      .finally(function () {
        els.btnSaveFamily.disabled = false;
        els.btnSaveFamily.textContent = '가족으로 묶기';
      });
  }

  /* ==================== 2단계: 오늘 탭 (날짜·빠른 검색·메모장) ==================== */
  function renderTodayDate() {
    var now = new Date();
    var days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    var text = (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + days[now.getDay()];
    els.todayDateText.textContent = text;
  }

  function renderTodaySearchResults() {
    var q = state.todaySearchQuery;
    if (!q) {
      els.todaySearchResults.hidden = true;
      els.todaySearchResults.innerHTML = '';
      return;
    }

    var matches = state.members
      .filter(function (m) { return matchesSearch(m, q); })
      .sort(function (a, b) {
        return String(a.이름 || '').localeCompare(String(b.이름 || ''), 'ko');
      })
      .slice(0, 8);

    els.todaySearchResults.hidden = false;
    els.todaySearchResults.innerHTML = '';

    if (matches.length === 0) {
      els.todaySearchResults.innerHTML = '<div class="memo-empty" style="padding:14px;">찾는 교인이 없습니다.</div>';
      return;
    }

    matches.forEach(function (member) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'member-card';
      btn.addEventListener('click', function () {
        openMemberDetail(member.번호);
      });

      var firstChar = (member.이름 || '?').trim().charAt(0) || '?';
      var positionBadge = member.직분
        ? '<span class="badge">' + escapeHtml(member.직분) + '</span>'
        : '';
      var subText = member.연락처 ? member.연락처 : getFamilySummary(member);

      btn.innerHTML =
        '<div class="avatar-circle">' + escapeHtml(firstChar) + '</div>' +
        '<div class="member-info">' +
          '<div class="member-top-line">' +
            '<span class="member-name">' + escapeHtml(member.이름) + '</span>' +
            positionBadge +
          '</div>' +
          '<div class="member-sub">' + escapeHtml(subText) + '</div>' +
        '</div>' +
        '<span class="member-chevron" aria-hidden="true">›</span>';

      els.todaySearchResults.appendChild(btn);
    });
  }

  function updateMemoPlaceholder() {
    var map = {
      '메모': '메모를 한 줄로 적어 주세요',
      '할 일': '해야 할 일을 한 줄로 적어 주세요',
      '기도': '기도 제목을 한 줄로 적어 주세요'
    };
    els.memoContentInput.placeholder = map[state.memoTab] || '내용을 적어 주세요';
  }

  function loadMemos(showDoneToast) {
    els.memoLoading.hidden = false;
    apiPost({ action: 'getMemos', token: state.token })
      .then(function (data) {
        state.memos = data.memos || [];
        renderMemoList();
        if (showDoneToast) {
          showToast('메모를 새로 불러왔습니다.');
        }
      })
      .catch(function (err) {
        showToast(err.message || '메모를 불러오지 못했습니다.');
      })
      .finally(function () {
        els.memoLoading.hidden = true;
      });
  }

  function renderMemoList() {
    var filtered = state.memos.filter(function (item) {
      return (item.종류 || '메모') === state.memoTab;
    });

    var visible = filtered.slice(0, state.memoVisibleCount);
    els.memoList.innerHTML = '';

    if (filtered.length === 0) {
      els.memoList.innerHTML =
        '<div class="memo-empty">아직 작성된 ' + escapeHtml(state.memoTab) + ' 내용이 없습니다.</div>';
      els.btnMemoMore.hidden = true;
      return;
    }

    visible.forEach(function (item) {
      var isTodo = state.memoTab === '할 일';
      var isDone = item['완료 여부'] === '완료';

      var row = document.createElement('div');
      row.className = 'memo-item' + (isTodo && isDone ? ' is-done' : '');

      if (isTodo) {
        var checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'memo-check-btn' + (isDone ? ' checked' : '');
        checkBtn.setAttribute('aria-label', isDone ? '완료 해제' : '완료 표시');
        checkBtn.textContent = isDone ? '✓' : '';
        checkBtn.addEventListener('click', function () {
          handleToggleMemo(item, !isDone);
        });
        row.appendChild(checkBtn);
      }

      var body = document.createElement('div');
      body.className = 'memo-item-body';
      body.innerHTML =
        '<div class="memo-item-text">' + escapeHtml(item.내용) + '</div>' +
        '<div class="memo-item-date">' + escapeHtml(item.날짜 || '') + '</div>';
      row.appendChild(body);

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'memo-delete-btn';
      delBtn.textContent = '삭제';
      delBtn.addEventListener('click', function () {
        handleDeleteMemo(item);
      });
      row.appendChild(delBtn);

      els.memoList.appendChild(row);
    });

    var remaining = filtered.length - visible.length;
    if (remaining > 0) {
      els.btnMemoMore.hidden = false;
      els.btnMemoMore.textContent = '더보기 (' + remaining + '개 더 있음)';
    } else {
      els.btnMemoMore.hidden = true;
    }
  }

  function handleAddMemo(e) {
    e.preventDefault();
    var content = els.memoContentInput.value.trim();
    if (!content) return;

    els.btnAddMemo.disabled = true;
    els.btnAddMemo.textContent = '저장...';

    apiPost({
      action: 'addMemo',
      token: state.token,
      memo: { 종류: state.memoTab, 내용: content }
    })
      .then(function (data) {
        state.memos = data.memos || [];
        state.memosHash = '';
        saveMemosCache();
        els.memoContentInput.value = '';
        renderMemoList();
        showToast(state.memoTab + '에 저장했습니다.');
      })
      .catch(function (err) {
        showToast(err.message || '저장에 실패했습니다.');
      })
      .finally(function () {
        els.btnAddMemo.disabled = false;
        els.btnAddMemo.textContent = '쓰기';
      });
  }

  function handleToggleMemo(item, nextDone) {
    apiPost({
      action: 'toggleMemo',
      token: state.token,
      rowIndex: item.rowIndex,
      content: item.내용,
      done: nextDone
    })
      .then(function (data) {
        state.memos = data.memos || [];
        state.memosHash = '';
        saveMemosCache();
        renderMemoList();
      })
      .catch(function (err) {
        showToast(err.message || '상태를 바꾸지 못했습니다.');
      });
  }

  function handleDeleteMemo(item) {
    if (!confirm('이 항목을 삭제하시겠습니까?\n"' + item.내용 + '"')) return;

    apiPost({
      action: 'deleteMemo',
      token: state.token,
      rowIndex: item.rowIndex,
      content: item.내용
    })
      .then(function (data) {
        state.memos = data.memos || [];
        state.memosHash = '';
        saveMemosCache();
        renderMemoList();
        showToast('삭제했습니다.');
      })
      .catch(function (err) {
        showToast(err.message || '삭제하지 못했습니다.');
      });
  }

  /* ==================== 3단계: 테마, 사용자 관리, 홈 화면 설치 ==================== */
  function applyTheme(themeKey, notify) {
    var key = THEME_COLORS[themeKey] ? themeKey : 'sky';
    document.documentElement.setAttribute('data-theme', key);
    localStorage.setItem(STORAGE_KEYS.THEME, key);

    var meta = document.getElementById('metaThemeColor');
    if (meta) meta.setAttribute('content', THEME_COLORS[key]);

    if (els.themeGrid) {
      els.themeGrid.querySelectorAll('.theme-option').forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.themeChoice === key);
      });
    }

    if (notify) {
      var names = { classic: '클래식', fresh: '산뜻', sky: '하늘', sun: '햇살' };
      showToast('화면 스타일을 "' + names[key] + '"(으)로 바꿨습니다.');
    }
  }

  function handleInstallPwa() {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    state.deferredInstallPrompt.userChoice.then(function () {
      state.deferredInstallPrompt = null;
      els.btnInstallPwa.hidden = true;
    });
  }

  function openUserMgmtModal() {
    els.userFormError.hidden = true;
    els.userAddForm.reset();

    var isAdmin = state.user && state.user.권한 === '관리자';
    els.userAddForm.hidden = !isAdmin;
    els.userAdminNotice.hidden = isAdmin;

    openModal('userMgmtModal');
    loadUsers();
  }

  function loadUsers() {
    els.userListLoading.hidden = false;
    els.userList.innerHTML = '';

    apiPost({ action: 'getUsers', token: state.token })
      .then(function (data) {
        state.users = data.users || [];
        renderUserList();
      })
      .catch(function (err) {
        showToast(err.message || '사용자 목록을 불러오지 못했습니다.');
      })
      .finally(function () {
        els.userListLoading.hidden = true;
      });
  }

  function renderUserList() {
    var isAdmin = state.user && state.user.권한 === '관리자';
    var myEmail = state.user ? String(state.user.이메일 || '').toLowerCase() : '';
    els.userList.innerHTML = '';

    if (state.users.length === 0) {
      els.userList.innerHTML = '<div class="memo-empty">등록된 사용자가 없습니다.</div>';
      return;
    }

    state.users.forEach(function (u) {
      var row = document.createElement('div');
      row.className = 'user-row';

      var isMe = String(u.이메일 || '').toLowerCase() === myEmail;
      var info = document.createElement('div');
      info.className = 'user-row-info';
      info.innerHTML =
        '<div class="user-row-name">' +
          escapeHtml(u.이름 || '이름 없음') +
          '<span class="badge">' + escapeHtml(u.권한 || '일반') + '</span>' +
          (isMe ? '<span class="badge badge-status">나</span>' : '') +
        '</div>' +
        '<div class="user-row-email">' + escapeHtml(u.이메일) + '</div>';

      row.appendChild(info);

      if (isAdmin && !isMe) {
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger-outline btn-sm';
        delBtn.textContent = '삭제';
        delBtn.addEventListener('click', function () {
          handleDeleteUser(u);
        });
        row.appendChild(delBtn);
      }

      els.userList.appendChild(row);
    });
  }

  function handleSaveUser(e) {
    e.preventDefault();
    els.userFormError.hidden = true;

    var email = els.uEmail.value.trim();
    var name = els.uName.value.trim();
    var role = els.uRole.value;

    if (!email || !name) {
      els.userFormError.textContent = '이메일과 이름을 모두 입력해 주세요.';
      els.userFormError.hidden = false;
      return;
    }

    els.btnSaveUser.disabled = true;
    els.btnSaveUser.textContent = '저장하는 중...';

    apiPost({
      action: 'saveUser',
      token: state.token,
      user: { 이메일: email, 이름: name, 권한: role }
    })
      .then(function (data) {
        state.users = data.users || [];
        els.userAddForm.reset();
        renderUserList();
        showToast('사용자("' + name + '")를 저장했습니다.');
      })
      .catch(function (err) {
        els.userFormError.textContent = err.message || '사용자 저장에 실패했습니다.';
        els.userFormError.hidden = false;
      })
      .finally(function () {
        els.btnSaveUser.disabled = false;
        els.btnSaveUser.textContent = '사용자 저장';
      });
  }

  function handleDeleteUser(u) {
    if (!confirm('"' + u.이름 + ' (' + u.이메일 + ')" 사용자의 접근 권한을 삭제하시겠습니까?')) {
      return;
    }

    apiPost({ action: 'deleteUser', token: state.token, email: u.이메일 })
      .then(function (data) {
        state.users = data.users || [];
        renderUserList();
        showToast('사용자를 삭제했습니다.');
      })
      .catch(function (err) {
        showToast(err.message || '사용자 삭제에 실패했습니다.');
      });
  }

  /* -------------------- 공통 유틸 -------------------- */
  function findMemberById(id) {
    return state.members.find(function (m) {
      return String(m.번호) === String(id);
    }) || null;
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  function getTodayStr() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.hidden = true;
    }, 3000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
