// ═══════════════════════════════════════════
// RENDER MAIN VIEW
// ═══════════════════════════════════════════
function renderMainView() {
  const title = document.getElementById('viewTitle');
  const body = document.getElementById('mainBody');
  const actions = document.getElementById('headerActions');
  actions.innerHTML = '';

  switch(APP.currentView) {
    case 'settings': renderSettings(title, body); break;
    case 'design': renderDesign(title, body); break;
    case 'excel': renderExcel(title, body); break;
    case 'preview': renderPreview(title, body); break;
    case 'session': renderSessionSettings(title, body, actions); break;
    case 'page': renderPageEditor(title, body, actions); break;
  }
}

// ─── Settings View (과정 레벨) ───
function renderSettings(title, body) {
  title.innerHTML = '⚙️ <span>기본 설정</span>';
  body.innerHTML = `
    <div class="template-info">
      <strong>💡 시작하기:</strong> 과정 정보를 입력한 후, 좌측 "+ 차시 추가" 버튼으로 차시를 생성하세요.
      엑셀 업로드로 한 번에 전체 과정을 등록할 수도 있습니다.
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">🏢</span> 기관 정보</div>
      <div class="form-group">
        <label class="form-label">회사/기관 로고 <span class="required">*</span></label>
        <div class="logo-preview" id="logoPreview">${APP.settings.logoDataUrl ? `<img src="${APP.settings.logoDataUrl}">` : '<span style="color:var(--text3);font-size:11px;">로고 미등록</span>'}</div>
        <input type="file" id="logoInput" accept="image/*" onchange="handleLogoUpload(event)" style="display:none;">
        <button class="btn logo-upload-btn" onclick="document.getElementById('logoInput').click()">📎 로고 업로드</button>
        <div class="form-hint">PNG, JPG, SVG 권장. 투명 배경 PNG 최적.</div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">📚</span> 과정 정보</div>
      <div class="form-group">
        <label class="form-label">과정명 <span class="required">*</span></label>
        <input class="form-input" value="${esc(APP.settings.courseName)}" oninput="APP.settings.courseName=this.value" placeholder="예: 게임개발 실무 마스터">
      </div>
      <div class="form-group">
        <label class="form-label">강사명</label>
        <input class="form-input" value="${esc(APP.settings.instructorName)}" oninput="APP.settings.instructorName=this.value" placeholder="예: 홍길동">
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">💾</span> 데이터 관리</div>
      <button class="btn btn-danger" onclick="if(confirm('저장된 모든 데이터를 삭제하시겠습니까?')) { clearSavedState(); location.reload(); }">🗑 저장 데이터 초기화</button>
      <div class="form-hint" style="margin-top:8px;">브라우저에 자동저장된 작업 데이터를 모두 삭제합니다.</div>
    </div>
  `;
}

function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    APP.settings.logoDataUrl = ev.target.result;
    document.getElementById('logoPreview').innerHTML = `<img src="${ev.target.result}">`;
    showToast('로고가 업로드되었습니다.', 'success');
    scheduleSave();
  };
  reader.readAsDataURL(file);
}

