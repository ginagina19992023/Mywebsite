'use strict';

// Portfolio page: a page counter in the top bar, and the website's projects after the last page.
(() => {
  const pages = [...document.querySelectorAll('.pf-page')];
  const count = document.querySelector('#pf-count');
  const two = n => String(n).padStart(2, '0');

  if (!pages.length) {
    // No PDF has been built into the page yet (scripts/build-portfolio.py).
    const note = document.createElement('p');
    note.className = 'pf-empty';
    note.textContent = 'The portfolio is being updated.';
    document.querySelector('#pages').append(note);
    document.querySelector('#pf-pdf').hidden = true;
  } else if ('IntersectionObserver' in window) {
    // The page that crosses the middle of the screen is the current one.
    const seen = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) count.textContent = `PORTFOLIO ${two(pages.indexOf(e.target) + 1)} / ${two(pages.length)}`;
      }
    }, {rootMargin: '-50% 0px -50% 0px'});
    pages.forEach(p => seen.observe(p));
    const more = document.querySelector('#more');
    new IntersectionObserver(([e]) => { if (e.isIntersecting) count.textContent = 'WEBSITE'; },
      {rootMargin: '-50% 0px -50% 0px'}).observe(more);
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
