'use strict';

// Renders one project page from works.js. URL: work.html?w=<slug>
(() => {
  const CATEGORY = {
    architecture: {name: 'Architecture', part: 'Seed', mark: 'PLATE'},
    immersive: {name: 'Immersive', part: 'Stem', mark: 'SCENE'},
    interaction: {name: 'Interaction', part: 'Leaf', mark: 'FIG'},
    games: {name: 'Games', part: 'Petal', mark: 'FRAME'},
    robotics: {name: 'Robotics', part: 'Heart', mark: 'RUN'}
  };
  const root = document.querySelector('#work');
  const slug = new URLSearchParams(location.search).get('w');
  const index = PortfolioWorks.findIndex(work => work.slug === slug);

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const pad = n => String(n).padStart(2, '0');

  if (index < 0) {
    root.replaceChildren(el('p', 'wk-loading', 'This project was not found.'));
    const back = el('a', 'wk-inline', 'Back to all projects');
    back.href = 'index.html#gallery';
    root.append(back);
    return;
  }

  const work = PortfolioWorks[index];
  const cat = CATEGORY[work.category];
  const same = PortfolioWorks.filter(w => w.category === work.category);
  document.title = work.title + ' | Suyang Meng';
  document.querySelector('meta[name=description]').content = work.title + ': ' + work.subtitle;
  document.body.dataset.category = work.category;
  document.body.style.setProperty('--accent', work.theme.accent);
  document.body.style.setProperty('--tint', work.theme.tint);

  // A small seeded point pattern: every project gets its own dotted specimen mark.
  function seed(text) { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function dots(canvas, text) {
    const size = canvas.width = canvas.height = 480;
    const ctx = canvas.getContext('2d');
    let s = seed(text);
    const rand = () => { s = Math.imul(s ^ s >>> 15, 2246822507); s = Math.imul(s ^ s >>> 13, 3266489909); return ((s ^= s >>> 16) >>> 0) / 4294967296; };
    const golden = 2.399963 + rand() * .35, n = 1100 + Math.floor(rand() * 500), tilt = rand() * Math.PI;
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent');
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(i / n) * size * .46, a = i * golden;
      const x = size / 2 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r * (.55 + rand() * .08);
      const rot = tilt, px = (x - size / 2) * Math.cos(rot) - (y - size / 2) * Math.sin(rot) + size / 2, py = (x - size / 2) * Math.sin(rot) + (y - size / 2) * Math.cos(rot) + size / 2;
      ctx.globalAlpha = .25 + .6 * rand();
      const d = 1.4 + rand() * 2.6;
      ctx.fillRect(px, py, d, d);
    }
  }

  const page = el('article', 'wk-page');

  // ── Hero: title | facts | description, then an asymmetric image pair
  const hero = el('section', 'wk-hero');
  const head = el('div', 'wk-head');
  const kicker = el('p', 'wk-kicker');
  kicker.append(el('span', null, pad(same.indexOf(work) + 1) + '/'), el('span', null, cat.name.toUpperCase()), el('span', 'dot'), el('span', null, work.year || ''));
  const title = el('h1', 'wk-title');
  title.append(el('span', 'arrow', '→'), document.createTextNode(work.title));
  head.append(kicker, title, el('p', 'wk-sub', work.subtitle));
  const meta = el('div', 'wk-meta');
  const facts = el('dl', 'wk-facts');
  for (const [k, v] of [['Role', work.role], ['Context', work.context], ['Status', work.status]]) {
    if (!v) continue;
    const row = el('div'); row.append(el('dt', null, k), el('dd', null, v)); facts.append(row);
  }
  if (work.tools && work.tools.length) {
    const row = el('div'); row.append(el('dt', null, 'Tools'), el('dd', null, work.tools.join(', '))); facts.append(row);
  }
  const desc = el('div', 'wk-desc');
  desc.append(el('h2', null, 'Description'));
  [].concat(work.summary || []).forEach(text => desc.append(el('p', null, text)));
  meta.append(facts, desc);
  hero.append(head, meta);
  page.append(hero);

  // The cover is already shown at the top: never repeat it among the figures.
  const figures = (work.images || []).filter(f => work.coverVideo || !f.src || f.src !== work.cover || f.video || f.embed);
  const pair = el('section', 'wk-pair');
  const big = el('figure', 'wk-cover');
  if (work.coverVideo) {
    // A recorded demo with sound: plays on request, with controls, in place of the cover image.
    const v = el('video'); v.src = work.coverVideo.src; v.poster = work.coverVideo.poster || work.cover || '';
    v.controls = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('aria-label', work.coverVideo.caption || work.title);
    big.classList.add('has-video'); big.append(v);
    if (work.coverVideo.caption) big.append(el('figcaption', 'wk-cover-cap', work.coverVideo.caption));
  } else if (work.cover) {
    const img = el('img'); img.src = work.cover; img.alt = work.title; img.decoding = 'async'; big.append(img);
  } else {
    const canvas = el('canvas'); canvas.setAttribute('aria-hidden', 'true'); big.append(canvas); big.classList.add('poster');
    requestAnimationFrame(() => dots(canvas, work.slug));
  }
  const small = el('figure', 'wk-aside-fig');
  // The small image of the pair is the last figure: usually a render or photo, not a title page.
  const pick = Number.isInteger(work.aside) ? work.aside : figures.length - 1;
  if (pick >= 0) {
    const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Enlarge image ' + (pick + 1));
    const img = el('img'); img.src = figures[pick].src; img.alt = figures[pick].caption || work.title; b.append(img);
    b.addEventListener('click', () => lightbox(pick));
    small.append(b);
  }
  small.append(el('figcaption', 'count', '(' + pad(figures.length) + ')'));
  pair.append(small, big);
  page.append(pair);

  // ── Highlights
  if (work.highlights && work.highlights.length) {
    const strip = el('section', 'wk-numbers');
    for (const h of work.highlights) {
      const item = el('div', 'wk-number'); item.append(el('strong', null, h.n), el('span', null, h.label)); strip.append(item);
    }
    page.append(strip);
  }

  // ── My part / links as ruled rows
  const story = el('section', 'wk-rows');
  const addRow = (label, fill) => { const row = el('div', 'wk-row'); row.append(el('span', 'k', label)); const v = el('div', 'v'); fill(v); row.append(v); story.append(row); };
  if (work.contribution && work.contribution.length) addRow('My part', v => work.contribution.forEach(t => v.append(el('p', null, t))));
  if (work.links && work.links.length) addRow('Links', v => work.links.forEach(l => { const a = el('a', 'wk-link', l.label + ' ↗'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; v.append(a); }));
  page.append(story);

  // ── Process
  if (work.process && work.process.length) {
    const flow = el('section', 'wk-process');
    flow.append(el('h2', 'wk-label', 'Process'));
    const list = el('ol');
    work.process.forEach((step, i) => { const li = el('li'); li.append(el('span', 'n', pad(i + 1) + '/'), el('h3', null, step.h), el('p', null, step.t)); list.append(li); });
    flow.append(list); page.append(flow);
  }

  // ── Figures
  if (figures.length) {
    const wall = el('section', 'wk-figures');
    wall.append(el('h2', 'wk-label', 'Index of images'));
    figures.forEach((fig, i) => {
      const f = el('figure', 'wk-fig ' + (fig.h > fig.w * .95 ? 'tall' : 'wide'));
      const cap = el('figcaption'); cap.append(el('b', null, '(' + pad(i + 1) + ')'), document.createTextNode(' ' + (fig.caption || '')));
      if (fig.embed) {
        // Hosted video (Vimeo / YouTube): the frame keeps the poster's proportions.
        const frame = el('div', 'wk-embed'); frame.style.aspectRatio = fig.w + ' / ' + fig.h;
        if (/\.html$/.test(fig.embed)) frame.classList.add('wk-embed-page'); // own pages: no dark backing
        const iframe = el('iframe'); iframe.src = fig.embed; iframe.loading = 'lazy'; iframe.title = fig.caption || work.title;
        iframe.allow = 'autoplay; fullscreen; picture-in-picture'; iframe.allowFullscreen = true;
        frame.append(iframe);
        f.classList.add('video'); f.append(frame, cap); wall.append(f);
        return;
      }
      if (fig.video && fig.sound) {
        // A recording with sound: plays on request, with controls.
        const v = el('video'); v.src = fig.video; v.poster = fig.src; v.controls = true; v.playsInline = true;
        v.preload = 'metadata'; v.width = fig.w; v.height = fig.h;
        v.setAttribute('aria-label', fig.caption || work.title);
        f.classList.add('video'); f.append(v, cap); wall.append(f);
        return;
      }
      if (fig.video) {
        // Short silent loops play inline; the poster doubles as the lightbox image.
        const v = el('video'); v.src = fig.video; v.poster = fig.src; v.muted = true; v.loop = true; v.playsInline = true;
        v.autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches; v.preload = 'metadata'; v.width = fig.w; v.height = fig.h;
        v.setAttribute('aria-label', fig.caption || work.title);
        f.classList.add('video'); f.append(v, cap); wall.append(f);
        if (v.autoplay) v.play().catch(() => {});
        return;
      }
      const button = el('button'); button.type = 'button'; button.setAttribute('aria-label', 'Enlarge image ' + (i + 1));
      const img = el('img'); img.src = fig.src; img.alt = fig.caption || work.title; img.loading = i < 2 ? 'eager' : 'lazy'; img.width = fig.w; img.height = fig.h;
      button.append(img);
      button.addEventListener('click', () => lightbox(i));
      f.append(button, cap); wall.append(f);
    });
    page.append(wall);
  } else {
    const note = el('section', 'wk-pending');
    note.append(el('h2', null, 'Archive in preparation'),
      el('p', null, 'Original images, drawings and process documentation for this project are being collected. The dotted mark above is a navigation illustration, not an image of the project.'));
    const tags = el('ul', 'wk-chips'); ['Drawings', 'Models', 'Photos', 'Process'].forEach(t => tags.append(el('li', null, t))); note.append(tags);
    page.append(note);
  }

  // ── Previous / next
  const nav = el('nav', 'wk-pager');
  nav.setAttribute('aria-label', 'Other projects');
  for (const [step, label] of [[-1, 'Previous'], [1, 'Next']]) {
    const other = PortfolioWorks[(index + step + PortfolioWorks.length) % PortfolioWorks.length];
    const a = el('a'); a.href = 'work.html?w=' + other.slug; a.style.setProperty('--accent', other.theme.accent);
    a.append(el('small', null, label + ' / ' + CATEGORY[other.category].name.toUpperCase()), el('strong', null, other.title), el('span', null, other.subtitle));
    nav.append(a);
  }
  page.append(nav);
  root.replaceChildren(page);

  // ── Lightbox
  const box = document.querySelector('#lightbox'), boxImg = document.querySelector('#lb-img'), boxCap = document.querySelector('#lb-cap');
  let current = 0;
  function show(i) {
    current = (i + figures.length) % figures.length;
    boxImg.src = figures[current].src; boxImg.alt = figures[current].caption || work.title;
    boxCap.textContent = cat.mark + ' ' + pad(current + 1) + ' / ' + pad(figures.length) + '  ' + (figures[current].caption || '');
  }
  function lightbox(i) { show(i); if (!box.open) box.showModal(); }
  document.querySelector('#lb-close').addEventListener('click', () => box.close());
  document.querySelector('#lb-prev').addEventListener('click', () => show(current - 1));
  document.querySelector('#lb-next').addEventListener('click', () => show(current + 1));
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(current - 1); if (e.key === 'ArrowRight') show(current + 1); });
})();
