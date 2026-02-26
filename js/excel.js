// ═══════════════════════════════════════════
// EXCEL UPLOAD & TEMPLATE
// ═══════════════════════════════════════════

function renderExcel(title, body) {
  title.innerHTML = '📊 <span>엑셀 업로드</span>';
  body.innerHTML = `
    <div class="template-info">
      <strong>📋 엑셀 업로드 가이드:</strong> <code>기본설정</code> 탭 + <code>01차시</code>, <code>02차시</code>, ... 차시별 탭으로 구성된 엑셀을 업로드하면 전체 과정을 한 번에 등록할 수 있습니다.
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">📥</span> 파일 업로드</div>
      <div class="upload-zone" id="uploadZone" onclick="document.getElementById('excelInput').click()">
        <div class="uz-icon">📊</div>
        <div class="uz-title">엑셀 파일을 드래그하거나 클릭하여 업로드</div>
        <div class="uz-desc">.xlsx 형식 지원 (차시별 탭 / 레거시 자동 감지)</div>
        <input type="file" id="excelInput" accept=".xlsx,.xls,.csv" onchange="handleExcelUpload(event)">
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">📋</span> 차시별 탭 포맷</div>
      <div style="overflow-x:auto; font-size:11px; line-height:1.8;">
        <p><strong style="color:var(--yellow);">기본설정</strong> 탭: 과정명, 강사명</p>
        <p><strong style="color:var(--green);">01차시, 02차시, ...</strong> 탭: 차시별 모든 페이지를 한 탭에 나열</p>
        <div style="margin-top:12px;padding:12px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px solid var(--border);font-family:'Fira Code',monospace;font-size:10px;line-height:2;">
          Row 1: <span style="color:var(--cyan);">차시명</span> | [값]<br>
          Row 2: <span style="color:var(--cyan);">부제</span> | [값]<br>
          Row 3: (빈 행)<br>
          Row 4: <span style="color:var(--yellow);">페이지유형</span> | <span style="color:var(--yellow);">재생시간(분)</span> | <span style="color:var(--yellow);">내용/질문</span> | <span style="color:var(--yellow);">보기1</span> | <span style="color:var(--yellow);">보기2</span> | <span style="color:var(--yellow);">보기3</span> | <span style="color:var(--yellow);">보기4</span> | <span style="color:var(--yellow);">정답번호</span> | <span style="color:var(--yellow);">해설</span><br>
          Row 5+: 데이터 (페이지유형이 비어있으면 직전 페이지에 항목 추가)
        </div>
        <div class="form-hint" style="margin-top:12px;">
          ※ objectives: 내용/질문 열에 <code>목표: xxx</code> 또는 <code>내용: xxx</code> 접두어<br>
          ※ summary: 내용/질문 열에 <code>섹션: xxx</code>, <code>항목: xxx</code>, <code>세부: xxx</code> 접두어<br>
          ※ preAssessment 등급: 페이지유형 열에 <code>등급:초급</code>, <code>등급:중급</code>, <code>등급:상급</code><br>
          ※ 기존 레거시 단일탭 / 멀티탭(페이지유형별) 형식도 하위호환 지원
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">⬇️</span> 템플릿 다운로드</div>
      <button class="btn btn-primary" onclick="downloadTemplate()">📥 차시별 엑셀 템플릿 다운로드</button>
      <div class="form-hint" style="margin-top:8px;">기본설정 + 01차시 예시가 포함된 템플릿을 다운로드합니다.</div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">📤</span> 엑셀 추출 (역변환)</div>
      <button class="btn btn-success" onclick="exportToExcel()">📤 현재 구성 → 엑셀 추출</button>
      <div class="form-hint" style="margin-top:8px;">현재 구성된 모든 차시/페이지를 엑셀 파일로 내보냅니다.</div>
    </div>
  `;

  const zone = document.getElementById('uploadZone');
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('dragover');
    if (e.dataTransfer.files[0]) handleExcelFile(e.dataTransfer.files[0]);
  });
}

function handleExcelUpload(e) {
  if (e.target.files[0]) handleExcelFile(e.target.files[0]);
}

