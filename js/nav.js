// ═══════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════
function switchView(view) {
  APP.currentView = view;
  APP.currentPageIdx = -1;
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === view);
  });
  document.querySelectorAll('.session-header').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.page-item').forEach(el => el.classList.remove('active'));
  renderMainView();
  scheduleSave();
}

function selectSession(si) {
  APP.currentView = 'session';
  APP.currentSessionIdx = si;
  APP.currentPageIdx = -1;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.page-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.session-header').forEach(el => el.classList.toggle('active', parseInt(el.dataset.si) === si));
  renderMainView();
  scheduleSave();
}

function selectPage(si, pi) {
  APP.currentView = 'page';
  APP.currentSessionIdx = si;
  APP.currentPageIdx = pi;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.session-header').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.page-item').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.si) === si && parseInt(el.dataset.pi) === pi);
  });
  renderMainView();
  scheduleSave();
}

function toggleSession(si, event) {
  if (event) event.stopPropagation();
  APP.sessions[si].collapsed = !APP.sessions[si].collapsed;
  renderSessionList();
}

function renderSessionList() {
  const list = document.getElementById('sessionList');
  if (!list) return;
  const totalPages = APP.sessions.reduce((sum, s) => sum + s.pages.length, 0);
  document.getElementById('sessionCount').textContent = `(${APP.sessions.length}차시 / ${totalPages}p)`;

  list.innerHTML = APP.sessions.map((sess, si) => {
    const num = String(sess.chapterNumber || si+1).padStart(2,'0');
    const label = sess.sessionName || '(미입력)';
    const isCollapsed = sess.collapsed;
    const isActiveSession = APP.currentView === 'session' && APP.currentSessionIdx === si;

    let pagesHtml = '';
    if (!isCollapsed) {
      pagesHtml = sess.pages.map((p, pi) => {
        const isActivePage = APP.currentView === 'page' && APP.currentSessionIdx === si && APP.currentPageIdx === pi;
        return `<div class="page-item ${isActivePage ? 'active' : ''}" data-si="${si}" data-pi="${pi}" draggable="true" onclick="selectPage(${si},${pi})">
          <span class="drag-handle">⠿</span>
          <span class="pi-num">${String(pi+1).padStart(2,'0')}</span>
          <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.title || PAGE_TYPES[p.type]?.name}</span>
          <span class="pi-type">${PAGE_TYPES[p.type]?.icon}</span>
          <span class="pi-del" onclick="event.stopPropagation(); deletePage(${si},${pi})">✕</span>
        </div>`;
      }).join('');
      pagesHtml += `<button class="add-page-btn" onclick="showAddPageMenu(${si})" style="margin:4px 0;">+ 페이지 추가</button>`;
    }

    return `<div class="session-folder">
      <div class="session-header ${isActiveSession ? 'active' : ''}" data-si="${si}" onclick="selectSession(${si})">
        <span class="session-toggle ${isCollapsed ? 'collapsed' : ''}" onclick="toggleSession(${si}, event)">▼</span>
        <span style="font-size:13px;">📁</span>
        <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${num}차시 — ${esc(label)}</span>
        <span style="font-size:9px;color:var(--text3);font-family:'Fira Code',monospace;">${sess.pages.length}p</span>
        <span class="session-del" onclick="event.stopPropagation(); deleteSession(${si})">✕</span>
      </div>
      <div class="session-pages ${isCollapsed ? 'collapsed' : ''}">
        ${pagesHtml}
      </div>
    </div>`;
  }).join('');

  // Drag-drop for pages within sessions
  list.querySelectorAll('.page-item').forEach(item => {
    item.addEventListener('dragstart', e => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', JSON.stringify({ si: +item.dataset.si, pi: +item.dataset.pi }));
      item.style.opacity = '0.4';
    });
    item.addEventListener('dragend', () => { item.style.opacity = '1'; });
    item.addEventListener('dragover', e => {
      e.preventDefault(); e.dataTransfer.dropEffect = 'move';
      item.style.borderTop = '2px solid var(--cyan)';
    });
    item.addEventListener('dragleave', () => { item.style.borderTop = ''; });
    item.addEventListener('drop', e => {
      e.preventDefault(); item.style.borderTop = '';
      try {
        const from = JSON.parse(e.dataTransfer.getData('text/plain'));
        const toSi = +item.dataset.si;
        const toPi = +item.dataset.pi;
        if (from.si === toSi) {
          const pages = APP.sessions[toSi].pages;
          const [moved] = pages.splice(from.pi, 1);
          pages.splice(toPi, 0, moved);
          if (APP.currentSessionIdx === toSi) {
            if (APP.currentPageIdx === from.pi) APP.currentPageIdx = toPi;
            else if (from.pi < APP.currentPageIdx && toPi >= APP.currentPageIdx) APP.currentPageIdx--;
            else if (from.pi > APP.currentPageIdx && toPi <= APP.currentPageIdx) APP.currentPageIdx++;
          }
          renderSessionList();
          scheduleSave();
        }
      } catch(err) {}
    });
  });
}

