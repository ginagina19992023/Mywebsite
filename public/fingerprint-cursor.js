'use strict';

// Fingertip cursor: a small fingerprint made of pixel dots follows the mouse.
// Moving sheds particles from its ridges, which drift and fade like dust.
// Off on touch-only devices and when reduced motion is requested. Never blocks clicks.
(() => {
  const fine = matchMedia('(pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduced.matches) return;

  // Ridge points of one fingerprint, in a unit around (0,0). Loops are slightly
  // egg-shaped, broken in places, with a small whorl at the core.
  const ridges = [];
  let s = 7;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 11; k++) {
    const a = 2.2 + k * 1.55, b = a * 1.32;
    const steps = Math.round(18 + k * 7);
    const gap = rand() * Math.PI * 2, gapSize = .25 + rand() * .5;
    for (let i = 0; i < steps; i++) {
      const t = i / steps * Math.PI * 2;
      if (Math.abs(((t - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gapSize) continue;
      const wobble = 1 + Math.sin(t * 3 + k) * .05;
      const x = Math.cos(t) * a * wobble;
      const y = Math.sin(t) * b * wobble - (t > Math.PI ? 0 : k * .12);
      if (y > b * .72) continue; // flat base, like a fingertip pressed on glass
      ridges.push([x, y]);
    }
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000';
  document.addEventListener('DOMContentLoaded', () => document.body.append(canvas));
  if (document.body) document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let dpr = 1, w = 0, h = 0;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  size();
  addEventListener('resize', size);

  const particles = [];
  let x = -100, y = -100, lastX = -100, lastY = -100, visible = false, frame = 0, angle = -.25, press = 0;
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#263136';

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; visible = true;
    const dx = x - lastX, dy = y - lastY, speed = Math.hypot(dx, dy);
    if (speed > 1 && lastX > -50) {
      angle += (Math.atan2(dy, dx) * .08 - angle) * .05;
      const count = Math.min(26, Math.round(speed * .7));
      for (let i = 0; i < count; i++) {
        const [px, py] = ridges[Math.floor(Math.random() * ridges.length)];
        particles.push({x: x + px * 1.15, y: y + py * 1.15, vx: -dx * .03 + (Math.random() - .5) * .6, vy: -dy * .03 + (Math.random() - .5) * .6 - .15, life: 1, size: Math.random() < .25 ? 2 : 1.3});
      }
      if (particles.length > 1400) particles.splice(0, particles.length - 1400);
    }
    lastX = x; lastY = y;
    if (!frame) frame = requestAnimationFrame(draw);
  }, {passive: true});
  addEventListener('pointerdown', () => { press = 1; if (!frame) frame = requestAnimationFrame(draw); }, {passive: true});
  document.addEventListener('mouseleave', () => { visible = false; });

  function draw() {
    frame = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink();
    // the print itself
    if (visible) {
      const ca = Math.cos(angle), sa = Math.sin(angle), scale = 1.15 + press * .25;
      ctx.globalAlpha = .5;
      for (const [px, py] of ridges) {
        ctx.fillRect(x + (px * ca - py * sa) * scale, y + (px * sa + py * ca) * scale, 1.2, 1.2);
      }
    }
    // shed particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vx *= .96; p.vy = p.vy * .96 - .01; p.life -= .022;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * .55;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    press *= .85;
    if (particles.length || press > .02) frame = requestAnimationFrame(draw);
  }
})();
