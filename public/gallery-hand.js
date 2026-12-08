'use strict';

const GalleryHand = (() => {
  const cache = {};
  function load(side) {
    if (cache[side]) return cache[side];
    const bytes = Uint8Array.from(atob(handSurface), character => character.charCodeAt(0));
    const mesh = new DataView(bytes.buffer);
    const all = [];
    const groups = Array.from({length: side * side}, () => []);
    for (let offset = 0; offset < bytes.length; offset += 9) {
      const u = mesh.getInt16(offset, true) / 28000;
      const v = mesh.getInt16(offset + 2, true) / 28000;
      const depth = mesh.getInt16(offset + 4, true) / 28000;
      const color = [mesh.getUint8(offset + 6), mesh.getUint8(offset + 7), mesh.getUint8(offset + 8)];
      const grain = Math.sin(offset * 2.399963) * .5 + .5;
      const edge = Math.cos(offset * 1.618) * .5 + .5;
      const lightInk = color.map(channel => Math.round(channel * .67 + 17));
      const darkInk = color.map(channel => Math.round(channel * .53 + 102));
      const point = {u, v, depth, lightInk: `rgb(${lightInk.join(',')})`, darkInk: `rgb(${darkInk.join(',')})`, grain, edge};
      all.push(point);
      const tile = Math.min(side - 1, Math.floor(v * side)) * side + Math.min(side - 1, Math.floor(u * side));
      groups[tile].push(point);
    }
    const enough = Math.round(1100 * 9 / (side * side));
    return cache[side] = groups.map((points, index) => {
      if (points.length >= enough) return points;
      const x = (index % side + .5) / side;
      const y = (Math.floor(index / side) + .5) / side;
      const half = 1 / (2 * side);
      const near = all.filter(point => {
        const distance = Math.hypot(Math.max(0, Math.abs(point.u - x) - half), Math.max(0, Math.abs(point.v - y) - half));
        return distance > 0 && distance < .095 * 3 / side && point.edge < .46;
      });
      return points.concat(near);
    });
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const padding = .20;

  function bind(card, index, grid = 3) {
    const canvas = document.createElement('canvas');
    const art = document.createElement('span');
    art.className = 'collage-art';
    art.setAttribute('aria-hidden', 'true');
    canvas.className = 'hand-cloud';
    canvas.setAttribute('aria-hidden', 'true');
    card.append(art, canvas);
    let ctx;
    let spread = 0, frame = 0, last = 0;
    let hover = false, focus = false, mouseX = .5, mouseY = .5;
    const centerX = (index % grid + .5) / grid;
    const centerY = (Math.floor(index / grid) + .5) / grid;

    function paint(size) {
      const tiles = load(grid);
      if (!ctx) ctx = canvas.getContext('2d');
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const side = size * (1 + padding * 2);
      if (canvas.width !== Math.round(side * dpr)) {
        canvas.width = canvas.height = Math.round(side * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, side, side);
      const yaw = reduced.matches ? 0 : (.19 + (mouseX - .5) * .47) * spread;
      const pitch = reduced.matches ? 0 : ((mouseY - .5) * .38 - .10) * spread;
      const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const dark = PortfolioTheme.dark;
      const points = tiles[index];
      const mobileStep = size < 115 ? 2 : 1;
      for (let i = 0; i < points.length; i += mobileStep) {
        const {u, v, depth, lightInk, darkInk, grain, edge} = points[i];
        let x = (u - centerX) * grid;
        let y = (v - centerY) * grid;
        const outside = Math.abs(x) > .501 || Math.abs(y) > .501;
        if (outside) {
          if (spread < .28) continue;
          const pull = (spread - .28) * .46;
          x *= 1 - pull; y *= 1 - pull;
        }
        const scatter = reduced.matches ? 0 : spread ** 1.45 * grain ** 3;
        x += scatter * (x * .42 + (edge - .5) * .40);
        y += scatter * (y * .36 + (.50 - grain) * .33);
        const z = depth * grid + scatter * (.3 + edge * .55);
        const horizontal = x * ca + z * sa;
        const back = z * ca - x * sa;
        const vertical = y * cp - back * sp;
        const perspective = 2.85 / (2.85 - (back * cp + y * sp) * spread);
        const pixelX = side * .5 + horizontal * perspective * size;
        const pixelY = side * .5 + vertical * perspective * size;
        ctx.fillStyle = dark ? darkInk : lightInk;
        ctx.globalAlpha = spread * (outside ? .37 : .52 + .38 * edge);
        const diameter = Math.max(.65, Math.min(2.1, (.72 + 1.05 * edge) * perspective));
        ctx.fillRect(pixelX, pixelY, diameter, diameter);
      }
      ctx.globalAlpha = 1;
    }

    function draw(time) {
      frame = 0;
      if (!card.isConnected) return;
      const goal = hover || focus ? 1 : 0;
      const elapsed = last ? Math.min(40, time - last) : 16;
      spread = reduced.matches ? goal : spread + (goal - spread) * (1 - Math.exp(-elapsed / 112));
      if (Math.abs(spread - goal) < .013) spread = goal;
      card.style.setProperty('--cloud-amount', spread);
      card.classList.toggle('cloud-active', spread > 0);
      if (spread) {
        const size = card.clientWidth;
        if (size) paint(size);
      }
      last = spread === goal ? 0 : time;
      if (last) frame = requestAnimationFrame(draw);
    }

    function requestDraw() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    card.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hover = true;
      requestDraw();
    });
    card.addEventListener('pointermove', event => {
      if (!hover) return;
      const bounds = card.getBoundingClientRect();
      mouseX = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
      mouseY = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
      requestDraw();
    });
    card.addEventListener('pointerleave', () => { hover = false; requestDraw(); });
    card.addEventListener('focus', () => { focus = card.matches(':focus-visible'); requestDraw(); });
    card.addEventListener('blur', () => { focus = false; requestDraw(); });
  }

  return {bind};
})();
