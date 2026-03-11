// ═══════════════════════════════════════════
// HTML OUTPUT GENERATOR
// ═══════════════════════════════════════════
function generateOutputHTML(session) {
  const s = APP.settings;
  const d = APP.design;
  const pages = session.pages;
  const totalPages = pages.length;

  // Build page content blocks
  const pageBlocks = pages.map((p, i) => {
    switch(p.type) {
      case 'intro': return genIntroPage(p, i, session);
      case 'review': return genQuizPage(p, i, 'Review', '🔄');
      case 'preAssessment': return genPreAssessmentPage(p, i);
      case 'objectives': return genObjectivesPage(p, i);
      case 'video': return genVideoPage(p, i);
      case 'summary': return genSummaryPage(p, i);
      case 'quiz': return genQuizPage(p, i, 'Quiz', '❓');
      case 'outro': return genOutroPage(p, i, session);
      default: return `<div class="page" data-page="${i}"><div class="page-inner"><p>Unknown page type</p></div></div>`;
    }
  }).join('\n');

  return `<!DOCTYPE html>
<!-- saved from url=(0016)http://localhost -->
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(s.courseName)} - ${esc(getFullSessionName(session))}</title>
<link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(d.fontFamily)}:wght@300;400;500;600;700;900&family=${encodeURIComponent(d.headingFont)}&family=Fira+Code:wght@400;600&display=swap" rel="stylesheet">
<style>
${getOutputCSS()}
</style>
${pages.some(p => p.type === 'video' && (p.videoUrl||'').match(/youtube|youtu\.be/)) ? `<script src="https://www.youtube.com/iframe_api"></${'script'}>` : ''}
</head>
<body>

<!-- Top Bar -->
<div class="top-bar">
  <div class="top-logo">
    ${s.logoDataUrl ? `<img src="${s.logoDataUrl}" alt="logo">` : `<div class="no-logo">${esc(s.courseName) || 'LOGO'}</div>`}
  </div>
  <div class="top-info">
    <div class="top-course">${esc(s.courseName)}</div>
    <div class="top-session">${esc(getFullSessionName(session))}${session.sessionSubtitle ? ' — '+esc(session.sessionSubtitle) : ''}</div>
  </div>
</div>

<!-- Content -->
<div class="content" id="content">
  ${pageBlocks}
</div>

<!-- Bottom Bar -->
<div class="bottom-bar">
  <div id="timerGroup" style="display:flex;align-items:center;gap:16px;">
    <div class="time-display" id="timeDisplay">⏱ 00:00 / 00:00</div>
    <div class="progress-mini"><div class="progress-mini-fill" id="progressFill" style="width:0%"></div></div>
  </div>
  <div class="page-indicator" id="pageIndicator">1 / ${totalPages}</div>
  <div class="nav-buttons">
    <button class="nav-btn prev" id="prevBtn" onclick="prevPage()">◀ 이전</button>
    <button class="nav-btn next" id="nextBtn" onclick="nextPage()">다음 ▶</button>
  </div>
</div>

<script>
${getZoomJS()}

let currentPage = 0;
const totalPages = ${totalPages};
const pageTimes = [${pages.map(p => { const fixed = FIXED_PLAY_TIMES[p.type]; return Math.round(((fixed !== undefined ? fixed : p.playTime) || 0) * 60); }).join(',')}];
const pageTypes = [${pages.map(p => `'${p.type}'`).join(',')}];
let timerInterval = null;
let timerElapsed = 0;

function fmtTime(sec) {
  const m = String(Math.floor(sec/60)).padStart(2,'0');
  const s = String(sec%60).padStart(2,'0');
  return m+':'+s;
}

function startTimer(idx) {
  if (timerInterval) clearInterval(timerInterval);
  if (videoTimerRAF) { cancelAnimationFrame(videoTimerRAF); videoTimerRAF = null; }
  timerElapsed = 0;
  const isVideo = pageTypes[idx] === 'video';
  const timerGroup = document.getElementById('timerGroup');
  if (timerGroup) timerGroup.style.display = '';
  if (isVideo) { startVideoTimer(idx); return; }
  const total = pageTimes[idx];
  updateTimerDisplay(0, total);
  timerInterval = setInterval(function() {
    timerElapsed++;
    updateTimerDisplay(timerElapsed, total);
    if (timerElapsed >= total) clearInterval(timerInterval);
  }, 1000);
}

function updateTimerDisplay(elapsed, total) {
  document.getElementById('timeDisplay').textContent = fmtTime(elapsed) + ' / ' + fmtTime(total);
  const pct = total > 0 ? Math.min(100, elapsed/total*100) : 0;
  document.getElementById('progressFill').style.width = pct + '%';
}

var scrollLocked = false;

function showPage(idx) {
  document.querySelectorAll('.page').forEach(function(el,i) {
    el.classList.toggle('active', i === idx);
    if (i === idx) el.scrollTop = 0;
  });
  currentPage = idx;
  document.getElementById('prevBtn').disabled = idx <= 0;
  document.getElementById('pageIndicator').textContent = (idx+1) + ' / ' + totalPages;
  startTimer(idx);
  setupScrollLock(idx);
}

function setupScrollLock(idx) {
  var page = document.querySelector('[data-page="' + idx + '"]');
  var nextBtn = document.getElementById('nextBtn');
  scrollLocked = false;
  nextBtn.classList.remove('scroll-locked');
  nextBtn.textContent = idx >= totalPages - 1 ? '완료' : '다음 ▶';
  if (!page || page.dataset.scrollLock !== 'true') return;
  if (pageTypes[idx] === 'preAssessment') {
    var activePa = page.querySelector('.pa-page.active');
    var paPageIdx = activePa ? parseInt(activePa.dataset.paPage) : 0;
    if (typeof setupPaScrollLock === 'function') setupPaScrollLock(idx, paPageIdx);
    return;
  }
  setTimeout(function() {
    if (page.scrollHeight <= page.clientHeight + 10) return;
    scrollLocked = true;
    nextBtn.classList.add('scroll-locked');
    nextBtn.textContent = '스크롤을 내려주세요';
    var fade = document.getElementById('scrollFade_' + idx);
    var hint = document.getElementById('scrollHint_' + idx);
    if (fade) fade.classList.remove('hidden');
    if (hint) hint.classList.remove('hidden');
    page.onscroll = function() {
      var atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 40;
      if (atBottom) {
        scrollLocked = false;
        nextBtn.classList.remove('scroll-locked');
        nextBtn.textContent = idx >= totalPages - 1 ? '완료' : '다음 ▶';
        if (fade) fade.classList.add('hidden');
        if (hint) hint.classList.add('hidden');
        page.onscroll = null;
      }
    };
  }, 100);
}

function nextPage() { if (!scrollLocked && currentPage < totalPages - 1) showPage(currentPage + 1); }
function prevPage() { if (currentPage > 0) showPage(currentPage - 1); }
function quizComplete() { nextPage(); }

var ytPlayers = {};
var videoTimerRAF = null;

function startVideoTimer(idx) {
  if (videoTimerRAF) { cancelAnimationFrame(videoTimerRAF); videoTimerRAF = null; }
  var page = document.querySelector('[data-page="' + idx + '"]');
  if (!page) return;
  var vtype = page.dataset.videoType;
  if (vtype === 'html5') {
    var vid = document.getElementById('videoPlayer_' + idx);
    if (!vid) return;
    function tickHTML5() {
      var cur = vid.currentTime || 0;
      var dur = vid.duration || 0;
      if (isNaN(dur)) dur = 0;
      updateTimerDisplay(Math.floor(cur), Math.floor(dur));
      videoTimerRAF = requestAnimationFrame(tickHTML5);
    }
    tickHTML5();
  } else if (vtype === 'youtube') {
    initYTPlayer(idx);
  }
}

var ytAPIReady = false;
var ytPendingIdx = null;
if (typeof window.onYouTubeIframeAPIReady === 'undefined') {
  window.onYouTubeIframeAPIReady = function() {
    ytAPIReady = true;
    if (ytPendingIdx !== null) initYTPlayer(ytPendingIdx);
  };
}

function initYTPlayer(idx) {
  if (!ytAPIReady || typeof YT === 'undefined' || !YT.Player) { ytPendingIdx = idx; return; }
  ytPendingIdx = null;
  if (ytPlayers[idx]) { pollYT(idx); return; }
  ytPlayers[idx] = new YT.Player('videoPlayer_' + idx, {
    events: { 'onReady': function() { pollYT(idx); } }
  });
}

function pollYT(idx) {
  if (videoTimerRAF) cancelAnimationFrame(videoTimerRAF);
  function tickYT() {
    var p = ytPlayers[idx];
    if (p && typeof p.getCurrentTime === 'function') {
      var cur = p.getCurrentTime() || 0;
      var dur = p.getDuration() || 0;
      updateTimerDisplay(Math.floor(cur), Math.floor(dur));
    }
    videoTimerRAF = requestAnimationFrame(tickYT);
  }
  tickYT();
}

${getQuizAssessmentJS(session)}

showPage(0);
</${'script'}>
</body>
</html>`;
}

