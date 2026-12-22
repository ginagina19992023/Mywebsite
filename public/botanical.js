'use strict';
(() => {
const $=s=>document.querySelector(s),canvas=$('#world'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const state={view:'flower',phase:BotanicalFlower.bloomPhase,flat:0,dock:0,selected:'all',flip:false};
const disciplines=[
{id:'architecture',name:'Architecture',part:'Seed',note:'Spatial organisation, material relationships and architectural drawing.',works:[]},
{id:'immersive',name:'Immersive',part:'Stem',note:'Virtual environments, perception and spatial narrative.',works:[]},
{id:'interaction',name:'Interaction',part:'Leaf',note:'Interfaces and sensing systems built around human experience.',works:[]},
{id:'games',name:'Games',part:'Petal',note:'Playable systems, narrative sequences and collaborative experiments.',works:[]},
{id:'robotics',name:'Robotics',part:'Heart',note:'Physical prototypes, robotic behaviour and hands-on iteration.',works:[]}
];
// Works live in works.js so they can be edited without touching this file.
for (const work of PortfolioWorks) disciplines.find(d => d.id === work.category)?.works.push({...work});
const cloud = BotanicalFlower;
const software = canvas.getContext('2d', {alpha: true});
const hotspots = [...document.querySelectorAll('[data-part]')];
const landmarkIndex = {immersive: 0, interaction: 1, games: 2, robotics: 3, architecture: 4};
const worlds = PointCloudWorlds.make(42000);
const daylightWorlds = [[86, 96, 74], [58, 88, 70], [98, 90, 82], [52, 72, 98], [64, 70, 108], [118, 90, 62]];
const nightWorlds = [[182, 186, 156], [130, 172, 150], [176, 166, 152], [140, 170, 210], [160, 170, 228], [190, 160, 126]];
const worldBuckets = Array.from({length: 16}, () => []);
const flares = [];
const eraStarts = [0, .78, 1.46, 3.98, 5.62, 6.91, cloud.cycle];
const sceneNames = ['Turf houses', 'Woodland', 'Colonnade', 'City / Cyborg', 'Galaxy', 'Open-pit terraces'];
const phaseStarts = [0, .1, .43, 1.12, 1.97, 3.40, 4.43, 5.17, 5.90, 6.65, 7.65];
const phaseNames = ['Seed', 'Rooting', 'Emergence', 'Growth', 'Bud', 'Bloom', 'Wilting', 'Shedding', 'Gathering', 'Falling seed', 'Seed'];
const sceneName = $('#scene-name');
const phaseName = $('#phase-name');
const sceneScale = $('#scene-scale');
const cursor = {x:0, y:0, nextX:0, nextY:0, impulse:0, target:0};
const annotationRails = [
  [['games', .28, -27], ['interaction', .56, 4], ['architecture', .78, 39]],
  [['robotics', .31, -34], ['immersive', .66, 25]]
];
const annotations = new Map(hotspots.map(button => [button.dataset.part, button]));
let w, h, dpr, frame = 0, frameTime = 0, lastPaint = 0;
let landmarks = [];
let gesture = null;
let activePart;
let idleTimer = 0, idleAfter = 0, idleYaw = 0, breeze = 0, breezeTime = 0;
let cyborg = null;

function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  software.setTransform(dpr, 0, 0, dpr, 0, 0);
  requestDraw();
}

// Scatter-and-rebuild transition: every point leaves its form, drifts as loose dust and settles into the next one.
function paintWorld(ctx, from, to, progress, ink, cos, sin, weight, tilt = null) {
  const step = w < 560 ? 3 : 1;
  const radius = Math.min(145, Math.max(83, h * .17));
  const radiusSquared = radius * radius;
  const pointerStrength = reduced.matches ? 0 : cursor.impulse;
  for (const bucket of worldBuckets) bucket.length = 0;
  flares.length = 0;
  const now = performance.now() / 1000;
  const A = from.position, B = to?.position;
  const centre = w * .5, unit = Math.min(w, h);
  for (let k = 0; k < from.tone.length; k += step) {
    const o = k * 3;
    let x = A[o], y = A[o + 1], z = A[o + 2], tone = from.tone[k], spark = from.spark[k], local = 0;
    if (B && progress > 0) {
      const grain = ((k * 2654435761) >>> 0) / 4294967296;
      local = cloud.smooth(grain * .38, grain * .38 + .62, progress);
      spark = cloud.mix(spark, to.spark[k], local);
      const loose = Math.sin(local * Math.PI);
      const n1 = ((k * 40503) % 997) / 997 - .5, n2 = ((k * 9301) % 991) / 991 - .5, n3 = ((k * 7907) % 983) / 983 - .5;
      x = cloud.mix(x, B[o], local) + loose * (n1 * 1.5 + Math.sin(local * 5 + k) * .2);
      y = cloud.mix(y, B[o + 1], local) + loose * (.55 + n2 * 1.1);
      z = cloud.mix(z, B[o + 2], local) + loose * n3 * 1.5;
      tone = cloud.mix(tone, to.tone[k], local) * (1 - loose * .45);
    }
    // Galaxy camera: the disk is first seen from above and swings down to lie flat as the drag continues.
    if (tilt) {
      const disk = (tilt.from && A[o + 1] < -1.3 ? 1 - local : 0) + (tilt.to && B[o + 1] < -1.3 ? local : 0);
      const amount = disk * tilt.amount;
      if (amount > 0) {
        const angle = amount * 1.22, c = Math.cos(angle), s = Math.sin(angle);
        const dy = y - tilt.cy, dz = z - tilt.cz;
        y = tilt.cy + dy * c - dz * s * 1.18 + amount * 1.5;
        z = tilt.cz + dy * s + dz * c;
        x *= 1 - amount * .12;
      }
    }
    // Twinkling stars: each flickers on its own rhythm, flaring briefly then fading.
    let flare = false;
    if (spark > 0) {
      const flick = reduced.matches ? .3 : (.5 + .5 * Math.sin(now * (.9 + (k % 7) * .38) + k * 2.17)) ** 7;
      tone *= 1 - spark * (.7 - 1.5 * flick);
      flare = spark > .5 && flick > .82;
    }
    const worldX = x * cos + z * sin;
    const back = (-x * sin + z * cos) + 2;
    const worldY = (y + .8) * .92 - back * .38 - .8;
    const depth = 6.4 - ((y + .8) * .38 + back * .92 - 2) * .47;
    if (depth < .6) continue;
    let px = centre + worldX * .92 * h / depth;
    let py = h * .52 - worldY * .85 * h / depth;
    let lift = 0;
    if (pointerStrength > .006) {
      const dx = px - cursor.x, dy = py - cursor.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < radiusSquared) {
        const distance = Math.sqrt(distanceSquared);
        const force = (1 - distanceSquared / radiusSquared) ** 1.4 * pointerStrength;
        const travel = force * (23 + (k % 23) * 1.65) * 7 / depth / Math.max(distance, 3);
        px += (dx - dy * .19) * travel;
        py += (dy + dx * .19) * travel;
        lift = force * .19;
      }
    }
    if (px < -3 || px > w + 3 || py < -3 || py > h + 3) continue;
    const clearance = Math.abs(px - centre) / unit + Math.max(0, h * .2 - py) / unit;
    const alpha = (.13 + .55 * cloud.smooth(.08, .40, clearance) + lift) * tone * weight;
    const bucket = Math.min(15, Math.floor(alpha * 20));
    if (bucket > 0) worldBuckets[bucket].push(px, py);
    if (flare && alpha > .12) flares.push(px, py, Math.min(1, alpha * 1.4));
  }
  ctx.fillStyle = `rgb(${ink.join(',')})`;
  const size = w < 560 ? 1.25 : 1.1;
  for (let v = 1; v < worldBuckets.length; v++) {
    const list = worldBuckets[v];
    if (!list.length) continue;
    ctx.globalAlpha = v / 20;
    for (let j = 0; j < list.length; j += 2) ctx.fillRect(list[j], list[j + 1], size, size);
  }
  // Flaring stars get a small four-point glint.
  for (let j = 0; j < flares.length; j += 3) {
    const fx = flares[j], fy = flares[j + 1];
    ctx.globalAlpha = flares[j + 2];
    ctx.fillRect(fx - 2.5, fy + .1, 6, .9);
    ctx.fillRect(fx + .1, fy - 2.5, .9, 6);
    ctx.globalAlpha = flares[j + 2] * .5;
    ctx.fillRect(fx - 3.5, fy + .3, 8, .5);
    ctx.fillRect(fx + .3, fy - 3.5, .5, 8);
  }
  ctx.globalAlpha = 1;
}

let eraState = {index: 0, next: 1, progress: 0};
function drawWorld(ctx, yaw) {
  const weight = (1 - state.flat) * (1 - cloud.seedFocus(state.phase) * .22);
  if (weight < .005) return;
  const index = eraStarts.findIndex((_, i) => state.phase < eraStarts[i + 1]);
  const next = (index + 1) % worlds.length;
  const stage = (state.phase - eraStarts[index]) / (eraStarts[index + 1] - eraStarts[index]);
  const progress = cloud.smooth(.64, 1, stage);
  eraState = {index, next, progress};
  const angle = Math.sin(yaw) * .15;
  const colors = PortfolioTheme.dark ? nightWorlds : daylightWorlds;
  const ink = colors[index].map((channel, i) => Math.round(cloud.mix(channel, colors[next][i], progress)));
  const galaxy = sceneNames.indexOf('Galaxy');
  const tilt = index === galaxy || next === galaxy ? {from: index === galaxy, to: next === galaxy, cy: -2.6, cz: -5.2,
    amount: index === galaxy ? 1 - cloud.smooth(.04, .6, stage) : 1} : null;
  paintWorld(ctx, worlds[index], worlds[next], progress, ink, Math.cos(angle), Math.sin(angle), weight, tilt);
  if (state.view === 'flower') {
    const label = sceneNames[progress > .5 ? next : index];
    if (sceneName.textContent !== label) sceneName.textContent = label;
  }
}

function draw() {
  const ctx = software;
  ctx.clearRect(0, 0, w, h);
  const dragYaw = state.phase / cloud.cycle * Math.PI * 2 + .60;
  drawWorld(ctx, dragYaw);
  cyborg = BotanicalCyborg.paint(ctx, w, h, {phase: state.phase, alpha: (1 - state.flat) * .62, dark: PortfolioTheme.dark, yaw: dragYaw});
  const scale = Math.min(w * .76 / 2.05, h * .67 / 2.64);
  const seedZoom = cloud.seedFocus(state.phase) * (1 - state.flat);
  const closeScale = Math.min(w * .74, h * .54);
  if (state.view === 'flower') {
    const phase = phaseNames[phaseStarts.findLastIndex(start => state.phase >= start)];
    if (phaseName.textContent !== phase) phaseName.textContent = phase;
    sceneScale.style.setProperty('--model-bar', `${Math.round(cloud.mix(scale, closeScale, seedZoom)*.25)}px`);
  }
  const lowCenter = h * .54 - closeScale * 1.01;
  landmarks = cloud.paint(ctx, {
    yaw: dragYaw + idleYaw, phase: state.phase, flat: state.flat * (1 - state.dock), dark: PortfolioTheme.dark,
    breeze, breezeTime,
    x: cloud.mix(w * .5, w < 560 ? 37 : 83, state.dock),
    y: cloud.mix(cloud.mix(h * .485, lowCenter, seedZoom), h - (w < 560 ? 70 : 105), state.dock),
    scale: cloud.mix(cloud.mix(scale, closeScale, seedZoom), w < 560 ? 20 : 37, state.dock),
    step: w < 560 || state.dock > .9 ? 2 : 1
  });
  if (state.view !== 'flower') return;
  paintAnnotations(ctx);
  paintInstruments(ctx);
  updateHud(dragYaw);
}

function paintAnnotations(ctx) {
  const small = w < 650;
  const cardWidth = small ? 92 : 133;
  const gap = small ? 53 : 58;
  const edge = small ? 11 : Math.max(28, Math.min(w * .5 - 285, w * .25));
  const horizon = h - (small ? 62 : 58);
  annotationRails.forEach((rail, side) => {
    const stage = state.phase;
    const city = 0;
    const rightEdge = cloud.mix(edge, Math.max(26,w*.038), city);
    const cardX = side === 0 ? edge : w - rightEdge - cardWidth;
    let last = 0;
    rail.forEach(([name, restingHeight, offset], slot) => {
      const button = annotations.get(name);
      const mark = landmarks[landmarkIndex[name]];
      const active = activePart === button;
      const visible = mark.visible || (name === 'architecture' && state.phase > 1.25 && state.phase < 5.8);
      const upperBound = horizon - gap * (rail.length - slot - 1);
      const lowerBound = Math.min(upperBound, Math.max(small ? 90 : 106, last + gap));
      const y = Math.max(lowerBound, Math.min(upperBound, visible ? mark.y + offset : h * restingHeight));
      last = y;
      button.style.left = `${cardX}px`;
      button.style.top = `${y}px`;
      button.classList.toggle('part-inactive', !visible);
      if (!visible) return;
      const edgeX = side === 0 ? cardX + cardWidth : cardX;
      const innerX = side === 0 ? edgeX + 23 : edgeX - 23;
      const endX = mark.x;
      const endY = mark.y;
      ctx.strokeStyle = active
        ? (PortfolioTheme.dark ? '#9bc8c4' : '#276969')
        : (PortfolioTheme.dark ? 'rgba(170,199,211,.45)' : 'rgba(62,105,111,.39)');
      ctx.lineWidth = active ? 1.15 : .7;
      ctx.beginPath();
      ctx.moveTo(edgeX, y);
      ctx.lineTo(innerX, y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      const anchor = active ? 7 : 5;
      ctx.strokeRect(endX - anchor / 2, endY - anchor / 2, anchor, anchor);
    });
  });
}

const hudChecks = [...document.querySelectorAll('#hud-checklist li')];
const hudReadout = $('#hud-readout');
const hudMarker = $('#hud-marker');
const hudEra = $('#hud-era');
let hudKey = '';
function updateHud(yaw) {
  const phaseIndex = phaseStarts.findLastIndex(start => state.phase >= start);
  const degrees = (((yaw + idleYaw) * 180 / Math.PI) % 360 + 360) % 360;
  const key = phaseIndex + '|' + degrees.toFixed(1) + '|' + eraState.index;
  if (key === hudKey) return;
  hudKey = key;
  const checkIndex = Math.min(hudChecks.length - 1, Math.max(0, phaseIndex - 1));
  hudChecks.forEach((item, i) => {
    item.classList.toggle('done', i < checkIndex);
    item.classList.toggle('now', i === checkIndex);
  });
  hudReadout.textContent = `YAW ${degrees.toFixed(1).padStart(5, '0')}°  T ${(state.phase / cloud.cycle).toFixed(3)}`;
  hudMarker.style.left = `${state.phase / cloud.cycle * 100}%`;
  hudEra.textContent = `ERA 0${eraState.index + 1}/0${worlds.length}`;
}

// Small technical marks drawn on the canvas: origin, and leaders to the android.
function paintInstruments(ctx) {
  const ruleInk = PortfolioTheme.dark ? 'rgba(190,206,214,.55)' : 'rgba(52,66,72,.55)';
  const textInk = PortfolioTheme.dark ? 'rgba(214,226,232,.78)' : 'rgba(36,46,52,.78)';
  ctx.lineWidth = .7;
  ctx.strokeStyle = ruleInk;
  ctx.fillStyle = textInk;
  ctx.font = `${w < 650 ? 7 : 8}px "Courier New", monospace`;
  const origin = landmarks[4];
  if (origin && w >= 650) {
    const ox = origin.x + 64, oy = origin.y + 22;
    ctx.beginPath();
    ctx.moveTo(ox - 5, oy); ctx.lineTo(ox + 5, oy); ctx.moveTo(ox, oy - 5); ctx.lineTo(ox, oy + 5);
    ctx.stroke();
    ctx.fillText('0.000  0.000  0.000', ox + 9, oy + 3);
  }
  if (cyborg && cyborg.presence > .35 && cyborg.hand && !reduced.matches) {
    ctx.globalAlpha = cloud.smooth(.35, .8, cyborg.presence);
    const [hx, hy] = cyborg.hand;
    const lx = Math.max(16, Math.min(w - 170, hx - (w < 650 ? 60 : 150))), ly = Math.max(70, hy - 58);
    ctx.beginPath();
    ctx.moveTo(hx, hy); ctx.lineTo(lx + 118, ly + 4); ctx.lineTo(lx, ly + 4);
    ctx.stroke();
    ctx.strokeRect(hx - 3, hy - 3, 6, 6);
    ctx.fillText(`UNIT F-02  REACH ${cyborg.reach.toFixed(2)}`, lx, ly);
    if (cyborg.head && w >= 650) {
      const [ex, ey] = cyborg.head;
      const tx = Math.min(w - 150, ex + 95), ty = Math.max(78, ey - 8);
      ctx.beginPath();
      ctx.moveTo(ex + 10, ey); ctx.lineTo(tx - 6, ty - 3); ctx.lineTo(tx + 120, ty - 3);
      ctx.stroke();
      ctx.fillText('ANDROID / SUBJECT 02', tx, ty + 8);
    }
    ctx.globalAlpha = 1;
  }
}

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(tick);
}

function resetIdle() {
  clearTimeout(idleTimer);
  idleAfter = performance.now() + 900;
  if (!reduced.matches && !gesture && state.view === 'flower' && !document.hidden) {
    idleTimer = setTimeout(requestDraw, 900);
  }
}

function tick(time) {
  frame = 0;
  const target = state.view === 'flower' ? 0 : 1;
  const elapsed = frameTime ? Math.min(50, time - frameTime) : 16;
  const blend = (value, goal, speed) => {
    const next = cloud.mix(value, goal, 1 - Math.exp(-elapsed * speed));
    return Math.abs(next - goal) < .006 ? goal : next;
  };
  state.flat = reduced.matches ? target : blend(state.flat, target, .008);
  const dockTarget = target && state.flat > .42 ? 1 : 0;
  state.dock = reduced.matches ? target : blend(state.dock, dockTarget, .006);
  cursor.impulse = reduced.matches ? 0 : blend(cursor.impulse, cursor.target, .014);
  cursor.x = blend(cursor.x, cursor.nextX, .025);
  cursor.y = blend(cursor.y, cursor.nextY, .025);
  // Docked in the corner (Pages, Gallery) the flower keeps swaying and turning too.
  const docked = state.view !== 'flower' && state.dock > .98;
  const idle = !reduced.matches && !gesture && !document.hidden &&
    ((state.view === 'flower' && time >= idleAfter) || docked);
  breeze = reduced.matches ? 0 : gesture ? blend(breeze, 0, .02) : blend(breeze, idle ? 1 : 0, .0022);
  if (breeze > 0) breezeTime += elapsed / 1000;
  // At rest the flower turns slowly on its own (about one turn in 110 s) while it breathes in a light breeze.
  // Dragging stops the turn at once; the angle it reached is kept, so nothing jumps.
  idleYaw = (idleYaw + elapsed * breeze * (docked ? 0 : .000058)) % (Math.PI * 2);
  if (!idle || time - lastPaint > 29) {
    draw();
    lastPaint = time;
  }
  const cursorMoving = !reduced.matches && (cursor.impulse !== cursor.target ||
    (cursor.impulse > 0 && Math.hypot(cursor.x-cursor.nextX, cursor.y-cursor.nextY) > .5));
  if (state.flat !== target || state.dock !== target || cursorMoving || idle || breeze > 0) {
    frameTime = time;
    requestDraw();
  } else {
    frameTime = 0;
  }
}

function advance(delta) {
  state.phase = ((state.phase + delta) % cloud.cycle + cloud.cycle) % cloud.cycle;
  requestDraw();
}

function hovered(x, y) {
  let match;
  let radius = w < 560 ? 30 : 23;
  for (const button of hotspots) {
    const mark = landmarks[landmarkIndex[button.dataset.part]];
    if (!mark?.visible) continue;
    const distance = Math.hypot(x - mark.x, y - mark.y);
    if (distance < radius) {
      radius = distance;
      match = button;
    }
  }
  return match;
}

function showHotspot(button) {
  if (button === activePart) return;
  activePart = button;
  for (const item of hotspots) item.classList.toggle('part-hover', item === button);
  canvas.classList.toggle('part-hover', !!button);
  requestDraw();
}

addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { resetIdle(); requestDraw(); });
reduced.addEventListener('change', () => { resetIdle(); requestDraw(); });
resize();
resetIdle();
canvas.setAttribute('tabindex', '0');
canvas.setAttribute('aria-label', 'Drag left or right, or use the left and right arrow keys, to rotate the flower through its life cycle.');
canvas.addEventListener('pointerdown', event => {
  if (state.view !== 'flower' || gesture || event.button !== 0) return;
  cursor.target = cursor.impulse = 0;
  gesture = {id: event.pointerId, initialX: event.clientX, initialY: event.clientY, x: event.clientX, dragged: false};
  resetIdle();
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (state.view !== 'flower') return;
  if (!gesture) {
    showHotspot(hovered(event.clientX, event.clientY));
    if (!reduced.matches && event.pointerType !== 'touch') {
      if (cursor.impulse < .01) { cursor.x = event.clientX; cursor.y = event.clientY; }
      cursor.nextX = event.clientX;
      cursor.nextY = event.clientY;
      cursor.target = 1;
      requestDraw();
    }
    return;
  }
  if (event.pointerId !== gesture.id) return;
  const x = event.clientX;
  if (!gesture.dragged && Math.hypot(x - gesture.initialX, event.clientY - gesture.initialY) > 5) {
    gesture.dragged = true;
    showHotspot();
  }
  if (gesture.dragged) {
    advance((x - gesture.x) / (w < 560 ? 118 : 170));
    gesture.x = x;
  }
});
canvas.addEventListener('pointerup', event => {
  if (event.pointerId !== gesture?.id) return;
  const selection = !gesture.dragged && hovered(event.clientX, event.clientY);
  gesture = null;
  if (selection) setView('pages', selection.dataset.part);
  else resetIdle();
});
for (const event of ['pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(event, () => { gesture = null; resetIdle(); });
}
canvas.addEventListener('pointerleave', () => { showHotspot(); cursor.target = 0; requestDraw(); });
canvas.addEventListener('keydown', event => {
  if (state.view !== 'flower' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showHotspot();
  advance(event.key === 'ArrowRight' ? .09 : -.09);
  resetIdle();
});

const glyphs={P:['11110','10001','10001','11110','10000','10000','10000'],A:['01110','10001','10001','11111','10001','10001','10001'],G:['01111','10000','10000','10111','10001','10001','01110'],E:['11111','10000','10000','11110','10000','10000','11111'],S:['01111','10000','10000','01110','00001','00001','11110'],L:['10000','10000','10000','10000','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],F:['11111','10000','10000','11110','10000','10000','10000'],O:['01110','10001','10001','10001','10001','10001','01110'],W:['10001','10001','10001','10101','10101','11011','10001']};
function word(text){const c=$('#dot-word'),cx=c.getContext('2d');cx.clearRect(0,0,c.width,c.height);const step=Math.min(7,260/(text.length*6)),left=(c.width-text.length*6*step)/2;cx.fillStyle=PortfolioTheme.dark?'#e0e8f0':'#333c34';[...text.toUpperCase()].forEach((ch,i)=>(glyphs[ch]||glyphs.E).forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1'){cx.beginPath();cx.arc(left+(i*6+x)*step,8+y*step,step*.21,0,Math.PI*2);cx.fill();}})));}
// The portfolio view opens only from its own unlisted address, #portfolio-<digits> (see apply.js).
// Nothing on the site links to it.
const applyHash = /^#portfolio-\d+$/;
function setView(view, part) {
  state.view = view;
  document.body.dataset.view = view;
  if (view === 'pages') requestPagesFlower();
  const home = view === 'flower';
  $('#collection').hidden = home;
  $('#specimen-return').hidden = home;
  $('#modules').hidden = view !== 'pages';
  $('#tile-grid').hidden = view !== 'gallery';
  $('#flip-grid').hidden = view !== 'gallery';
  $('#apply').hidden = view !== 'apply';
  if (view !== 'pages') document.body.style.removeProperty('--page-bg');
  $('#view-word').textContent = view === 'pages' ? 'Gallery' : 'Pages';
  word($('#view-word').textContent);
  $('#view-switch').setAttribute('aria-label', home ? 'Open Pages specimen wall' :
    view === 'pages' ? 'Open metallic gallery' : 'Return to Pages specimen wall');
  // Only the two Tesla links carry the name; every other coded link stays neutral.
  const forTesla = /^#portfolio-(463955567|999310425)$/.test(location.hash);
  $('#collection-label').textContent = view === 'apply' ? (forTesla ? 'FOR TESLA' : 'SELECTED WORK') : view === 'gallery' ? 'THE MATERIAL INDEX' : 'THE HERBARIUM';
  $('#collection-title').textContent = view === 'apply' ? 'Portfolio.' : view === 'gallery' ? 'A tapestry of work.' : 'Collected, over time.';
  $('#collection-description').textContent = view === 'apply' ? (forTesla ? 'Cover letter, professional path and selected work. Everything else is in Pages and Gallery.' : 'Everything else is in Pages and Gallery.')
    : 'A practice branching across spaces, systems and experiences.';
  // In the portfolio view no discipline is selected.
  if (view === 'apply') {
    document.querySelectorAll('#module-nav button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  } else {
    if (applyHash.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (!home) {
      state.selected = part || 'all';
      filter();
    }
  }
  gesture = null;
  cursor.impulse = cursor.target = 0;
  showHotspot();
  resetIdle();
  requestDraw();
  scrollTo({top: 0, behavior: 'instant'});
  navSeed.hidden = home;
  foldNav();
  if (part) setTimeout(() => {
    if (state.view === 'pages') $('#module-' + part)?.scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
  }, reduced.matches ? 0 : 700);
}
$('#view-switch').addEventListener('click',()=>setView(state.view==='flower'?'pages':state.view==='pages'?'gallery':'pages'));$('#specimen-return').addEventListener('click',()=>setView('flower'));document.querySelectorAll('[data-part]').forEach(b=>b.addEventListener('click',()=>setView('pages',b.dataset.part)));word('Pages');
for (const button of hotspots) {
  button.addEventListener('pointerenter', () => showHotspot(button));
  button.addEventListener('pointerleave', () => showHotspot());
  button.addEventListener('focus', () => showHotspot(button));
  button.addEventListener('blur', () => showHotspot());
}
const thumbnails = new Map();
function thumb(canvas, index) {
  thumbnails.set(canvas, index);
  const ctx = canvas.getContext('2d');
  canvas.width = 640;
  canvas.height = 420;
  cloud.paint(ctx, {yaw: 3.15 + index * .14, phase: cloud.bloomPhase, flat: .92, x: 320, y: 206, scale: 120, step: 5, dark: PortfolioTheme.dark});
}
function openWork(work) { location.href = 'work.html?w=' + encodeURIComponent(work.slug || work.title); }
function filter(){
  document.querySelectorAll('#module-nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===state.selected)));
  document.querySelectorAll('.module').forEach(el=>el.hidden=state.selected!=='all'&&el.dataset.category!==state.selected);
  // All: the hand collage stays whole. A discipline: only its works, shown as their own cover pages;
  // hovering a cover brings back that cell of the collage and its particles.
  const focused=state.selected!=='all';
  $('#tile-grid').classList.toggle('focused',focused);
  document.querySelectorAll('.metal-card').forEach(el=>{
    const out=focused&&el.dataset.category!==state.selected;
    el.hidden=out;
    el.classList.toggle('cover-mode',(focused||state.flip)&&!out&&!el.classList.contains('blank'));
  });
}
// Pages: every project is one full-screen slide; scroll-snap moves from one to the next.
function makeSlide(work, d, index, total) {
  const slide = document.createElement('article');
  slide.className = 'project-slide';
  slide.dataset.category = d.id;
  slide.style.setProperty('--accent', work.theme?.accent || 'var(--ink)');
  const text = document.createElement('div');
  text.className = 'slide-text';
  const add = (tag, cls, value) => { const e = document.createElement(tag); e.className = cls; e.textContent = value; text.append(e); return e; };
  add('span', 'slide-index', String(index + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'));
  add('span', 'slide-cat', d.part.toUpperCase() + ' / ' + d.name.toUpperCase());
  add('h3', 'slide-title', work.title);
  if (work.subtitle) add('p', 'slide-sub', work.subtitle);
  const facts = [work.year, work.role].filter(Boolean).join('  ·  ');
  if (facts) add('p', 'slide-meta', facts);
  const open = document.createElement('a');
  open.className = 'slide-open';
  open.href = 'work.html?w=' + encodeURIComponent(work.slug || work.title);
  open.textContent = 'Open project →';
  text.append(open);
  const figure = document.createElement('a');
  figure.className = 'slide-figure';
  figure.href = open.href;
  figure.tabIndex = -1;
  figure.setAttribute('aria-hidden', 'true');
  if (work.cover) {
    const image = document.createElement('img');
    image.src = work.cover; image.alt = ''; image.loading = 'lazy'; image.decoding = 'async';
    figure.append(image);
  } else {
    const canvas = document.createElement('canvas');
    figure.append(canvas); figure.classList.add('poster');
    thumb(canvas, index);
  }
  slide.append(text, figure);
  slideWatch.observe(slide);
  return slide;
}
// The slide that fills most of the screen is "current"; the others recede, so moving between them reads as one cut.
const slideWatch = new IntersectionObserver(entries => {
  for (const e of entries) e.target.classList.toggle('is-current', e.isIntersecting);
  for (const e of entries) if (e.isIntersecting) document.body.style.setProperty('--page-bg', `var(--cat-${e.target.dataset.category})`);
}, {rootMargin: '-45% 0px -45% 0px', threshold: 0}); // current = the slide crossing the middle of the screen, however tall it is
function build(){const nav=$('#module-nav');nav.replaceChildren();for(const [id,name] of [['all','All'],...disciplines.map(d=>[d.id,d.name])]){const b=document.createElement('button');b.dataset.filter=id;b.textContent=name;b.setAttribute('aria-pressed',String(id===state.selected));b.addEventListener('click',()=>{if(state.view==='apply'){setView('pages',id==='all'?undefined:id);return;}state.selected=id;filter();setNavOpen(false);});nav.append(b);}
$('#modules').replaceChildren();$('#tile-grid').replaceChildren();thumbnails.clear();let idx=0;
// The hand collage is cut into side x side cells: the smallest square (at least 3 x 3) that holds every project.
const total=disciplines.reduce((n,d)=>n+d.works.length,0),side=Math.max(3,Math.ceil(Math.sqrt(total)));
$('#tile-grid').style.setProperty('--n',side);
disciplines.forEach(d=>{const section=document.createElement('section');section.id='module-'+d.id;section.dataset.category=d.id;section.className='module';const heading=document.createElement('div');heading.className='module-heading';const title=document.createElement('h2');title.textContent=d.name;const label=document.createElement('span');label.textContent=d.part.toUpperCase()+' / '+d.name.toUpperCase();heading.append(title,label);section.append(heading);
const order=disciplines.indexOf(d)+1;
const meta=document.createElement('div');meta.className='module-meta';
meta.innerHTML=`<span>FILE <b>0${order}</b>/0${disciplines.length}</span><span>WORKS <b>${String(d.works.length).padStart(2,'0')}</b></span><span>STATUS <b>COLLECTING</b></span>`;
for(const item of ['DRAWINGS','MODELS','PHOTOS','PROCESS']){const e=document.createElement('span');e.className='evidence';e.textContent=item;meta.append(e);}
const rule=document.createElement('span');rule.className='module-rule';rule.setAttribute('aria-hidden','true');
const hatch=document.createElement('span');hatch.className='module-hatch';hatch.setAttribute('aria-hidden','true');
section.append(meta,rule,hatch);const study=document.createElement('canvas');study.className='module-study';study.setAttribute('aria-hidden','true');section.append(study);thumb(study,disciplines.indexOf(d));const quote=document.createElement('p');quote.className='module-statement';quote.textContent=({architecture:'Spaces shaped by material, use and human life.',robotics:'From a physical gesture to a system that responds.',interaction:'Small interfaces. Human consequences.',immersive:'A place can be imagined, entered and remembered.',games:'Rules become experiences when someone begins to play.'})[d.id];section.append(quote);const grid=document.createElement('div');grid.className='slide-stack';
d.works.forEach(work => {
  const index = idx++;
  grid.append(makeSlide(work, d, index, total));
  for (const gallery of [true]) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = gallery ? 'metal-card' : 'specimen-card';
    card.dataset.category = d.id;
    if (gallery) {
      card.style.setProperty('--bx', (index % side) / (side - 1) * 100 + '%');
      card.style.setProperty('--by', Math.floor(index / side) / (side - 1) * 100 + '%');
      GalleryHand.bind(card, index, side);
      const code = document.createElement('span');
      code.className = 'cell-code';
      code.setAttribute('aria-hidden', 'true');
      code.textContent = String.fromCharCode(65 + index % side) + (Math.floor(index / side) + 1) + ' / ' + d.name.slice(0, 4).toUpperCase();
      card.append(code);
      const cover = document.createElement('span');
      cover.className = 'project-cover';
      cover.setAttribute('aria-hidden', 'true');
      if (work.cover) {
        const image = document.createElement('img');
        image.src = work.cover;
        image.alt = '';
        image.loading = 'lazy';
        cover.append(image);
      } else {
        cover.classList.add('poster');
        const parts = [['small', d.part.toUpperCase() + ' / ' + d.name.toUpperCase()], ['strong', work.title],
          ['em', work.subtitle], ['i', work.year || 'Images in preparation']];
        for (const [tag, text] of parts) { const e = document.createElement(tag); e.textContent = text; cover.append(e); }
      }
      card.append(cover);
    } else if (work.cover) {
      const image = document.createElement('img');
      image.className = 'specimen-cover';
      image.src = work.cover;
      image.alt = '';
      image.loading = 'lazy';
      card.append(image);
    } else {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      card.append(canvas);
      thumb(canvas, index);
    }
    const label = document.createElement('div');
    label.className = 'card-label';
    const title = document.createElement(gallery ? 'h3' : 'strong');
    title.textContent = work.title;
    const category = document.createElement('span');
    category.textContent = d.name;
    label.append(title, category);
    card.append(label);
    if (!gallery) {
      const note = document.createElement('p');
      note.textContent = /preparation/i.test(work.status || '') ? 'Case study being assembled' : [work.year, work.status].filter(Boolean).join(' / ');
      const pin = document.createElement('span');
      pin.className = 'pin';
      card.append(note, pin);
    }
    card.addEventListener('click', () => {
      if (gallery && !reduced.matches) {
        card.classList.add('flipped');
        setTimeout(() => openWork(work), 240);
      } else openWork(work);
    });
    (gallery ? $('#tile-grid') : grid).append(card);
  }
});
const note=document.createElement('p');note.className='collection-note';note.textContent=d.note;section.append(grid,note);$('#modules').append(section);});
for(let k=total;k<side*side;k++){const blank=document.createElement('div');blank.className='metal-card blank';blank.dataset.category='';blank.setAttribute('aria-hidden','true');blank.style.setProperty('--bx',(k%side)/(side-1)*100+'%');blank.style.setProperty('--by',Math.floor(k/side)/(side-1)*100+'%');GalleryHand.bind(blank,k,side);const bc=document.createElement('span');bc.className='cell-code';bc.setAttribute('aria-hidden','true');bc.textContent=String.fromCharCode(65+k%side)+(Math.floor(k/side)+1)+' / OPEN';blank.append(bc);$('#tile-grid').append(blank);}
filter();}
build();
document.addEventListener('portfolio-theme-change', () => {
  word($('#view-word').textContent);
  thumbnails.forEach((index, canvas) => thumb(canvas, index));
  requestDraw();
});
const servedSite = location.protocol !== 'file:' && !document.body.hasAttribute('data-standalone');
if(servedSite)fetch('/api/site-data').then(r=>{if(!r.ok)throw Error('No project API');return r.json();}).then(data=>{if(!Array.isArray(data.projects)||!data.projects.length)return;data.projects.forEach(p=>{const text=String(p.category||'').toLowerCase(),d=disciplines.find(d=>text.includes(d.id))||disciplines[2];if(!d.works.some(w=>w.title===p.title))d.works.push({title:p.title,subtitle:p.category||'Published project'});const work=d.works.find(w=>w.title===p.title);work.url='/project/'+encodeURIComponent(p.slug);});build();}).catch(()=>{});
let revision='';if(servedSite)setInterval(async()=>{try{const r=await fetch('revision.txt?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const s=(await r.text()).trim();if(revision&&s!==revision)location.reload();revision=s;}catch{}},1800);
// Pages: one lily fixed behind the wall. Scrolling down runs it through its life cycle, scrolling up runs it back.
const pagesFlower = document.createElement('canvas');
pagesFlower.id = 'pages-flower';
pagesFlower.setAttribute('aria-hidden', 'true');
$('#collection').prepend(pagesFlower);
const pagesCycle = {phase: 0, frame: 0};
function pagesTarget() {
  const room = document.documentElement.scrollHeight - innerHeight;
  return room > 0 ? Math.min(1, Math.max(0, scrollY / room)) * cloud.cycle * .999 : cloud.bloomPhase;
}
function paintPagesFlower() {
  pagesCycle.frame = 0;
  if (state.view !== 'pages') return;
  const goal = pagesTarget();
  pagesCycle.phase = reduced.matches ? goal : pagesCycle.phase + (goal - pagesCycle.phase) * .14;
  if (Math.abs(goal - pagesCycle.phase) < .002) pagesCycle.phase = goal;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const width = pagesFlower.clientWidth, height = pagesFlower.clientHeight;
  if (!width || !height) return;
  if (pagesFlower.width !== Math.round(width * dpr) || pagesFlower.height !== Math.round(height * dpr)) {
    pagesFlower.width = Math.round(width * dpr);
    pagesFlower.height = Math.round(height * dpr);
  }
  const ctx = pagesFlower.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const turn = pagesCycle.phase / cloud.cycle;
  cloud.paint(ctx, {yaw: 3.15 + turn * Math.PI, phase: pagesCycle.phase, flat: 0, x: width * .5, y: height * .42,
    scale: Math.min(width * .44, height * .3), step: width < 500 ? 4 : 2, dark: PortfolioTheme.dark});
  if (pagesCycle.phase !== goal) pagesCycle.frame = requestAnimationFrame(paintPagesFlower);
}
function requestPagesFlower() {
  if (!pagesCycle.frame) pagesCycle.frame = requestAnimationFrame(paintPagesFlower);
}
addEventListener('scroll', requestPagesFlower, {passive: true});
addEventListener('resize', requestPagesFlower);
document.addEventListener('portfolio-theme-change', () => { pagesFlower.width = 0; requestPagesFlower(); });

// Pages depth: the pointer's offset from the centre eases into --px/--py; CSS moves each layer by its own amount.
const parallax = {x: 0, y: 0, goalX: 0, goalY: 0, frame: 0};
function easeParallax() {
  parallax.frame = 0;
  parallax.x += (parallax.goalX - parallax.x) * .075;
  parallax.y += (parallax.goalY - parallax.y) * .075;
  if (Math.abs(parallax.goalX - parallax.x) < .002 && Math.abs(parallax.goalY - parallax.y) < .002) {
    parallax.x = parallax.goalX; parallax.y = parallax.goalY;
  } else parallax.frame = requestAnimationFrame(easeParallax);
  document.body.style.setProperty('--px', parallax.x.toFixed(4));
  document.body.style.setProperty('--py', parallax.y.toFixed(4));
}
addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reduced.matches || state.view !== 'pages') return;
  parallax.goalX = event.clientX / innerWidth * 2 - 1;
  parallax.goalY = event.clientY / innerHeight * 2 - 1;
  if (!parallax.frame) parallax.frame = requestAnimationFrame(easeParallax);
}, {passive: true});
// Flip: the hand collage turns over, card by card along the diagonal, into the project covers.
$('#flip-grid').addEventListener('click', () => {
  state.flip = !state.flip;
  const button = $('#flip-grid');
  button.setAttribute('aria-pressed', String(state.flip));
  button.setAttribute('aria-label', state.flip ? 'Flip back to the hand' : 'Flip the hand into project covers');
  const cards = [...document.querySelectorAll('#tile-grid .metal-card')];
  const n = Math.max(1, Math.round(Math.sqrt(cards.length)));
  const focused = state.selected !== 'all';
  cards.forEach((card, k) => {
    const on = (focused || state.flip) && !card.hidden && !card.classList.contains('blank');
    if (reduced.matches) { card.classList.toggle('cover-mode', on); return; }
    const delay = ((k % n) + Math.floor(k / n)) * 55;
    setTimeout(() => {
      card.classList.add('turning');
      setTimeout(() => { card.classList.toggle('cover-mode', on); card.classList.remove('turning'); }, 230);
    }, delay);
  });
});
// Filter bar folds into a turning point-cloud seed when the reader scrolls past it.
const navSeed = $('#nav-seed');
const seedCanvas = navSeed.querySelector('canvas');
let seedFrame = 0, seedAngle = 0;
function setNavOpen(open) {
  document.body.classList.toggle('nav-open', open);
  navSeed.setAttribute('aria-expanded', String(open));
}
function paintSeed() {
  seedFrame = 0;
  const c = seedCanvas.getContext('2d');
  c.clearRect(0, 0, 88, 88);
  c.fillStyle = PortfolioTheme.dark ? '#e2d3bf' : '#5a4a3c';
  const cos = Math.cos(seedAngle), sin = Math.sin(seedAngle);
  for (let i = 0; i < 420; i++) {
    const a = i * 2.39996, y = i / 419 * 2 - 1, r = Math.sqrt(1 - y * y);
    const x = Math.cos(a) * r * 26, z = Math.sin(a) * r * 9, py = y * 17 + x * .35;
    const px = x * cos + z * sin, depth = -x * sin + z * cos;
    c.globalAlpha = .35 + .5 * (depth + 26) / 52;
    c.fillRect(44 + px, 44 - py, 1.4, 1.4);
  }
  if (document.body.classList.contains('nav-folded') && !reduced.matches) {
    seedAngle += .025;
    seedFrame = requestAnimationFrame(paintSeed);
  }
}
function foldNav() {
  const folded = state.view !== 'flower' && scrollY > ($('.collection-heading')?.offsetHeight || 300) - 40;
  if (folded === document.body.classList.contains('nav-folded')) return;
  document.body.classList.toggle('nav-folded', folded);
  navSeed.hidden = !folded && state.view === 'flower';
  if (!folded) setNavOpen(false);
  cancelAnimationFrame(seedFrame);
  paintSeed();
}
addEventListener('scroll', foldNav, {passive: true});
navSeed.addEventListener('click', () => setNavOpen(!document.body.classList.contains('nav-open')));
document.addEventListener('portfolio-theme-change', paintSeed);

addEventListener('pagehide',()=>{cancelAnimationFrame(frame);clearTimeout(idleTimer);frame=0;});
addEventListener('pageshow',()=>{resetIdle();requestDraw();});
// Deep links: index.html#gallery and index.html#pages open those views (used by the Back links on project pages).
// Arriving from the About corner flower (index.html#specimen): start docked in the corner and grow to the centre,
// the same move as the LIVING SPECIMEN button inside this page.
if(location.hash==='#specimen'&&!reduced.matches){state.flat=1;state.dock=1;history.replaceState(null,'',location.pathname+location.search);requestDraw();}
function openFromHash(){if(location.hash==='#gallery')setView('gallery');else if(location.hash==='#pages')setView('pages');else if(applyHash.test(location.hash))setView('apply');}
document.querySelectorAll('#apply [data-go]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.go)));
// More Work lands in Gallery with the collage already turned over to the project covers.
$('#more-work').addEventListener('click',e=>{e.preventDefault();setView('gallery');if(!state.flip)$('#flip-grid').click();});
if(document.readyState==='complete')setTimeout(openFromHash,0);else addEventListener('load',()=>setTimeout(openFromHash,0));addEventListener('hashchange',openFromHash);
})();
