// ─── State ────────────────────────────────────────────────────────────────────
const State = {
  draftGenerated: false,
  currentDraft: SCORECARD_DRAFT,
  draftEl: null,
  templateChoice: null,
  currentFile: 'sort.ts'   // used by the Code Review tab
};

// ─── Shared helpers ─────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tsToSeconds(ts) {
  if (!ts) return 0;
  const parts = ts.split(':').map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2200);
}

function autoResize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
}

// lightweight markdown → HTML (headings, bold, bullet lists, paragraphs)
function renderMarkdown(md) {
  const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const lines = escapeHtml(md).split('\n');
  let html = '';
  let para = [];
  let inList = false;
  const flushPara = () => { if (para.length) { html += `<p>${inline(para.join('<br>'))}</p>`; para = []; } };
  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };

  lines.forEach(raw => {
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('## ')) {
      flushPara(); closeList();
      html += `<h2>${inline(line.slice(3))}</h2>`;
    } else if (/^\s*-\s+/.test(line)) {
      flushPara();
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${inline(line.replace(/^\s*-\s+/, ''))}</li>`;
    } else if (line.trim() === '') {
      flushPara(); closeList();
    } else {
      closeList();
      para.push(line);
    }
  });
  flushPara(); closeList();
  return html;
}

// ════════════════════════════════════════════════════════════════════════════
// EVALUATION PANEL
// ════════════════════════════════════════════════════════════════════════════
const STATUS = {
  'captured':     { cls: 'captured',     icon: 'ti-circle-check-filled' },
  'concern':      { cls: 'concern',      icon: 'ti-alert-triangle-filled' },
  'not-captured': { cls: 'not-captured', icon: 'ti-point-filled' }
};

function barColor(pct) {
  if (pct >= 75) return '#AEF96C';   /* lime */
  if (pct >= 50) return '#F5C800';   /* amber */
  return '#E12A43';                  /* red */
}

function renderCoverage() {
  const el = document.getElementById('coverage-card');
  el.className = 'coverage-card';
  el.innerHTML = `
    <div class="coverage-eyebrow">Skill signals coverage</div>
    <div class="coverage-figures">
      <span class="coverage-big">${EVALUATION.captured}/${EVALUATION.total_signals}</span>
      <span class="coverage-pct">${EVALUATION.coverage}%</span>
      <span class="coverage-label">coverage</span>
    </div>
    <div class="coverage-subtitle">signals captured across all phases</div>
    <div class="cov-bar-track"><div class="cov-bar-fill" style="width:${EVALUATION.coverage}%;"></div></div>`;
}

function questionRowHtml(sig, pi, qi) {
  const meta = STATUS[sig.state] || STATUS['not-captured'];
  const expandable = sig.state !== 'not-captured';
  const row = `
    <div class="q-row" data-phase="${pi}" data-q="${qi}" ${expandable ? '' : 'aria-disabled="true"'}>
      <span class="q-status ${meta.cls}"><i class="ti ${meta.icon}"></i></span>
      <span class="q-text">${escapeHtml(sig.q)}</span>
      ${expandable ? '<i class="ti ti-chevron-down q-chevron"></i>' : ''}
    </div>`;
  if (!expandable) return row;
  const detail = `
    <div class="q-detail" hidden>
      <div class="q-obs">${escapeHtml(sig.obs)}</div>
      <div class="evidence-card"><i class="ti ti-file-code"></i>${escapeHtml(sig.evidence)}</div>
      <span class="q-playback-link" data-ts="${sig.ts}">
        <i class="ti ti-player-play"></i> View in playback <span class="q-playback-ts">${sig.ts}</span>
      </span>
    </div>`;
  return row + detail;
}

function phaseCardHtml(phase, pi) {
  const rows = phase.signals.map((s, qi) => questionRowHtml(s, pi, qi)).join('');
  return `
    <div class="phase-card" data-phase="${pi}">
      <button class="phase-head" aria-expanded="false">
        <span class="phase-name">${escapeHtml(phase.name)}</span>
        <span class="pill pill-sm phase-done-pill">Done</span>
        <span class="phase-count">${phase.captured}/${phase.total} · ${phase.pct}%</span>
        <i class="ti ti-chevron-down phase-chevron"></i>
      </button>
      <div class="phase-oneliner">${escapeHtml(phase.summary)}</div>
      <div class="phase-questions" hidden>${rows}</div>
      <div class="phase-bar-track">
        <div class="phase-bar-fill" style="width:${phase.pct}%; background:${barColor(phase.pct)};"></div>
      </div>
    </div>`;
}

function renderPhases() {
  const wrap = document.getElementById('phase-cards');
  wrap.innerHTML = EVALUATION.phases.map((p, pi) => phaseCardHtml(p, pi)).join('');
  bindEvalEvents();
}

function bindEvalEvents() {
  const wrap = document.getElementById('phase-cards');

  wrap.querySelectorAll('.phase-head').forEach(head => {
    head.addEventListener('click', () => togglePhase(head.closest('.phase-card')));
  });

  wrap.querySelectorAll('.q-row:not([aria-disabled])').forEach(row => {
    row.addEventListener('click', () => toggleQuestion(row));
  });

  wrap.querySelectorAll('.q-playback-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.stopPropagation();
      jumpToPlayback(link.dataset.ts);
    });
  });
}

function togglePhase(card) {
  const open = card.classList.toggle('open');
  card.querySelector('.phase-head').setAttribute('aria-expanded', String(open));
  card.querySelector('.phase-questions').toggleAttribute('hidden', !open);
}

function toggleQuestion(row) {
  const open = row.classList.toggle('open');
  const detail = row.nextElementSibling;
  if (detail && detail.classList.contains('q-detail')) {
    detail.toggleAttribute('hidden', !open);
  }
}

// switch to the Playback tab and jump to the closest transcript line
function jumpToPlayback(ts) {
  if (typeof switchTab === 'function') switchTab('playback');
  setTimeout(() => {
    const lines = document.querySelectorAll('#transcript-lines .transcript-line');
    if (!lines.length) return;
    const target = tsToSeconds(ts);
    let best = Infinity, hit = null;
    lines.forEach(el => {
      const d = Math.abs(tsToSeconds(el.dataset.time) - target);
      if (d < best) { best = d; hit = el; }
    });
    if (hit) {
      lines.forEach(l => l.classList.remove('active'));
      hit.classList.add('active');
      hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 60);
}

// ════════════════════════════════════════════════════════════════════════════
// CHAT PANEL
// ════════════════════════════════════════════════════════════════════════════
function chatThread() { return document.getElementById('chat-thread'); }
function scrollChatBottom() {
  const sc = document.getElementById('chat-scroll');
  sc.scrollTop = sc.scrollHeight;
}

function appendUserMsg(text) {
  const div = document.createElement('div');
  div.className = 'chat-msg user';
  div.innerHTML = `
    <div class="bubble bubble-user">${escapeHtml(text)}</div>
    <div class="msg-time">${nowTime()}</div>`;
  chatThread().appendChild(div);
}

function appendAiMsg(text) {
  const div = document.createElement('div');
  div.className = 'chat-msg ai';
  div.innerHTML = `
    <div class="bubble bubble-ai">${escapeHtml(text)}</div>
    <div class="msg-time">${nowTime()}</div>`;
  chatThread().appendChild(div);
}

function appendDraftBubble(md) {
  const div = document.createElement('div');
  div.className = 'chat-msg draft';
  div.innerHTML = `
    <div class="bubble-draft">
      <div class="draft-head">
        <span class="draft-head-title">Scorecard draft</span>
        <button class="btn btn-primary btn-sm draft-copy-btn"><i class="ti ti-copy"></i> Copy draft</button>
      </div>
      <div class="draft-md">${renderMarkdown(md)}</div>
    </div>
    <div class="msg-time">${nowTime()}</div>`;
  chatThread().appendChild(div);
  State.draftEl = div;
  State.currentDraft = md;
  div.querySelector('.draft-copy-btn').addEventListener('click', copyDraft);
}

function updateDraftInPlace(md) {
  State.currentDraft = md;
  if (!State.draftEl) return;
  const bubble = State.draftEl.querySelector('.bubble-draft');
  const body = State.draftEl.querySelector('.draft-md');
  bubble.style.opacity = '0.45';
  setTimeout(() => {
    body.innerHTML = renderMarkdown(md);
    bubble.style.opacity = '1';
  }, 180);
}

function copyDraft() {
  if (!State.draftEl) return;
  const btn = State.draftEl.querySelector('.draft-copy-btn');
  const done = () => {
    showToast('Copied to clipboard');
    btn.innerHTML = '<i class="ti ti-check"></i> Copied!';
    btn.classList.add('btn-success');
    btn.classList.remove('btn-primary');
    setTimeout(() => {
      btn.innerHTML = '<i class="ti ti-copy"></i> Copy draft';
      btn.classList.remove('btn-success');
      btn.classList.add('btn-primary');
    }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(State.currentDraft).then(done).catch(done);
  } else {
    done();
  }
}

let typingTimer = null;
function showTypingIndicator() {
  const div = document.createElement('div');
  div.id = 'typing-indicator';
  div.className = 'chat-msg ai';
  div.innerHTML = `<div class="chat-typing"><span></span><span></span><span></span></div>`;
  chatThread().appendChild(div);
  scrollChatBottom();
}
function removeTypingIndicator() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

function matchRefine(text) {
  const t = text.toLowerCase();
  if (t.includes('short'))  return POST_DRAFT_CHIPS[0];
  if (t.includes('build'))  return POST_DRAFT_CHIPS[1];
  if (t.includes('quote'))  return POST_DRAFT_CHIPS[2];
  if (t.includes('bullet')) return POST_DRAFT_CHIPS[3];
  return null;
}

// free-text / suggestion-chip send → user msg, 600ms delay, AI reply
function handleSend(text) {
  if (!text || !text.trim()) return;
  appendUserMsg(text.trim());
  scrollChatBottom();
  showTypingIndicator();
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => {
    removeTypingIndicator();
    if (State.draftGenerated) {
      const m = matchRefine(text);
      if (m) {
        updateDraftInPlace(m.draft());
        appendAiMsg(m.reply);
      } else {
        appendAiMsg("I can adjust the draft's length, detail, or format — try “make it shorter”, “more detail on the Build phase”, “add specific quotes”, or “reformat as bullets”.");
      }
    } else {
      appendAiMsg(PRE_DRAFT_RESPONSES[preDraftKeyFor(text)]);
    }
    scrollChatBottom();
  }, 600);
}

// suggestion / refinement chips
function renderChips(mode) {
  const el = document.getElementById('suggestion-chips');
  const labels = mode === 'post' ? POST_DRAFT_CHIPS.map(c => c.label) : SUGGESTION_CHIPS;
  el.innerHTML = labels
    .map((l, i) => `<button class="chip" data-idx="${i}">${escapeHtml(l)}</button>`)
    .join('');
  el.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const i = +chip.dataset.idx;
      if (mode === 'post') {
        // modify the visible draft in place — no new message bubble
        const c = POST_DRAFT_CHIPS[i];
        updateDraftInPlace(c.draft());
      } else {
        handleSend(SUGGESTION_CHIPS[i]);
      }
    });
  });
}

function initChat() {
  // initial AI greeting
  chatThread().innerHTML = '';
  appendAiMsg(INITIAL_AI_MESSAGE);

  renderChips('pre');

  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send-btn');
  const send = () => {
    const text = input.value;
    input.value = '';
    autoResize(input);
    handleSend(text);
  };
  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });
  input.addEventListener('input', () => autoResize(input));

  // Generate scorecard draft CTA → template modal
  document.getElementById('generate-draft-btn').addEventListener('click', showTemplateModal);
}

// ════════════════════════════════════════════════════════════════════════════
// SCORECARD DRAFT FLOW
// ════════════════════════════════════════════════════════════════════════════
function generateDraft() {
  State.draftGenerated = true;

  appendDraftBubble(SCORECARD_DRAFT);
  appendAiMsg("Let me know if you'd like me to adjust anything.");

  // hide the CTA, swap chips to refinement set
  document.getElementById('generate-draft-btn').setAttribute('hidden', '');
  renderChips('post');

  // refine-mode placeholder
  document.getElementById('chat-input').placeholder =
    "Refine this draft… e.g., 'make it shorter', 'add a quote about AI collaboration'";

  scrollChatBottom();
}

// ─── Template modal ───────────────────────────────────────────────────────────
function showTemplateModal() {
  document.getElementById('modal-overlay').removeAttribute('hidden');
  document.getElementById('modal-template').removeAttribute('hidden');
  document.getElementById('modal-placeholder').setAttribute('hidden', '');
}

function hideModal() {
  document.getElementById('modal-overlay').setAttribute('hidden', '');
  document.getElementById('modal-template').setAttribute('hidden', '');
  document.getElementById('modal-placeholder').setAttribute('hidden', '');
}

function initTemplateModal() {
  // populate saved-templates dropdown
  const saved = document.getElementById('template-saved-select');
  saved.innerHTML = SAVED_TEMPLATES
    .map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
    .join('');
  saved.addEventListener('change', () => { State.templateChoice = saved.value; });

  // "Use a sample template" → prefill textarea
  document.getElementById('template-sample-link').addEventListener('click', () => {
    document.getElementById('template-textarea').value = SAMPLE_TEMPLATE;
    document.getElementById('template-textarea').focus();
  });

  // Generate draft (matched format)
  document.getElementById('modal-generate-btn').addEventListener('click', () => {
    hideModal();
    generateDraft();
  });

  // Skip — generic format
  document.getElementById('modal-skip-btn').addEventListener('click', () => {
    hideModal();
    generateDraft();
  });

  // Cancel / close / backdrop
  document.getElementById('modal-cancel-btn').addEventListener('click', hideModal);
  document.getElementById('modal-close-btn').addEventListener('click', hideModal);
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal-overlay')) hideModal();
  });

  // Esc closes any open modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.getElementById('modal-overlay').hasAttribute('hidden')) {
      hideModal();
    }
  });
}

// ════════════════════════════════════════════════════════════════════════════
// CODE REVIEW (unchanged behavior — kept for the Code Review tab)
// ════════════════════════════════════════════════════════════════════════════
function initCodeReview() {
  const fileEls = document.querySelectorAll('.cr-file');
  fileEls.forEach(el => {
    el.addEventListener('click', () => {
      fileEls.forEach(f => f.classList.remove('active'));
      el.classList.add('active');
      State.currentFile = el.dataset.file;
      renderDiff(State.currentFile);
    });
  });
  renderDiff(State.currentFile);
}

function renderDiff(filename) {
  const data = CODE_DIFF[filename];
  if (!data) return;
  document.getElementById('diff-meta').innerHTML =
    `<strong>${data.meta.split('·')[0].trim()}</strong> · ${data.meta.split('·').slice(1).join('·').trim()}`;
  document.getElementById('diff-before').innerHTML = renderDiffLines(data.before, 'before');
  document.getElementById('diff-after').innerHTML  = renderDiffLines(data.after,  'after');
}

function renderDiffLines(code, side) {
  const lines = code.split('\n');
  const before = CODE_DIFF[State.currentFile].before.split('\n');
  const after  = CODE_DIFF[State.currentFile].after.split('\n');
  return lines.map((line, i) => {
    let cls = 'unchanged';
    if (side === 'before' && !after.includes(line)) cls = 'removed';
    if (side === 'after'  && !before.includes(line)) cls = 'added';
    return `<div class="diff-line ${cls}">
      <span class="diff-line-no">${i + 1}</span>
      <span class="diff-line-content">${escapeHtml(line) || ' '}</span>
    </div>`;
  }).join('');
}

// ════════════════════════════════════════════════════════════════════════════
// PLAYBACK TAB (unchanged behavior)
// ════════════════════════════════════════════════════════════════════════════
function initPlaybackTab() {
  const lines = document.getElementById('transcript-lines');
  lines.innerHTML = TRANSCRIPT.map((l, i) => `
    <div class="transcript-line" data-idx="${i}" data-time="${l.time}">
      <span class="tl-time">${l.time}</span>
      <span class="tl-speaker">${l.speaker}</span>
      <span class="tl-text">${escapeHtml(l.text)}</span>
    </div>`).join('');

  lines.querySelectorAll('.transcript-line').forEach(el => {
    el.addEventListener('click', () => {
      lines.querySelectorAll('.transcript-line').forEach(l => l.classList.remove('active'));
      el.classList.add('active');
    });
  });

  const speeds = ['1x', '1.5x', '2x'];
  let speedIdx = 0;
  document.getElementById('playback-speed').addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % speeds.length;
    document.getElementById('playback-speed').textContent = speeds[speedIdx];
  });

  const flagTimes = ['18:09', '20:18', '32:14'];
  const scrubber = document.getElementById('scrubber-dots');
  flagTimes.forEach(ts => {
    const pct = (tsToSeconds(ts) / (75 * 60)) * 100;
    const dot = document.createElement('div');
    dot.className = 'scrubber-dot';
    dot.style.left = pct + '%';
    scrubber.appendChild(dot);
  });
}

// ─── Placeholder modal (kebab) ─────────────────────────────────────────────────
function showPlaceholderModal(title, body) {
  document.getElementById('modal-overlay').removeAttribute('hidden');
  document.getElementById('modal-template').setAttribute('hidden', '');
  const ph = document.getElementById('modal-placeholder');
  ph.removeAttribute('hidden');
  document.getElementById('modal-ph-title').textContent = title;
  document.getElementById('modal-ph-body').textContent = body;
}

// ════════════════════════════════════════════════════════════════════════════
// RESET
// ════════════════════════════════════════════════════════════════════════════
function resetPrototype() {
  State.draftGenerated = false;
  State.currentDraft = SCORECARD_DRAFT;
  State.draftEl = null;
  State.templateChoice = null;

  // chat back to initial state
  chatThread().innerHTML = '';
  appendAiMsg(INITIAL_AI_MESSAGE);
  document.getElementById('generate-draft-btn').removeAttribute('hidden');
  renderChips('pre');
  const input = document.getElementById('chat-input');
  input.value = '';
  input.placeholder = 'Ask anything about the interview…';
  autoResize(input);

  // re-render evaluation (collapses everything)
  renderCoverage();
  renderPhases();

  // reset modal fields
  document.getElementById('template-textarea').value = '';
  hideModal();

  if (typeof switchTab === 'function') switchTab('ai-assist');
  const sc = document.getElementById('chat-scroll');
  if (sc) sc.scrollTop = 0;
  const ev = document.getElementById('eval-scroll');
  if (ev) ev.scrollTop = 0;
}
