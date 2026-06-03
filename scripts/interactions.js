// ─── Tab switching ────────────────────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => {
    const active = t.dataset.tab === name;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach(p => {
    p.classList.toggle('active', p.id === 'tab-' + name);
  });
}

function initTabs() {
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

// ─── Kebab menu ───────────────────────────────────────────────────────────────
function initKebab() {
  const btn = document.getElementById('kebab-btn');
  const menu = document.getElementById('kebab-dropdown');

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = menu.hasAttribute('hidden');
    menu.toggleAttribute('hidden', !isHidden);
    if (isHidden) {
      const rect = btn.getBoundingClientRect();
      const app = document.getElementById('app');
      const appRect = app.getBoundingClientRect();
      menu.style.top = (rect.bottom - appRect.top + 4) + 'px';
      menu.style.right = (appRect.right - rect.right) + 'px';
    }
  });

  document.addEventListener('click', () => menu.setAttribute('hidden', ''));

  document.getElementById('kebab-manage-templates').addEventListener('click', () => {
    showPlaceholderModal('Manage templates', 'Template management lets you save ATS-specific scorecard formats. This feature is coming in the production build.');
  });

  document.getElementById('kebab-export-transcript').addEventListener('click', () => {
    showToast('Transcript exported');
  });

  document.getElementById('kebab-export-mcp').addEventListener('click', () => {
    showPlaceholderModal('Export interview data via MCP',
      'Connect your MCP client to stream interview observations, code diffs, and AI-generated summaries to your toolchain.\n\nEndpoint: pair.hackerrank.com/mcp\nToken: ••••••••••••••••\n\nThis feature is a stub in the prototype.');
  });

  document.getElementById('kebab-reset').addEventListener('click', () => {
    resetPrototype();
  });
}

// ─── Init all ─────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // AI Assist — Evaluation panel (left, 60%)
  renderCoverage();
  renderPhases();

  // AI Assist — Chat panel + scorecard flow (right, 40%)
  initChat();
  initTemplateModal();

  // Shell + other tabs (untouched)
  initTabs();
  initKebab();
  initCodeReview();
  initPlaybackTab();
});