// ─── Session Settings View (차시 레벨) ───
function renderSessionSettings(title, body, actions) {
  const si = APP.currentSessionIdx;
  const sess = APP.sessions[si];
  if (!sess) { switchView('settings'); return; }
  const num = String(sess.chapterNumber || si+1).padStart(2,'0');

  title.innerHTML = `📁 <span>${num}차시 설정</span>`;
  actions.innerHTML = `<button class="btn btn-danger" onclick="deleteSession(${si})">🗑 차시 삭제</button>`;

  body.innerHTML = `
    <div class="card">
      <div class="card-title"><span class="ct-icon">📁</span> 차시 정보</div>
      <div class="form-row">
        <div class="form-group" style="flex:0 0 100px;">
          <label class="form-label">차시 번호</label>
          <select class="form-input" onchange="APP.sessions[${si}].chapterNumber=+this.value; renderSessionList();" style="padding:8px;">
            ${Array.from({length:100}, (_, i) => `<option value="${i+1}" ${sess.chapterNumber === i+1 ? 'selected' : ''}>${String(i+1).padStart(2,'0')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">차시명 <span class="required">*</span></label>
          <input class="form-input" value="${esc(sess.sessionName)}" oninput="APP.sessions[${si}].sessionName=this.value; renderSessionList();" placeholder="예: Unity기초 바로 알기">
        </div>
        <div class="form-group">
          <label class="form-label">부제</label>
          <input class="form-input" value="${esc(sess.sessionSubtitle)}" oninput="APP.sessions[${si}].sessionSubtitle=this.value" placeholder="예: Unity 기초 다지기">
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">📄</span> 페이지 구성 (${sess.pages.length}개)</div>
      <div class="form-hint" style="margin-bottom:12px;">좌측 사이드바에서 페이지를 추가/편집/삭제할 수 있습니다.</div>
      ${sess.pages.length > 0 ? `<div style="display:flex;flex-direction:column;gap:4px;">
        ${sess.pages.map((p, pi) => `
          <div style="display:flex;align-items:center;gap:8px;padding:8px 12px;background:rgba(255,255,255,0.02);border-radius:6px;border:1px solid var(--border);cursor:pointer;" onclick="selectPage(${si},${pi})">
            <span style="font-size:9px;color:var(--text3);font-family:'Fira Code',monospace;">${String(pi+1).padStart(2,'0')}</span>
            <span style="font-size:14px;">${PAGE_TYPES[p.type]?.icon}</span>
            <span style="flex:1;font-size:12px;">${esc(p.title || PAGE_TYPES[p.type]?.name)}</span>
            <span style="font-size:10px;color:var(--text3);font-family:'Fira Code',monospace;">${playTimeToStr(p.playTime)}</span>
          </div>
        `).join('')}
      </div>` : '<div style="color:var(--text3);font-size:12px;text-align:center;padding:20px;">아직 페이지가 없습니다.</div>'}
    </div>
  `;
}

// ─── Design View ───
function renderDesign(title, body) {
  title.innerHTML = '🎨 <span>디자인 설정</span>';
  const d = APP.design;
  body.innerHTML = `
    <div class="template-info">
      <strong>🎮 GameDev Quest 테마</strong>가 기본 적용되어 있습니다. 아래에서 색상, 폰트, 효과를 자유롭게 커스터마이징하세요.
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">🎨</span> 색상</div>
      <div class="form-row-3">
        <div class="form-group">
          <label class="form-label">Primary</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.primaryColor}" onchange="APP.design.primaryColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.primaryColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.primaryColor=this.value; this.previousElementSibling.value=this.value">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Secondary</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.secondaryColor}" onchange="APP.design.secondaryColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.secondaryColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.secondaryColor=this.value; this.previousElementSibling.value=this.value">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Accent</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.accentColor}" onchange="APP.design.accentColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.accentColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.accentColor=this.value; this.previousElementSibling.value=this.value">
          </div>
        </div>
      </div>
      <div class="form-row-3">
        <div class="form-group">
          <label class="form-label">배경색</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.bgColor}" onchange="APP.design.bgColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.bgColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.bgColor=this.value">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">카드 배경색</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.cardColor}" onchange="APP.design.cardColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.cardColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.cardColor=this.value">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">텍스트 색상</label>
          <div class="color-input-wrap">
            <input type="color" value="${d.textColor}" onchange="APP.design.textColor=this.value; this.nextElementSibling.value=this.value">
            <input class="form-input" value="${d.textColor}" style="font-family:'Fira Code',monospace;font-size:11px;" onchange="APP.design.textColor=this.value">
          </div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">🔤</span> 타이포그래피</div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">본문 폰트</label>
          <select class="form-select" onchange="APP.design.fontFamily=this.value">
            ${['Noto Sans KR','Pretendard','IBM Plex Sans KR','Spoqa Han Sans Neo'].map(f => `<option value="${f}" ${d.fontFamily===f?'selected':''}>${f}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">제목 폰트</label>
          <select class="form-select" onchange="APP.design.headingFont=this.value">
            ${['Press Start 2P','Black Han Sans','Do Hyeon','Jua','Noto Sans KR'].map(f => `<option value="${f}" ${d.headingFont===f?'selected':''}>${f}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">본문 크기 (px): <strong id="bfsVal">${d.baseFontSize}</strong></label>
          <input type="range" min="12" max="22" value="${d.baseFontSize}" oninput="APP.design.baseFontSize=+this.value; document.getElementById('bfsVal').textContent=this.value" style="width:100%; accent-color:var(--cyan);">
        </div>
        <div class="form-group">
          <label class="form-label">제목 크기 (px): <strong id="hfsVal">${d.headingSize}</strong></label>
          <input type="range" min="16" max="60" value="${d.headingSize}" oninput="APP.design.headingSize=+this.value; document.getElementById('hfsVal').textContent=this.value" style="width:100%; accent-color:var(--cyan);">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Border Radius (px): <strong id="brVal">${d.borderRadius}</strong></label>
        <input type="range" min="0" max="24" value="${d.borderRadius}" oninput="APP.design.borderRadius=+this.value; document.getElementById('brVal').textContent=this.value" style="width:100%; accent-color:var(--cyan);">
      </div>
    </div>
    <div class="card">
      <div class="card-title"><span class="ct-icon">✨</span> 효과</div>
      <div class="form-row-3">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" ${d.enableScanlines?'checked':''} onchange="APP.design.enableScanlines=this.checked" style="accent-color:var(--cyan);"> 스캔라인 효과
        </label>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" ${d.enableGridBg?'checked':''} onchange="APP.design.enableGridBg=this.checked" style="accent-color:var(--cyan);"> 그리드 배경
        </label>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" ${d.enableGlow?'checked':''} onchange="APP.design.enableGlow=this.checked" style="accent-color:var(--cyan);"> 네온 글로우
        </label>
      </div>
    </div>
  `;
}

// ─── Page Editor ───
function renderPageEditor(title, body, actions) {
  const si = APP.currentSessionIdx;
  const pi = APP.currentPageIdx;
  const sess = APP.sessions[si];
  if (!sess || pi < 0 || pi >= sess.pages.length) { switchView('settings'); return; }
  const page = sess.pages[pi];
  const pt = PAGE_TYPES[page.type];

  title.innerHTML = `${pt.icon} <span>${pt.name} 편집</span>`;
  actions.innerHTML = `<button class="btn btn-danger" onclick="deletePage(${si},${pi})">🗑 삭제</button>`;

  const isIntroOutro = page.type === 'intro' || page.type === 'outro';

  let html = `
    <div class="card">
      <div class="card-title"><span class="ct-icon">📄</span> 기본 정보</div>
      <div class="form-row">
        ${isIntroOutro ? `
          <div class="form-group">
            <label class="form-label">제목 (차시명 자동 사용)</label>
            <input class="form-input" value="${esc(getFullSessionName(sess) || '(차시명 미입력)')}" disabled style="opacity:0.5;">
          </div>
        ` : `
          <div class="form-group">
            <label class="form-label">페이지 제목</label>
            <input class="form-input" value="${esc(page.title)}" oninput="APP.sessions[${si}].pages[${pi}].title=this.value; renderSessionList();">
          </div>
        `}
        <div class="form-group">
          <label class="form-label">재생시간 (MM:SS)${page.type !== 'video' ? ' <span style="color:var(--text3);font-weight:400;">— 고정</span>' : ''}</label>
          <input class="form-input" type="text" value="${playTimeToStr(page.playTime)}" ${page.type !== 'video' ? 'disabled style="font-family:\'Fira Code\',monospace;opacity:0.5;cursor:not-allowed;"' : 'onchange="APP.sessions['+si+'].pages['+pi+'].playTime=strToPlayTime(this.value); scheduleSave();" placeholder="03:00" maxlength="5" style="font-family:\'Fira Code\',monospace;"'}>
        </div>
      </div>
    </div>
  `;

  switch(page.type) {
    case 'intro':
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">📝</span> 내용</div>
        <div class="form-group">
          <label class="form-label">설명 텍스트</label>
          <textarea class="form-textarea" rows="6" oninput="APP.sessions[${si}].pages[${pi}].content=this.value">${esc(page.content||'')}</textarea>
        </div>
      </div>`;
      break;

    case 'outro':
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">📝</span> 내용</div>
        <div class="form-group">
          <label class="form-label">고정 멘트</label>
          <textarea class="form-textarea" rows="3" disabled style="opacity:0.6;">${esc(OUTRO_FIXED_CONTENT)}</textarea>
          <div class="form-hint">아웃트로 멘트는 고정값입니다.</div>
        </div>
      </div>`;
      break;

    case 'objectives':
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">🎯</span> 학습 목표 / 학습 내용</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
          <div>
            <div class="form-label" style="margin-bottom:10px;">학습 목표</div>
            ${(page.objectives||['']).map((obj, oi) => `
              <div style="display:flex;gap:8px;margin-bottom:8px;">
                <span style="color:var(--text3);font-family:'Fira Code',monospace;font-size:10px;padding-top:12px;">${oi+1}</span>
                <input class="form-input" value="${esc(obj)}" oninput="APP.sessions[${si}].pages[${pi}].objectives[${oi}]=this.value" placeholder="학습 목표">
                <button class="btn btn-danger" onclick="APP.sessions[${si}].pages[${pi}].objectives.splice(${oi},1); renderMainView();" style="padding:8px;">✕</button>
              </div>
            `).join('')}
            <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].objectives.push(''); renderMainView();">+ 목표 추가</button>
          </div>
          <div>
            <div class="form-label" style="margin-bottom:10px;">학습 내용</div>
            ${(page.contents||['']).map((ct, ci) => `
              <div style="display:flex;gap:8px;margin-bottom:8px;">
                <span style="color:var(--text3);font-family:'Fira Code',monospace;font-size:10px;padding-top:12px;">${ci+1}</span>
                <input class="form-input" value="${esc(ct)}" oninput="APP.sessions[${si}].pages[${pi}].contents[${ci}]=this.value" placeholder="학습 내용">
                <button class="btn btn-danger" onclick="APP.sessions[${si}].pages[${pi}].contents.splice(${ci},1); renderMainView();" style="padding:8px;">✕</button>
              </div>
            `).join('')}
            <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].contents.push(''); renderMainView();">+ 내용 추가</button>
          </div>
        </div>
      </div>`;
      break;

    case 'video':
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">▶️</span> 영상 설정</div>
        <div class="form-group">
          <label class="form-label">영상 URL <span class="required">*</span></label>
          <input class="form-input" id="videoUrl_${si}_${pi}" value="${esc(page.videoUrl||'')}" oninput="APP.sessions[${si}].pages[${pi}].videoUrl=this.value" placeholder="https://example.com/video.mp4">
          <div class="form-hint">MP4, YouTube 임베드 URL 등 지원.</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn btn-primary" onclick="detectAndApplyDuration(${si},${pi})">🎬 영상 길이 자동 감지</button>
          <span id="detectStatus_${si}_${pi}" style="font-size:11px;color:var(--text3);"></span>
        </div>
      </div>`;
      break;

    case 'summary':
      if (!page.sections) page.sections = [{ title:'', items:[{ text:'', subitems:[''] }] }];
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">📝</span> 핵심 요약 (계층 구조)</div>
        ${page.sections.map((sec, sci) => `
          <div style="border:1px solid var(--border);border-radius:8px;padding:14px;margin-bottom:12px;background:rgba(255,255,255,0.01);">
            <div style="display:flex;gap:8px;margin-bottom:10px;">
              <span style="color:var(--accent);font-weight:700;padding-top:10px;">§${sci+1}</span>
              <input class="form-input" value="${esc(sec.title)}" oninput="APP.sessions[${si}].pages[${pi}].sections[${sci}].title=this.value" placeholder="대제목 (섹션명)">
              <button class="btn btn-danger" onclick="APP.sessions[${si}].pages[${pi}].sections.splice(${sci},1); renderMainView();" style="padding:8px;">✕</button>
            </div>
            ${(sec.items||[]).map((item, ii) => `
              <div style="margin-left:24px;border-left:2px solid var(--border);padding-left:12px;margin-bottom:8px;">
                <div style="display:flex;gap:8px;margin-bottom:6px;">
                  <span style="color:var(--cyan);font-size:10px;padding-top:12px;">├</span>
                  <input class="form-input" value="${esc(item.text)}" oninput="APP.sessions[${si}].pages[${pi}].sections[${sci}].items[${ii}].text=this.value" placeholder="항목">
                  <button class="btn btn-danger" onclick="APP.sessions[${si}].pages[${pi}].sections[${sci}].items.splice(${ii},1); renderMainView();" style="padding:6px;font-size:10px;">✕</button>
                </div>
                ${(item.subitems||[]).map((sub, sbi) => `
                  <div style="display:flex;gap:8px;margin-left:28px;margin-bottom:4px;">
                    <span style="color:var(--text3);font-size:10px;padding-top:12px;">└</span>
                    <input class="form-input" value="${esc(sub)}" oninput="APP.sessions[${si}].pages[${pi}].sections[${sci}].items[${ii}].subitems[${sbi}]=this.value" placeholder="세부항목" style="font-size:12px;">
                    <button class="btn btn-danger" onclick="APP.sessions[${si}].pages[${pi}].sections[${sci}].items[${ii}].subitems.splice(${sbi},1); renderMainView();" style="padding:4px;font-size:9px;">✕</button>
                  </div>
                `).join('')}
                <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].sections[${sci}].items[${ii}].subitems.push(''); renderMainView();" style="margin-left:28px;margin-top:4px;font-size:10px;padding:6px;">+ 세부항목</button>
              </div>
            `).join('')}
            <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].sections[${sci}].items.push({text:'',subitems:['']});renderMainView();" style="margin-left:24px;margin-top:4px;">+ 항목 추가</button>
          </div>
        `).join('')}
        <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].sections.push({title:'',items:[{text:'',subitems:['']}]});renderMainView();">+ 섹션 추가</button>
      </div>`;
      break;

    case 'review':
    case 'quiz':
      html += renderQuizEditor(si, pi, page);
      break;

    case 'preAssessment':
      html += renderPreAssessEditor(si, pi, page);
      html += `<div class="card">
        <div class="card-title"><span class="ct-icon">📊</span> 등급 분류 설정</div>
        <div class="form-hint" style="margin-bottom:12px;">정답률(%)에 따라 등급을 분류합니다.</div>
        <div class="level-config">
          ${['beginner','intermediate','advanced'].map(lv => {
            const lvData = page.levels?.[lv] || {min:0,max:100,label:'',downloadUrl:''};
            return `<div class="level-card">
              <h4 style="color:${lv==='beginner'?'var(--orange)':lv==='intermediate'?'var(--cyan)':'var(--green)'};">${lvData.label||lv}</h4>
              <div class="form-group">
                <label class="form-label">범위 (%)</label>
                <div style="display:flex;gap:4px;align-items:center;">
                  <input class="form-input" type="number" value="${lvData.min}" style="width:60px;text-align:center;" oninput="APP.sessions[${si}].pages[${pi}].levels['${lv}'].min=+this.value">
                  <span>~</span>
                  <input class="form-input" type="number" value="${lvData.max}" style="width:60px;text-align:center;" oninput="APP.sessions[${si}].pages[${pi}].levels['${lv}'].max=+this.value">
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">보충자료 URL</label>
                <input class="form-input" value="${esc(lvData.downloadUrl||'')}" oninput="APP.sessions[${si}].pages[${pi}].levels['${lv}'].downloadUrl=this.value" placeholder="https://..." style="font-size:10px;">
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
      break;
  }

  body.innerHTML = html;
}