function handleExcelFile(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const wb = XLSX.read(e.target.result, { type:'binary' });

      // 1) 차시별 탭 포맷 감지 (01차시, 02차시, ...)
      const sessionSheets = wb.SheetNames.filter(n => /^\d{2}차시$/.test(n));
      if (sessionSheets.length > 0) {
        parseSessionTabExcel(wb, sessionSheets);
        return;
      }

      // 2) 레거시 멀티탭 포맷 (기본설정 + 페이지구성)
      if (wb.SheetNames.includes('기본설정') || wb.SheetNames.includes('페이지구성')) {
        parseLegacyMultiTabExcel(wb);
        return;
      }

      // 3) 레거시 단일탭 포맷
      parseLegacySingleTabExcel(wb);
    } catch(err) {
      showToast('엑셀 파싱 오류: ' + err.message, 'error');
    }
  };
  reader.readAsBinaryString(file);
}

// ─── NEW: 차시별 탭 파서 ───
function parseSessionTabExcel(wb, sessionSheets) {
  // Parse 기본설정
  if (wb.Sheets['기본설정']) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets['기본설정'], { header:1, defval:'' });
    rows.forEach(r => {
      const key = String(r[0]||'').trim();
      const val = String(r[1]||'').trim();
      if (key === '과정명') APP.settings.courseName = val;
      else if (key === '강사명') APP.settings.instructorName = val;
    });
  }

  const newSessions = [];

  sessionSheets.sort().forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header:1, defval:'' });

    const session = createDefaultSession(newSessions.length + 1);

    // Row 0: 차시명 | [값]
    if (rows[0]) session.sessionName = String(rows[0][1] || '').trim();
    // Row 1: 부제 | [값]
    if (rows[1]) session.sessionSubtitle = String(rows[1][1] || '').trim();
    // Row 2: 빈 행 (skip)
    // Row 3: 헤더 행 (skip)
    // Row 4+: 데이터

    let currentPage = null;

    for (let ri = 4; ri < rows.length; ri++) {
      const r = rows[ri];
      if (!r || r.every(c => c === '')) continue;

      const pageType = String(r[0] || '').trim();
      const rawPT = String(r[1] || '');
      const playTime = rawPT === '' ? null : rawPT.includes(':') ? strToPlayTime(rawPT) : parseFloat(rawPT) || 3;
      const content = String(r[2] || '');
      const opt1 = String(r[3] || '');
      const opt2 = String(r[4] || '');
      const opt3 = String(r[5] || '');
      const opt4 = String(r[6] || '');
      const answer = r[7] !== '' ? parseInt(r[7]) || 0 : 0;
      const explanation = String(r[8] || '');

      // 등급 설정 행
      if (pageType.startsWith('등급:')) {
        const levelName = pageType.replace('등급:', '').trim();
        if (currentPage && currentPage.type === 'preAssessment' && currentPage.levels) {
          const lvKey = levelName === '초급' ? 'beginner' : levelName === '중급' ? 'intermediate' : 'advanced';
          currentPage.levels[lvKey] = {
            min: parseFloat(content) || 0,
            max: parseFloat(opt1) || 100,
            label: levelName,
            downloadUrl: opt2 || ''
          };
        }
        continue;
      }

      // 페이지유형이 비어있으면 직전 페이지에 항목 추가
      if (!pageType && currentPage) {
        _addItemToPage(currentPage, content, opt1, opt2, opt3, opt4, answer, explanation);
        continue;
      }

      // 새 페이지
      const normalizedType = pageType.toLowerCase() === 'preassessment' ? 'preAssessment' : pageType.toLowerCase();
      if (!PAGE_TYPES[normalizedType]) continue;

      currentPage = createDefaultPage(normalizedType);
      // video만 엑셀 시간 적용, 나머지는 FIXED_PLAY_TIMES 고정
      if (normalizedType === 'video' && playTime !== null) currentPage.playTime = playTime;

      _initPageFromRow(currentPage, content, opt1, opt2, opt3, opt4, answer, explanation);
      session.pages.push(currentPage);
    }

    // chapterNumber from sheet name
    const numMatch = sheetName.match(/^(\d+)/);
    if (numMatch) session.chapterNumber = parseInt(numMatch[1]);

    newSessions.push(session);
  });

  if (newSessions.length === 0) { showToast('유효한 차시 데이터가 없습니다.', 'error'); return; }

  if (APP.sessions.length > 0 && !confirm('기존 차시를 모두 교체하시겠습니까?\n(취소하면 기존 뒤에 추가됩니다)')) {
    APP.sessions.push(...newSessions);
  } else {
    APP.sessions = newSessions;
  }

  renderSessionList();
  renderMainView();
  const totalPages = newSessions.reduce((s, sess) => s + sess.pages.length, 0);
  showToast(`${newSessions.length}개 차시 / ${totalPages}개 페이지가 등록되었습니다!`, 'success');
  scheduleSave();
  autoDetectVideoTimes();
}

