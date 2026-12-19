(() => {
  // The host sends no header against framing, so a page shown inside another site hides itself.
  if (top !== self) { document.documentElement.style.display = 'none'; return; }
  // Old bookmarks such as index.html#suppliers open the page that replaced them.
  const moved = { '#manufacturers': 'manufacturers.html', '#service': 'service-partners.html', '#suppliers': 'suppliers.html' };
  if (document.body.classList.contains('p-home')) {
    const hop = () => { const to = moved[location.hash]; if (to) location.replace(to); };
    hop();
    addEventListener('hashchange', hop);
  }

  // A tile opens into its page, and Back closes the page into the same tile. Every other page change is a plain fade (style.css).
  const leaf = u => new URL(u).pathname.split('/').pop() || 'index.html';
  // Addresses that only move on to another page (filled in by build.mjs). They take no part in transitions (no opt-in), so a
  // transition towards one is skipped on the page being left instead of being started and left to fail on the way in.
  const moves = new Set(["/small-claims-documentation.html","/request.html","/services.html","/check-a-message.html","/message-received.html","/llc-formation-florida.html","/cookie-policy.html","/florida-small-claims-help.html","/net-recovery.html","/pre-collection-pilot.html","/revenue-recovery-florida.html","/revenue-recovery-miami.html","/revenue-recovery-orlando.html","/revenue-recovery-tampa.html","/revenue-recovery-workflow.html","/secure-coordination.html","/turnkey-business-opening.html","/data-handling.html","/solutions.html","/insights/precollection-review.html","/engagement.html","/partnerships/index.html","/partnerships/"]);
  const home = document.body.classList.contains('p-home');
  // First page of a visit: the house colours cover the screen in diagonal bands, the name settles into its place in the header
  // and the bands sweep on to the upper right, the way the arrows point, about 1.3 s. A tap while the screen is covered only ends the opening (it does not open a
  // link the visitor cannot see); after that clicks pass through, and any key or wheel ends it at once. Not shown again in the
  // visit, when arriving from another page of the site, with reduced motion or forced colours, in a background tab, when the page
  // opens on an anchor, or when the browser has already painted the page (it would flash).
  const intro = () => new Promise(done => {
    const root = document.documentElement, name = document.querySelector('.name'), o = document.createElement('div');
    o.className = 'intro'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML = `<div class="intro__s">${'<i></i>'.repeat(10)}</div><span class="intro__n">VitaCoreX</span>`;
    document.body.append(o); root.classList.add('intro-on');
    const n = o.lastChild, kinds = ['pointerdown', 'keydown', 'wheel']; let over = false, cover = true;
    const eat = e => { e.preventDefault(); e.stopPropagation(); };
    const end = fast => {
      if (over) return; over = true; kinds.forEach(t => removeEventListener(t, skip, true));
      const go = () => { o.remove(); root.classList.remove('intro-on'); done(); };
      fast ? o.animate({ opacity: [1, 0] }, { duration: 180 }).finished.then(go, go) : go();
    };
    const skip = e => {
      if (cover && e.type === 'pointerdown') { // the click that follows this press lands on a page still hidden under the bands
        addEventListener('click', eat, true);
        addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', eat, true), 350), { capture: true, once: true });
      }
      end(true);
    };
    kinds.forEach(t => addEventListener(t, skip, { capture: true, passive: true }));
    setTimeout(() => { // scale about the span's corner so the letters land exactly on the header's
      if (over || !name) return;
      const text = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
      const e = n.getBoundingClientRect(), a = text(n), b = text(name), k = b.height / a.height;
      if (!k) return;
      n.animate({ transform: ['none', `translate(${b.left - e.left - k * (a.left - e.left)}px, ${b.top - e.top - k * (a.top - e.top)}px) scale(${k})`] }, { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    }, 640);
    setTimeout(() => { cover = false; done(); }, 800); // the bands start to leave: the page is visible from here
    setTimeout(() => end(false), 1400);
  });
  let opened = Promise.resolve();
  try {
    if (!sessionStorage.getItem('intro') && !location.hash && !document.referrer.startsWith(location.origin + '/') && document.visibilityState === 'visible'
      && !performance.getEntriesByType('paint').length && matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) {
      sessionStorage.setItem('intro', '1');
      opened = intro();
    }
  } catch {}
  // The tile bands rise once a visit, from the moment the opening starts to leave, as each tile comes into view; Back and later pages of the visit show them at rest.
  try {
    const tiles = home ? document.querySelectorAll('.pick li') : [];
    if (tiles.length && !sessionStorage.getItem('rise') && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      sessionStorage.setItem('rise', '1');
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.replace('wait', 'rise'); } }), { threshold: .4, rootMargin: '0px 0px -15% 0px' });
      tiles.forEach(li => li.classList.add('wait'));
      opened.then(() => tiles.forEach(li => io.observe(li)));
    }
  } catch {}
  const tile = page => { const a = [...document.querySelectorAll('.pick__a, .deal')].find(a => leaf(a.href) === page); return a?.closest('li, .deal'); };
  const join = (e, el) => {
    if (!e.viewTransition) return;
    // A move to a page that doesn't take part (an instant move has no opt-in) skips this transition and rejects its ready:
    // expected, so it is handled here for this transition only.
    e.viewTransition.ready.catch(() => {});
    if (!el) return;
    el.style.viewTransitionName = 'panel';
    // The moving box gets its colour only when there is a box on both pages.
    e.viewTransition.ready.then(() => {
      if (document.getAnimations().some(a => a.effect.pseudoElement === '::view-transition-group(panel)')) { const s = document.documentElement.style; s.setProperty('--tile', getComputedStyle(el).backgroundColor); if (!home) s.setProperty('--wait', '.12s'); }
    }, () => {});
    const clean = () => { el.style.viewTransitionName = ''; document.documentElement.style.removeProperty('--wait'); };
    e.viewTransition.finished.then(clean, clean);
  };
  addEventListener('pageswap', e => {
    const to = e.activation?.entry?.url;
    if (e.viewTransition && to && moves.has(new URL(to).pathname)) { e.viewTransition.ready.catch(() => {}); e.viewTransition.skipTransition(); return; }
    if (home && to) { join(e, tile(leaf(to))); if (tile(leaf(to))) history.replaceState({ tile: leaf(to) }, ''); }
    else join(e, !home && (!to || leaf(to) === 'index.html') && document.querySelector('.open')); // every outgoing transition is handled
  });
  addEventListener('pagereveal', e => join(e, home ? window.navigation?.activation?.navigationType === 'traverse' && tile(history.state?.tile) : document.querySelector('.open')));
  addEventListener('touchstart', () => {}, { passive: true }); // lets iOS show the pressed state

  const menu = document.querySelector('.menu');
  if (menu) {
    // While the menu is open, the page behind it can't be reached by keyboard or touch.
    const behind = document.querySelectorAll('main, footer');
    const hold = () => { for (const e of behind) e.inert = menu.open; };
    const shut = () => { menu.open = false; hold(); };
    menu.addEventListener('toggle', hold);
    addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { shut(); menu.querySelector('summary').focus(); } });
    addEventListener('click', e => { if (menu.open && !menu.contains(e.target)) shut(); });
    addEventListener('pageshow', shut);
  }

  // Visit statistics stay off until the visitor turns them on in the panel behind the footer link: before that nothing is sent
  // and nothing is kept. On is kept for this tab only, off removes it, and Global Privacy Control keeps them off. They go to the form
  // service, whose address is in this page's own policy (connect-src); a page without it sends nothing.
  const api = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content.match(/connect-src (https:\/\/[^\s;]+)/)?.[1];
  const gpc = navigator.globalPrivacyControl === true;
  let on = false, pv = '', shown = 0, since = null; // shown: milliseconds on screen so far; since: start of the stretch now on screen
  const hit = body => { if (on && api) fetch(`${api}/api/v2/stats/hit`, { method: 'POST', body: JSON.stringify({ pv, ...body }), keepalive: true, credentials: 'omit', mode: 'no-cors' }).catch(() => {}); };
  // The running total goes out on every hide and on leaving; the service keeps the largest, so a lost earlier one costs nothing.
  const total = () => { if (since !== null) { shown += performance.now() - since; since = null; } hit({ t: 'e', s: Math.round(shown / 1000) }); };
  const start = () => {
    on = true; pv = crypto.randomUUID().replaceAll('-', ''); shown = 0; since = document.visibilityState === 'visible' ? performance.now() : null;
    hit({ t: 'v', path: location.pathname, ref: document.referrer && new URL(document.referrer).origin, lang: navigator.language });
  };
  addEventListener('visibilitychange', () => { if (!on) return; if (document.visibilityState === 'hidden') total(); else since ??= performance.now(); });
  addEventListener('pagehide', () => { if (on) total(); });
  // "On" is kept for this tab only (sessionStorage): a new tab asks again, and an "on" that an older version kept in localStorage
  // is removed and never turns statistics on. "On" counts only while this tab keeps it, no refusal is pending, and the tab
  // could also keep a later "off" (tried with a separate key, never by writing "on" again).
  const bc = (() => { try { return new BroadcastChannel('stats'); } catch { return null; } })();
  try { if (localStorage.getItem('stats') !== null) localStorage.removeItem('stats'); } catch { /* nothing to read there */ }
  const kept = () => { try { if (localStorage.getItem('stats-off') === '1') return false; } catch { /* no refusal to read there */ }
    try { if (sessionStorage.getItem('stats') !== 'on') return false; sessionStorage.setItem('stats-check', '1'); sessionStorage.removeItem('stats-check'); return true; } catch { return false; } };
  // Off stops this page at once and the other open tabs of the site. If this tab cannot drop its "on", the refusal is put in
  // localStorage until the next "on"; if the browser refuses both storages at that moment, it holds only on open pages.
  const refuse = () => { on = false; try { sessionStorage.removeItem('stats'); } catch { try { sessionStorage.setItem('stats', 'off'); } catch { try { localStorage.setItem('stats-off', '1'); } catch { /* see above */ } } } };
  const forget = () => { refuse(); bc?.postMessage('off'); };
  if (bc) bc.onmessage = e => { if (e.data === 'off') refuse(); };
  // A page back from the back-forward cache checks the choice again: it may have been turned off on another page meanwhile.
  addEventListener('pageshow', e => { if (on && e.persisted && !kept()) on = false; if (on && e.persisted && document.visibilityState === 'visible') since ??= performance.now(); });
  addEventListener('storage', e => { if (e.key === 'stats-off' && e.newValue === '1') on = false; }); // refused in another tab: stop here too
  if (!gpc && kept()) start();
  let opener = null;
  addEventListener('click', e => {
    const link = e.target.closest?.('a[href$="#visit-statistics"]');
    if (!link) return;
    e.preventDefault(); opener = link;
    let d = document.getElementById('visit-statistics');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'visit-statistics'; d.className = 'stats'; d.setAttribute('aria-labelledby', 'stats-h');
      d.innerHTML = '<div class="stats__top"><span class="stats__brand"><img src="/icon.svg" alt="" width="28" height="28">VitaCoreX</span><button class="stats__x" type="button" aria-label="Close">×</button></div>'
        + '<h2 id="stats-h">Visit statistics</h2><p class="hint">Off unless you turn it on. When on, your browser tells us which pages of this site you open, the site that linked to them, how long each stays on screen and your browser’s language. We use this only to count visits. Your IP address and browser type are not stored. No cookies.</p>'
        + '<div class="stats__row"><label for="stats-on">Allow visit statistics</label><input type="checkbox" role="switch" id="stats-on" aria-describedby="stats-n"></div><p class="hint" id="stats-n"></p><button class="btn stats__save" type="button">Save</button>';
      // The switch changes nothing until Save; the cross and Esc close without changing the choice.
      d.querySelector('.stats__save').addEventListener('click', () => {
        const box = d.querySelector('input'), yes = box.checked && !gpc;
        if (!yes) { on = false; forget(); d.close(); return; } // stops at once, also when the browser can't store "off"
        // "On" starts only once this tab keeps it and no earlier refusal stands; if the browser refuses, nothing is sent and the
        // panel stays open showing off.
        try { if (localStorage.getItem('stats-off') !== null) localStorage.removeItem('stats-off'); } catch { /* kept() below decides */ }
        try { sessionStorage.setItem('stats', 'on'); } catch { refuse(); box.checked = false; return; }
        if (!kept()) { refuse(); box.checked = false; return; }
        if (!on) start();
        d.close();
      });
      d.querySelector('.stats__x').addEventListener('click', () => d.close());
      d.addEventListener('close', () => opener?.focus());
      document.body.append(d);
    }
    const box = d.querySelector('input');
    box.checked = on; box.disabled = gpc;
    d.querySelector('#stats-n').textContent = gpc ? 'Your browser sends a Global Privacy Control signal, so visit statistics stay off.' : 'This browser keeps only your choice. You can change it here at any time.';
    d.showModal();
  });

  const form = document.getElementById('form');
  if (form) {
    const topic = form.elements.topic;
    const hint = document.getElementById('hint');
    const first = hint.textContent;
    // Same rule as moved.js: an offered topic stays, an old name from the list on the field becomes its new topic,
    // anything else and every other parameter is dropped from the address.
    const renamed = new Map((topic.dataset.old || '').split(' ').filter(Boolean).map(p => p.split('=')));
    const given = new URLSearchParams(location.search).get('topic'), mapped = renamed.get(given) ?? given;
    const asked = mapped && [...topic.options].some(o => o.value && o.value === mapped) ? mapped : '';
    if (asked) topic.value = asked;
    // The chosen topic stays in the address (a reload keeps it) and in the subject of every email link on the page.
    const subject = () => topic.value ? `?subject=${encodeURIComponent(topic.selectedOptions[0].dataset.full)}` : '';
    const show = () => {
      const o = topic.selectedOptions[0];
      hint.textContent = o?.dataset.hint ?? first; // a topic may have no hint
      hint.hidden = !hint.textContent;
      const q = topic.value ? `?topic=${topic.value}` : '';
      if (location.search !== q) history.replaceState(null, '', location.pathname + q + location.hash);
      for (const a of document.body.querySelectorAll('a[href^="mailto:"]')) a.href = a.href.split('?')[0] + subject();
    };
    topic.addEventListener('change', show);
    addEventListener('pageshow', show);
    show();
    // Contact again on this page leads to the form, so the topic and the typed text stay.
    addEventListener('click', e => {
      if (form.isConnected && !e.button && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) && e.target.closest?.('a[href="contact.html"]')) { e.preventDefault(); topic.focus(); }
    });

    const say = { topic: 'Choose a topic.', company: 'Enter your company name.', name: 'Enter your name.', email: 'Enter a valid email address.', message: 'Tell us briefly what you need.' };
    const mark = (el, bad) => {
      const id = `${el.id}-e`;
      let p = document.getElementById(id);
      const ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(x => x && x !== id);
      if (bad) {
        if (!p) { p = document.createElement('p'); p.id = id; el.after(p); }
        p.className = 'err';
        p.textContent = say[el.name] || 'Check this field.';
        ids.push(id);
      } else if (p) p.className = 'err err--ok'; // keeps its line, so the field does not move under the visitor's hands
      el.setAttribute('aria-invalid', bad ? 'true' : 'false');
      ids.length ? el.setAttribute('aria-describedby', ids.join(' ')) : el.removeAttribute('aria-describedby');
    };
    // The receiver answers in JSON. The thank-you page opens only after the receiver has saved the message.
    let key = '', last = '', busy = false, unsure = false; // unsure: an attempt with this key may have been saved (memory only)
    const note = text => {
      let p = document.getElementById('form-e');
      if (!p) { p = document.createElement('p'); p.id = 'form-e'; p.className = 'err'; p.setAttribute('role', 'alert'); form.querySelector('.acts').after(p); }
      // The address in the text is a link with the chosen topic as its subject (show() keeps it current).
      const [before, after] = text.split('info@vitacorexllc.com'), link = document.createElement('a');
      link.className = 'go'; link.href = `mailto:info@vitacorexllc.com${subject()}`; link.textContent = 'info@vitacorexllc.com';
      p.replaceChildren(...(after === undefined ? [text] : [before, link, after]));
      p.scrollIntoView({ block: 'center' }); // on a phone the line under the button is below the screen
    };
    // From the moment the data is taken until the receiver answers, the sent version can't be changed and the button can't be
    // pressed again: every control is disabled and a status outside the busy form says the message is being sent. Any outcome
    // but a confirmed receipt gives the controls back exactly as they were, and the focus where it was, so the same text is
    // retried as one message (same key).
    let held = [], back = null;
    const hold = () => {
      document.getElementById('form-e')?.remove();
      back = form.contains(document.activeElement) ? document.activeElement : null;
      held = [...form.elements].filter(el => !el.disabled);
      for (const el of held) el.disabled = true;
      const w = document.createElement('p');
      w.id = 'form-wait'; w.className = 'hint'; w.setAttribute('role', 'status'); w.tabIndex = -1;
      w.textContent = 'Sending your message. Please keep this page open.';
      form.after(w); w.focus();
    };
    const release = () => {
      for (const el of held) el.disabled = false;
      held = [];
      document.getElementById('form-wait')?.remove();
      (back || form.querySelector('.btn'))?.focus();
    };
    const send = async () => {
      if (busy) return;
      busy = true;
      form.setAttribute('aria-busy', 'true');
      const typed = Object.fromEntries(new FormData(form)), text = JSON.stringify(typed);
      if (text !== last) { last = text; key = `b2b-${crypto.randomUUID().replaceAll('-', '')}`; unsure = false; } // the same text sent again stays one message
      hold();
      let r = null, said = null;
      try {
        r = await fetch(form.dataset.api, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000), body: JSON.stringify({ ...typed, idempotency_key: key, notice_version: form.dataset.notice }) });
      } catch { /* no answer at all (network error or timeout): the service may still have taken it */ }
      if (r) try { said = await r.json(); } catch { said = null; /* a broken answer proves nothing either way */ }
      const a = said !== null && typeof said === 'object' && !Array.isArray(said) ? said : {};
      // Confirmed only by the service's answer with a valid request number (VX-REQ- and 8 characters). Shown in place:
      // nothing goes into the address, storage or another page, and the typed text leaves the page with the form.
      if (r && (r.status === 200 || r.status === 201) && !('error' in a) && a.duplicate === (r.status === 200) && typeof a.request_id === 'string' && /^VX-REQ-[0-9A-HJKMNP-TV-Z]{8}$/.test(a.request_id)) {
        const box = document.createElement('div'); box.className = 'form'; box.setAttribute('role', 'status'); box.tabIndex = -1;
        box.innerHTML = '<h2>We received your message</h2><p class="lead">Thank you for writing. We’ll review your request.</p>';
        // The number with its full stop stays on one line and moves to the next line as a whole; it breaks only if a line is too narrow for it.
        const number = document.createElement('p'), id = document.createElement('span'); number.className = 'lead'; id.className = 'reqno'; id.textContent = `${a.request_id}.`;
        number.append('Your request number is ', id); box.append(number);
        document.getElementById('form-wait')?.remove();
        form.replaceWith(box); box.focus(); return;
      }
      busy = false;
      form.removeAttribute('aria-busy');
      release();
      // A refusal is proven only by a status with its code from the service's contract, each given before anything is saved,
      // and with no request number. Any other answer, 503 included (a gateway can send one too), leaves receipt unknown.
      // Unchanged text keeps its key, so a retry stays one message.
      const REFUSALS = { 403: ['origin_not_allowed'], 413: ['payload_too_large'], 415: ['unsupported_media_type'], 422: ['validation', 'sensitive_data'], 429: ['rate_limited'] };
      const listed = a.fields !== null && typeof a.fields === 'object' && !Array.isArray(a.fields) ? a.fields : null;
      const refused = !!r && (REFUSALS[r.status] || []).includes(a.error) && !('request_id' in a) && (a.error === 'validation') === !!listed;
      // Once receipt of this key is unknown, a refusal of a repeat says nothing about the earlier attempt (a repeat can be refused
      // before the earlier copy is found): until a confirmed receipt above, the form keeps saying receipt is unknown. Fields the
      // receiver lists are still marked. New text gets a new key and starts clean.
      if (!refused) unsure = true;
      const bad = refused && listed ? fields.filter(el => listed[el.name]) : [];
      bad.forEach(el => mark(el, true));
      if (bad.length && !unsure) bad[0].focus();
      else if (!refused) note('We couldn’t confirm receipt. Your text is still here. Try again or write to info@vitacorexllc.com.');
      else if (unsure) { note('We couldn’t confirm receipt. Your text is still here. Try again or write to info@vitacorexllc.com.'); bad[0]?.focus(); }
      else note(a.error === 'sensitive_data' ? 'Leave out card and Social Security numbers, then send again.' : 'Your message wasn’t sent. Your text is still here. Try again or write to info@vitacorexllc.com.');
    };
    const fields = [...form.querySelectorAll('input,select,textarea')];
    const wrong = el => !el.checkValidity() || (el.required && !el.value.trim());
    form.noValidate = true;
    form.addEventListener('submit', e => {
      const bad = fields.filter(el => { const w = wrong(el); mark(el, w); return w; });
      for (const p of form.querySelectorAll('.err--ok')) p.remove();
      if (bad.length) { e.preventDefault(); bad[0].closest('.f').scrollIntoView({ block: 'start' }); bad[0].focus({ preventScroll: true }); }
      else if (form.dataset.api) { e.preventDefault(); send(); }
      else e.preventDefault(); // no receiver: nothing is sent and no page says it was
    });
    form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') mark(e.target, wrong(e.target)); });
  }
})();
