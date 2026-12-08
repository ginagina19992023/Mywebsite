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
  const print = [];
  for (let i = 0; i < raw.length; i += 3) {
    const x = raw[i] / 1000 * HALF * SQUASH, y = raw[i + 1] / 1000 * HALF;
    print.push(x * ca - y * sa, x * sa + y * ca, raw[i + 2] / 9);
  }
  const count = print.length / 3;
  // Centre the pad on the hotspot: the click lands under the middle of the fingertip.
  let mx = 0, my = 0;
  for (let i = 0; i < print.length; i += 3) { mx += print[i]; my += print[i + 1]; }
  mx /= count; my /= count;
  for (let i = 0; i < print.length; i += 3) { print[i] -= mx; print[i + 1] -= my; }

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
  let x = -999, y = -999, lastX = -999, lastY = -999, visible = false, frame = 0, press = 0, ink = '#263136';
  const readInk = () => { ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#263136'; };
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
        const i = Math.floor(Math.random() * count) * 3;
        if (print[i + 2] < .25) continue; // shed from the clear ridges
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
    for (let i = 0; i < print.length; i += 3) {
      ctx.globalAlpha = alpha * (.35 + print[i + 2] * .65);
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
      ctx.globalAlpha = p.life * .5;
      ctx.fillRect(p.x, p.y, 1.2, 1.2);
    }
    ctx.globalAlpha = 1;
    press *= .86;
    if (dust.length || stamps.length || press > .02) frame = requestAnimationFrame(draw);
  }
})();