// 첫 행으로 페이지 초기화
function _initPageFromRow(page, content, opt1, opt2, opt3, opt4, answer, explanation) {
  switch(page.type) {
    case 'intro':
    case 'outro':
      page.content = content;
      break;
    case 'video':
      page.videoUrl = content;
      break;
    case 'objectives':
      _addObjectiveItem(page, content);
      break;
    case 'summary':
      page.sections = [];
      _addSummaryItem(page, content);
      break;
    case 'review':
    case 'quiz':
      page.quizzes = [{ question: content, options: [opt1, opt2, opt3, opt4], answer: Math.max(0, answer - 1), explanation }];
      break;
    case 'preAssessment':
      page.quizzes = [{ question: content, options: [opt1, opt2, opt3, opt4], answer: Math.max(0, answer - 1) }];
      break;
  }
}

// 빈 유형 행 → 직전 페이지에 항목 추가
function _addItemToPage(page, content, opt1, opt2, opt3, opt4, answer, explanation) {
  switch(page.type) {
    case 'intro':
    case 'outro':
      page.content += '\n' + content;
      break;
    case 'objectives':
      _addObjectiveItem(page, content);
      break;
    case 'summary':
      _addSummaryItem(page, content);
      break;
    case 'review':
    case 'quiz':
      page.quizzes.push({ question: content, options: [opt1, opt2, opt3, opt4], answer: Math.max(0, answer - 1), explanation });
      break;
    case 'preAssessment':
      page.quizzes.push({ question: content, options: [opt1, opt2, opt3, opt4], answer: Math.max(0, answer - 1) });
      break;
  }
}

function _addObjectiveItem(page, content) {
  const c = content.trim();
  if (c.startsWith('목표:') || c.startsWith('목표：')) {
    const val = c.replace(/^목표[:：]\s*/, '');
    if (page.objectives.length === 1 && page.objectives[0] === '') page.objectives = [val];
    else page.objectives.push(val);
  } else if (c.startsWith('내용:') || c.startsWith('내용：')) {
    const val = c.replace(/^내용[:：]\s*/, '');
    if (page.contents.length === 1 && page.contents[0] === '') page.contents = [val];
    else page.contents.push(val);
  }
}

function _addSummaryItem(page, content) {
  const c = content.trim();
  if (c.startsWith('섹션:') || c.startsWith('섹션：')) {
    const val = c.replace(/^섹션[:：]\s*/, '');
    page.sections.push({ title: val, items: [] });
  } else if (c.startsWith('항목:') || c.startsWith('항목：')) {
    const val = c.replace(/^항목[:：]\s*/, '');
    if (page.sections.length === 0) page.sections.push({ title: '', items: [] });
    page.sections[page.sections.length - 1].items.push({ text: val, subitems: [] });
  } else if (c.startsWith('세부:') || c.startsWith('세부：')) {
    const val = c.replace(/^세부[:：]\s*/, '');
    if (page.sections.length === 0) page.sections.push({ title: '', items: [] });
    const sec = page.sections[page.sections.length - 1];
    if (sec.items.length === 0) sec.items.push({ text: '', subitems: [] });
    sec.items[sec.items.length - 1].subitems.push(val);
  }
}

