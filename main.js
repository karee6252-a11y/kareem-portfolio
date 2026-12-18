{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));

  /* ---------- fit giant one-line titles to the width ---------- */
  const fit = () => {
    for (const el of $$('.fit')) {
      const box = el.parentElement;
      const cs = getComputedStyle(box);
      const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = '100px';
      const w = el.scrollWidth;
      if (w) el.style.fontSize = Math.min(100 * avail / w, 400) + 'px';
    }
  };
  fit();
  document.fonts && document.fonts.ready.then(fit);
  addEventListener('resize', fit);

  /* ---------- hero progress for the 3D scene ---------- */
  const hero = $('.hero');
  window.heroProgress = 0;
  const onScroll = () => { window.heroProgress = clamp(scrollY / Math.max(1, hero.offsetHeight)); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- about text lights up word by word ---------- */
  const rt = $('.reveal-text');
  if (rt) {
    const words = rt.textContent.trim().split(/\s+/);
    rt.setAttribute('aria-label', rt.textContent.trim());
    rt.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>`).join(' ');
    const spans = $$('.w', rt);
    const lit = () => {
      const r = rt.getBoundingClientRect();
      const p = reduced ? 1 : clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
      const n = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < n));
    };
    addEventListener('scroll', lit, { passive: true });
    lit();
  }

  /* ---------- counters ---------- */
  const fmt = (n) => n.toLocaleString('en-US');
  const count = (el) => {
    const to = +el.dataset.count;
    if (reduced) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1500), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(to * e));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- entrances ---------- */
  $$('.big-title, .svc li, .about-stats, .all-list li, .sk-list div, .exp-list li, .mail, .c-links').forEach((el) => el.classList.add('rise'));
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(count);
      io.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  $$('.rise').forEach((el, i) => { el.style.transitionDelay = (el.matches('li') ? (i % 6) * 70 : 0) + 'ms'; io.observe(el); });

  /* ---------- stacking cards: each one shrinks and dims as the next covers it ---------- */
  const cards = $$('.card');
  cards.forEach((c, i) => c.style.setProperty('--i', i));
  const stackFx = () => {
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
      const p = clamp(1 - (b.top - a.top) / a.height);
      c.style.transform = `scale(${1 - p * 0.07})`;
      c.style.filter = `brightness(${1 - p * 0.45})`;
    });
  };
  if (!reduced) { addEventListener('scroll', stackFx, { passive: true }); addEventListener('resize', stackFx); stackFx(); }

  /* ---------- screenshot tabs ---------- */
  for (const v of $$('[data-viewer]')) {
    const img = $('img.main', v), btns = $$('.tabs button', v);
    btns.forEach((b) => b.addEventListener('click', () => {
      img.style.opacity = '0';
      setTimeout(() => { img.src = b.dataset.src; img.alt = b.dataset.alt; img.onload = () => { img.style.opacity = '1'; }; }, 160);
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  }

  /* ---------- optional avatar: shown only if img/avatar.png exists ---------- */
  const av = $('#avatar');
  const showAvatar = () => {
    av.hidden = false;
    document.documentElement.classList.add('has-avatar');
    window.hasAvatar = true;
    if (reduced) return;
    let t = 0, mx = 0, my = 0;
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    const float = () => {
      t += 0.016;
      av.style.setProperty('--ax', (mx * 30).toFixed(1) + 'px');
      av.style.setProperty('--ay', (Math.sin(t * 1.4) * 10 + my * 16 + scrollY * 0.25).toFixed(1) + 'px');
      av.style.setProperty('--ar', (mx * 4).toFixed(2) + 'deg');
      requestAnimationFrame(float);
    };
    float();
  };
  // set data-src="img/avatar.png" on #avatar once the picture is added
  if (av.dataset.src) { av.addEventListener('load', showAvatar, { once: true }); av.addEventListener('error', () => av.remove(), { once: true }); av.src = av.dataset.src; } else av.remove();

  /* ---------- fallback if WebGL never starts ---------- */
  setTimeout(() => { if (!window.sceneReady) document.documentElement.classList.add('no-webgl'); }, 5000);
}