// Helper: generate assessment level JS code
function _genAssessmentLevelJS(session) {
  const d = APP.design;
  const pages = session.pages;
  if (pages.filter(p=>p.type==='preAssessment').length > 0) {
    return pages.filter(p=>p.type==='preAssessment').map((p) => {
      const levels = p.levels || {};
      return `
  if (pct < ${levels.advanced?.min || 71}) {
    if (pct <= ${levels.beginner?.max || 30}) { grade='${escJS(levels.beginner?.label||"초급")}'; gradeColor='${d.secondaryColor}'; downloadUrl='${escJS(levels.beginner?.downloadUrl||"")}'; }
    else { grade='${escJS(levels.intermediate?.label||"중급")}'; gradeColor='${d.primaryColor}'; downloadUrl='${escJS(levels.intermediate?.downloadUrl||"")}'; }
  } else { grade='${escJS(levels.advanced?.label||"상급")}'; gradeColor='#39ff14'; downloadUrl='${escJS(levels.advanced?.downloadUrl||"")}'; }`;
    }).join('');
  }
  return 'grade="결과"; gradeColor="var(--primary)"; downloadUrl="";';
}

// ─── Shared quiz/assessment JS for generated HTML pages ───
function getQuizAssessmentJS(session) {
  return `var quizAttempts = {};
function checkQuizAnswer(pageIdx, qIdx, selected, correct, totalQ, explanation) {
  var prefix = 'p' + pageIdx + 'q' + qIdx;
  if (!quizAttempts[prefix]) quizAttempts[prefix] = 0;
  quizAttempts[prefix]++;
  var btns = document.querySelectorAll('[data-quiz="' + prefix + '"]');
  var result = document.getElementById(prefix + '_result');
  var nextBtn = document.getElementById(prefix + '_next');
  var dot = document.getElementById(prefix + '_dot');
  if (selected === correct) {
    btns.forEach(function(btn, i) { btn.classList.add('disabled'); if (i === correct) btn.classList.add('correct'); });
    if (dot) dot.classList.add('done');
    if (result) { result.style.display = 'block'; result.innerHTML = '<div style="color:#39ff14;font-weight:700;margin-bottom:8px;">✅ 정답입니다!</div>' + (explanation ? '<div class="quiz-explanation">' + explanation + '</div>' : ''); }
    if (nextBtn) nextBtn.classList.add('show');
  } else if (quizAttempts[prefix] >= 2) {
    btns.forEach(function(btn, i) { btn.classList.add('disabled'); if (i === correct) btn.classList.add('correct'); if (i === selected) btn.classList.add('wrong'); });
    if (dot) dot.classList.add('wrong-dot');
    if (result) { result.style.display = 'block'; result.innerHTML = '<div style="color:#ff3355;font-weight:700;margin-bottom:8px;">❌ 오답입니다. 정답은 ' + (correct+1) + '번입니다.</div>' + (explanation ? '<div class="quiz-explanation">' + explanation + '</div>' : ''); }
    if (nextBtn) nextBtn.classList.add('show');
  } else {
    btns.forEach(function(btn, i) { if (i === selected) { btn.classList.add('wrong'); setTimeout(function(){ btn.classList.remove('wrong'); }, 1000); } });
    if (result) { result.style.display = 'block'; result.style.background='rgba(255,51,85,0.06)'; result.style.borderLeft='3px solid #ff3355'; result.style.padding='12px 16px'; result.style.borderRadius='var(--radius)'; result.innerHTML = '다시 한 번 생각해 보세요.'; }
  }
}
function showQuizQuestion(pageIdx, qIdx) {
  var container = document.getElementById('quizContainer_' + pageIdx);
  if (!container) return;
  container.querySelectorAll('.quiz-single-card').forEach(function(c, i) { c.classList.toggle('active', i === qIdx); });
  container.querySelectorAll('.quiz-dot').forEach(function(d, i) { d.classList.toggle('current', i === qIdx); });
}
function showAssessmentPage(pageIdx, paPageIdx) {
  var page = document.querySelector('[data-page="' + pageIdx + '"]');
  page.querySelectorAll('.pa-page').forEach(function(el, i) { el.classList.toggle('active', i === paPageIdx); });
  page.scrollTop = 0;
  setupPaScrollLock(pageIdx, paPageIdx);
}
function setupPaScrollLock(pageIdx, paPageIdx) {
  var page = document.querySelector('[data-page="' + pageIdx + '"]');
  if (!page) return;
  var paBtn = document.getElementById('paNav_' + pageIdx + '_' + paPageIdx);
  var fade = document.getElementById('scrollFade_' + pageIdx);
  var hint = document.getElementById('scrollHint_' + pageIdx);
  var mainNext = document.getElementById('nextBtn');
  if (!paBtn) return;
  page.onscroll = null;
  setTimeout(function() {
    if (page.scrollHeight <= page.clientHeight + 10) {
      paBtn.classList.remove('scroll-locked');
      if (fade) fade.classList.add('hidden');
      if (hint) hint.classList.add('hidden');
      if (typeof scrollLocked !== 'undefined') scrollLocked = false;
      if (mainNext) mainNext.classList.remove('scroll-locked');
      return;
    }
    var origOnclick = paBtn.getAttribute('onclick');
    var origText = paBtn.textContent;
    paBtn.removeAttribute('onclick');
    paBtn.classList.add('scroll-locked');
    paBtn.textContent = '스크롤을 내려주세요';
    var mainOrigOnclick = mainNext ? mainNext.getAttribute('onclick') : null;
    var mainOrigText = mainNext ? mainNext.textContent : '';
    if (mainNext) {
      if (mainOrigOnclick) mainNext.removeAttribute('onclick');
      mainNext.classList.add('scroll-locked');
      mainNext.textContent = '스크롤을 내려주세요';
    }
    if (typeof scrollLocked !== 'undefined') scrollLocked = true;
    if (fade) fade.classList.remove('hidden');
    if (hint) hint.classList.remove('hidden');
    page.onscroll = function() {
      var atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 40;
      if (atBottom) {
        paBtn.classList.remove('scroll-locked');
        paBtn.textContent = origText;
        if (origOnclick) paBtn.setAttribute('onclick', origOnclick);
        if (mainNext) {
          mainNext.classList.remove('scroll-locked');
          mainNext.textContent = mainOrigText;
          if (mainOrigOnclick) mainNext.setAttribute('onclick', mainOrigOnclick);
        }
        if (typeof scrollLocked !== 'undefined') scrollLocked = false;
        if (fade) fade.classList.add('hidden');
        if (hint) hint.classList.add('hidden');
        page.onscroll = null;
      }
    };
  }, 100);
}
function submitAssessment(pageIdx) {
  var page = document.querySelector('[data-page="' + pageIdx + '"]');
  var total = parseInt(page.dataset.totalQ);
  var correct = 0;
  for (var i = 0; i < total; i++) {
    var sel = page.querySelector('input[name="pa_' + i + '"]:checked');
    var ans = page.dataset['ans' + i];
    if (sel && sel.value === ans) correct++;
  }
  var pct = Math.round(correct / total * 100);
  var grade, gradeColor, downloadUrl;
  ${_genAssessmentLevelJS(session)}
  var overlay = document.createElement('div');
  overlay.className = 'assess-overlay';
  overlay.onclick = function(e) { if (e.target === overlay) document.body.removeChild(overlay); };
  overlay.innerHTML = '<div class="assess-overlay-inner">' +
    '<button class="assess-overlay-close" onclick="this.parentElement.parentElement.remove()">✕</button>' +
    '<div class="assess-result">' +
    '<div style="font-size:48px;">📊</div>' +
    '<div class="assess-grade" style="color:' + gradeColor + ';">' + grade + '</div>' +
    '<p style="color:var(--text-dim);">정답률: ' + pct + '% (' + correct + '/' + total + ')</p>' +
    '<div class="assess-bar"><div class="assess-bar-fill" style="width:' + pct + '%;background:' + gradeColor + ';"></div></div>' +
    (downloadUrl ? '<a class="assess-download" href="' + downloadUrl + '" target="_blank">📥 보충자료 다운로드</a>' : '') +
    '</div></div>';
  document.body.appendChild(overlay);
}`;
}

