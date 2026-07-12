/* ==========================================================================
   Driftline — ui.js
   Page-specific interaction wiring. Each module checks for its own DOM
   hooks and no-ops elsewhere, so this file is safe to include everywhere.
   ========================================================================== */

const Modal = {
  open({ title, body, actions }) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal">
        <h3>${title}</h3>
        <div class="modal-body">${body}</div>
        <div class="modal-actions"></div>
      </div>`;
    const actionsEl = overlay.querySelector('.modal-actions');
    actions.forEach(a => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (a.primary ? 'btn-primary' : 'btn-ghost');
      btn.textContent = a.label;
      btn.addEventListener('click', () => { a.onClick && a.onClick(); overlay.remove(); });
      actionsEl.appendChild(btn);
    });
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
    return overlay;
  }
};

const timeAgo = (iso) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.round(hrs / 24) + 'd ago';
};

/* -------------------------------------------------------------------- */
/* Quick entry form (dashboard)                                          */
/* -------------------------------------------------------------------- */
const QuickEntry = {
  state: 'flow',
  init() {
    const form = document.getElementById('quick-entry-form');
    if (!form) return;
    form.querySelectorAll('.state-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        form.querySelectorAll('.state-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.state = chip.dataset.state;
      });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const label = form.querySelector('[name="label"]').value.trim();
      const minutes = form.querySelector('[name="minutes"]').value;
      if (!label) { Toast.show('Name the moment first'); return; }
      DB.addEntry({ state: this.state, label, minutes });
      form.reset();
      form.querySelectorAll('.state-chip').forEach(c => c.classList.remove('active'));
      form.querySelector(`.state-chip[data-state="${this.state}"]`).classList.add('active');
      Toast.show('Logged to the river');
      Dashboard.render();
    });
  }
};

/* -------------------------------------------------------------------- */
/* Dashboard render                                                      */
/* -------------------------------------------------------------------- */
const Dashboard = {
  render() {
    const grid = document.getElementById('stat-grid');
    if (!grid) return;

    const s = DB.stats(7);
    const streak = DB.streak();
    document.getElementById('stat-flow-ratio').textContent = s.flowRatio + '%';
    document.getElementById('stat-total-min').textContent = Math.round(s.totalMinutes / 6) / 10 + 'h';
    document.getElementById('stat-streak').textContent = streak;
    document.getElementById('stat-count').textContent = s.count;

    this.renderRiver();
    this.renderAchievements();
  },

  renderRiver() {
    const river = document.getElementById('river-list');
    if (!river) return;
    const entries = DB.getEntries().slice(0, 12);
    const bookmarks = new Set(DB.getBookmarks());

    if (!entries.length) {
      river.innerHTML = `<div class="empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12c3-4 6 4 9 0s6-4 9 0"/></svg>
        <p>No moments logged yet. Drop your first entry above.</p>
      </div>`;
      return;
    }

    river.innerHTML = entries.map(e => `
      <div class="river-entry" data-id="${e.id}" draggable="true">
        <div class="river-time">${timeAgo(e.at)}</div>
        <div class="river-body">
          <span class="river-dot ${e.state}"></span>
          <div class="river-text">
            <strong>${escapeHtml(e.label)}</strong>
            <span>${e.minutes} min · <span class="badge badge-${e.state}">${e.state}</span></span>
          </div>
          <div style="margin-left:auto; display:flex; gap:6px;">
            <button class="btn-icon" data-bookmark="${e.id}" title="Bookmark" aria-label="Bookmark">
              ${bookmarks.has(e.id) ? '★' : '☆'}
            </button>
            <button class="btn-icon" data-delete="${e.id}" title="Delete" aria-label="Delete">✕</button>
          </div>
        </div>
      </div>`).join('');

    river.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', () => {
        DB.deleteEntry(btn.dataset.delete);
        Toast.show('Entry removed');
        Dashboard.render();
      });
    });
    river.querySelectorAll('[data-bookmark]').forEach(btn => {
      btn.addEventListener('click', () => {
        const on = DB.toggleBookmark(btn.dataset.bookmark);
        btn.textContent = on ? '★' : '☆';
        Toast.show(on ? 'Bookmarked' : 'Bookmark removed');
      });
    });

    DragDrop.enable(river, '.river-entry');
  },

  renderAchievements() {
    const wrap = document.getElementById('achv-grid');
    if (!wrap) return;
    const list = DB.achievements();
    wrap.innerHTML = list.map(a => `
      <div class="achv ${a.earned ? 'earned' : ''}" title="${a.label}">
        <div>${a.icon}</div>
        <span>${a.label}</span>
      </div>`).join('');
  }
};

/* -------------------------------------------------------------------- */
/* Drag-and-drop reordering (visual only — persists custom order)        */
/* -------------------------------------------------------------------- */
const DragDrop = {
  enable(container, itemSelector) {
    let dragEl = null;
    container.querySelectorAll(itemSelector).forEach(item => {
      item.addEventListener('dragstart', () => { dragEl = item; item.style.opacity = '0.4'; });
      item.addEventListener('dragend', () => { item.style.opacity = ''; });
      item.addEventListener('dragover', (e) => {
        e.preventDefault();
        const after = [...container.querySelectorAll(itemSelector)].find(el => {
          const rect = el.getBoundingClientRect();
          return e.clientY < rect.top + rect.height / 2;
        });
        if (dragEl && after && after !== dragEl) container.insertBefore(dragEl, after);
        else if (dragEl && !after) container.appendChild(dragEl);
      });
    });
  }
};

const escapeHtml = (str) => str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

/* -------------------------------------------------------------------- */
/* Analytics page                                                        */
/* -------------------------------------------------------------------- */
const AnalyticsPage = {
  range: 14,
  init() {
    const chartCanvas = document.getElementById('chart-bars');
    if (!chartCanvas) return;
    document.querySelectorAll('[data-range]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-range]').forEach(b => b.classList.remove('btn-primary'));
        btn.classList.add('btn-primary');
        this.range = Number(btn.dataset.range);
        this.render();
      });
    });
    window.addEventListener('resize', () => this.render());
    this.render();
  },
  render() {
    const entries = DB.getEntries();
    const c = Charts.colors();
    const days = [];
    for (let i = this.range - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayEntries = entries.filter(e => e.at.slice(0, 10) === key);
      const sum = (state) => dayEntries.filter(e => e.state === state).reduce((s, e) => s + e.minutes, 0);
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), flow: sum('flow'), drift: sum('drift'), snag: sum('snag') });
    }
    Charts.stackedBars('chart-bars', days);

    const trend = days.map(d => {
      const total = d.flow + d.drift + d.snag;
      return { label: d.label, value: total ? Math.round((d.flow / total) * 100) : 0 };
    });
    Charts.lineTrend('chart-trend', trend);

    const s = DB.stats(this.range);
    Charts.donut('chart-donut', [
      { value: s.byState.flow, color: c.flow },
      { value: s.byState.drift, color: c.drift },
      { value: s.byState.snag, color: c.snag }
    ]);

    const totalEl = document.getElementById('analytics-total');
    if (totalEl) totalEl.textContent = Math.round(s.totalMinutes / 6) / 10 + 'h logged';

    const listEl = document.getElementById('analytics-entries');
    if (listEl) {
      const filtered = s.recent.slice(0, 40);
      listEl.innerHTML = filtered.length ? filtered.map(e => `
        <div class="river-entry">
          <div class="river-time">${new Date(e.at).toLocaleDateString()}</div>
          <div class="river-body">
            <span class="river-dot ${e.state}"></span>
            <div class="river-text"><strong>${escapeHtml(e.label)}</strong><span>${e.minutes} min</span></div>
          </div>
        </div>`).join('') : '<div class="empty"><p>No entries in this range.</p></div>';
    }
  }
};

/* -------------------------------------------------------------------- */
/* Settings page                                                         */
/* -------------------------------------------------------------------- */
const SettingsPage = {
  init() {
    const form = document.getElementById('settings-form');
    if (!form) return;
    const settings = DB.getSettings();
    form.querySelector('[name="name"]').value = settings.name;
    form.querySelector('[name="goalFlowMinutes"]').value = settings.goalFlowMinutes;
    form.querySelector('[name="cursorEnabled"]').checked = settings.cursorEnabled;
    form.querySelectorAll('input[name="theme"]').forEach(r => r.checked = r.value === settings.theme);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      DB.saveSettings({
        name: data.get('name') || 'Wanderer',
        goalFlowMinutes: Number(data.get('goalFlowMinutes')) || 180,
        theme: data.get('theme') || 'dark',
        cursorEnabled: form.querySelector('[name="cursorEnabled"]').checked
      });
      Theme.apply(data.get('theme') || 'dark');
      Toast.show('Settings saved');
    });

    const exportJsonBtn = document.getElementById('export-json');
    if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => Exporter.json());
    const exportCsvBtn = document.getElementById('export-csv');
    if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => Exporter.csv());

    const importInput = document.getElementById('import-file');
    if (importInput) {
      importInput.addEventListener('change', () => {
        const file = importInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            DB.importAll(reader.result);
            Toast.show('Data imported — reloading');
            setTimeout(() => location.reload(), 800);
          } catch (err) {
            Toast.show('Import failed — check the file');
          }
        };
        reader.readAsText(file);
      });
    }

    const resetBtn = document.getElementById('reset-data');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Modal.open({
          title: 'Clear all data?',
          body: '<p style="color:var(--c-foam-dim)">This removes every logged moment, bookmark, and preference from this browser. This cannot be undone.</p>',
          actions: [
            { label: 'Cancel' },
            { label: 'Clear everything', primary: true, onClick: () => { DB.clearAll(); location.reload(); } }
          ]
        });
      });
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  QuickEntry.init();
  Dashboard.render();
  AnalyticsPage.init();
  SettingsPage.init();
});
