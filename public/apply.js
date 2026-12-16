'use strict';

// Portfolio view of the home page: the portfolio (and a CV, if one is built in), as stacked page images inside one panel.
// It is not linked from anywhere: it opens only at index.html#portfolio-<digits>, and its page list is
// <that folder>/pages.js, written by scripts/build-portfolio.py --out portfolio-<digits>.
(() => {
  const holder = document.querySelector('#apply-docs');
  const tabs = document.querySelector('#apply-tabs');
  const count = document.querySelector('#apply-count');
  const pdf = document.querySelector('#apply-pdf');
  const bar = document.querySelector('.apply-bar');
  const two = n => String(n).padStart(2, '0');
  let middle = null, playing = null, shown = '';

  // The page list is loaded only for the address that names its folder. A wrong number shows the opening view.
  function load() {
    const coded = location.hash.match(/^#(portfolio-\d+)$/);
    if (!coded || coded[1] === shown) return;
    shown = coded[1];
    const script = document.createElement('script');
    script.src = coded[1] + '/pages.js';
    script.onload = () => render(ApplyDocs);
    // A wrong number: back to the opening view, as if the address did not exist.
    script.onerror = () => { history.replaceState(null, '', location.pathname + location.search); location.reload(); };
    document.head.append(script);
  }

  function render(docs) {
  middle?.disconnect();
  holder.replaceChildren(); tabs.replaceChildren();
  const order = [['cv', 'CV'], ['portfolio', 'Portfolio']].filter(([key]) => docs[key]?.pages?.length);
  bar.hidden = !order.length;

  if (!order.length) {
    // Nothing built in yet: a plain note if someone follows the link.
    const note = document.createElement('p');
    note.className = 'apply-empty';
    note.textContent = 'THE PORTFOLIO IS BEING UPDATED.';
    holder.append(note);
    return;
  }

  // Top bar of the panel: which document, which page, and its PDF.
  function show(key, label, n, total) {
    count.textContent = (order.length > 1 ? label.toUpperCase() + ' ' : 'PAGE ') + `${two(n)} / ${two(total)}`;
    pdf.href = docs[key].pdf;
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.doc === key)));
  }
  middle = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const e of entries) if (e.isIntersecting) show(e.target.dataset.doc, e.target.dataset.label, +e.target.dataset.n, +e.target.dataset.total);
      }, {rootMargin: '-50% 0px -50% 0px'})
    : null;

  // Animations load when near the screen and play only while on it; not at all if the reader asks for less motion.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  playing?.disconnect();
  playing = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const {target: v, isIntersecting} of entries) {
          if (!isIntersecting) { v.pause(); continue; }
          if (!v.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        }
      }, {rootMargin: '200px 0px'})
    : null;

  order.forEach(([key, label], i) => {
    const pages = docs[key].pages;
    const section = document.createElement('section');
    section.className = 'apply-doc';
    section.id = 'apply-' + key;
    const head = document.createElement('h2');
    head.textContent = `${two(i + 1)} / ${label.toUpperCase()}`;
    if (order.length > 1) section.append(head);   // one document needs no divider
    const total = docs[key].total || pages.length;
    pages.forEach((page, i) => {
      if (page.withheld) {
        // Pages left out of the website on purpose (scripts/build-portfolio.py --withhold).
        const [from, to] = page.withheld;
        const note = document.createElement('p');
        note.className = 'apply-withheld';
        note.textContent = (from === to ? `PAGE ${two(from)}` : `PAGES ${two(from)}–${two(to)}`) +
          ' / PROJECT DRAWINGS NOT PUBLISHED ONLINE / AVAILABLE ON REQUEST';
        section.append(note);
        return;
      }
      // Each page opens at full size in a new tab, for reading small type on a phone.
      const n = page.n || i + 1;
      const a = document.createElement('a');
      a.className = 'apply-page' + (page.h > page.w ? ' tall' : '');
      a.href = page.src; a.target = '_blank'; a.rel = 'noopener';
      Object.assign(a.dataset, {doc: key, label, n, total});
      const img = document.createElement('img');
      img.src = page.src; img.width = page.w; img.height = page.h;
      img.loading = 'lazy'; img.decoding = 'async';
      img.alt = `${label} page ${n} of ${total}`;
      a.append(img);
      // Animations over parts of the page (scripts/build-portfolio.py --motion); the still stays underneath.
      if (page.motion && !still) for (const m of page.motion) {
        const video = document.createElement('video');
        video.className = 'apply-motion';
        Object.assign(video, {muted: true, loop: true, playsInline: true, preload: 'none'});
        video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
        video.dataset.src = m.src;
        const [x, y, w, h] = m.box;
        Object.assign(video.style, {left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%'});
        a.append(video);
        playing ? playing.observe(video) : (video.src = m.src, video.play().catch(() => {}));
      }
      section.append(a);
      middle?.observe(a);
    });
    holder.append(section);

    const tab = document.createElement('button');
    tab.type = 'button'; tab.dataset.doc = key; tab.textContent = label;
    tab.addEventListener('click', () => section.scrollIntoView());
    tabs.append(tab);
  });
  show(order[0][0], order[0][1], 1, docs[order[0][0]].total || docs[order[0][0]].pages.length);
  }

  load();
  addEventListener('hashchange', load);
})();