// ─── Legacy multi-tab parser (기본설정 + 페이지구성 + 유형별탭) ───
function parseLegacyMultiTabExcel(wb) {
  function getSheet(name) {
    const ws = wb.Sheets[name];
    if (!ws) return [];
    return XLSX.utils.sheet_to_json(ws, { header:1, defval:'' }).slice(1).filter(r => r.some(c => c !== ''));
  }

  const settingsRows = getSheet('기본설정');
  let chapterNumber = 1, sessionName = '', sessionSubtitle = '';
  settingsRows.forEach(r => {
    const key = String(r[0]||'').trim();
    const val = String(r[1]||'').trim();
    if (key === '과정명') APP.settings.courseName = val;
    else if (key === '차시번호') chapterNumber = parseInt(val) || 1;
    else if (key === '차시명') sessionName = val;
    else if (key === '부제') sessionSubtitle = val;
    else if (key === '강사명') APP.settings.instructorName = val;
  });

  const pageRows = getSheet('페이지구성');
  if (pageRows.length === 0) { showToast('"페이지구성" 시트에 데이터가 없습니다.', 'error'); return; }

  const detailSheets = {
    '인트로': getSheet('인트로'), '복습하기': getSheet('복습하기'), '사전진단': getSheet('사전진단'),
    '학습설계': getSheet('학습설계'), '본영상': getSheet('본영상'), '정리하기': getSheet('정리하기'),
    '퀴즈': getSheet('퀴즈'), '아웃트로': getSheet('아웃트로'),
  };
  const typeToSheet = {
    intro:'인트로', review:'복습하기', preAssessment:'사전진단', objectives:'학습설계',
    video:'본영상', summary:'정리하기', quiz:'퀴즈', outro:'아웃트로',
  };

  const newPages = [];
  pageRows.forEach(r => {
    const order = parseInt(r[0]); if (!order) return;
    const rawType = String(r[1]).trim();
    const normalizedType = rawType.toLowerCase() === 'preassessment' ? 'preAssessment' : rawType.toLowerCase();
    if (!PAGE_TYPES[normalizedType]) return;
    const title = String(r[2] || PAGE_TYPES[normalizedType].name);
    const playTimeStr = String(r[3] || '03:00');
    // Convert mm:ss to minutes
    const parts = playTimeStr.split(':').map(Number);
    const playTime = (parts[0]||0) + (parts[1]||0)/60;

    const page = createDefaultPage(normalizedType);
    page.title = title;
    // video만 엑셀 시간 적용, 나머지는 FIXED_PLAY_TIMES 고정
    if (normalizedType === 'video') page.playTime = Math.round(playTime * 10) / 10;

    const sheetData = detailSheets[typeToSheet[normalizedType]] || [];
    const myRows = sheetData.filter(d => parseInt(d[0]) === order);

    switch(normalizedType) {
      case 'intro': case 'outro':
        if (myRows.length > 0) page.content = String(myRows[0][1] || ''); break;
      case 'review': case 'quiz': {
        const q = myRows.map(r2 => ({ question:String(r2[1]||''), options:[String(r2[2]||''),String(r2[3]||''),String(r2[4]||''),String(r2[5]||'')], answer:Math.max(0,parseInt(r2[6]||1)-1), explanation:String(r2[7]||'') }));
        if (q.length > 0) page.quizzes = q; break;
      }
      case 'preAssessment': {
        const q = myRows.filter(r2 => String(r2[1]||'').trim()).map(r2 => ({ question:String(r2[1]||''), options:[String(r2[2]||''),String(r2[3]||''),String(r2[4]||''),String(r2[5]||'')], answer:Math.max(0,parseInt(r2[6]||1)-1) }));
        if (q.length > 0) page.quizzes = q;
        let inLevel = false;
        for (const lr of sheetData) {
          const fc = String(lr[0]||'').trim();
          if (fc === '등급설정' || fc === '등급') { inLevel = true; continue; }
          if (inLevel && ['초급','중급','상급'].includes(fc)) {
            const lvKey = fc==='초급'?'beginner':fc==='중급'?'intermediate':'advanced';
            page.levels[lvKey] = { min:parseInt(lr[1])||0, max:parseInt(lr[2])||100, label:String(lr[3]||fc), downloadUrl:String(lr[4]||'') };
          }
        }
        break;
      }
      case 'objectives': {
        const obj = myRows.filter(r2 => String(r2[1]||'').trim()==='목표').map(r2 => String(r2[2]||''));
        const cnt = myRows.filter(r2 => String(r2[1]||'').trim()==='내용').map(r2 => String(r2[2]||''));
        if (obj.length > 0) page.objectives = obj;
        if (cnt.length > 0) page.contents = cnt;
        break;
      }
      case 'video':
        if (myRows.length > 0) page.videoUrl = String(myRows[0][1] || ''); break;
      case 'summary': {
        page.sections = [];
        let curSec = null, curItem = null;
        myRows.forEach(r2 => {
          const cat = String(r2[1]||'').trim(), ct = String(r2[2]||'');
          if (cat==='섹션') { curSec = { title:ct, items:[] }; page.sections.push(curSec); curItem = null; }
          else if (cat==='항목') { if (!curSec) { curSec = {title:'',items:[]}; page.sections.push(curSec); } curItem = {text:ct,subitems:[]}; curSec.items.push(curItem); }
          else if (cat==='세부') { if (!curItem) { if (!curSec) { curSec={title:'',items:[]}; page.sections.push(curSec); } curItem={text:'',subitems:[]}; curSec.items.push(curItem); } curItem.subitems.push(ct); }
        });
        if (page.sections.length === 0) page.sections = [{ title:'', items:[{ text:'', subitems:[''] }] }];
        break;
      }
    }
    newPages.push(page);
  });

  if (newPages.length === 0) { showToast('유효한 페이지가 없습니다.', 'error'); return; }

  // Wrap in a session
  const session = createDefaultSession(chapterNumber);
  session.sessionName = sessionName;
  session.sessionSubtitle = sessionSubtitle;
  session.pages = newPages;

  if (APP.sessions.length > 0 && !confirm('기존 차시를 모두 교체하시겠습니까?')) {
    APP.sessions.push(session);
  } else {
    APP.sessions = [session];
  }

  renderSessionList();
  renderMainView();
  showToast(`기본설정 적용 + ${newPages.length}개 페이지가 등록되었습니다!`, 'success');
  scheduleSave();
  autoDetectVideoTimes();
}