function renderQuizEditor(si, pi, page) {
  const quizzes = page.quizzes || [];
  return `<div class="card">
    <div class="card-title"><span class="ct-icon">❓</span> 퀴즈 문항 (${quizzes.length}개)</div>
    ${quizzes.map((q, qi) => `
      <div class="quiz-item">
        <div class="quiz-item-header">
          <span class="quiz-item-num">Q${qi+1}</span>
          <button class="quiz-item-del" onclick="APP.sessions[${si}].pages[${pi}].quizzes.splice(${qi},1); renderMainView();">✕ 삭제</button>
        </div>
        <div class="form-group">
          <label class="form-label">질문</label>
          <input class="form-input" value="${esc(q.question)}" oninput="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].question=this.value">
        </div>
        <div class="quiz-options">
          ${(q.options||['','','','']).map((opt, oi) => `
            <div class="quiz-opt-row">
              <input type="radio" name="quiz_${si}_${pi}_${qi}" ${q.answer===oi?'checked':''} onchange="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].answer=${oi}">
              <input class="form-input" value="${esc(opt)}" oninput="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].options[${oi}]=this.value" placeholder="보기 ${oi+1}" style="flex:1;">
            </div>
          `).join('')}
        </div>
        <div class="form-hint">● 라디오버튼으로 정답을 선택하세요.</div>
        <div class="form-group" style="margin-top:10px;">
          <label class="form-label">해설</label>
          <textarea class="form-textarea" rows="2" oninput="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].explanation=this.value" placeholder="정답 해설을 입력하세요 (선택)">${esc(q.explanation||'')}</textarea>
        </div>
      </div>
    `).join('')}
    <button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].quizzes.push({question:'',options:['','','',''],answer:0,explanation:''}); renderMainView();">+ 문항 추가</button>
  </div>`;
}

