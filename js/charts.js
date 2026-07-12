/* ==========================================================================
   Driftline — charts.js
   Small dependency-free canvas chart renderers.
   ========================================================================== */

const Charts = {
  colors() {
    const cs = getComputedStyle(document.documentElement);
    return {
      flow: cs.getPropertyValue('--c-flow').trim(),
      drift: cs.getPropertyValue('--c-drift').trim(),
      snag: cs.getPropertyValue('--c-snag').trim(),
      wake: cs.getPropertyValue('--c-wake').trim(),
      line: cs.getPropertyValue('--c-line').trim(),
      dim: cs.getPropertyValue('--c-foam-faint').trim()
    };
  },

  setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, w: rect.width, h: rect.height };
  },

  // Bar chart: minutes per day, stacked by state
  stackedBars(canvasId, days) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = this.setupCanvas(canvas);
    const c = this.colors();
    const pad = { top: 16, bottom: 26, left: 8, right: 8 };
    const chartH = h - pad.top - pad.bottom;
    const barW = (w - pad.left - pad.right) / days.length * 0.55;
    const gap = (w - pad.left - pad.right) / days.length;
    const max = Math.max(...days.map(d => d.flow + d.drift + d.snag), 30);

    ctx.clearRect(0, 0, w, h);
    days.forEach((d, i) => {
      const x = pad.left + i * gap + (gap - barW) / 2;
      let y = h - pad.bottom;
      [['flow', c.flow], ['drift', c.drift], ['snag', c.snag]].forEach(([key, color]) => {
        const val = d[key];
        const barH = (val / max) * chartH;
        y -= barH;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.9;
        this.roundRect(ctx, x, y, barW, barH, 3);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.dim;
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, x + barW / 2, h - 8);
    });
  },

  roundRect(ctx, x, y, w, h, r) {
    if (h <= 0) return;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },

  // Line chart: flow ratio trend
  lineTrend(canvasId, points) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = this.setupCanvas(canvas);
    const c = this.colors();
    const pad = { top: 16, bottom: 26, left: 8, right: 8 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    if (!points.length) return;
    const max = 100;
    const coords = points.map((p, i) => ({
      x: pad.left + (i / Math.max(points.length - 1, 1)) * chartW,
      y: pad.top + chartH - (p.value / max) * chartH
    }));

    // gradient fill under line
    const grad = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
    grad.addColorStop(0, c.wake + '55');
    grad.addColorStop(1, c.wake + '00');
    ctx.beginPath();
    ctx.moveTo(coords[0].x, h - pad.bottom);
    coords.forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(coords[coords.length - 1].x, h - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // line
    ctx.beginPath();
    coords.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
    ctx.strokeStyle = c.wake;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // dots
    coords.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = c.wake;
      ctx.fill();
    });

    // x labels
    ctx.fillStyle = c.dim;
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    points.forEach((p, i) => {
      if (points.length > 10 && i % 2 !== 0) return;
      ctx.fillText(p.label, coords[i].x, h - 8);
    });
  },

  // Donut chart: distribution
  donut(canvasId, segments) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = this.setupCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const radius = Math.min(w, h) / 2 - 6;
    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
    let start = -Math.PI / 2;
    segments.forEach(seg => {
      const angle = (seg.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, start + angle);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      start += angle;
    });
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
};
