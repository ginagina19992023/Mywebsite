'use strict';

// Application view of the home page (index.html#tesla): the portfolio (and a CV, if one is built in), as stacked page images
// inside one panel. The pages come from portfolio/pages.js, written by scripts/build-portfolio.py.
(() => {
  const publicDocs = typeof ApplyDocs === 'undefined' ? {} : ApplyDocs;
  const holder = document.querySelector('#apply-docs');
  const tabs = document.querySelector('#apply-tabs');
  const count = document.querySelector('#apply-count');
  const pdf = document.querySelector('#apply-pdf');
  const bar = document.querySelector('.apply-bar');
  const two = n => String(n).padStart(2, '0');
  let middle = null, shown = '';

  // The entry on the opening view exists only when the public copy has pages.
  const has = docs => ['cv', 'portfolio'].some(key => docs[key]?.pages?.length);
  if (!has(publicDocs)) document.querySelector('#apply-card').hidden = true;

  // index.html#portfolio-<digits> is an unlisted copy: its page list lives in that folder and is
  // loaded only for that address. Anything else (or a wrong number) gets the public copy.
  function load() {
    const coded = location.hash.match(/^#(portfolio-\d+)$/);
    const want = coded ? coded[1] : 'public';
    if (want === shown) return;
    shown = want;
    if (!coded) { render(publicDocs); return; }
    const script = document.createElement('script');
    script.src = coded[1] + '/pages.js';
    script.onload = () => render(ApplyDocs);
    script.onerror = () => render(publicDocs);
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