function renderPreAssessEditor(si, pi, page) {
  const quizzes = page.quizzes || [];
  const keys = ['①','②','③','④'];
  return `<div class="card">
    <div class="card-title"><span class="ct-icon">📋</span> 사전진단 문항 (${quizzes.length}개, 최대 20개)</div>
    ${quizzes.map((q, qi) => `
      <div class="quiz-item">
        <div class="quiz-item-header">
          <span class="quiz-item-num">Q${qi+1}</span>
          <button class="quiz-item-del" onclick="APP.sessions[${si}].pages[${pi}].quizzes.splice(${qi},1); renderMainView();">✕ 삭제</button>
        </div>
        <div class="form-group">
          <label class="form-label">질문</label>
          <input class="form-input" value="${esc(q.question)}" oninput="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].question=this.value" placeholder="질문을 입력하세요">
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
          ${(q.options||['','','','']).map((opt, oi) => `
            <div style="display:flex;align-items:center;gap:6px;">
              <label style="cursor:pointer;display:flex;align-items:center;gap:4px;flex-shrink:0;">
                <input type="radio" name="pa_${si}_${pi}_${qi}" ${q.answer===oi?'checked':''} onchange="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].answer=${oi}; renderMainView();" style="accent-color:var(--cyan);">
                <span style="font-size:12px;color:var(--cyan);">${keys[oi]}</span>
              </label>
              <input class="form-input" value="${esc(opt)}" oninput="APP.sessions[${si}].pages[${pi}].quizzes[${qi}].options[${oi}]=this.value" placeholder="선택지 ${oi+1}" style="flex:1;padding:6px 10px;font-size:12px;">
            </div>
          `).join('')}
        </div>
      </div>
    `).join('')}
    ${quizzes.length < 20 ? `<button class="add-quiz-btn" onclick="APP.sessions[${si}].pages[${pi}].quizzes.push({question:'',options:['','','',''],answer:0}); renderMainView();">+ 문항 추가</button>` : '<div class="form-hint" style="text-align:center;margin-top:8px;">최대 20문항까지 추가할 수 있습니다.</div>'}
  </div>`;
}