function addSession() {
  const nextNum = APP.sessions.length + 1;
  APP.sessions.push(createDefaultSession(nextNum));
  renderSessionList();
  selectSession(APP.sessions.length - 1);
  showToast(`${nextNum}차시가 추가되었습니다.`, 'success');
  scheduleSave();
}

function deleteSession(si) {
  const sess = APP.sessions[si];
  const label = sess.sessionName || `${si+1}차시`;
  if (!confirm(`"${label}" 차시를 삭제하시겠습니까? (${sess.pages.length}개 페이지 포함)`)) return;
  APP.sessions.splice(si, 1);
  if (APP.currentSessionIdx >= APP.sessions.length) APP.currentSessionIdx = Math.max(0, APP.sessions.length - 1);
  APP.currentPageIdx = -1;
  renderSessionList();
  if (APP.sessions.length > 0) selectSession(APP.currentSessionIdx);
  else switchView('settings');
  scheduleSave();
}

// ─── Add Page Modal (scoped to session) ───
let _addPageTargetSession = 0;

function showAddPageMenu(si) {
  _addPageTargetSession = si;
  const modal = document.getElementById('addPageModal');
  const grid = document.getElementById('pageTypeGrid');
  grid.innerHTML = Object.entries(PAGE_TYPES).map(([key, val]) => `
    <button class="btn" onclick="addPage('${key}')" style="justify-content:center; padding:14px;">
      <span style="font-size:18px;">${val.icon}</span> ${val.name}
    </button>
  `).join('');
  modal.style.display = 'flex';
}

function closeAddPageModal() {
  document.getElementById('addPageModal').style.display = 'none';
}

function addPage(type) {
  const si = _addPageTargetSession;
  if (!APP.sessions[si]) return;
  APP.sessions[si].pages.push(createDefaultPage(type));
  APP.sessions[si].collapsed = false;
  closeAddPageModal();
  renderSessionList();
  selectPage(si, APP.sessions[si].pages.length - 1);
  showToast(`${PAGE_TYPES[type].name} 페이지가 추가되었습니다.`, 'success');
  scheduleSave();
}

function deletePage(si, pi) {
  const pages = APP.sessions[si].pages;
  const p = pages[pi];
  if (!confirm(`"${p.title || PAGE_TYPES[p.type].name}" 페이지를 삭제하시겠습니까?`)) return;
  pages.splice(pi, 1);
  if (APP.currentSessionIdx === si && APP.currentPageIdx >= pages.length) {
    APP.currentPageIdx = pages.length - 1;
  }
  renderSessionList();
  if (APP.currentSessionIdx === si && APP.currentPageIdx >= 0) selectPage(si, APP.currentPageIdx);
  else selectSession(si);
  scheduleSave();
}
