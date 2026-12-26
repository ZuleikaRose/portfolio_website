(function () {
  'use strict';
  const P = window.Portfolio;
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  const themeBtn = $('.theme-toggle');
  function currentTheme() {
    const set = document.documentElement.dataset.theme;
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = currentTheme();
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
  });

  /* ---------- Mobile nav ---------- */
  const navToggle = $('.nav-toggle');
  const navLinks = $('#nav-links');
  function setNav(open) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navLinks.classList.toggle('is-open', open);
  }
  navToggle.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });

  /* ---------- Projects ---------- */
  /* The cards, like the experience, skills, education and certifications, are already in index.html:
     scripts/render-html.cjs writes them there from js/projects.js. Here the cards only get their
     behaviour: the filters, the search and the Details buttons. */
  const grid = $('#project-grid');
  const empty = $('#project-empty');
  const search = $('#project-search');
  const cards = $$('.project-card', grid);
  let activeFilter = 'all';

  cards.forEach((card) => {
    const more = $('.link-btn', card);
    const desc = $('.project-desc', card);
    more.addEventListener('click', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? 'Less' : 'Details';
      desc.hidden = !open;
    });
  });

  function showProjects() {
    const shown = P.filterProjects(P.projects, activeFilter, search.value).map((p) => p.repo);
    cards.forEach((card) => { card.hidden = !shown.includes(card.dataset.repo); });
    empty.hidden = shown.length > 0;
  }

  $$('.filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      $$('.filter').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      showProjects();
    });
  });
  search.addEventListener('input', showProjects);

  /* Live "last updated" from the public GitHub API (cached per session). */
  $$('.repo-stats', grid).forEach((span) => {
    const repo = span.dataset.repo;
    const show = (data) => {
      if (!data || !data.pushed_at) return;
      const d = new Date(data.pushed_at);
      span.textContent = 'Updated ' + d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    };
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('repo:' + repo)); } catch (e) { /* ignore */ }
    if (cached) return show(cached);
    fetch('https://api.github.com/repos/' + P.GITHUB_USER + '/' + repo)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const slim = { pushed_at: data.pushed_at };
        try { sessionStorage.setItem('repo:' + repo, JSON.stringify(slim)); } catch (e) { /* ignore */ }
        show(slim);
      })
      .catch(() => { /* offline or rate-limited: stats are optional */ });
  });

  /* ---------- Typed hero phrase ---------- */
  const typed = $('.typed');
  const phrases = ['high-performing websites', 'full-stack web apps', 'WordPress sites', 'AI-powered automations', 'accessible interfaces'];
  if (!reduceMotion) {
    let p = 0, c = phrases[0].length, deleting = true;
    function tick() {
      const word = phrases[p];
      c += deleting ? -1 : 1;
      typed.textContent = word.slice(0, c);
      let delay = deleting ? 40 : 80;
      if (!deleting && c === word.length) { deleting = true; delay = 1800; }
      else if (deleting && c === 0) { deleting = false; p = (p + 1) % phrases.length; delay = 300; }
      setTimeout(tick, delay);
    }
    setTimeout(tick, 1800);
  }

  /* ---------- Reveal on scroll, counters, scroll spy ---------- */
  function countUp(node) {
    const target = Number(node.dataset.count);
    if (reduceMotion) { node.textContent = target; return; }
    const start = performance.now();
    const dur = 1200;
    (function step(now) {
      const t = Math.min(1, (now - start) / dur);
      node.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    $$('.reveal').forEach((s) => io.observe(s));

    const counterIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        countUp(e.target);
        counterIO.unobserve(e.target);
      });
    });
    $$('.stat-num').forEach((n) => counterIO.observe(n));

    const links = $$('.nav-links a[href^="#"]');
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => spy.observe(s));
  } else {
    $$('.reveal').forEach((s) => s.classList.add('is-visible'));
    $$('.stat-num').forEach((n) => { n.textContent = n.dataset.count; });
  }

  const progress = $('.scroll-progress');
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const pct = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
    progress.style.width = pct + '%';
  }, { passive: true });

  /* ---------- Contact form (Turnstile-protected, posts to /api/contact) ---------- */
  const TURNSTILE_SITEKEY = '0x4AAAAAAF77LxAQxqzt_S1s';
  const form = $('#contact-form');
  const note = $('#form-note');
  const submitBtn = $('button[type="submit"]', form);
  let turnstileId;

  // Called by the Turnstile script once it is ready.
  window.onContactTurnstileLoad = () => {
    turnstileId = window.turnstile.render('#contact-turnstile', {
      sitekey: TURNSTILE_SITEKEY,
      action: 'contact',
      theme: 'auto',
    });
  };

  // The Turnstile script is fetched when the contact form comes near the screen, or when someone moves
  // into the form, so the rest of the page never waits on another site's script.
  const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onContactTurnstileLoad&render=explicit';
  let turnstileRequested = false;
  function loadTurnstile() {
    if (turnstileRequested) return;
    turnstileRequested = true;
    const script = document.createElement('script');
    script.src = TURNSTILE_SRC;
    script.async = true;
    // Blocked or offline: say so, since no check will appear and the form cannot be sent without it.
    script.addEventListener('error', () => {
      note.textContent = 'The verification check didn’t load. Please email alice.millage@gmail.com directly.';
    });
    document.head.appendChild(script);
  }
  form.addEventListener('focusin', loadTurnstile);
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      loadTurnstile();
    }, { rootMargin: '800px 0px' });
    near.observe(form);
  } else {
    loadTurnstile();
  }

  // What to say for the errors /api/contact names; anything else gets the general message.
  const SEND_ERRORS = new Map([
    ['verification_failed', 'Verification failed. Please try again.'],
    ['rate_limited', 'Too many tries from this connection. Please wait a few minutes, or email alice.millage@gmail.com directly.'],
  ]);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let ok = true;
    $$('input, textarea', form).forEach((f) => {
      if (!f.name || f.name.startsWith('cf-') || f.closest('.contact-hp')) return;
      const valid = f.checkValidity() && f.value.trim() !== '';
      f.setAttribute('aria-invalid', String(!valid));
      if (!valid) ok = false;
    });
    if (!ok) { note.textContent = 'Please fill in every field with a valid email.'; return; }

    const data = new FormData(form);
    if (!data.get('cf-turnstile-response')) {
      note.textContent = 'Please complete the verification check above the button.';
      return;
    }

    submitBtn.disabled = true;
    note.textContent = 'Sending…';
    try {
      const res = await fetch('/api/contact', { method: 'POST', body: new URLSearchParams(data) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok !== true) throw new Error(json.error || 'send_failed');
      form.reset();
      note.textContent = 'Thanks! Your message is on its way.';
    } catch (err) {
      note.textContent = SEND_ERRORS.get(err.message) || 'Sorry, that didn’t send. Please email alice.millage@gmail.com directly.';
    } finally {
      submitBtn.disabled = false;
      // Tokens are single-use: get a fresh one for any further submission.
      if (turnstileId !== undefined && window.turnstile) window.turnstile.reset(turnstileId);
    }
  });

  $('#year').textContent = new Date().getFullYear();
})();
