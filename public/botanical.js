'use strict';
(() => {
const $=s=>document.querySelector(s),canvas=$('#world'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const state={view:'flower',phase:BotanicalFlower.bloomPhase,flat:0,dock:0,selected:'all'};
const disciplines=[
{id:'architecture',name:'Architecture',part:'Stem',note:'Spatial organisation, material relationships and architectural drawing.',works:[['The Urban Oasis','Public aquatic centre / individual studio'],['The Grounds Creeper','Housing and infrastructure / individual project']]},
{id:'robotics',name:'Robotics',part:'Leaf',note:'Physical prototypes, robotic behaviour and hands-on iteration.',works:[['Dual-arm Robotic Bartender','SO-101 / system development and prototyping']]},
{id:'interaction',name:'Interaction',part:'Heart',note:'Interfaces and sensing systems built around human experience.',works:[['SkiSole','Wearable sensing / movement analysis'],['Gesture-detecting Gloves','Textile sensing / interaction prototype']]},
{id:'immersive',name:'Immersive',part:'Petal',note:'Virtual environments, perception and spatial narrative.',works:[['Echo Within','VR puzzle experience'],['Seiglu','3D scanning / VR reconstruction']]},
{id:'games',name:'Games',part:'Seed',note:'Playable systems, narrative sequences and collaborative experiments.',works:[['Rolling Through Mokki','Game jam / collaborative project'],['Veggie Vengeance','Game jam / collaborative project']]}
];
const cloud = BotanicalFlower;
const software = canvas.getContext('2d', {alpha: true});
const hotspots = [...document.querySelectorAll('[data-part]')];
const landmarkIndex = {architecture: 0, robotics: 1, immersive: 2, interaction: 3, games: 4};
const worlds = PointCloudWorlds.make(52000);
const daylightWorlds = [[75, 105, 88], [102, 101, 113], [70, 101, 126], [124, 101, 83], [78, 116, 87]];
const nightWorlds = [[124, 163, 145], [151, 151, 174], [117, 157, 196], [172, 142, 117], [112, 171, 136]];
const eraStarts = [0, 1.46, 3.98, 5.62, 6.91, cloud.cycle];
const sceneNames = ['Woodland', 'Colonnade', 'City / Cyborg', 'Open-pit terraces', 'Regrowth'];
const phaseStarts = [0, .1, .43, 1.12, 1.97, 3.40, 4.43, 5.17, 5.90, 6.65, 7.65];
const phaseNames = ['Seed', 'Rooting', 'Emergence', 'Growth', 'Bud', 'Bloom', 'Wilting', 'Shedding', 'Gathering', 'Falling seed', 'Seed'];
const sceneName = $('#scene-name');
const phaseName = $('#phase-name');
const sceneScale = $('#scene-scale');
const cursor = {x:0, y:0, nextX:0, nextY:0, impulse:0, target:0};
const annotationRails = [
  [['immersive', .28, -27], ['robotics', .58, 4], ['games', .76, 39]],
  [['interaction', .31, -34], ['architecture', .64, 25]]
];
const annotations = new Map(hotspots.map(button => [button.dataset.part, button]));
let w, h, dpr, frame = 0, frameTime = 0, lastPaint = 0;
let landmarks = [];
let gesture = null;
let activePart;
let idleTimer = 0, idleAfter = 0, idleYaw = 0, breeze = 0, breezeTime = 0;

function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  software.setTransform(dpr, 0, 0, dpr, 0, 0);
  requestDraw();
}

function paintLandscape(ctx, points, color, cos, sin, weight, partner, progress = 0, entering = false) {
  const density = w < 560 ? 12 : 6;
  const radius = Math.min(145, Math.max(83, h * .17));
  const radiusSquared = radius * radius;
  const pointerStrength = reduced.matches ? 0 : cursor.impulse;
  ctx.fillStyle = `rgb(${color.join(',')})`;
  for (let k = 0; k < points.length; k += density) {
    let x = points[k], height = points[k + 1], z = points[k + 2];
    let transition = 1;
    if (partner) {
      const dx = partner[k]-x, dy = partner[k+1]-height, dz = partner[k+2]-z;
      const local = dx*dx + dy*dy + dz*dz*.37 < 1.58;
      if (local && entering) continue;
      if (local) {
        x += dx*progress;
        height += dy*progress + Math.sin(progress*Math.PI)*.107;
        z += dz*progress;
      } else {
        const grain = ((k%83)/83);
        const amount = cloud.smooth(grain*.27, .73+grain*.27, progress);
        transition = entering ? amount : 1-amount;
        if (transition < .005) continue;
        height += (1-transition)*(.24+grain*.11);
        x += (entering ? 1 : -1)*(1-transition)*.18*Math.sign(x);
      }
    }
    const worldX = x * cos + z * sin;
    const back = (-x * sin + z * cos) + 2;
    const worldY = (height + .8) * .92 - back * .38 - .8;
    const depth = 6.4 - ((height + .8) * .38 + back * .92 - 2) * .47;
    let px = w * .5 + worldX * .92 * h / depth;
    let py = h * .52 - worldY * .85 * h / depth;
    const clearance = Math.abs(px - w * .5) / Math.min(w, h);
    const strength = .040 + .38 * cloud.smooth(.13, .47, clearance);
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
    ctx.globalAlpha = (strength + lift) * weight * transition;
    ctx.fillRect(px, py, 1.06 + lift * 1.1, 1.06 + lift * 1.1);
  }
}

function drawWorld(ctx, yaw) {
  const weight = (1 - state.flat) * (1 - cloud.seedFocus(state.phase) * .28);
  if (weight < .005) return;
  const index = eraStarts.findIndex((_, i) => state.phase < eraStarts[i + 1]);
  const next = (index + 1) % worlds.length;
  const stage = (state.phase - eraStarts[index]) / (eraStarts[index + 1] - eraStarts[index]);
  const progress = cloud.smooth(.78, 1, stage);
  const angle = Math.sin(yaw) * .15;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const colors = PortfolioTheme.dark ? nightWorlds : daylightWorlds;
  if (progress < .005) paintLandscape(ctx, worlds[index], colors[index], cos, sin, weight);
  else {
    const ink = colors[index].map((channel,i) => Math.round(cloud.mix(channel,colors[next][i],progress)));
    paintLandscape(ctx, worlds[index], ink, cos, sin, weight, worlds[next], progress);
    paintLandscape(ctx, worlds[next], colors[next], cos, sin, weight, worlds[index], progress, true);
  }
  ctx.globalAlpha = 1;
  const presence = index === 2 ? cloud.smooth(0,.22,stage)*(1-progress) : next === 2 ? progress*.22 : 0;
  BotanicalCyborg.paint(ctx,w,h,index===2 ? stage : 0,weight*presence,PortfolioTheme.dark);
  if (state.view === 'flower') {
    const label = sceneNames[progress > .68 ? next : index];
    if (sceneName.textContent !== label) sceneName.textContent = label;
  }
}

function draw() {
  const ctx = software;
  ctx.clearRect(0, 0, w, h);
  const dragYaw = state.phase / cloud.cycle * Math.PI * 2 + .60;
  drawWorld(ctx, dragYaw);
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
    yaw: dragYaw + idleYaw, phase: state.phase, flat: state.flat, dark: PortfolioTheme.dark,
    breeze, breezeTime,
    x: cloud.mix(w * .5, w < 560 ? 37 : 83, state.dock),
    y: cloud.mix(cloud.mix(h * .485, lowCenter, seedZoom), h - (w < 560 ? 70 : 105), state.dock),
    scale: cloud.mix(cloud.mix(scale, closeScale, seedZoom), w < 560 ? 20 : 37, state.dock),
    step: w < 560 || state.dock > .9 ? 2 : 1
  });
  if (state.view !== 'flower') return;
  paintAnnotations(ctx);
}

