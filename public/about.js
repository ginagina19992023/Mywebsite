'use strict';

// Index of every project from works.js, as numbered rows at the end of About.
(() => {
  const list = document.querySelector('#all-projects');
  if (!list || typeof PortfolioWorks === 'undefined') return;
  PortfolioWorks.forEach((work, i) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = 'work.html?w=' + work.slug;
    a.style.setProperty('--accent', work.theme.accent);
    const n = document.createElement('small');
    n.textContent = String(i + 1).padStart(2, '0') + '/';
    const name = document.createElement('strong');
    name.textContent = work.title;
    const meta = document.createElement('span');
    meta.textContent = work.category + ' / ' + work.year;
    const dot = document.createElement('i');
    a.append(n, name, meta, dot);
    li.append(a);
    list.append(li);
  });
})();
