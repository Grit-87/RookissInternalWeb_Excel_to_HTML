// ═══════════════════════════════════════════
// APP STATE
// ═══════════════════════════════════════════
const APP = {
  settings: {
    logoDataUrl: '',
    courseName: '',
    instructorName: '',
  },
  design: {
    primaryColor: '#00e5ff',
    secondaryColor: '#ff2d8a',
    accentColor: '#ffd600',
    bgColor: '#0a0a1a',
    cardColor: '#12122a',
    textColor: '#e0e0f0',
    fontFamily: 'Noto Sans KR',
    headingFont: 'Black Han Sans',
    baseFontSize: 20,
    headingSize: 60,
    borderRadius: 10,
    enableScanlines: true,
    enableGridBg: true,
    enableGlow: true,
  },
  sessions: [],
  currentView: 'settings',
  currentSessionIdx: 0,
  currentPageIdx: -1,
};

const OUTRO_FIXED_CONTENT = '수고하셨습니다. 이번 차시 학습을 완료하였습니다.';

const PAGE_TYPES = {
  intro:         { name:'인트로',    icon:'🎬', color:'var(--cyan)' },
  review:        { name:'복습하기',  icon:'🔄', color:'var(--orange)' },
  preAssessment: { name:'사전진단',  icon:'📋', color:'var(--magenta)' },
  objectives:    { name:'학습설계',  icon:'🎯', color:'var(--green)' },
  video:         { name:'본영상',    icon:'▶️', color:'var(--yellow)' },
  summary:       { name:'정리하기',  icon:'📝', color:'var(--cyan)' },
  quiz:          { name:'퀴즈',     icon:'❓', color:'var(--magenta)' },
  outro:         { name:'아웃트로',  icon:'🏁', color:'var(--green)' },
};

function createDefaultSession(chapterNum) {
  return {
    chapterNumber: chapterNum || 1,
    sessionName: '',
    sessionSubtitle: '',
    pages: [],
    collapsed: false,
  };
}

function currentSession() {
  return APP.sessions[APP.currentSessionIdx] || null;
}

function createDefaultPage(type) {
  const base = { type, title:'', playTime: 3 };
  switch(type) {
    case 'intro': return { ...base, content:'', playTime: 1 };
    case 'review': return { ...base, title:'복습하기', quizzes:[{ question:'', options:['','','',''], answer:0, explanation:'' }], playTime: 2 };
    case 'preAssessment': return { ...base, title:'사전 진단', quizzes:[{ question:'', options:['','','',''], answer:0 }],
      levels:{ beginner:{min:0, max:30, label:'초급', downloadUrl:''}, intermediate:{min:31, max:70, label:'중급', downloadUrl:''}, advanced:{min:71, max:100, label:'상급', downloadUrl:''} }, playTime: 5 };
    case 'objectives': return { ...base, title:'학습설계', objectives:[''], contents:[''], playTime: 1 };
    case 'video': return { ...base, title:'본 영상', videoUrl:'', playTime: 20 };
    case 'summary': return { ...base, title:'정리하기', sections:[{ title:'', items:[{ text:'', subitems:[''] }] }], playTime: 2 };
    case 'quiz': return { ...base, title:'퀴즈', quizzes:[{ question:'', options:['','','',''], answer:0, explanation:'' }], playTime: 3 };
    case 'outro': return { ...base, content:'수고하셨습니다. 이번 차시 학습을 완료하였습니다.', playTime: 0.5 };
  }
  return base;
}

function getFullSessionName(session) {
  if (!session) return '';
  const num = String(session.chapterNumber || 1).padStart(2, '0');
  return session.sessionName ? `Chapter ${num}. ${session.sessionName}` : '';
}

// ─── Utilities ───
function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `${r},${g},${b}`;
}

function showToast(msg, type='info') {
  const t = document.getElementById('toast');
  t.className = `toast toast-${type} show`;
  t.textContent = msg;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// playTime (분) → "mm:ss" 문자열
function playTimeToStr(minutes) {
  const totalSec = Math.round((minutes || 0) * 60);
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return m + ':' + s;
}

// "mm:ss" 문자열 → playTime (분)
function strToPlayTime(str) {
  const parts = String(str || '00:00').split(':').map(Number);
  return (parts[0] || 0) + (parts[1] || 0) / 60;
}

// ─── Auto-save ───
let _saveTimeout = null;
function scheduleSave() {
  if (_saveTimeout) clearTimeout(_saveTimeout);
  _saveTimeout = setTimeout(() => {
    try {
      localStorage.setItem('lms_html_gen_state', JSON.stringify(APP));
      const now = new Date();
      const el = document.getElementById('saveStatus');
      if (el) el.textContent = `✅ 자동저장됨 ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    } catch(e) { console.warn('자동저장 실패:', e); }
  }, 3000);
}

function loadSavedState() {
  try {
    const saved = localStorage.getItem('lms_html_gen_state');
    if (saved) {
      const state = JSON.parse(saved);
      if (state.settings) Object.assign(APP.settings, state.settings);
      if (state.design) Object.assign(APP.design, state.design);
      if (state.sessions && state.sessions.length > 0) APP.sessions = state.sessions;
      if (typeof state.currentSessionIdx === 'number') APP.currentSessionIdx = state.currentSessionIdx;
      return true;
    }
  } catch(e) { console.warn('저장 데이터 로드 실패:', e); }
  return false;
}

function clearSavedState() {
  localStorage.removeItem('lms_html_gen_state');
  showToast('저장된 데이터가 삭제되었습니다.', 'info');
}