// ─── Video Duration Detect (editor button) ───
function detectAndApplyDuration(si, pi) {
  const page = APP.sessions[si].pages[pi];
  const status = document.getElementById(`detectStatus_${si}_${pi}`);
  if (!page.videoUrl) { if (status) status.textContent = '❌ URL을 먼저 입력하세요'; return; }
  if (status) { status.textContent = '⏳ 감지 중...'; status.style.color = 'var(--cyan)'; }
  detectVideoDuration(page.videoUrl).then(sec => {
    page.playTime = Math.round(sec / 60 * 100) / 100;
    scheduleSave();
    renderMainView();
    showToast(`영상 길이 감지 완료: ${playTimeToStr(page.playTime)}`, 'success');
  }).catch(err => {
    if (status) { status.textContent = `❌ 감지 실패 — 현재 값(${playTimeToStr(page.playTime)}) 유지`; status.style.color = 'var(--danger)'; }
  });
}

// ─── Preview (current session) ───
function renderPreview(title, body) {
  title.innerHTML = '👁️ <span>미리보기</span>';
  const sess = currentSession();
  if (!sess || sess.pages.length === 0) {
    body.innerHTML = '<div class="template-info">미리볼 페이지가 없습니다. 차시를 선택하고 페이지를 추가하세요.</div>';
    return;
  }
  const html = generateOutputHTML(sess);
  body.innerHTML = `<iframe class="preview-frame" id="previewFrame" sandbox="allow-scripts allow-same-origin allow-popups"></iframe>`;
  document.getElementById('previewFrame').srcdoc = html;
}
