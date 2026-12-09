'use strict';
// The corner flower on the About page: the same point-cloud lily as the home corner, swaying and turning.
(() => {
  const link = document.querySelector('#about-flower');
  if (!link || typeof BotanicalFlower === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const img = link.querySelector('img');
  if (img) img.replaceWith(canvas); else link.prepend(canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = .6, time = 0, last = 0;
  function paint(now) {
    const dt = last ? Math.min(50, now - last) : 16; last = now;
    if (!reduced.matches) { time += dt / 1000; yaw = (yaw + dt * .00035) % (Math.PI * 2); }
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      BotanicalFlower.paint(ctx, {yaw, phase: BotanicalFlower.bloomPhase, flat: 0, dark: typeof PortfolioTheme !== 'undefined' && PortfolioTheme.dark,
        breeze: reduced.matches ? 0 : 1, breezeTime: time, x: w * .5, y: h * .52, scale: w * .3, step: 2});
    }
    if (!reduced.matches) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
})();
