/* ==========================================================================
   Driftline — animations.js
   Ambient particle current, custom cursor, scroll reveals, animated counters.
   ========================================================================== */

const ParticleField = {
  canvas: null, ctx: null, particles: [], raf: null,
  init() {
    this.canvas = document.getElementById('bg-canvas');
    if (!this.canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this.seed();
    window.addEventListener('resize', () => this.resize());
    this.loop();
  },
  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },
  seed() {
    const count = Math.min(60, Math.floor(window.innerWidth / 24));
    this.particles = Array.from({ length: count }, () => ({
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      r: Math.random() * 1.6 + 0.4,
      vx: (Math.random() - 0.5) * 0.18,
      vy: Math.random() * 0.12 + 0.03
    }));
  },
  loop() {
    const { ctx, canvas, particles } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--c-wake').trim() || '#E2A33D';
    ctx.fillStyle = accent;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.y > canvas.height) { p.y = -4; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width) p.x = 0;
      if (p.x < 0) p.x = canvas.width;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    this.raf = requestAnimationFrame(() => this.loop());
  }
};

const CustomCursor = {
  init() {
    if (window.matchMedia('(hover: none)').matches) return;
    if (!DB.getSettings().cursorEnabled) return;
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    const ring = document.createElement('div'); ring.className = 'cursor-ring';
    document.body.append(dot, ring);
    let ringX = 0, ringY = 0, targetX = 0, targetY = 0;

    document.addEventListener('mousemove', (e) => {
      targetX = e.clientX; targetY = e.clientY;
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
    });

    const animateRing = () => {
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      ring.style.left = ringX + 'px';
      ring.style.top = ringY + 'px';
      requestAnimationFrame(animateRing);
    };
    animateRing();

    document.querySelectorAll('a, button, .card, input, .state-chip').forEach(el => {
      el.addEventListener('mouseenter', () => ring.style.width = ring.style.height = '48px');
      el.addEventListener('mouseleave', () => ring.style.width = ring.style.height = '32px');
    });
  }
};

const ScrollReveal = {
  init() {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 });
    targets.forEach(t => io.observe(t));
  }
};

const Counters = {
  init() {
    document.querySelectorAll('[data-counter]').forEach(el => {
      const target = Number(el.dataset.counter);
      const duration = 900;
      const start = performance.now();
      const startVal = 0;
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(startVal + (target - startVal) * eased).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
};

const TiltCards = {
  init() {
    document.querySelectorAll('.card-tilt').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-2px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  ParticleField.init();
  CustomCursor.init();
  ScrollReveal.init();
  Counters.init();
  TiltCards.init();
});
