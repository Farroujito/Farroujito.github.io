/* Content and timing live in config.js. No analytics or remote dependencies. */
(() => {
  'use strict';
  const config = window.PORTFOLIO_CONFIG;
  document.body.classList.add('js-ready');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let themeChoice = null;
  try { themeChoice = localStorage.getItem('rf-theme'); } catch (_) {}
  const themeButton = document.querySelector('.theme-toggle');
  const applyTheme = (value) => {
    document.documentElement.dataset.theme = value;
    themeButton?.setAttribute('aria-label', `Switch to ${value === 'dark' ? 'light' : 'dark'} theme`);
  };
  applyTheme(themeChoice || (systemDark.matches ? 'dark' : 'light'));
  if (themeButton) {
    themeButton.hidden = false;
    themeButton.addEventListener('click', () => {
      themeChoice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(themeChoice);
      try { localStorage.setItem('rf-theme', themeChoice); } catch (_) {}
    });
  }
  systemDark.addEventListener('change', e => { if (!themeChoice) applyTheme(e.matches ? 'dark' : 'light'); });

  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  if (menu && nav) {
    menu.hidden = false;
    const closeMenu = () => { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); };
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', closeMenu);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menu.focus(); } });
  }

  const rotator = document.querySelector('.quote-rotator');
  if (rotator && config?.quotes?.length) {
    const stage = rotator.querySelector('.quote-stage');
    const controls = rotator.querySelector('.quote-controls');
    const dots = rotator.querySelector('.quote-dots');
    const play = rotator.querySelector('.quote-play');
    const counter = rotator.querySelector('.quote-counter');
    const status = rotator.querySelector('#quote-status');
    const interval = config.quoteIntervalMs;
    const fade = config.quoteFadeMs;
    let index = 0, paused = reduceMotion.matches, timer = null, transitionTimer = null;
    stage.textContent = '';
    const figures = config.quotes.map((quote, i) => {
      const figure = document.createElement('figure');
      figure.className = 'quote' + (i === 0 ? ' is-active' : '');
      figure.setAttribute('aria-hidden', String(i !== 0));
      const text = document.createElement('blockquote'); text.textContent = `“${quote.text}”`;
      const author = document.createElement('figcaption'); author.textContent = quote.author;
      figure.append(text, author); stage.append(figure);
      const dot = document.createElement('button'); dot.className = 'quote-dot'; dot.type = 'button';
      dot.setAttribute('aria-label', `Show quote ${i + 1} by ${quote.author}`);
      dot.setAttribute('aria-pressed', String(i === 0));
      dot.addEventListener('click', () => { show(i, true); schedule(); });
      dots.append(dot);
      return figure;
    });
    function updateControls() {
      counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(figures.length).padStart(2, '0')}`;
      [...dots.children].forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
      play.textContent = paused ? 'Resume' : 'Pause';
      play.setAttribute('aria-label', paused ? 'Resume quote rotation' : 'Pause quote rotation');
    }
    function finishTransition() {
      clearTimeout(transitionTimer);
      figures.forEach((figure, i) => {
        figure.classList.toggle('is-active', i === index);
        figure.classList.remove('is-leaving');
        figure.setAttribute('aria-hidden', String(i !== index));
      });
    }
    function show(next, manual = false) {
      finishTransition();
      if (next === index) return;
      const previous = figures[index]; index = next;
      if (!reduceMotion.matches) {
        previous.classList.add('is-leaving'); previous.classList.remove('is-active');
        transitionTimer = setTimeout(finishTransition, fade);
      } else finishTransition();
      updateControls();
      if (manual) status.textContent = `${config.quotes[index].text} — ${config.quotes[index].author}`;
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused && !document.hidden) timer = setTimeout(() => { show((index + 1) % figures.length); schedule(); }, interval);
    }
    play.addEventListener('click', () => {
      paused = !paused;
      if (paused) finishTransition();
      updateControls(); schedule();
      status.textContent = paused ? 'Quote rotation paused.' : 'Quote rotation resumed.';
    });
    reduceMotion.addEventListener('change', e => {
      if (e.matches) paused = true;
      finishTransition(); updateControls(); schedule();
    });
    document.addEventListener('visibilitychange', () => { finishTransition(); schedule(); });
    controls.hidden = false; updateControls(); schedule();
  }

  document.querySelectorAll('.trait').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.trait').forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    const trait = config.traits[Number(button.dataset.trait)];
    document.querySelector('#trait-name').textContent = trait.name;
    document.querySelector('#trait-description').textContent = trait.description;
  }));

  const viewer = document.querySelector('#viewer');
  let opener = null;
  if (viewer && typeof viewer.showModal === 'function') {
    const content = viewer.querySelector('#viewer-content');
    const close = viewer.querySelector('.viewer-close');
    document.querySelectorAll('[data-viewer]').forEach(link => link.addEventListener('click', event => {
      event.preventDefault(); opener = link;
      viewer.querySelector('#viewer-title').textContent = link.dataset.title;
      content.textContent = '';
      if (link.dataset.viewer === 'image') {
        const image = document.createElement('img'); image.src = link.href;
        image.alt = link.querySelector('img')?.alt || link.dataset.title; image.className = 'viewer-image';
        content.append(image);
      } else {
        const fallback = document.createElement('div'); fallback.className = 'viewer-document-link';
        const direct = document.createElement('a'); direct.href = link.href; direct.target = '_blank'; direct.rel = 'noopener noreferrer';
        direct.textContent = 'Open PDF in a separate tab'; fallback.append(direct);
        const iframe = document.createElement('iframe'); iframe.src = link.href; iframe.title = link.dataset.title;
        content.append(fallback, iframe);
      }
      viewer.showModal(); document.body.classList.add('modal-open'); close.focus();
    }));
    close.addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', e => { if (e.target === viewer) { const r = viewer.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close(); } });
    viewer.addEventListener('close', () => { document.body.classList.remove('modal-open'); content.textContent = ''; opener?.focus(); });
  }
})();
