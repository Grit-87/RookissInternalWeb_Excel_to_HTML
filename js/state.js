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

// 고정 재생시간 (분 단위) — video 제외 모든 타입은 이 값으로 강제 적용
const FIXED_PLAY_TIMES = {
  intro: 0.25,         // 15초
  preAssessment: 5,    // 5분
  review: 1,           // 1분
  quiz: 1,             // 1분
  objectives: 0.75,    // 45초
  summary: 0.75,       // 45초
  outro: 0.25,         // 15초
};

function createDefaultPage(type) {
  const base = { type, title:'', playTime: FIXED_PLAY_TIMES[type] ?? 3 };
  switch(type) {
    case 'intro': return { ...base, content:'' };
    case 'review': return { ...base, title:'복습하기', quizzes:[{ question:'', options:['','','',''], answer:0, explanation:'' }] };
    case 'preAssessment': return { ...base, title:'사전 진단', quizzes:[{ question:'', options:['','','',''], answer:0 }],
      levels:{ beginner:{min:0, max:30, label:'초급', downloadUrl:''}, intermediate:{min:31, max:70, label:'중급', downloadUrl:''}, advanced:{min:71, max:100, label:'상급', downloadUrl:''} } };
    case 'objectives': return { ...base, title:'학습설계', objectives:[''], contents:[''] };
    case 'video': return { ...base, title:'본 영상', videoUrl:'', playTime: 20 };
    case 'summary': return { ...base, title:'정리하기', sections:[{ title:'', items:[{ text:'', subitems:[''] }] }] };
    case 'quiz': return { ...base, title:'퀴즈', quizzes:[{ question:'', options:['','','',''], answer:0, explanation:'' }] };
    case 'outro': return { ...base, content:'수고하셨습니다. 이번 차시 학습을 완료하였습니다.' };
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
function escJS(s) { return String(s||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'\\"').replace(/\n/g,'\\n').replace(/\r/g,'\\r'); }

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

// ─── Video Duration Detection ───
function detectVideoDuration(url) {
  return new Promise((resolve, reject) => {
    if (!url) { reject('No URL'); return; }
    const isYoutube = url.includes('youtube') || url.includes('youtu.be');

    if (!isYoutube) {
      // HTML5 video — load metadata
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;';
      const cleanup = () => { try { video.remove(); } catch(e){} };
      video.addEventListener('loadedmetadata', () => {
        const dur = video.duration;
        cleanup();
        (dur && isFinite(dur) && dur > 0) ? resolve(dur) : reject('No duration');
      });
      video.addEventListener('error', () => { cleanup(); reject('Video load error'); });
      document.body.appendChild(video);
      video.src = url;
      setTimeout(() => { cleanup(); reject('Timeout'); }, 20000);
      return;
    }

    // YouTube — use IFrame API
    const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (!match) { reject('Invalid YouTube URL'); return; }
    const videoId = match[1];

    function createPlayer() {
      const div = document.createElement('div');
      div.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;';
      document.body.appendChild(div);
      let done = false;
      const player = new YT.Player(div, {
        videoId,
        events: {
          onReady: () => {
            if (done) return; done = true;
            const dur = player.getDuration();
            try { player.destroy(); } catch(e){}
            div.remove();
            dur > 0 ? resolve(dur) : reject('No duration');
          },
          onError: () => {
            if (done) return; done = true;
            div.remove();
            reject('YT error');
          }
        }
      });
      setTimeout(() => { if (done) return; done = true; try { player.destroy(); } catch(e){} div.remove(); reject('Timeout'); }, 20000);
    }

    if (typeof YT !== 'undefined' && YT.Player) { createPlayer(); return; }
    // Load YouTube IFrame API
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function() { if (prev) prev(); createPlayer(); };
  });
}

// Detect & apply duration for all video pages across sessions
// 감지 성공 → 실제 영상 길이 적용 / 감지 실패 → 엑셀 입력 시간 유지
function autoDetectVideoTimes() {
  let count = 0, done = 0, success = 0;
  APP.sessions.forEach((session, si) => {
    session.pages.forEach((page, pi) => {
      if (page.type !== 'video' || !page.videoUrl) return;
      count++;
      detectVideoDuration(page.videoUrl).then(sec => {
        page.playTime = Math.round(sec / 60 * 100) / 100;
        scheduleSave();
        success++;
      }).catch(() => {
        // 실패 시 엑셀 시간(이미 적용됨) 그대로 유지
      }).finally(() => {
        done++;
        if (done >= count) {
          renderMainView();
          if (success === count) {
            showToast(`영상 ${success}개 재생시간 자동 감지 완료`, 'success');
          } else if (success > 0) {
            showToast(`영상 ${success}/${count}개 감지 완료, ${count - success}개는 엑셀 시간 적용`, 'info');
          } else {
            showToast(`영상 감지 실패 — 엑셀 입력 시간으로 적용됨`, 'info');
          }
        }
      });
    });
  });
  if (count > 0) showToast(`영상 ${count}개 재생시간 감지 중...`, 'info');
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
      if (state.sessions && state.sessions.length > 0) {
        APP.sessions = state.sessions;
        // 저장된 데이터에 FIXED_PLAY_TIMES 강제 적용 (video 제외)
        enforceFixedPlayTimes();
      }
      if (typeof state.currentSessionIdx === 'number') APP.currentSessionIdx = state.currentSessionIdx;
      return true;
    }
  } catch(e) { console.warn('저장 데이터 로드 실패:', e); }
  return false;
}

// video 제외 모든 페이지에 고정 재생시간 강제
function enforceFixedPlayTimes() {
  APP.sessions.forEach(session => {
    (session.pages || []).forEach(page => {
      if (page.type !== 'video' && FIXED_PLAY_TIMES[page.type] !== undefined) {
        page.playTime = FIXED_PLAY_TIMES[page.type];
      }
    });
  });
}

function clearSavedState() {
  localStorage.removeItem('lms_html_gen_state');
  showToast('저장된 데이터가 삭제되었습니다.', 'info');
}