// ─── Shared zoom JS for generated HTML pages ───
function getZoomJS() {
  return `(function(){
  var DESIGN=1920, MIN=0.5, MAX=1.2;
  var supportsZoom = 'zoom' in document.documentElement.style && !/Firefox\\/([1-9]|[1-9][0-9]|1[01][0-9]|12[0-5])\\b/.test(navigator.userAgent);
  function az(){
    var w = window.innerWidth;
    var z = Math.max(MIN, Math.min(MAX, w/DESIGN));
    if (w <= 768) z = Math.max(0.65, z);
    if (supportsZoom) {
      document.documentElement.style.zoom = z;
    }
    document.documentElement.style.setProperty('--zoom', z);
  }
  az(); window.addEventListener('resize',az);
})();`;
}

// ─── Output CSS (shared between preview & single-page export) ───
function getOutputCSS() {
  const d = APP.design;
  return `:root {
  --primary: ${d.primaryColor};
  --secondary: ${d.secondaryColor};
  --accent: ${d.accentColor};
  --bg: ${d.bgColor};
  --card: ${d.cardColor};
  --text: ${d.textColor};
  --text-dim: ${d.textColor}99;
  --font: '${d.fontFamily}', sans-serif;
  --heading-font: '${d.headingFont}', sans-serif;
  --fs: ${d.baseFontSize}px;
  --hs: ${d.headingSize}px;
  --radius: ${d.borderRadius}px;
}
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:var(--font); background:var(--bg); color:var(--text); font-size:var(--fs); line-height:1.7; height:calc(100vh / var(--zoom,1)); display:flex; flex-direction:column; overflow:hidden; }

/* Custom Scrollbar */
::-webkit-scrollbar { width:6px; }
::-webkit-scrollbar-track { background:transparent; }
::-webkit-scrollbar-thumb { background:linear-gradient(180deg, var(--primary), var(--secondary)); border-radius:3px; }
::-webkit-scrollbar-thumb:hover { background:linear-gradient(180deg, ${d.primaryColor}, ${d.accentColor}); }
* { scrollbar-width:thin; scrollbar-color:${d.primaryColor} transparent; }

${d.enableScanlines ? `body::before { content:''; position:fixed; top:0;left:0;right:0;bottom:0; background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px); pointer-events:none; z-index:9999; }` : ''}
${d.enableGridBg ? `body::after { content:''; position:fixed; top:0;left:0;right:0;bottom:0; background:linear-gradient(rgba(${hexToRgb(d.primaryColor)},0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(${hexToRgb(d.primaryColor)},0.03) 1px,transparent 1px); background-size:50px 50px; pointer-events:none; z-index:0; }` : ''}

/* Header */
.top-bar { display:flex; align-items:center; justify-content:space-between; padding:4px 36px; background:${d.cardColor}; border-bottom:1px solid rgba(255,255,255,0.06); z-index:10; position:relative; }
.top-bar::after { content:''; position:absolute; bottom:0; left:0; right:0; height:2px; background:linear-gradient(90deg,var(--primary),var(--secondary),var(--accent)); }
.top-logo img { height:44px; }
.top-logo .no-logo { font-family:var(--heading-font); font-size:10px; color:var(--primary); letter-spacing:2px; ${d.enableGlow?'text-shadow:0 0 10px rgba('+hexToRgb(d.primaryColor)+',0.3);':''} }
.top-info { text-align:right; }
.top-course { font-size:18px; color:var(--text-dim); }
.top-session { font-family:var(--font); font-size:22px; font-weight:800; letter-spacing:0.5px; color:var(--primary); ${d.enableGlow?'text-shadow:0 0 6px rgba('+hexToRgb(d.primaryColor)+',0.2);':''} }

/* Content */
.content { flex:1; overflow:hidden; position:relative; z-index:1; padding-bottom:85px; }
.page { display:none; position:relative; height:calc(100vh / var(--zoom,1) - 140px); padding:40px 28px; overflow-x:hidden; overflow-y:auto; }
.page.active { display:flex; flex-direction:column; align-items:center; animation:fadeIn 0.5s ease; }
@keyframes fadeIn { from{opacity:0;transform:translateY(15px);} to{opacity:1;transform:translateY(0);} }
.page-inner { max-width:800px; width:100%; margin-top:auto; margin-bottom:auto; }

/* Typography */
.page-title { font-family:var(--heading-font); font-size:var(--hs); color:var(--primary); margin-bottom:24px; line-height:1.5; ${d.enableGlow?'text-shadow:0 0 20px rgba('+hexToRgb(d.primaryColor)+',0.2);':''} }
.page-subtitle { font-size:calc(var(--fs) - 1px); color:var(--text-dim); margin-bottom:20px; }
.page-section-label { font-family:'Fira Code',monospace; font-size:10px; color:var(--primary); letter-spacing:3px; margin-bottom:16px; opacity:0.7; text-transform:uppercase; display:flex; align-items:center; gap:12px; }
.page-section-label::before { content:''; width:20px; height:1px; background:var(--primary); }
.intro-divider { width:60px; height:6px; background:linear-gradient(90deg,var(--primary),var(--accent)); border-radius:3px; margin:16px auto; }
.assess-overlay { position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.75); z-index:100; display:flex; align-items:center; justify-content:center; animation:fadeIn 0.3s ease; }
.assess-overlay-inner { background:var(--card); border:1px solid rgba(255,255,255,0.1); border-radius:var(--radius); padding:40px; max-width:480px; width:90%; position:relative; }
.assess-overlay-close { position:absolute; top:12px; right:16px; background:none; border:none; color:var(--text-dim); font-size:20px; cursor:pointer; transition:color 0.2s; }
.assess-overlay-close:hover { color:var(--text); }

/* Cards */
.content-card { background:var(--card); border:1px solid rgba(255,255,255,0.06); border-radius:var(--radius); padding:28px; margin-bottom:16px; position:relative; overflow:hidden; }
.content-card::before { content:''; position:absolute; top:0;left:0;right:0; height:2px; background:linear-gradient(90deg,var(--primary),transparent); }

/* Quiz */
.quiz-question { font-size:calc(var(--fs) + 1px); font-weight:700; margin-bottom:18px; }
.quiz-options { display:flex; flex-direction:column; gap:8px; }
.quiz-opt-btn { display:flex; align-items:center; gap:12px; padding:14px 18px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:var(--radius); cursor:pointer; color:var(--text); font-family:var(--font); font-size:var(--fs); text-align:left; transition:all 0.2s; }
.quiz-opt-btn:hover { background:rgba(${hexToRgb(d.primaryColor)},0.05); border-color:rgba(${hexToRgb(d.primaryColor)},0.3); transform:translateX(4px); }
.quiz-opt-btn .qo-key { font-family:'Fira Code',monospace; font-size:11px; width:26px; height:26px; display:flex; align-items:center; justify-content:center; border:1px solid rgba(255,255,255,0.1); border-radius:4px; flex-shrink:0; }
.quiz-opt-btn.correct { background:rgba(57,255,20,0.08); border-color:#39ff14; }
.quiz-opt-btn.correct .qo-key { background:#39ff14; color:#000; }
.quiz-opt-btn.wrong { background:rgba(255,51,85,0.08); border-color:#ff3355; }
.quiz-opt-btn.wrong .qo-key { background:#ff3355; color:#000; }
.quiz-opt-btn.disabled { pointer-events:none; opacity:0.5; }
.quiz-opt-btn.correct.disabled,.quiz-opt-btn.wrong.disabled { opacity:1; }
.quiz-result { margin-top:16px; padding:16px; border-radius:var(--radius); font-size:calc(var(--fs) - 1px); line-height:1.8; animation:fadeIn 0.3s ease; }
.quiz-nav { display:flex; gap:8px; margin-top:16px; }
.quiz-nav-dot { width:10px; height:10px; border-radius:50%; border:1px solid rgba(255,255,255,0.1); background:transparent; cursor:pointer; transition:all 0.2s; }
.quiz-nav-dot.done { background:var(--primary); border-color:var(--primary); }
.quiz-nav-dot.current { border-color:var(--accent); box-shadow:0 0 8px rgba(${hexToRgb(d.accentColor)},0.3); }

/* Objectives */
.obj-list { display:flex; flex-direction:column; gap:12px; }
.obj-item { display:flex; align-items:flex-start; gap:14px; padding:16px; background:rgba(255,255,255,0.02); border-radius:var(--radius); border-left:3px solid var(--primary); }
.obj-num { font-family:'Fira Code',monospace; font-size:11px; color:var(--primary); font-weight:700; min-width:24px; }

/* Summary */
.summary-list { display:flex; flex-direction:column; gap:12px; }
.summary-item { display:flex; align-items:flex-start; gap:14px; padding:16px; background:rgba(255,255,255,0.02); border-radius:var(--radius); border-left:3px solid var(--accent); }
.summary-icon { font-size:18px; }

/* Video */
.video-wrap { position:relative; width:100%; aspect-ratio:16/9; background:#000; border-radius:var(--radius); overflow:hidden; }
.video-wrap video { width:100%; height:100%; }
.video-wrap iframe { width:100%; height:100%; border:none; }

/* Assessment Result */
.assess-result { text-align:center; padding:30px; }
.assess-grade { font-family:var(--heading-font); font-size:28px; margin:12px 0; }
.assess-bar { height:6px; background:rgba(255,255,255,0.05); border-radius:3px; overflow:hidden; margin:16px 0; }
.assess-bar-fill { height:100%; border-radius:3px; transition:width 1s ease; }
.assess-download { display:inline-block; margin-top:16px; padding:12px 24px; background:rgba(${hexToRgb(d.primaryColor)},0.1); border:1px solid rgba(${hexToRgb(d.primaryColor)},0.3); border-radius:var(--radius); color:var(--primary); text-decoration:none; font-size:13px; transition:all 0.2s; }
.assess-download:hover { background:rgba(${hexToRgb(d.primaryColor)},0.2); }

/* Bottom Bar */
.bottom-bar { display:flex; align-items:center; justify-content:space-between; padding:20px 36px; background:${d.cardColor}; border-top:1px solid rgba(255,255,255,0.06); z-index:10; position:fixed; bottom:0; left:0; right:0; }
.time-display { font-family:'Fira Code',monospace; font-size:11px; color:var(--text-dim); }
.nav-buttons { display:flex; gap:8px; margin-left:auto; }
.nav-btn { padding:12px 28px; border:1px solid rgba(${hexToRgb(d.primaryColor)},0.3); background:rgba(${hexToRgb(d.primaryColor)},0.08); border-radius:var(--radius); color:var(--primary); font-family:var(--font); font-size:16px; cursor:pointer; transition:all 0.2s; font-weight:600; }
.nav-btn:hover { background:rgba(${hexToRgb(d.primaryColor)},0.15); ${d.enableGlow?'box-shadow:0 0 15px rgba('+hexToRgb(d.primaryColor)+',0.15);':''} }
.nav-btn:disabled { opacity:0.3; cursor:not-allowed; }
.nav-btn.next { background:rgba(${hexToRgb(d.primaryColor)},0.15); }
.page-indicator { font-family:'Fira Code',monospace; font-size:16px; color:var(--text-dim); position:absolute; left:50%; transform:translateX(-50%); text-align:center; }
.progress-mini { width:400px; height:12px; background:rgba(255,255,255,0.05); border-radius:6px; overflow:hidden; }
.progress-mini-fill { height:100%; background:linear-gradient(90deg,var(--primary),var(--secondary)); border-radius:6px; transition:width 0.3s ease; }

/* Intro/Outro special */
.intro-center { text-align:center; max-width:60vw; margin-left:auto; margin-right:auto; word-wrap:break-word; overflow-wrap:break-word; }
.intro-center .page-title { font-size:calc(var(--hs) + 6px); margin-bottom:16px; }
.intro-icon { font-size:48px; margin-bottom:20px; }
.intro-course-name { font-family:var(--heading-font); font-size:calc(var(--hs) - 2px); color:var(--accent); margin-bottom:12px; letter-spacing:2px; }
.intro-chapter { font-family:'Fira Code',monospace; font-size:42px; color:var(--text-dim); letter-spacing:3px; margin-bottom:8px; }

/* Pre-Assessment Table */
.pa-table { width:100%; border-collapse:separate; border-spacing:0 3px; table-layout:fixed; }
.pa-th-q { text-align:left; padding:6px 10px; color:var(--text-dim); font-size:10px; font-weight:600; width:40%; }
.pa-th-opt { text-align:center; padding:6px 4px; color:var(--text-dim); font-size:10px; font-weight:600; width:15%; }
.pa-td-q { padding:7px 10px; background:rgba(255,255,255,0.02); border-radius:var(--radius) 0 0 var(--radius); border-left:3px solid var(--secondary); font-weight:500; font-size:calc(var(--fs) - 2px); line-height:1.4; word-wrap:break-word; overflow-wrap:break-word; }
.pa-td-opt { padding:5px 4px; background:rgba(255,255,255,0.02); text-align:center; vertical-align:middle; word-wrap:break-word; overflow-wrap:break-word; }
.pa-td-opt:last-child { border-radius:0 var(--radius) var(--radius) 0; }
.pa-label { font-size:calc(var(--fs) - 2px); cursor:pointer; display:inline-flex; align-items:center; gap:4px; padding:4px 6px; border:1px solid rgba(255,255,255,0.06); border-radius:var(--radius); transition:all 0.2s; word-wrap:break-word; overflow-wrap:break-word; }
.pa-label:hover { background:rgba(255,255,255,0.03); }
.pa-label input { accent-color:var(--primary); flex-shrink:0; }

/* Objectives 2-column */
.obj-2col { display:grid; grid-template-columns:1fr 1fr; gap:24px; }
@media (max-width:640px) { .obj-2col { grid-template-columns:1fr; } }
.obj-col-title { font-family:var(--heading-font); font-size:calc(var(--fs) - 1px); color:var(--primary); margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.06); }

/* Summary hierarchy */
.sum-section { margin-bottom:20px; }
.sum-section-title { font-family:var(--heading-font); font-size:calc(var(--fs) + 1px); color:var(--accent); margin-bottom:12px; padding:10px 16px; background:rgba(255,255,255,0.02); border-radius:var(--radius); border-left:3px solid var(--accent); }
.sum-item { display:flex; align-items:flex-start; gap:10px; padding:10px 16px 10px 28px; margin-bottom:4px; color:var(--text); }
.sum-item::before { content:'▸'; color:var(--primary); font-weight:700; flex-shrink:0; }
.sum-subitem { display:flex; align-items:flex-start; gap:10px; padding:6px 16px 6px 52px; margin-bottom:2px; font-size:calc(var(--fs) - 1px); color:var(--text-dim); }
.sum-subitem::before { content:'·'; color:var(--text-dim); flex-shrink:0; }

/* Quiz one-at-a-time */
.quiz-single-card { display:none; }
.quiz-single-card.active { display:block; }
.quiz-explanation { margin-top:12px; padding:14px 18px; background:rgba(${hexToRgb(d.primaryColor)},0.05); border:1px solid rgba(${hexToRgb(d.primaryColor)},0.15); border-radius:var(--radius); font-size:calc(var(--fs) - 1px); line-height:1.8; }
.quiz-dots { display:flex; gap:8px; justify-content:center; margin-bottom:20px; }
.quiz-dot { width:12px; height:12px; border-radius:50%; border:2px solid rgba(255,255,255,0.15); background:transparent; transition:all 0.3s; }
.quiz-dot.current { border-color:var(--accent); box-shadow:0 0 8px rgba(${hexToRgb(d.accentColor)},0.4); }
.quiz-dot.done { background:var(--primary); border-color:var(--primary); }
.quiz-dot.wrong-dot { background:var(--secondary); border-color:var(--secondary); }
.quiz-next-btn { display:none; margin-top:16px; width:100%; padding:12px; text-align:center; }
.quiz-next-btn.show { display:block; }

/* Pre-Assessment Pagination */
.pa-page { display:none; }
.pa-page.active { display:block; animation:fadeIn 0.3s ease; }
.pa-page-indicator { text-align:center; margin-bottom:12px; font-family:'Fira Code',monospace; font-size:11px; color:var(--text-dim); }
.pa-nav { display:flex; gap:8px; margin-top:12px; }
.pa-nav .nav-btn { flex:1; padding:14px; font-size:14px; }

/* Scroll Indicator */
.scroll-fade { pointer-events:none; position:absolute; bottom:0; left:0; right:0; height:120px; background:linear-gradient(transparent, var(--bg)); z-index:5; transition:opacity 0.4s; }
.scroll-fade.hidden { opacity:0; }
.scroll-hint { position:absolute; bottom:20px; left:50%; transform:translateX(-50%); z-index:6; display:flex; flex-direction:column; align-items:center; gap:4px; color:var(--text-dim); font-size:12px; font-family:'Fira Code',monospace; animation:scrollBounce 2s ease-in-out infinite; transition:opacity 0.4s; pointer-events:none; }
.scroll-hint.hidden { opacity:0; }
.scroll-hint-arrow { font-size:18px; color:var(--primary); }
@keyframes scrollBounce { 0%,100%{transform:translateX(-50%) translateY(0);} 50%{transform:translateX(-50%) translateY(8px);} }
.nav-btn.next.scroll-locked { opacity:0.3; cursor:not-allowed; position:relative; }
.nav-btn.next.scroll-locked::after { content:'↓'; margin-left:6px; }

/* ═══ Responsive ═══ */

/* Tablet */
@media (max-width:1200px) {
  .top-bar { padding:4px 20px; }
  .bottom-bar { padding:16px 20px; }
  .progress-mini { width:200px; }
  .page { padding:30px 20px; }
  .nav-btn { padding:10px 20px; font-size:14px; }
}

/* Small tablet / Large phone */
@media (max-width:768px) {
  .top-bar { flex-wrap:wrap; gap:6px; padding:8px 16px; }
  .top-session { font-size:16px; }
  .top-course { font-size:13px; }
  .top-logo img { height:36px; }

  .bottom-bar { flex-wrap:wrap; gap:8px; padding:12px 16px; justify-content:center; }
  .page-indicator { position:static; transform:none; order:1; width:100%; font-size:13px; }
  #timerGroup { order:2; }
  .progress-mini { width:120px; height:8px; }
  .nav-buttons { order:3; }
  .nav-btn { padding:10px 16px; font-size:13px; }

  .content { padding-bottom:110px; }
  .page { padding:20px 16px; height:auto; min-height:calc(100vh / var(--zoom,1) - 180px); overflow-y:auto !important; }
  .page-inner { max-width:100% !important; }

  .intro-chapter { font-size:28px; }
  .intro-center { max-width:90vw; }
  .intro-center .page-title { font-size:var(--hs); }
  .intro-icon { font-size:36px; }

  .obj-2col { grid-template-columns:1fr; }
  .content-card { padding:16px; }

  .pa-table-wrap { overflow-x:auto; -webkit-overflow-scrolling:touch; }
  .pa-table { min-width:600px; }
  .pa-label { font-size:calc(var(--fs) - 2px); padding:3px 5px; }

  .quiz-opt-btn { padding:12px 14px; }
  .video-wrap { border-radius:calc(var(--radius) / 2); }
}

/* Phone */
@media (max-width:480px) {
  .top-bar { padding:6px 12px; }
  .top-logo img { height:30px; }
  .top-session { font-size:14px; letter-spacing:0; }
  .top-course { font-size:11px; }

  .bottom-bar { padding:10px 12px; gap:6px; }
  .progress-mini { width:80px; height:6px; }
  .time-display { font-size:10px; }
  .nav-btn { padding:8px 12px; font-size:12px; }
  .page-indicator { font-size:12px; }

  .content { padding-bottom:130px; }
  .page { padding:16px 12px; }
  .page-title { font-size:calc(var(--hs) - 4px); margin-bottom:16px; }

  .intro-chapter { font-size:22px; letter-spacing:1px; }
  .intro-course-name { font-size:calc(var(--hs) - 6px); }

  .obj-item { padding:12px; gap:10px; }
  .summary-item { padding:12px; }
  .sum-item { padding:8px 12px 8px 20px; }
  .sum-subitem { padding:4px 12px 4px 36px; }

  .quiz-opt-btn { padding:10px 12px; gap:8px; font-size:calc(var(--fs) - 1px); }
  .quiz-opt-btn .qo-key { width:22px; height:22px; font-size:10px; }

  .assess-overlay-inner { padding:24px; width:95%; }
  .assess-grade { font-size:22px; }
}`;
}

