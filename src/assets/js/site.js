/* KEEP CALM DIVORCIADOS — interacciones del sitio */
(() => {
  'use strict';

  const normalize = (s) => (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  /* ---------- menú móvil ---------- */
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.getElementById('site-nav');
  if (navToggle && siteNav) {
    const setNav = (open) => {
      siteNav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    navToggle.addEventListener('click', () => {
      setNav(!siteNav.classList.contains('is-open'));
    });
    siteNav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setNav(false);
    });
    const mq = window.matchMedia('(min-width: 52rem)');
    const onMq = () => { if (mq.matches) setNav(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else if (mq.addListener) mq.addListener(onMq);
  }

  /* ---------- búsqueda del índice de cartas ---------- */
  const searchInput = document.getElementById('card-search');
  const indexCards = Array.from(document.querySelectorAll('.index-card'));
  const indexSections = Array.from(document.querySelectorAll('.index-section'));
  const resultsCount = document.getElementById('results-count');
  const totalUnique = new Set(indexCards.map((el) => el.getAttribute('href'))).size;

  const applyFilter = () => {
    const q = normalize(searchInput ? searchInput.value.trim() : '');
    const visible = new Set();
    indexCards.forEach((el) => {
      const haystack = el.dataset.search || '';
      const match = !q || haystack.includes(q);
      el.classList.toggle('is-hidden', !match);
      if (match) visible.add(el.getAttribute('href'));
    });
    indexSections.forEach((sec) => {
      const any = sec.querySelector('.index-card:not(.is-hidden)');
      sec.classList.toggle('is-empty', !any);
    });
    if (resultsCount) {
      resultsCount.textContent = q
        ? `${visible.size} carta${visible.size === 1 ? '' : 's'} coinciden`
        : `${totalUnique} cartas en total`;
    }
  };

  if (searchInput) {
    searchInput.addEventListener('input', applyFilter);
    applyFilter();
  }

  const randomBtn = document.getElementById('random-card');
  if (randomBtn && indexCards.length) {
    randomBtn.addEventListener('click', () => {
      const links = Array.from(new Set(indexCards.map((el) => el.getAttribute('href'))));
      const pick = links[Math.floor(Math.random() * links.length)];
      if (pick) window.location.href = pick;
    });
  }

  /* ---------- slideshow "Modo risa" ---------- */
  const deckEl = document.getElementById('risa-deck');
  if (!deckEl) return;

  let deck = [];
  try { deck = JSON.parse(deckEl.textContent || '[]'); } catch (e) { deck = []; }
  if (!Array.isArray(deck) || deck.length === 0) return;

  document.querySelectorAll('[data-slideshow]').forEach((root) => {
    const stage = root.querySelector('[data-slide-stage]');
    const img = root.querySelector('[data-slide-img]');
    const quoteEl = root.querySelector('[data-slide-quote]');
    const attnEl = root.querySelector('[data-slide-attn]');
    const counterEl = root.querySelector('[data-slide-counter]');
    const badgesEl = root.querySelector('[data-slide-badges]');
    const progressEl = root.querySelector('[data-slide-progress]');
    const linkEl = root.querySelector('[data-slide-link]');
    const prevBtn = root.querySelector('[data-slide-prev]');
    const nextBtn = root.querySelector('[data-slide-next]');
    const randomSlideBtn = root.querySelector('[data-slide-random]');
    const autoBtn = root.querySelector('[data-slide-auto]');
    const laughCountEl = root.querySelector('[data-laugh-count]');
    if (!stage || !img || !quoteEl) return;

    let index = 0;
    let laughs = 0;
    let autoTimer = null;
    let autoOn = false;

    const setBadges = (card) => {
      if (!badgesEl) return;
      badgesEl.textContent = '';
      (card.badges || []).forEach((b) => {
        const span = document.createElement('span');
        span.className = 'badge ' + (b.cls || '');
        span.textContent = b.label;
        badgesEl.appendChild(span);
      });
    };

    const preload = (i) => {
      const card = deck[((i % deck.length) + deck.length) % deck.length];
      if (!card) return;
      const pre = new Image();
      pre.src = card.img;
    };

    const updateLaughs = () => {
      if (laughCountEl) laughCountEl.textContent = String(laughs);
    };

    const show = (nextIndex, options = {}) => {
      const previous = index;
      index = ((nextIndex % deck.length) + deck.length) % deck.length;
      const card = deck[index];

      img.src = card.img;
      img.alt = `Carta de KEEP CALM DIVORCIADOS: ${card.title}`;
      stage.dataset.slug = card.slug || '';
      stage.setAttribute('aria-label', `Carta ${index + 1} de ${deck.length}: ${card.title}. Toca, desliza o pulsa Enter para la siguiente.`);
      if (quoteEl) quoteEl.textContent = card.quote;
      if (attnEl) attnEl.textContent = card.attention;
      if (counterEl) counterEl.textContent = `${index + 1} / ${deck.length}`;
      if (progressEl) progressEl.style.width = `${((index + 1) / deck.length) * 100}%`;
      if (linkEl) linkEl.href = card.href;
      if (linkEl) linkEl.setAttribute('aria-label', `Ver la ficha de ${card.title}`);
      setBadges(card);
      if (laughCountEl && options.countLaugh) {
        laughs += 1;
        updateLaughs();
      }

      stage.classList.remove('is-swap');
      // force reflow so the animation restarts
      void stage.offsetWidth;
      stage.classList.add('is-swap');

      preload(index + 1);
      preload(index - 1);
      if (index !== previous) preload(index);
    };

    const next = (auto) => show(index + 1, { countLaugh: !auto });
    const prev = () => show(index - 1, { countLaugh: true });
    const random = () => {
      if (deck.length < 2) return;
      let pick = index;
      while (pick === index) pick = Math.floor(Math.random() * deck.length);
      show(pick, { countLaugh: true });
    };

    /* una pulsación/clic o un deslizamiento con un dedo */
    let pointerStart = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      pointerStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    stage.addEventListener('pointerup', (e) => {
      if (!pointerStart || e.pointerId !== pointerStart.id) return;
      const dx = e.clientX - pointerStart.x;
      const dy = e.clientY - pointerStart.y;
      pointerStart = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) next(); else prev();
      } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        next();
      }
    });
    stage.addEventListener('pointercancel', () => { pointerStart = null; });
    stage.addEventListener('pointerleave', (e) => {
      if (pointerStart && e.pointerId === pointerStart.id && e.buttons === 0) pointerStart = null;
    });

    /* teclado cuando la carta tiene el foco */
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    });

    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (randomSlideBtn) randomSlideBtn.addEventListener('click', random);

    if (autoBtn) {
      const stopAuto = () => { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } autoOn = false; autoBtn.setAttribute('aria-pressed', 'false'); };
      autoBtn.addEventListener('click', () => {
        if (autoOn) { stopAuto(); return; }
        autoOn = true;
        autoBtn.setAttribute('aria-pressed', 'true');
        autoTimer = setInterval(() => { show(index + 1); }, 5200);
      });
    }

    show(0);
    updateLaughs();
  });
})();
