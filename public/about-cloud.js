'use strict';

// Index of work: hovering a project gathers a point cloud, to the left of the list, into its cover.
// Moving to another project scatters the points and gathers them again into the next cover, turning
// about the vertical (Z) axis like a model on a turntable, and settling square to the viewer.
// Off on touch-only devices and narrow screens; with reduced motion the cover simply appears.
(() => {
  const list = document.querySelector('#all-projects');
  if (!list || typeof PortfolioWorks === 'undefined' || !matchMedia('(pointer: fine)').matches) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COLS = 72, MAXROWS = 54, W = 270;   // sample grid; on-screen width of the picture, px
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:50';
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let dpr = 1;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; };
  size(); addEventListener('resize', size);

  // Sample a cover into points: position in the picture (u, v, centred) and colour.
  const cache = new Map();
  function sample(src) {
    if (cache.has(src)) return cache.get(src);
    const job = new Promise(done => {
      const img = new Image();
      img.onload = () => {
        const rows = Math.min(MAXROWS, Math.max(8, Math.round(COLS * img.naturalHeight / img.naturalWidth)));
        const off = document.createElement('canvas'); off.width = COLS; off.height = rows;
        const g = off.getContext('2d', {willReadFrequently: true});
        g.drawImage(img, 0, 0, COLS, rows);
        const d = g.getImageData(0, 0, COLS, rows).data, step = W / COLS, pts = [];
        for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
          const k = (y * COLS + x) * 4;
          pts.push({u: (x - COLS / 2) * step, v: (y - rows / 2) * step, c: `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`});
        }
        done(pts);
      };
      img.onerror = () => done(null);
      img.src = src;
    });
    cache.set(src, job);
    return job;
  }

  const parts = [];            // {x, y, vx, vy, t (target index), delay}
  let targets = [], cx = 0, cy = 0, angle = 0, alpha = 0, wantAlpha = 0, frame = 0, token = 0, hold = 0;

  function scatter() {
    for (const p of parts) {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 10;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
    }
    hold = 9;  // frames of free flight before the points are pulled to the next picture
  }

  async function show(work, row) {
    const src = work.cover || (work.images && work.images[0] && (work.images[0].src || work.images[0]));
    if (!src || typeof src !== 'string') return;
    const mine = ++token;
    const pts = await sample(src);
    if (!pts || mine !== token) return;
    if (list.getBoundingClientRect().left < W + 80) return;  // no room beside the list
    place(row);
    while (parts.length < pts.length) parts.push({x: cx + (Math.random() - .5) * 600, y: cy + (Math.random() - .5) * 600, vx: 0, vy: 0, delay: 0});
    parts.forEach((p, i) => { p.t = i < pts.length ? i : -1; p.delay = Math.random() * 10; });
    if (targets.length) scatter();
    targets = pts;
    angle = reduced ? 0 : (Math.random() < .5 ? -1 : 1) * (1.2 + Math.random() * .5);  // turn in from the side
    wantAlpha = 1;
    if (reduced) { parts.forEach(p => { if (p.t >= 0) { p.x = cx + pts[p.t].u; p.y = cy + pts[p.t].v; } }); alpha = 1; }
    wake();
  }

  function place(row) {
    const box = list.getBoundingClientRect(), r = row.getBoundingClientRect();
    cx = box.left - W / 2 - 60;
    cy = Math.min(innerHeight - W / 2, Math.max(W / 2, r.top + r.height / 2));
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
  function draw() {
    frame = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    alpha += (wantAlpha - alpha) * .14;
    if (hold > 0) hold--; else angle *= .9;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    let moving = Math.abs(angle) > .002 || Math.abs(wantAlpha - alpha) > .01 || hold > 0;
    for (const p of parts) {
      if (p.t < 0 || hold > 0 || p.delay > 0 || !wantAlpha) {
        if (p.delay > 0 && hold <= 0) p.delay--;
        p.x += p.vx; p.y += p.vy; p.vx *= .9; p.vy *= .9;
        if (p.t < 0) continue;
      } else {
        const q = targets[p.t], z = q.u * sin, f = 700 / (700 + z);
        const tx = cx + q.u * cos * f, ty = cy + q.v * f;
        p.x += (tx - p.x) * .2; p.y += (ty - p.y) * .2; p.vx = p.vy = 0;
        if (Math.abs(tx - p.x) + Math.abs(ty - p.y) > .3) moving = true;
      }
      ctx.globalAlpha = alpha * .95;
      ctx.fillStyle = targets[p.t].c;
      ctx.fillRect(p.x - 1.1, p.y - 1.1, 2.3, 2.3);
    }
    ctx.globalAlpha = 1;
    if (moving || wantAlpha > 0 && alpha < .99) frame = requestAnimationFrame(draw);
  }

  list.addEventListener('pointerover', e => {
    const a = e.target.closest('a'); if (!a || !list.contains(a)) return;
    const i = [...list.querySelectorAll('a')].indexOf(a);
    if (PortfolioWorks[i] && a.dataset.cloud !== 'on') {
      list.querySelectorAll('a[data-cloud]').forEach(x => delete x.dataset.cloud);
      a.dataset.cloud = 'on';
      show(PortfolioWorks[i], a);
    }
  });
  list.addEventListener('pointerleave', () => {
    token++;
    list.querySelectorAll('a[data-cloud]').forEach(x => delete x.dataset.cloud);
    if (!reduced) scatter();
    wantAlpha = 0; wake();
  });
  addEventListener('scroll', () => { const a = list.querySelector('a[data-cloud]'); if (a && wantAlpha) { place(a); wake(); } }, {passive: true});
})();
