/* ==========================================================================
   Driftline — app.js
   Shell behaviors shared across every page: theme, toasts, command palette,
   mobile nav, keyboard shortcuts, service worker, page load/transition.
   ========================================================================== */

const Toast = {
  stack: null,
  init() {
    this.stack = document.querySelector('.toast-stack');
    if (!this.stack) {
      this.stack = document.createElement('div');
      this.stack.className = 'toast-stack';
      document.body.appendChild(this.stack);
    }
  },
  show(message) {
    if (!this.stack) this.init();
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.stack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 240ms ease, transform 240ms ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(12px)';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }
};

const Theme = {
  apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-icon]').forEach(btn => {
      btn.textContent = theme === 'light' ? '☾' : '☀';
    });
  },
  toggle() {
    const settings = DB.getSettings();
    const next = settings.theme === 'light' ? 'dark' : 'light';
    DB.saveSettings({ theme: next });
    this.apply(next);
  },
  init() {
    this.apply(DB.getSettings().theme);
    document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
      btn.addEventListener('click', () => this.toggle());
    });
  }
};

const MobileNav = {
  init() {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    const sidebar = document.querySelector('.app-sidebar');
    if (toggle) {
      toggle.addEventListener('click', () => {
        if (links) links.classList.toggle('open');
        if (sidebar) sidebar.classList.toggle('open');
      });
    }
  }
};

const Palette = {
  overlay: null,
  commands: [],
  init() {
    this.commands = [
      { label: 'Go to Overview', hint: 'G then O', action: () => location.href = 'dashboard.html' },
      { label: 'Go to Analytics', hint: 'G then A', action: () => location.href = 'analytics.html' },
      { label: 'Go to Settings', hint: 'G then S', action: () => location.href = 'settings.html' },
      { label: 'Go to Home', hint: 'G then H', action: () => location.href = 'index.html' },
      { label: 'Toggle theme', hint: 'T', action: () => Theme.toggle() },
      { label: 'Export data (JSON)', hint: '', action: () => Exporter.json() },
      { label: 'Export data (CSV)', hint: '', action: () => Exporter.csv() }
    ];
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.open();
      }
      if (e.key === 'Escape') this.close();
    });
    document.querySelectorAll('[data-action="open-palette"]').forEach(btn => {
      btn.addEventListener('click', () => this.open());
    });
  },
  open() {
    if (this.overlay) return;
    this.overlay = document.createElement('div');
    this.overlay.className = 'palette-overlay';
    this.overlay.innerHTML = `
      <div class="palette">
        <input type="text" placeholder="Type a command…" autofocus />
        <div class="palette-results"></div>
      </div>`;
    document.body.appendChild(this.overlay);
    const input = this.overlay.querySelector('input');
    const results = this.overlay.querySelector('.palette-results');
    let selected = 0;

    const render = (filter = '') => {
      const matches = this.commands.filter(c => c.label.toLowerCase().includes(filter.toLowerCase()));
      results.innerHTML = matches.map((c, i) =>
        `<div class="palette-item ${i === selected ? 'sel' : ''}" data-i="${i}">
          <span>${c.label}</span><kbd>${c.hint}</kbd>
        </div>`).join('') || '<div class="palette-item">No matches</div>';
      results.querySelectorAll('.palette-item').forEach(item => {
        item.addEventListener('click', () => {
          const cmd = matches[Number(item.dataset.i)];
          if (cmd) { cmd.action(); this.close(); }
        });
      });
      return matches;
    };

    let matches = render();
    input.addEventListener('input', () => { selected = 0; matches = render(input.value); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { selected = Math.min(selected + 1, matches.length - 1); render(input.value); e.preventDefault(); }
      if (e.key === 'ArrowUp') { selected = Math.max(selected - 1, 0); render(input.value); e.preventDefault(); }
      if (e.key === 'Enter' && matches[selected]) { matches[selected].action(); this.close(); }
    });
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    setTimeout(() => input.focus(), 20);
  },
  close() {
    if (this.overlay) { this.overlay.remove(); this.overlay = null; }
  }
};

const Exporter = {
  download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    Toast.show(`Exported ${filename}`);
  },
  json() { this.download('driftline-export.json', DB.exportAll(), 'application/json'); },
  csv() { this.download('driftline-entries.csv', DB.exportCSV(), 'text/csv'); }
};

const PageLoader = {
  hide() {
    const loader = document.querySelector('.page-loader');
    if (loader) setTimeout(() => loader.classList.add('hidden'), 380);
  }
};

const PageTransition = {
  init() {
    document.querySelectorAll('a[data-transition]').forEach(link => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#')) return;
        e.preventDefault();
        const curtain = document.createElement('div');
        curtain.className = 'transition-curtain active';
        document.body.appendChild(curtain);
        setTimeout(() => { location.href = href; }, 340);
      });
    });
  }
};

const ServiceWorkerBoot = {
  register() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {
          /* offline support unavailable — non-fatal */
        });
      });
    }
  }
};

const Shortcuts = {
  init() {
    let gPressed = false;
    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key.toLowerCase() === 'g') { gPressed = true; setTimeout(() => gPressed = false, 900); return; }
      if (gPressed) {
        const routes = { o: 'dashboard.html', a: 'analytics.html', s: 'settings.html', h: 'index.html' };
        if (routes[e.key.toLowerCase()]) location.href = routes[e.key.toLowerCase()];
        gPressed = false;
      }
      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey) Theme.toggle();
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  DB.seedIfEmpty();
  Theme.init();
  MobileNav.init();
  Palette.init();
  Shortcuts.init();
  PageTransition.init();
  ServiceWorkerBoot.register();
  Toast.init();
  PageLoader.hide();

  document.querySelectorAll('.nav-links a, .sidebar-nav a').forEach(a => {
    if (a.getAttribute('href') === location.pathname.split('/').pop()) a.classList.add('active');
  });
});