// ─── Page Generators ───
function genIntroPage(p, i, session) {
  const chapterNum = String(session.chapterNumber || 1).padStart(2, '0');
  return `<div class="page" data-page="${i}">
    <div class="page-inner intro-center">
      <div class="intro-course-name">${esc(APP.settings.courseName)}</div>
      <div class="intro-divider"></div>
      <div class="intro-chapter">Chapter ${chapterNum}</div>
      <div class="page-title">${esc(session.sessionName || p.title)}</div>
      <p style="color:var(--text-dim);max-width:600px;margin:0 auto;white-space:pre-line;">${esc(p.content)}</p>
      ${APP.settings.instructorName ? `<p style="margin-top:20px;font-size:var(--fs);color:var(--text-dim);">강사: <strong style="color:var(--primary);">${esc(APP.settings.instructorName)}</strong></p>` : ''}
    </div>
  </div>`;
}

function genOutroPage(p, i, session) {
  const chapterNum = String(session.chapterNumber || 1).padStart(2, '0');
  return `<div class="page" data-page="${i}">
    <div class="page-inner intro-center">
      <div class="intro-course-name">${esc(APP.settings.courseName)}</div>
      <div class="intro-divider"></div>
      <div class="intro-chapter">Chapter ${chapterNum}</div>
      <div class="page-title">${esc(session.sessionName || p.title)}</div>
      <p style="color:var(--text-dim);max-width:600px;margin:0 auto;white-space:pre-line;">${esc(OUTRO_FIXED_CONTENT)}</p>
    </div>
  </div>`;
}

