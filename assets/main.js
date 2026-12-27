const root = document.documentElement;
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let preference;
try {
  preference = localStorage.getItem('theme');
} catch {
  // The system preference still works if storage is blocked.
}

function applyTheme() {
  root.dataset.theme = preference || (systemTheme.matches ? 'dark' : 'light');
}
applyTheme();
systemTheme.addEventListener('change', applyTheme);

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.theme-toggle');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    try {
      localStorage.setItem('theme', preference);
    } catch {
      // Keep the chosen theme for this page.
    }
  });

  const news = document.querySelector('#news');
  if (!news) return;

  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
  const nav = document.querySelector('nav');
  function highlightSection() {
    const threshold = nav.offsetHeight + 32;
    const atBottom = window.scrollY + window.innerHeight >= root.scrollHeight - 1;
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= threshold) current = i;
    });
    // On tall screens the last heading may never reach the sticky navigation.
    if (atBottom) {
      const target = links.findIndex(link => link.hash === location.hash);
      if (target >= 0 && sections[target].getBoundingClientRect().top >= 0) {
        current = target;
      } else if (window.scrollY > 0) {
        current = sections.length - 1;
      }
    }
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlightSection, { passive: true });
  window.addEventListener('hashchange', highlightSection);
  window.addEventListener('resize', highlightSection);
  highlightSection();

  const list = news.querySelector('ul');
  const more = news.querySelector('button');
  const limit = 3;
  function expandNews(expanded) {
    [...list.children].forEach((item, i) => {
      item.hidden = !expanded && i >= limit;
    });
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Show less' : 'More news';
    highlightSection();
  }
  more.addEventListener('click', () => expandNews(more.getAttribute('aria-expanded') !== 'true'));

  fetch('assets/news.json')
    .then(response => response.json())
    .then(items => {
      if (!items.length) return;
      const rows = items.map(item => {
        const row = document.createElement('li');
        row.innerHTML = `<span class="date">${item.date}</span><span>${item.text}</span>`;
        return row;
      });
      list.replaceChildren(...rows);
      more.hidden = rows.length <= limit;
      expandNews(false);
    })
    .catch(() => {
      // Keep the latest announcement in the HTML if the news file is unavailable.
    });
});