// ─── Legacy single-tab parser ───
function parseLegacySingleTabExcel(wb) {
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header:1, defval:'' });
  const dataRows = rows.slice(1).filter(r => r[0]);
  if (dataRows.length === 0) { showToast('유효한 데이터가 없습니다.', 'error'); return; }

  const newPages = [];
  let lastQuizPage = null;

  dataRows.forEach(r => {
    const type = String(r[0]).trim().toLowerCase();
    const pageTitle = String(r[1] || '');
    const content = String(r[2] || '');
    const playTimeStr = String(r[3] || '03:00');
    const parts = playTimeStr.split(':').map(Number);
    const playTime = Math.round(((parts[0]||0) + (parts[1]||0)/60) * 10) / 10;
    const explanation = String(r[9] || '');

    if (type === 'preassessment') {
      const entry = { question:content, options:[String(r[4]||''),String(r[5]||''),String(r[6]||''),String(r[7]||'')], answer:Math.max(0,parseInt(r[8]||1)-1) };
      if (lastQuizPage && lastQuizPage.type === 'preAssessment') { lastQuizPage.quizzes.push(entry); }
      else { const p = createDefaultPage('preAssessment'); p.title = pageTitle; p.quizzes = [entry]; newPages.push(p); lastQuizPage = p; }
    } else if ((type==='quiz'||type==='review') && r[4]) {
      const entry = { question:content, options:[String(r[4]||''),String(r[5]||''),String(r[6]||''),String(r[7]||'')], answer:Math.max(0,parseInt(r[8]||1)-1), explanation };
      if (lastQuizPage && lastQuizPage.type === type) { lastQuizPage.quizzes.push(entry); }
      else { const p = createDefaultPage(type); p.title = pageTitle; p.quizzes = [entry]; newPages.push(p); lastQuizPage = p; }
    } else {
      lastQuizPage = null;
      const normalType = type==='preassessment'?'preAssessment':type;
      const p = createDefaultPage(normalType);
      p.title = pageTitle;
      // video만 엑셀 시간 적용, 나머지는 FIXED_PLAY_TIMES 고정
      if (normalType === 'video') p.playTime = playTime;
      if (type==='intro'||type==='outro') p.content = content;
      else if (type==='objectives') { p.objectives = content.split('|').map(s=>s.trim()).filter(Boolean); if (r[4]) p.contents = String(r[4]).split('|').map(s=>s.trim()).filter(Boolean); }
      else if (type==='summary') { const items = r[4]?String(r[4]).split('|').map(s=>s.trim()).filter(Boolean):[''];  p.sections = [{title:content, items:items.map((it,idx)=>({text:it,subitems:idx===0&&r[5]?String(r[5]).split('|').map(s=>s.trim()).filter(Boolean):['']}))}]; }
      else if (type==='video') p.videoUrl = content;
      newPages.push(p);
    }
  });

  const session = createDefaultSession(1);
  session.pages = newPages;
  if (APP.sessions.length > 0 && !confirm('기존 차시를 모두 교체하시겠습니까?')) { APP.sessions.push(session); }
  else { APP.sessions = [session]; }

  renderSessionList();
  renderMainView();
  showToast(`${newPages.length}개 페이지가 등록되었습니다!`, 'success');
  scheduleSave();
  autoDetectVideoTimes();
}