function genObjectivesPage(p, i) {
  const hasContents = (p.contents||[]).filter(Boolean).length > 0;
  return `<div class="page" data-page="${i}">
    <div class="page-inner" style="max-width:80vw;">
      <div class="page-section-label">OBJECTIVES</div>
      <div class="page-title">${esc(p.title)}</div>
      <div class="${hasContents ? 'obj-2col' : ''}">
        <div>
          ${hasContents ? '<div class="obj-col-title">학습 목표</div>' : ''}
          <div class="obj-list">
            ${(p.objectives||[]).filter(Boolean).map((obj, oi) => `
              <div class="obj-item">
                <span class="obj-num">${String(oi+1).padStart(2,'0')}</span>
                <span>${esc(obj)}</span>
              </div>
            `).join('')}
          </div>
        </div>
        ${hasContents ? `<div>
          <div class="obj-col-title" style="color:var(--accent);">학습 내용</div>
          <div class="obj-list">
            ${(p.contents||[]).filter(Boolean).map((ct, ci) => `
              <div class="obj-item" style="border-left-color:var(--accent);">
                <span class="obj-num" style="color:var(--accent);">${String(ci+1).padStart(2,'0')}</span>
                <span>${esc(ct)}</span>
              </div>
            `).join('')}
          </div>
        </div>` : ''}
      </div>
    </div>
  </div>`;
}

