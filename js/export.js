// ═══════════════════════════════════════════
// EXPORT — per-session folder ZIP
// ═══════════════════════════════════════════
function exportHTML() {
  if (APP.sessions.length === 0) { showToast('내보낼 차시가 없습니다. 먼저 차시를 추가하세요.', 'error'); return; }

  const zip = new JSZip();
  let totalFiles = 0;

  // LMS 진도율 추적 스크립트
  const commonFolder = zip.folder('common');
  commonFolder.file('new_now_content_091.js',
    'window.onload = function(){\n    window.parent.postMessage({ Data : now_page }, \'*\');\n}\n'
  );

  APP.sessions.forEach((sess, si) => {
    if (sess.pages.length === 0) return;
    const folderName = String(sess.chapterNumber || si + 1).padStart(2, '0');
    const folder = zip.folder(folderName);

    const totalPages = sess.pages.length;
    for (let pi = 0; pi < totalPages; pi++) {
      const fileName = String(pi + 1).padStart(2, '0') + '.html';
      const html = generateSinglePageHTML(sess, pi, totalPages);
      folder.file(fileName, html);
      totalFiles++;
    }
  });

  if (totalFiles === 0) { showToast('내보낼 페이지가 없습니다.', 'error'); return; }

  const zipName = `${APP.settings.courseName || 'course'}.zip`;
  zip.generateAsync({ type: 'blob' }).then(async function(blob) {
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: zipName,
          types: [{ description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        showToast(`${APP.sessions.length}개 차시, ${totalFiles}개 HTML 파일이 ZIP으로 저장되었습니다!`, 'success');
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = zipName;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${APP.sessions.length}개 차시, ${totalFiles}개 HTML 파일이 ZIP으로 다운로드되었습니다!`, 'success');
  });
}

function generateSinglePageHTML(session, pageIndex, totalPages) {
  const s = APP.settings;
  const d = APP.design;
  const p = session.pages[pageIndex];

  let pageBlock;
  switch(p.type) {
    case 'intro': pageBlock = genIntroPage(p, 0, session); break;
    case 'review': pageBlock = genQuizPage(p, 0, 'Review', '🔄'); break;
    case 'preAssessment': pageBlock = genPreAssessmentPage(p, 0); break;
    case 'objectives': pageBlock = genObjectivesPage(p, 0); break;
    case 'video': pageBlock = genVideoPage(p, 0); break;
    case 'summary': pageBlock = genSummaryPage(p, 0); break;
    case 'quiz': pageBlock = genQuizPage(p, 0, 'Quiz', '❓'); break;
    case 'outro': pageBlock = genOutroPage(p, 0, session); break;
    default: pageBlock = '<div class="page active" data-page="0"><div class="page-inner"><p>Unknown</p></div></div>';
  }
  pageBlock = pageBlock.replace(/class="page([ "])/, 'class="page active$1');

  const prevFile = pageIndex > 0 ? String(pageIndex).padStart(2,'0') + '.html' : '';
  const nextFile = pageIndex < totalPages - 1 ? String(pageIndex + 2).padStart(2,'0') + '.html' : '';

  const prevDisabled = pageIndex <= 0 ? 'disabled' : '';
  const nextLabel = pageIndex >= totalPages - 1 ? '완료' : '다음 ▶';
  const prevOnclick = prevFile ? `onclick="location.href='${prevFile}'"` : '';
  const nextOnclick = nextFile ? `onclick="location.href='${nextFile}'"` : '';

  const fixedTime = FIXED_PLAY_TIMES[p.type];
  const effectivePlayTime = fixedTime !== undefined ? fixedTime : (p.playTime || 0);
  const totalTimeSec = Math.round(effectivePlayTime * 60);
  const timerTotalStr = playTimeToStr(effectivePlayTime);

  return `<!DOCTYPE html>
<!-- saved from url=(0016)http://localhost -->
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(s.courseName)} - ${esc(getFullSessionName(session))} (${pageIndex+1}/${totalPages})</title>
<link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(d.fontFamily)}:wght@300;400;500;600;700;900&family=${encodeURIComponent(d.headingFont)}&family=Fira+Code:wght@400;600&display=swap" rel="stylesheet">
<style>
${getOutputCSS()}
</style>
${p.type === 'video' && (p.videoUrl||'').match(/youtube|youtu\.be/) ? `<script src="https://www.youtube.com/iframe_api"></${'script'}>` : ''}
<script type="text/javascript"> var now_page = ${pageIndex + 1};</${'script'}>
<script language="JavaScript" src="../common/new_now_content_091.js"></${'script'}>
</head>
<body>
<div class="top-bar">
  <div class="top-logo">
    ${s.logoDataUrl ? `<img src="${s.logoDataUrl}" alt="logo">` : `<div class="no-logo">${esc(s.courseName) || 'LOGO'}</div>`}
  </div>
  <div class="top-info">
    <div class="top-course">${esc(s.courseName)}</div>
    <div class="top-session">${esc(getFullSessionName(session))}${session.sessionSubtitle ? ' — '+esc(session.sessionSubtitle) : ''}</div>
  </div>
</div>
<div class="content">${pageBlock}</div>
<div class="bottom-bar">
  <div id="timerGroup" style="display:flex;align-items:center;gap:16px;">
    <div class="time-display" id="timeDisplay">00:00 / ${p.type === 'video' ? '00:00' : timerTotalStr}</div>
    <div class="progress-mini"><div class="progress-mini-fill" id="progressFill" style="width:0%"></div></div>
  </div>
  <div class="page-indicator">${pageIndex+1} / ${totalPages}</div>
  <div class="nav-buttons">
    <button class="nav-btn prev" ${prevDisabled} ${prevOnclick}>◀ 이전</button>
    <button class="nav-btn next" id="nextBtn" ${nextOnclick}>${nextLabel}</button>
  </div>
</div>
<script>
${getZoomJS()}
${p.type !== 'video' ? `var timerElapsed = 0;
var totalTime = ${totalTimeSec};
var timerInterval = setInterval(function(){
  timerElapsed++;
  var m=String(Math.floor(timerElapsed/60)).padStart(2,'0'), s=String(timerElapsed%60).padStart(2,'0');
  var tm=String(Math.floor(totalTime/60)).padStart(2,'0'), ts=String(totalTime%60).padStart(2,'0');
  document.getElementById('timeDisplay').textContent = m+':'+s+' / '+tm+':'+ts;
  var pct = totalTime>0 ? Math.min(100,timerElapsed/totalTime*100) : 0;
  document.getElementById('progressFill').style.width = pct+'%';
  if(timerElapsed>=totalTime) clearInterval(timerInterval);
}, 1000);` : `
function fmtTime(sec) {
  var m = String(Math.floor(sec/60)).padStart(2,'0');
  var s = String(sec%60).padStart(2,'0');
  return m+':'+s;
}
function updateVideoTimer(cur, dur) {
  document.getElementById('timeDisplay').textContent = fmtTime(cur) + ' / ' + fmtTime(dur);
  var pct = dur > 0 ? Math.min(100, cur/dur*100) : 0;
  document.getElementById('progressFill').style.width = pct + '%';
}
${(p.videoUrl||'').match(/youtube|youtu\.be/) ? `
var ytPlayer = null;
var ytRAF = null;
window.onYouTubeIframeAPIReady = function() {
  ytPlayer = new YT.Player('videoPlayer_0', {
    events: { 'onReady': function() { pollYT(); } }
  });
};
function pollYT() {
  function tick() {
    if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
      updateVideoTimer(Math.floor(ytPlayer.getCurrentTime()||0), Math.floor(ytPlayer.getDuration()||0));
    }
    ytRAF = requestAnimationFrame(tick);
  }
  tick();
}` : `
var vid = document.getElementById('videoPlayer_0');
if (vid) {
  function tickV() {
    updateVideoTimer(Math.floor(vid.currentTime||0), Math.floor(vid.duration||0));
    requestAnimationFrame(tickV);
  }
  tickV();
}`}
`}

function quizComplete() {
  var nextBtn = document.querySelector('.bottom-bar .nav-btn.next');
  if (nextBtn && !nextBtn.disabled) nextBtn.click();
}

${getQuizAssessmentJS(session)}

${p.type === 'summary' ? `
(function(){
  var page = document.querySelector('.page.scrollable[data-scroll-lock="true"]');
  var nextBtn = document.getElementById('nextBtn');
  if (!page || !nextBtn) return;
  setTimeout(function(){
    if (page.scrollHeight <= page.clientHeight + 10) return;
    var origOnclick = nextBtn.getAttribute('onclick');
    nextBtn.removeAttribute('onclick');
    nextBtn.classList.add('scroll-locked');
    nextBtn.textContent = '스크롤을 내려주세요';
    var fade = page.querySelector('.scroll-fade');
    var hint = page.querySelector('.scroll-hint');
    page.onscroll = function() {
      var atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 40;
      if (atBottom) {
        nextBtn.classList.remove('scroll-locked');
        nextBtn.textContent = '${nextFile ? '다음 ▶' : '완료'}';
        if (origOnclick) nextBtn.setAttribute('onclick', origOnclick);
        if (fade) fade.classList.add('hidden');
        if (hint) hint.classList.add('hidden');
        page.onscroll = null;
      }
    };
  }, 100);
})();` : ''}
${p.type === 'preAssessment' ? `setupPaScrollLock(0, 0);` : ''}
</${'script'}>
</body>
</html>`;
}