// ─── Template Download (new 차시별 format) ───
function downloadTemplate() {
  const wb = XLSX.utils.book_new();

  // 기본설정
  const ws1 = XLSX.utils.aoa_to_sheet([
    ['항목', '값'],
    ['과정명', '게임개발 실무 마스터'],
    ['강사명', '홍길동'],
  ]);
  ws1['!cols'] = [{wch:14},{wch:30}];
  XLSX.utils.book_append_sheet(wb, ws1, '기본설정');

  // 01차시
  const ws2 = XLSX.utils.aoa_to_sheet([
    ['차시명', 'Unity기초 바로 알기'],
    ['부제', 'Unity 기초 다지기'],
    [],
    ['페이지유형','재생시간(MM:SS)','내용/질문','보기1','보기2','보기3','보기4','정답번호','해설'],
    ['intro', '01:00', '이 과정에서는 게임개발의 핵심을 배웁니다.'],
    ['preAssessment', '05:00', '게임 루프의 올바른 순서는?','입력→업데이트→렌더링','렌더링→입력→업데이트','업데이트→입력→렌더링','입력→렌더링→업데이트', 1],
    ['', '', 'Unity의 핵심 설계 패턴은?','컴포넌트 패턴','싱글톤 패턴','팩토리 패턴','옵저버 패턴', 1],
    ['등급:초급', '', 0, 30, 'https://example.com/beginner.pdf'],
    ['등급:중급', '', 31, 70, 'https://example.com/intermediate.pdf'],
    ['등급:상급', '', 71, 100, ''],
    ['review', '02:00', '게임 루프의 기본 구조는?','입력→업데이트→렌더링','컴파일→실행','로드→저장','연결→전송', 1, '게임 루프는 매 프레임 입력처리, 업데이트, 렌더링 순서로 실행됩니다.'],
    ['objectives', '01:00', '목표: Unity 기초 이해'],
    ['', '', '목표: 컴포넌트 패턴 학습'],
    ['', '', '목표: 물리 엔진 활용'],
    ['', '', '내용: 엔진 구조'],
    ['', '', '내용: 스크립팅'],
    ['', '', '내용: 물리 시뮬레이션'],
    ['video', '20:00', 'https://example.com/video.mp4'],
    ['quiz', '03:00', 'Unity에서 사용하는 설계 패턴은?','컴포넌트 패턴','싱글톤 패턴','팩토리 패턴','옵저버 패턴', 1, 'Unity는 컴포넌트 기반 설계 패턴을 핵심으로 사용합니다.'],
    ['', '', 'FixedUpdate의 주요 용도는?','물리 연산','UI 갱신','입력 처리','사운드 재생', 1, 'FixedUpdate는 고정 시간 간격으로 호출되어 물리 연산에 적합합니다.'],
    ['summary', '02:00', '섹션: 게임 개발 기초'],
    ['', '', '항목: 게임루프 이해'],
    ['', '', '세부: 프레임 관리'],
    ['', '', '세부: 성능 최적화'],
    ['', '', '항목: 컴포넌트 설계'],
    ['outro', '00:30', OUTRO_FIXED_CONTENT],
  ]);
  ws2['!cols'] = [{wch:16},{wch:12},{wch:35},{wch:22},{wch:22},{wch:22},{wch:22},{wch:8},{wch:40}];
  XLSX.utils.book_append_sheet(wb, ws2, '01차시');

  XLSX.writeFile(wb, 'LMS_HTML_Template.xlsx');
  showToast('차시별 템플릿이 다운로드되었습니다.', 'success');
}

