'use strict';
// About card: the portrait drawn as a dot matrix in the ink colour, so it blends with the
// point-cloud page. Hover/focus reveals the real photo (CSS). Redraws on theme change.
(() => {
  const card = document.querySelector('#about-card');
  const img = card && card.querySelector('.ac-photo img');
  if (!card || !img) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'ac-dots';
  canvas.setAttribute('aria-hidden', 'true');
  img.after(canvas);

  const STEP = 4;            // CSS px between dot centres
  let lum = null, cols = 0, rows = 0;

  function sample() {
    const box = img.getBoundingClientRect();
    if (!box.width) return false;
    cols = Math.round(box.width / STEP); rows = Math.round(box.height / STEP);
    const c = document.createElement('canvas'); c.width = cols; c.height = rows;
    const g = c.getContext('2d');
    // same crop as object-fit:cover
    const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    g.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
    const d = g.getImageData(0, 0, cols, rows).data;
    lum = new Float32Array(cols * rows);
    for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
    return true;
  }

  function draw() {
    if (!lum && !sample()) return;
    const box = img.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#222';
    const sx = box.width / cols, sy = box.height / rows;
    // Light ink on a dark page draws the bright parts; dark ink on paper draws the dark parts.
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const dark = darkTheme ? lum[y * cols + x] : 1 - lum[y * cols + x];
      if (dark < .18) continue;
      const r = Math.min(sx, sy) * .46 * Math.sqrt(dark);
      g.globalAlpha = .35 + dark * .65;
      g.beginPath(); g.arc((x + .5) * sx, (y + .5) * sy, r, 0, Math.PI * 2); g.fill();
    }
  }

  const start = () => { lum = null; draw(); };
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start, {once: true});
  new MutationObserver(draw).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme', 'class', 'style']});
  addEventListener('resize', start);
})();
