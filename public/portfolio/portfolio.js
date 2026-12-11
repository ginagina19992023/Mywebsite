'use strict';

// CV and portfolio page: a page counter in the top bar, and the website's projects after the last page.
(() => {
  const count = document.querySelector('#pf-count');
  const two = n => String(n).padStart(2, '0');
  const sections = [...document.querySelectorAll('.pf-pages')];
  const filled = [];

  // A section whose PDF has not been built in yet (scripts/build-portfolio.py) is left out.
  for (const section of sections) {
    const pages = [...section.querySelectorAll('.pf-page')];
    if (pages.length) { filled.push({section, pages}); continue; }
    section.hidden = true;
    document.querySelector(`.wk-tools a[href="#${section.id}"]`)?.setAttribute('hidden', '');
  }

  if (!filled.length) {
    const note = document.createElement('p');
    note.className = 'pf-empty';
    note.textContent = 'CV and portfolio are being updated.';
    document.querySelector('.pf-intro').append(note);
  } else if ('IntersectionObserver' in window) {
    // The page that crosses the middle of the screen is the current one.
    const middle = {rootMargin: '-50% 0px -50% 0px'};
    for (const {section, pages} of filled) {
      const seen = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting) count.textContent = `${section.dataset.label} ${two(pages.indexOf(e.target) + 1)} / ${two(pages.length)}`;
        }
      }, middle);
      pages.forEach(p => seen.observe(p));
    }
    new IntersectionObserver(([e]) => { if (e.isIntersecting) count.textContent = 'WEBSITE'; }, middle)
      .observe(document.querySelector('#more'));
  }

  // Project covers from the website's own list (works.js), so this never goes out of date.
  const grid = document.querySelector('#pf-grid');
  if (typeof PortfolioWorks === 'undefined' || !grid) return;
  for (const work of PortfolioWorks) {
    if (!work.cover) continue;
    const a = document.createElement('a');
    a.className = 'pf-card';
    a.href = '../work.html?w=' + encodeURIComponent(work.slug);
    const frame = document.createElement('span'); frame.className = 'im';
    const img = document.createElement('img');
    img.src = '../' + work.cover; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
    frame.append(img);
    const title = document.createElement('b'); title.textContent = work.title;
    const kind = document.createElement('em'); kind.textContent = [work.category, work.year].filter(Boolean).join(' / ');
    a.append(frame, title, kind);
    grid.append(a);
  }
})();