function genVideoPage(p, i) {
  const url = p.videoUrl || '';
  const isYoutube = url.includes('youtube') || url.includes('youtu.be');
  let embedUrl = url;
  if (isYoutube) {
    const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (match) embedUrl = `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1&enablejsapi=1`;
  }
  return `<div class="page" data-page="${i}" data-video-type="${isYoutube ? 'youtube' : 'html5'}">
    <div class="page-inner" style="max-width:1200px;">
      <div class="page-section-label">VIDEO</div>
      <div class="page-title">${esc(p.title)}</div>
      <div class="video-wrap">
        ${isYoutube
          ? `<iframe id="videoPlayer_${i}" src="${esc(embedUrl)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`
          : `<video id="videoPlayer_${i}" src="${esc(url)}" controls controlsList="nodownload noplaybackrate" disablePictureInPicture oncontextmenu="return false;"></video>`}
      </div>
    </div>
  </div>`;
}

function genSummaryPage(p, i) {
  const scrollOverlay = `<div class="scroll-fade" id="scrollFade_${i}"></div>
      <div class="scroll-hint" id="scrollHint_${i}"><span class="scroll-hint-arrow">▼</span>스크롤하여 계속</div>`;
  if (p.sections && p.sections.length > 0) {
    return `<div class="page scrollable" data-page="${i}" data-scroll-lock="true">
      <div class="page-inner">
        <div class="page-section-label">SUMMARY</div>
        <div class="page-title">${esc(p.title)}</div>
        ${p.sections.map(sec => `
          <div class="sum-section">
            ${sec.title ? `<div class="sum-section-title">${esc(sec.title)}</div>` : ''}
            ${(sec.items||[]).map(item => `
              ${item.text ? `<div class="sum-item">${esc(item.text)}</div>` : ''}
              ${(item.subitems||[]).filter(Boolean).map(sub => `<div class="sum-subitem">${esc(sub)}</div>`).join('')}
            `).join('')}
          </div>
        `).join('')}
      </div>
      ${scrollOverlay}
    </div>`;
  }
  return `<div class="page scrollable" data-page="${i}" data-scroll-lock="true">
    <div class="page-inner">
      <div class="page-section-label">SUMMARY</div>
      <div class="page-title">${esc(p.title)}</div>
      <div class="summary-list">
        ${(p.points||[]).filter(Boolean).map((pt, pi) => `
          <div class="summary-item">
            <span class="summary-icon">💡</span>
            <span>${esc(pt)}</span>
          </div>
        `).join('')}
      </div>
    </div>
    ${scrollOverlay}
  </div>`;
}

function genQuizPage(p, i, label, icon) {
  const quizzes = p.quizzes || [];
  const keys = ['1','2','3','4'];
  return `<div class="page" data-page="${i}">
    <div class="page-inner">
      <div class="page-section-label">${label.toUpperCase()}</div>
      <div class="page-title">${esc(p.title)}</div>
      <div id="quizContainer_${i}">
      <div class="quiz-dots">
        ${quizzes.map((q, qi) => `<div class="quiz-dot ${qi===0?'current':''}" id="p${i}q${qi}_dot"></div>`).join('')}
      </div>
        ${quizzes.map((q, qi) => `
          <div class="quiz-single-card ${qi===0?'active':''}" data-qidx="${qi}">
            <div class="content-card">
              <div style="font-family:'Fira Code',monospace;font-size:10px;color:var(--primary);margin-bottom:8px;">Q${qi+1} / ${quizzes.length}</div>
              <div class="quiz-question">${esc(q.question)}</div>
              <div class="quiz-options">
                ${(q.options||[]).map((opt, oi) => `
                  <button class="quiz-opt-btn" data-quiz="p${i}q${qi}" onclick="checkQuizAnswer(${i},${qi},${oi},${q.answer},${quizzes.length},'${esc(escJS(q.explanation||''))}')">
                    <span class="qo-key">${keys[oi]}</span>
                    <span>${esc(opt)}</span>
                  </button>
                `).join('')}
              </div>
              <div class="quiz-result" id="p${i}q${qi}_result" style="display:none;"></div>
              <button class="nav-btn next quiz-next-btn" id="p${i}q${qi}_next" onclick="${qi+1 < quizzes.length ? `showQuizQuestion(${i},${qi+1})` : `quizComplete()`}">${qi+1 < quizzes.length ? '다음 문제 ▶' : '완료'}</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  </div>`;
}

function genPreAssessmentPage(p, i) {
  const quizzes = p.quizzes || [];
  const PAGE_SIZE = 10;
  const totalPaPages = Math.max(1, Math.ceil(quizzes.length / PAGE_SIZE));

  let pagesHtml = '';
  for (let pp = 0; pp < totalPaPages; pp++) {
    const startIdx = pp * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, quizzes.length);
    const chunk = quizzes.slice(startIdx, endIdx);
    const isFirst = pp === 0;
    const isLast = pp === totalPaPages - 1;

    pagesHtml += `<div class="pa-page ${isFirst ? 'active' : ''}" data-pa-page="${pp}">
      <div class="content-card" style="padding:16px;">
        ${totalPaPages > 1 ? `<div class="pa-page-indicator">${pp + 1} / ${totalPaPages} 페이지 (${startIdx + 1}~${endIdx}번)</div>` : ''}
        <div class="pa-table-wrap">
        <table class="pa-table">
          <thead>
            <tr>
              <th class="pa-th-q">질문</th>
              <th class="pa-th-opt">①</th>
              <th class="pa-th-opt">②</th>
              <th class="pa-th-opt">③</th>
              <th class="pa-th-opt">④</th>
            </tr>
          </thead>
          <tbody>
            ${chunk.map((q, qi) => {
              const gi = startIdx + qi;
              return `<tr>
                <td class="pa-td-q"><span style="color:var(--secondary);font-family:'Fira Code',monospace;font-size:10px;margin-right:6px;">Q${gi+1}</span>${esc(q.question)}</td>
                ${(q.options||[]).map((opt, oi) => `
                  <td class="pa-td-opt"><label class="pa-label"><input type="radio" name="pa_${gi}" value="${oi}"> ${esc(opt)}</label></td>
                `).join('')}
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        </div>
      </div>
      <div class="pa-nav">
        ${!isFirst ? `<button class="nav-btn prev" onclick="showAssessmentPage(${i},${pp-1})">◀ 이전</button>` : ''}
        ${isLast
          ? `<button class="nav-btn next" id="paNav_${i}_${pp}" onclick="submitAssessment(${i})">📊 결과 확인</button>`
          : `<button class="nav-btn next" id="paNav_${i}_${pp}" onclick="showAssessmentPage(${i},${pp+1})">다음 ▶</button>`}
      </div>
    </div>`;
  }

  const paScrollOverlay = `<div class="scroll-fade" id="scrollFade_${i}"></div>
      <div class="scroll-hint" id="scrollHint_${i}"><span class="scroll-hint-arrow">▼</span>스크롤하여 계속</div>`;

  return `<div class="page scrollable" data-page="${i}" data-scroll-lock="true" data-total-q="${quizzes.length}" ${quizzes.map((q,qi) => `data-ans${qi}="${q.answer}"`).join(' ')}>
    <div class="page-inner" style="max-width:80vw;">
      <div class="page-section-label">PRE-ASSESSMENT</div>
      <div class="page-title">${esc(p.title)}</div>
      <p class="page-subtitle">아래 문항을 풀고 현재 수준을 확인하세요.</p>
      ${pagesHtml}
    </div>
    ${paScrollOverlay}
  </div>`;
}
