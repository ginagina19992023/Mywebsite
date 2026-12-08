'use strict';

const PortfolioTheme = (() => {
  const key = 'mywebsite-theme';
  const control = document.querySelector('#theme-toggle');
  let dark = false;
  try { dark = localStorage.getItem(key) === 'dark'; } catch {}
  function apply() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    control?.setAttribute('aria-pressed', String(dark));
    control?.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  apply();
  control?.addEventListener('click', () => {
    dark = !dark;
    apply();
    try { localStorage.setItem(key, dark ? 'dark' : 'light'); } catch {}
    document.dispatchEvent(new Event('portfolio-theme-change'));
  });
  return {get dark() { return dark; }};
})();
