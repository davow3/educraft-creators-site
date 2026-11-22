(() => {
  'use strict';
  const root = document.documentElement;
  const sessionKey = 'educraft-logo-intro-v1';
  const url = new URL(window.location.href);
  const rootEntry = /^\/(?:index(?:\.html)?)?$/.test(url.pathname);
  // Existing explicit language / fragment routing runs before the localized home intro.
  if (rootEntry && (url.hash || /^(ja|en|es|id|in|ko)(?:[-_]|$)/i.test(url.searchParams.get('lang') || ''))) return;
  try { if (window.sessionStorage.getItem(sessionKey) === 'shown') return; } catch (_) {}

  let overlay = null;
  let image = null;
  let finished = false;
  let timer = null;
  let safety = null;
  let priorFocus = null;
  let inertElements = [];
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const labels = { ja:'トップページへ', en:'Enter site', es:'Entrar al sitio', id:'Masuk ke situs', ko:'사이트로 이동' };
  const language = root.lang.split('-')[0];
  const schedule = (fn, ms) => { timer = window.setTimeout(fn, ms); };
  const restoreBodyFocus = () => {
    if (priorFocus && priorFocus !== document.body && priorFocus.isConnected) {
      priorFocus.focus({preventScroll:true});
      return;
    }
    const before = document.body.getAttribute('tabindex');
    document.body.setAttribute('tabindex', '-1');
    document.body.focus({preventScroll:true});
    if (before === null) document.body.removeAttribute('tabindex');
    else document.body.setAttribute('tabindex', before);
  };
  function finish() {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    window.clearTimeout(safety);
    root.classList.remove('logo-intro-pending', 'logo-intro-active');
    root.setAttribute('data-logo-intro-state', 'done');
    const returnFocus = overlay && overlay.contains(document.activeElement);
    for (const [element, wasInert] of inertElements) element.inert = wasInert;
    inertElements = [];
    if (overlay) overlay.remove();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('pagehide', finish);
    if (returnFocus) restoreBodyFocus();
  }
  function onKey(event) {
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
    else if (event.key === 'Tab' && overlay) {
      event.preventDefault();
      overlay.querySelector('button').focus({preventScroll:true});
    }
  }
  function exit() {
    if (finished) return;
    root.setAttribute('data-logo-intro-state', 'exit');
    overlay.setAttribute('data-phase', 'exit');
    schedule(finish, reduced ? 0 : 280);
  }
  function hold() {
    if (finished) return;
    root.setAttribute('data-logo-intro-state', 'hold');
    overlay.setAttribute('data-phase', 'hold');
    schedule(exit, reduced ? 800 : 1150);
  }
  function drop() {
    if (finished) return;
    root.setAttribute('data-logo-intro-state', 'drop');
    overlay.setAttribute('data-phase', 'drop');
    try { window.sessionStorage.setItem(sessionKey, 'shown'); } catch (_) {}
    schedule(hold, reduced ? 0 : 1150);
  }
  function start() {
    if (finished) return;
    try {
      priorFocus = document.activeElement;
      overlay = document.createElement('section');
      overlay.className = 'logo-intro-screen';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'EduCraftCreators');
      overlay.setAttribute('tabindex', '-1');
      overlay.setAttribute('data-phase', 'loading');
      const stage = document.createElement('div');
      stage.className = 'logo-intro-stage';
      image = document.createElement('img');
      image.className = 'logo-intro-image';
      image.src = '/assets/educraft-logo.png';
      image.alt = 'EduCraftCreators';
      image.width = 1536;
      image.height = 1024;
      image.setAttribute('fetchpriority', 'high');
      stage.append(image);
      const skip = document.createElement('button');
      skip.className = 'logo-intro-skip';
      skip.type = 'button';
      skip.textContent = labels[language] || labels.en;
      skip.addEventListener('click', finish);
      overlay.append(stage, skip);
      inertElements = Array.from(document.body.children).map(element => [element, element.inert]);
      for (const [element] of inertElements) element.inert = true;
      document.body.append(overlay);
      root.classList.add('logo-intro-active');
      root.classList.remove('logo-intro-pending');
      document.addEventListener('keydown', onKey);
      overlay.focus({preventScroll:true});
      image.addEventListener('error', finish, {once:true});
      const ready = () => {
        if (!image.naturalWidth) { finish(); return; }
        schedule(drop, 160);
      };
      if (typeof image.decode === 'function') image.decode().then(ready, finish);
      else if (image.complete) ready();
      else image.addEventListener('load', ready, {once:true});
    } catch (_) { finish(); }
  }
  root.classList.add('logo-intro-pending');
  root.setAttribute('data-logo-intro-state', 'loading');
  safety = window.setTimeout(finish, 6500);
  window.addEventListener('pagehide', finish, {once:true});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
