/* ==========================================================================
   Driftline — storage.js
   Local-first data layer. Everything lives in localStorage; nothing leaves
   the browser unless the person explicitly exports it.
   ========================================================================== */

const DB = {
  KEYS: {
    entries: 'driftline.entries',
    settings: 'driftline.settings',
    bookmarks: 'driftline.bookmarks',
    seeded: 'driftline.seeded'
  },

  defaults: {
    settings: {
      theme: 'dark',
      accent: 'wake',
      reduceMotion: false,
      cursorEnabled: true,
      name: 'Wanderer',
      goalFlowMinutes: 180
    }
  },

  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn('Driftline: could not read', key, e);
      return fallback;
    }
  },

  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('Driftline: could not write', key, e);
      return false;
    }
  },

  // ---- Entries ----
  getEntries() {
    return this.read(this.KEYS.entries, []).sort((a, b) => new Date(b.at) - new Date(a.at));
  },

  addEntry(entry) {
    const entries = this.read(this.KEYS.entries, []);
    const record = {
      id: 'e_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      state: entry.state || 'flow',
      label: entry.label || 'Untitled moment',
      minutes: Number(entry.minutes) || 25,
      note: entry.note || '',
      at: entry.at || new Date().toISOString()
    };
    entries.push(record);
    this.write(this.KEYS.entries, entries);
    return record;
  },

  deleteEntry(id) {
    const entries = this.read(this.KEYS.entries, []).filter(e => e.id !== id);
    this.write(this.KEYS.entries, entries);
  },

  // ---- Bookmarks / favorites ----
  getBookmarks() {
    return this.read(this.KEYS.bookmarks, []);
  },

  toggleBookmark(id) {
    const marks = new Set(this.read(this.KEYS.bookmarks, []));
    marks.has(id) ? marks.delete(id) : marks.add(id);
    this.write(this.KEYS.bookmarks, [...marks]);
    return marks.has(id);
  },

  // ---- Settings ----
  getSettings() {
    return { ...this.defaults.settings, ...this.read(this.KEYS.settings, {}) };
  },

  saveSettings(patch) {
    const merged = { ...this.getSettings(), ...patch };
    this.write(this.KEYS.settings, merged);
    return merged;
  },

  // ---- Derived stats ----
  stats(days = 7) {
    const entries = this.getEntries();
    const cutoff = Date.now() - days * 86400000;
    const recent = entries.filter(e => new Date(e.at).getTime() >= cutoff);
    const byState = { flow: 0, drift: 0, snag: 0 };
    recent.forEach(e => { byState[e.state] = (byState[e.state] || 0) + e.minutes; });
    const totalMinutes = recent.reduce((s, e) => s + e.minutes, 0);
    const flowRatio = totalMinutes ? Math.round((byState.flow / totalMinutes) * 100) : 0;
    return { recent, byState, totalMinutes, flowRatio, count: recent.length };
  },

  streak() {
    const entries = this.getEntries();
    if (!entries.length) return 0;
    const days = new Set(entries.map(e => e.at.slice(0, 10)));
    let streak = 0;
    let cursor = new Date();
    for (;;) {
      const key = cursor.toISOString().slice(0, 10);
      if (days.has(key)) { streak++; cursor.setDate(cursor.getDate() - 1); }
      else break;
    }
    return streak;
  },

  achievements() {
    const entries = this.getEntries();
    const s = this.stats(3650);
    const list = [
      { id: 'first-log', icon: '🌊', label: 'First Log', earned: entries.length >= 1 },
      { id: 'ten-logs', icon: '🪵', label: '10 Logs', earned: entries.length >= 10 },
      { id: 'flow-hour', icon: '🔆', label: 'Flow Hour', earned: s.byState.flow >= 60 },
      { id: 'streak-3', icon: '🔁', label: '3-Day Streak', earned: this.streak() >= 3 },
      { id: 'streak-7', icon: '🌙', label: 'Week Tide', earned: this.streak() >= 7 },
      { id: 'no-snag', icon: '🛡️', label: 'Clear Water', earned: entries.length >= 5 && s.byState.snag === 0 },
      { id: 'night-owl', icon: '🦉', label: 'Night Current', earned: entries.some(e => new Date(e.at).getHours() >= 22) },
      { id: 'early-bird', icon: '🌅', label: 'Dawn Current', earned: entries.some(e => new Date(e.at).getHours() < 7) }
    ];
    return list;
  },

  // ---- Import / export ----
  exportAll() {
    const payload = {
      exportedAt: new Date().toISOString(),
      entries: this.read(this.KEYS.entries, []),
      settings: this.read(this.KEYS.settings, {}),
      bookmarks: this.read(this.KEYS.bookmarks, [])
    };
    return JSON.stringify(payload, null, 2);
  },

  importAll(jsonText) {
    const data = JSON.parse(jsonText);
    if (data.entries) this.write(this.KEYS.entries, data.entries);
    if (data.settings) this.write(this.KEYS.settings, data.settings);
    if (data.bookmarks) this.write(this.KEYS.bookmarks, data.bookmarks);
    return true;
  },

  exportCSV() {
    const entries = this.getEntries();
    const header = 'id,state,label,minutes,note,at\n';
    const rows = entries.map(e =>
      [e.id, e.state, `"${(e.label || '').replace(/"/g, '""')}"`, e.minutes, `"${(e.note || '').replace(/"/g, '""')}"`, e.at].join(',')
    );
    return header + rows.join('\n');
  },

  clearAll() {
    Object.values(this.KEYS).forEach(k => localStorage.removeItem(k));
  },

  // ---- Demo seed (first run only) ----
  seedIfEmpty() {
    if (this.read(this.KEYS.seeded, false)) return;
    const existing = this.read(this.KEYS.entries, []);
    if (existing.length) { this.write(this.KEYS.seeded, true); return; }

    const samples = [
      ['flow', 'Deep work — API refactor', 55],
      ['drift', 'Checked messages', 8],
      ['snag', 'Meeting ran long', 30],
      ['flow', 'Wrote project proposal', 40],
      ['flow', 'Reading — research paper', 35],
      ['drift', 'Social feed break', 12],
      ['flow', 'Design review prep', 45],
      ['snag', 'Context switch — urgent bug', 20]
    ];
    const now = Date.now();
    samples.forEach((s, i) => {
      this.addEntry({
        state: s[0], label: s[1], minutes: s[2],
        at: new Date(now - i * 6 * 3600000 - Math.random() * 1800000).toISOString()
      });
    });
    this.write(this.KEYS.seeded, true);
  }
};