// ─── Export to Excel (역변환) ───
function exportToExcel() {
  if (APP.sessions.length === 0) { showToast('내보낼 차시가 없습니다.', 'error'); return; }

  const wb = XLSX.utils.book_new();

  // 기본설정 탭
  const ws1 = XLSX.utils.aoa_to_sheet([
    ['항목', '값'],
    ['과정명', APP.settings.courseName || ''],
    ['강사명', APP.settings.instructorName || ''],
  ]);
  ws1['!cols'] = [{wch:14},{wch:40}];
  XLSX.utils.book_append_sheet(wb, ws1, '기본설정');

  // 차시별 탭
  APP.sessions.forEach((sess, si) => {
    const rows = [];
    rows.push(['차시명', sess.sessionName || '']);
    rows.push(['부제', sess.sessionSubtitle || '']);
    rows.push([]);
    rows.push(['페이지유형','재생시간(MM:SS)','내용/질문','보기1','보기2','보기3','보기4','정답번호','해설']);

    sess.pages.forEach(p => {
      const pt = playTimeToStr(p.playTime);
      switch(p.type) {
        case 'intro':
          rows.push(['intro', pt, p.content || '']);
          break;

        case 'outro':
          rows.push(['outro', pt, OUTRO_FIXED_CONTENT]);
          break;

        case 'video':
          rows.push(['video', pt, p.videoUrl || '']);
          break;

        case 'objectives': {
          let first = true;
          (p.objectives||[]).filter(Boolean).forEach(obj => {
            if (first) { rows.push(['objectives', pt, '목표: ' + obj]); first = false; }
            else rows.push(['', '', '목표: ' + obj]);
          });
          (p.contents||[]).filter(Boolean).forEach(ct => {
            if (first) { rows.push(['objectives', pt, '내용: ' + ct]); first = false; }
            else rows.push(['', '', '내용: ' + ct]);
          });
          if (first) rows.push(['objectives', pt, '']);
          break;
        }

        case 'review':
        case 'quiz': {
          const quizzes = p.quizzes || [];
          quizzes.forEach((q, qi) => {
            const row = [qi === 0 ? p.type : '', qi === 0 ? pt : '', q.question, ...(q.options||['','','','']), (q.answer||0) + 1, q.explanation || ''];
            rows.push(row);
          });
          if (quizzes.length === 0) rows.push([p.type, pt, '']);
          break;
        }

        case 'summary': {
          let first = true;
          (p.sections||[]).forEach(sec => {
            if (sec.title) {
              if (first) { rows.push(['summary', pt, '섹션: ' + sec.title]); first = false; }
              else rows.push(['', '', '섹션: ' + sec.title]);
            }
            (sec.items||[]).forEach(item => {
              if (item.text) {
                if (first) { rows.push(['summary', pt, '항목: ' + item.text]); first = false; }
                else rows.push(['', '', '항목: ' + item.text]);
              }
              (item.subitems||[]).filter(Boolean).forEach(sub => {
                if (first) { rows.push(['summary', pt, '세부: ' + sub]); first = false; }
                else rows.push(['', '', '세부: ' + sub]);
              });
            });
          });
          if (first) rows.push(['summary', pt, '']);
          break;
        }

        case 'preAssessment': {
          const quizzes = p.quizzes || [];
          quizzes.forEach((q, qi) => {
            const row = [qi === 0 ? 'preAssessment' : '', qi === 0 ? pt : '', q.question, ...(q.options||['','','','']), (q.answer||0) + 1, ''];
            rows.push(row);
          });
          if (quizzes.length === 0) rows.push(['preAssessment', pt, '']);
          // 등급 설정
          if (p.levels) {
            ['beginner','intermediate','advanced'].forEach(lv => {
              const d = p.levels[lv];
              if (d) {
                const label = lv === 'beginner' ? '초급' : lv === 'intermediate' ? '중급' : '상급';
                rows.push(['등급:' + label, '', d.min || 0, d.max || 100, d.downloadUrl || '']);
              }
            });
          }
          break;
        }
      }
    });

    const sheetName = String(sess.chapterNumber || si + 1).padStart(2, '0') + '차시';
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{wch:16},{wch:12},{wch:35},{wch:22},{wch:22},{wch:22},{wch:22},{wch:8},{wch:40}];
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  const fileName = (APP.settings.courseName || 'LMS_Export') + '.xlsx';
  XLSX.writeFile(wb, fileName);
  const totalPages = APP.sessions.reduce((s, sess) => s + sess.pages.length, 0);
  showToast(`${APP.sessions.length}개 차시 / ${totalPages}개 페이지가 엑셀로 추출되었습니다.`, 'success');
}