function paintAnnotations(ctx) {
  const small = w < 650;
  const cardWidth = small ? 92 : 133;
  const gap = small ? 53 : 58;
  const edge = small ? 11 : Math.max(28, w * .13);
  const horizon = h - (small ? 62 : 58);
  annotationRails.forEach((rail, side) => {
    const stage = state.phase;
    const city = small ? 0 : cloud.smooth(3.97,4.45,stage) * (1-cloud.smooth(5.28,5.63,stage));
    const rightEdge = cloud.mix(edge, Math.max(26,w*.038), city);
    const cardX = side === 0 ? edge : w - rightEdge - cardWidth;
    let last = 0;
    rail.forEach(([name, restingHeight, offset], slot) => {
      const button = annotations.get(name);
      const mark = landmarks[landmarkIndex[name]];
      const active = activePart === button;
      const visible = mark.visible || (name === 'games' && state.phase > 1.25 && state.phase < 5.8);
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

function requestDraw() {
  if (!frame) frame = requestAnimationFrame(tick);
}

function resetIdle() {
  clearTimeout(idleTimer);
  idleAfter = performance.now() + 1700;
  if (!reduced.matches && !gesture && state.view === 'flower' && !document.hidden &&
      state.phase > .81 && state.phase < 6.27) {
    idleTimer = setTimeout(requestDraw, 1700);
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
  const idle = !reduced.matches && !gesture && !document.hidden && state.view === 'flower' &&
    state.phase > .81 && state.phase < 6.27 && time >= idleAfter;
  if (idle) idleYaw = (idleYaw + elapsed * .000058) % (Math.PI * 2);
  breeze = reduced.matches || gesture ? 0 : blend(breeze, idle ? 1 : 0, .0045);
  if (breeze > 0) breezeTime += elapsed / 1000;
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
addEventListener('pointermove', resetIdle, {passive: true});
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
function setView(view, part) {
  state.view = view;
  document.body.dataset.view = view;
  const home = view === 'flower';
  $('#collection').hidden = home;
  $('#specimen-return').hidden = home;
  $('#modules').hidden = view !== 'pages';
  $('#tile-grid').hidden = view !== 'gallery';
  $('#view-word').textContent = view === 'pages' ? 'Gallery' : 'Pages';
  word($('#view-word').textContent);
  $('#view-switch').setAttribute('aria-label', home ? 'Open Pages specimen wall' :
    view === 'pages' ? 'Open metallic gallery' : 'Return to Pages specimen wall');
  $('#collection-label').textContent = view === 'gallery' ? 'THE MATERIAL INDEX' : 'THE HERBARIUM';
  $('#collection-title').textContent = view === 'gallery' ? 'A constellation of work.' : 'Collected, over time.';
  if (!home) {
    state.selected = part || 'all';
    filter();
  }
  gesture = null;
  cursor.impulse = cursor.target = 0;
  showHotspot();
  resetIdle();
  requestDraw();
  scrollTo({top: 0, behavior: 'instant'});
  if (part) setTimeout(() => {
    if (state.view === 'pages') $('#module-' + part)?.scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
  }, reduced.matches ? 0 : 700);
}
$('#view-switch').addEventListener('click',()=>setView(state.view==='flower'?'pages':state.view==='pages'?'gallery':'pages'));$('#home').addEventListener('click',()=>setView('flower'));$('#specimen-return').addEventListener('click',()=>setView('flower'));document.querySelectorAll('[data-part]').forEach(b=>b.addEventListener('click',()=>setView('pages',b.dataset.part)));word('Pages');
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
function details(work,discipline){$('#detail-type').textContent=discipline.name+' / '+work[1];$('#detail-title').textContent=work[0];const body=$('#detail-body');body.replaceChildren();const p=document.createElement('p');p.textContent='This project is part of my archive. Original images, a clear description of my contribution, and process documentation are being collected.';body.append(p);if(work.url){const a=document.createElement('a');a.href=work.url;a.textContent='Read the published case study';body.append(a);}const note=document.createElement('p');note.textContent='The botanical image is a navigation study, not an image of this project.';body.append(note);$('#detail').showModal();}
$('#close-detail').addEventListener('click',()=>$('#detail').close());$('#detail').addEventListener('close',()=>document.querySelectorAll('.flipped').forEach(b=>b.classList.remove('flipped')));$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function filter(){document.querySelectorAll('#module-nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===state.selected)));document.querySelectorAll('.module,.metal-card').forEach(el=>el.hidden=state.selected!=='all'&&el.dataset.category!==state.selected);}
function build(){const nav=$('#module-nav');nav.replaceChildren();for(const [id,name] of [['all','All'],...disciplines.map(d=>[d.id,d.name])]){const b=document.createElement('button');b.dataset.filter=id;b.textContent=name;b.setAttribute('aria-pressed',String(id===state.selected));b.addEventListener('click',()=>{state.selected=id;filter();});nav.append(b);}
$('#modules').replaceChildren();$('#tile-grid').replaceChildren();thumbnails.clear();let idx=0;
disciplines.forEach(d=>{const section=document.createElement('section');section.id='module-'+d.id;section.dataset.category=d.id;section.className='module';const heading=document.createElement('div');heading.className='module-heading';const title=document.createElement('h2');title.textContent=d.name;const label=document.createElement('span');label.textContent=d.part.toUpperCase()+' / '+d.name.toUpperCase();heading.append(title,label);section.append(heading);const study=document.createElement('canvas');study.className='module-study';study.setAttribute('aria-hidden','true');section.append(study);thumb(study,disciplines.indexOf(d));const quote=document.createElement('p');quote.className='module-statement';quote.textContent=({architecture:'Spaces shaped by material, use and human life.',robotics:'From a physical gesture to a system that responds.',interaction:'Small interfaces. Human consequences.',immersive:'A place can be imagined, entered and remembered.',games:'Rules become experiences when someone begins to play.'})[d.id];section.append(quote);const grid=document.createElement('div');grid.className='specimen-grid';
d.works.forEach(work => {
  const index = idx++;
  for (const gallery of [false, true]) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = gallery ? 'metal-card' : 'specimen-card';
    card.dataset.category = d.id;
    if (gallery) {
      card.style.setProperty('--bx', (index % 3) * 50 + '%');
      card.style.setProperty('--by', (Math.floor(index / 3) % 3) * 50 + '%');
      GalleryHand.bind(card, index);
    } else {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      card.append(canvas);
      thumb(canvas, index);
    }
    const label = document.createElement('div');
    label.className = 'card-label';
    const title = document.createElement(gallery ? 'h3' : 'strong');
    title.textContent = work[0];
    const category = document.createElement('span');
    category.textContent = d.name;
    label.append(title, category);
    card.append(label);
    if (!gallery) {
      const note = document.createElement('p');
      note.textContent = 'Case study being assembled';
      const pin = document.createElement('span');
      pin.className = 'pin';
      card.append(note, pin);
    }
    card.addEventListener('click', () => {
      if (gallery && !reduced.matches) {
        card.classList.add('flipped');
        setTimeout(() => details(work, d), 240);
      } else details(work, d);
    });
    (gallery ? $('#tile-grid') : grid).append(card);
  }
});
const note=document.createElement('p');note.className='collection-note';note.textContent=d.note+' Original project material is being gathered. Botanical plates are navigation illustrations.';section.append(grid,note);$('#modules').append(section);});filter();}
build();
document.addEventListener('portfolio-theme-change', () => {
  word($('#view-word').textContent);
  thumbnails.forEach((index, canvas) => thumb(canvas, index));
  requestDraw();
});
const servedSite = location.protocol !== 'file:' && !document.body.hasAttribute('data-standalone');
if(servedSite)fetch('/api/site-data').then(r=>{if(!r.ok)throw Error('No project API');return r.json();}).then(data=>{if(!Array.isArray(data.projects)||!data.projects.length)return;data.projects.forEach(p=>{const text=String(p.category||'').toLowerCase(),d=disciplines.find(d=>text.includes(d.id))||disciplines[2];if(!d.works.some(w=>w[0]===p.title))d.works.push([p.title,p.category||'Published project']);const work=d.works.find(w=>w[0]===p.title);work.url='/project/'+encodeURIComponent(p.slug);});build();}).catch(()=>{});
let revision='';if(servedSite)setInterval(async()=>{try{const r=await fetch('revision.txt?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const s=(await r.text()).trim();if(revision&&s!==revision)location.reload();revision=s;}catch{}},1800);
addEventListener('pagehide',()=>{cancelAnimationFrame(frame);clearTimeout(idleTimer);frame=0;});
addEventListener('pageshow',()=>{resetIdle();requestDraw();});
})();
