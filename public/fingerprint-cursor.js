'use strict';

// Fingertip cursor. The particles are the ridges of a real fingerprint (fingerprint-points.js),
// drawn as if a right index finger is pressing the screen: tilted, slightly foreshortened.
// Moving sheds particles from the ridges; a click leaves a print that fades.
// Off on touch-only devices and with reduced motion. Never takes pointer events.
(() => {
  const fine = matchMedia('(pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const raw = window.FingerprintPoints;
  if (!fine.matches || reduced.matches || !raw) return;

  const HALF = 46;            // half-height of the print on screen, px
  const TILT = -28 * Math.PI / 180;  // right hand: the tip leans to the upper left
  const SQUASH = .86;         // the pad is pressed at an angle, so it reads a little narrower
  // Pre-transform once (tilt and squash), then centre on the pad below.
  const ca = Math.cos(TILT), sa = Math.sin(TILT);
  // Pressure. A real print is darkest where the pad presses hardest: the front and middle.
  // It fades towards the back of the pad (raw +y; the tip is raw -y) and towards the left
  // and right edges, until it is gone. Edges are measured against each row's own width.
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < raw.length; i += 3) { y0 = Math.min(y0, raw[i]); y1 = Math.max(y1, raw[i]); }
  const ROW = 60, rows = new Map();
  for (let i = 0; i < raw.length; i += 3) {
    const k = Math.floor(raw[i + 1] / ROW), r = rows.get(k) || [Infinity, -Infinity];
    r[0] = Math.min(r[0], raw[i]); r[1] = Math.max(r[1], raw[i]); rows.set(k, r);
  }
  const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const pressure = (px, py) => {
    const v = (py - y0) / (y1 - y0);                     // 0 = tip, 1 = back of the pad
    const along = 1 - smooth(.5, 1, v);
    const r = rows.get(Math.floor(py / ROW)), mid = (r[0] + r[1]) / 2, half = Math.max(1, (r[1] - r[0]) / 2);
    const across = 1 - smooth(.6, 1.02, Math.abs(px - mid) / half);
    return along * across;
  };
  const print = [];
  for (let i = 0; i < raw.length; i += 3) {
    const p = pressure(raw[i], raw[i + 1]);
    if (p < .02) continue;
    const x = raw[i] / 1000 * HALF * SQUASH, y = raw[i + 1] / 1000 * HALF;
    print.push(x * ca - y * sa, x * sa + y * ca, raw[i + 2] / 9, p);
  }
  const count = print.length / 4;
  // Hotspot at the fingertip: when you tap a screen, the point you touch is just behind the tip
  // of the pad, so the print hangs back from the cursor instead of being centred on it.
  let mx = 0, my = 0, wsum = 0;
  for (let k = 0, i = 0; k < raw.length; k += 3) {
    if (pressure(raw[k], raw[k + 1]) < .02) continue;
    const v = (raw[k + 1] - y0) / (y1 - y0);
    if (v > .08 && v < .2) { mx += print[i]; my += print[i + 1]; wsum++; }
    i += 4;
  }
  mx /= wsum; my /= wsum;
  for (let i = 0; i < print.length; i += 4) { print[i] -= mx; print[i + 1] -= my; }
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';
  const mount = () => { if (!canvas.isConnected) document.body.append(canvas); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  size();
  addEventListener('resize', size);

  const dust = [];   // shed particles
  const stamps = []; // prints left by clicks
  let x = -999, y = -999, lastX = -999, lastY = -999, visible = false, frame = 0, press = 0, ink = '#1c2024';
  // Ink: Chinese ink on the light theme, white on the dark one.
  const readInk = () => { ink = document.documentElement.dataset.theme === 'dark' ? '#f4f3ee' : '#1c2024'; };
  readInk();
  document.addEventListener('portfolio-theme-change', readInk);
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; visible = true;
    const dx = x - lastX, dy = y - lastY, speed = Math.hypot(dx, dy);
    if (speed > 1 && lastX > -900) {
      const n = Math.min(40, Math.round(speed * .9));
      for (let k = 0; k < n; k++) {
        const i = Math.floor(Math.random() * count) * 4;
        if (print[i + 2] < .25 || Math.random() > print[i + 3]) continue; // shed where the pad presses
        dust.push({x: x + print[i], y: y + print[i + 1], vx: -dx * .04 + (Math.random() - .5) * .5, vy: -dy * .04 + (Math.random() - .5) * .5, life: 1});
      }
      if (dust.length > 2200) dust.splice(0, dust.length - 2200);
    }
    lastX = x; lastY = y;
    wake();
  }, {passive: true});
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    press = 1;
    stamps.push({x: e.clientX, y: e.clientY, life: 1});
    if (stamps.length > 6) stamps.shift();
    wake();
  }, {passive: true});
  document.addEventListener('mouseleave', () => { visible = false; wake(); });

  function drawPrint(px, py, alpha, scale) {
    for (let i = 0; i < print.length; i += 4) {
      ctx.globalAlpha = alpha * print[i + 3] * (.35 + print[i + 2] * .65);
      ctx.fillRect(px + print[i] * scale, py + print[i + 1] * scale, 1.1, 1.1);
    }
  }

  function draw() {
    frame = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink;
    for (let s = stamps.length - 1; s >= 0; s--) {
      const st = stamps[s];
      st.life -= .006;
      if (st.life <= 0) { stamps.splice(s, 1); continue; }
      drawPrint(st.x, st.y, st.life * .35, 1);
    }
    if (visible) drawPrint(x, y, .42 + press * .3, 1 + press * .06);
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy = p.vy * .95 - .008; p.life -= .02;
      if (p.life <= 0) { dust.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * .45;
      ctx.fillRect(p.x - .6, p.y - .6, 1.2, 1.2);
    }
    ctx.globalAlpha = 1;
    press *= .86;
    if (dust.length || stamps.length || press > .02) frame = requestAnimationFrame(draw);
  }
})();
