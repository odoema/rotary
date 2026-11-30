/* =========================================================
   ROTARY CLUB MANAGER — native-feel mobile layer
   Material-style app bar, bottom navigation, floating action
   button, bottom sheets (swipe to close, Android back button),
   club picker, "More" sheet and install-as-app support.
   Only active on small screens; desktop is unchanged.
   ========================================================= */
(function () {
  const R = window.RCM, E = R.esc;
  const mq = matchMedia('(max-width: 820px)');
  R.isMobile = () => mq.matches;
  const buzz = () => { try { if (R.isMobile() && navigator.vibrate) navigator.vibrate(8); } catch (e) { } };

  /* ---------- floating action button: one obvious action per screen ---------- */
  const FAB = {
    dashboard: { icon: 'plus', label: 'New', act: () => quickSheet() },
    operations: { icon: 'list-check', label: 'Task', act: () => R.act.taskForm({}) },
    members: { icon: 'user-plus', label: 'Member', act: () => R.act.memberForm({}) },
    meetings: { icon: 'clipboard-check', label: 'Meeting', act: () => R.act.meetingForm({}) },
    finance: { icon: 'plus', label: 'Payment', act: () => R.act.txForm({ type: 'income' }) },
    planner: { icon: 'calendar-plus', label: 'Event', act: () => R.act.eventForm({}) },
    projects: { icon: 'plus', label: 'Project', act: () => R.act.projForm({}) },
    documents: { icon: 'cloud-arrow-up', label: 'Upload', act: () => R.act.docUpload({}) },
    leadership: { icon: 'user-check', label: 'Role', act: () => { const r = R.route(); R.act.posForm({ scope: r.a || 'club', owner: r.a === 'district' ? (r.b || (R.district() || {}).id) : R.cid() }); } }
  };
  R.act.fab = () => { buzz(); const f = FAB[R.route().mod] || FAB.dashboard; f.act(); };
  function quickSheet() {
    const items = [['user-plus', 'Add a member', () => R.act.memberForm({})], ['clipboard-check', 'Record a meeting', () => R.act.meetingForm({})],
      ['money-bill-wave', 'Record money in', () => R.act.txForm({ type: 'income' })], ['receipt', 'Record money out', () => R.act.txForm({ type: 'expense' })],
      ['hand-holding-heart', 'Foundation gift', () => R.act.giftForm({})], ['list-check', 'New task', () => R.act.taskForm({})], ['bullhorn', 'New notice', () => R.act.noticeForm({})], ['calendar-plus', 'Add an event', () => R.act.eventForm({})]];
    const m = R.modal({ title: 'Quick actions', body: `<div class="qa-grid">${items.map(([i, t], k) => `<button class="qa" data-k="${k}"><span><i class="fa-solid fa-${i}"></i></span>${t}</button>`).join('')}</div>` });
    m.addEventListener('click', e => { const b = e.target.closest('.qa'); if (!b) return; buzz(); m.close(); setTimeout(() => items[+b.dataset.k][2](), 220); });
  }

  /* ---------- "More" sheet: every module in a grid ---------- */
  R.act.moreSheet = () => {
    buzz();
    const links = [...document.querySelectorAll('.side nav a')].filter(a => a.style.display !== 'none');
    const cur = R.route().mod;
    const install = R._installEvt ? `<button class="more-row" data-act="installApp"><i class="fa-solid fa-mobile-screen-button"></i><span><b>Install the app</b><small>Add Club Manager to your home screen</small></span></button>`
      : (isIOS() && !isStandalone() ? `<div class="more-row static"><i class="fa-brands fa-apple"></i><span><b>Install on iPhone</b><small>Tap <i class="fa-solid fa-arrow-up-from-bracket"></i> Share, then “Add to Home Screen”</small></span></div>` : '');
    const m = R.modal({ title: 'All features', body: `<div class="more-grid">${links.filter(a => a.dataset.mod).map(a => `<a href="${a.getAttribute('href')}" class="more-tile ${a.dataset.mod === cur ? 'on' : ''}">${a.querySelector('i').outerHTML}<span>${E(a.textContent.trim())}</span></a>`).join('')}</div>
      <div class="more-list">${install}<a class="more-row" href="guide/"><i class="fa-solid fa-graduation-cap"></i><span><b>Everything Rotary guide</b><small>Learn about Rotary</small></span></a>
      ${R.mode === 'cloud' && R.user ? `<button class="more-row" data-act="signOut"><i class="fa-solid fa-right-from-bracket"></i><span><b>Sign out</b><small>${E(R.user.email)}</small></span></button>` : ''}</div>` });
    // close the sheet first, then navigate (avoids a race with the back-button history entry)
    m.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a) return; e.preventDefault(); e.stopPropagation(); buzz(); const href = a.getAttribute('href'); m.close(); setTimeout(() => { if (href.startsWith('#')) location.hash = href; else location.href = href; }, 260); }, true);
  };

  /* ---------- club & year picker sheet ---------- */
  R.act.pickClub = () => {
    buzz();
    const clubs = R.state.clubs.slice().sort((a, b) => a.name.localeCompare(b.name));
    const groups = R.state.districts.map(d => [d, clubs.filter(c => c.districtId === d.id)]).filter(g => g[1].length);
    const m = R.modal({ title: 'Switch club', body: `${clubs.length > 6 ? `<div class="searchbar sheet-search"><i class="fa-solid fa-magnifying-glass"></i><input class="tbl-filter" data-target=".club-list" placeholder="Search clubs…"></div>` : ''}
      <div class="club-list">${groups.map(([d, cs]) => `<div class="cl-h">District ${E(d.number)}</div>${cs.map(c => `<button class="cl-row filterable ${c.id === R.cid() ? 'on' : ''}" data-id="${c.id}"><span class="avatar sm">${R.initials(c.name.replace(/^(TEST – )?(Rotary|Rotaract|Interact) Club of /, ''))}</span><span><b>${E(c.name)}</b><small>${E(c.type)}${c.sample ? ' · TEST' : ''}</small></span>${c.id === R.cid() ? '<i class="fa-solid fa-check"></i>' : ''}</button>`).join('')}`).join('') || '<p class="muted">No clubs yet.</p>'}</div>
      <div class="cl-h">Rotary year</div><div class="year-chips">${R.ryList().map(y => `<button class="ychip ${y === R.year() ? 'on' : ''}" data-y="${y}">${y}</button>`).join('')}</div>` });
    m.addEventListener('click', e => {
      const c = e.target.closest('.cl-row'), y = e.target.closest('.ychip');
      if (c) { R.prefs.activeClubId = c.dataset.id; R.savePrefs(); buzz(); m.close(); R.render(); }
      if (y) { R.prefs.activeYear = y.dataset.y; R.savePrefs(); buzz(); m.querySelectorAll('.ychip').forEach(b => b.classList.toggle('on', b === y)); R.render(); }
    });
  };

  /* ---------- chrome update after every render ---------- */
  const TITLES = { dashboard: 'Dashboard', operations: 'Today', members: 'Members', leadership: 'Leadership', planner: 'Year planner', meetings: 'Meetings', projects: 'Projects', finance: 'Finance', reports: 'Reports', documents: 'Documents', clubs: 'Clubs', districts: 'Districts', users: 'Users & access', settings: 'Settings', welcome: 'Welcome' };
  function chrome() {
    const r = R.route(), mod = R.modules[r.mod] ? r.mod : 'dashboard', c = R.club();
    const t = document.getElementById('mTitle'), s = document.getElementById('mSub'), chip = document.getElementById('mClub');
    if (t) t.textContent = TITLES[mod] || (R.modules[mod] || {}).title || 'Club Manager';
    if (s) s.textContent = c ? c.name.replace(/^TEST – /, '') : 'Rotary Club Manager';
    if (chip) chip.innerHTML = c ? `<span>${E(R.initials(c.name.replace(/^(TEST – )?(Rotary|Rotaract|Interact) Club of /, '')))}</span><i class="fa-solid fa-chevron-down"></i>` : '<i class="fa-solid fa-people-roof"></i>';
    const tabs = ['dashboard', 'members', 'meetings', 'finance'];
    document.querySelectorAll('.bnav [data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === mod || (a.dataset.tab === 'more' && !tabs.includes(mod))));
    const fab = document.getElementById('fab'), f = FAB[mod];
    const show = f && R.can('write') && R.club() && !(R.demo && R.shot && false);
    if (fab) { fab.classList.toggle('hide', !show); if (show) { fab.querySelector('i').className = 'fa-solid fa-' + f.icon; document.getElementById('fabLabel').textContent = f.label; } }
    const v = document.getElementById('view'); if (v) v.dataset.mod = mod; if (v && R.isMobile()) { v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); }
  }
  const baseRender = R.render;
  R.render = function () { baseRender.apply(this, arguments); try { chrome(); } catch (e) { console.warn(e); } };

  /* ---------- extended FAB shrinks while scrolling down ---------- */
  let lastY = 0;
  document.addEventListener('scroll', e => {
    const m = e.target.closest ? e.target : null; const sc = (document.querySelector('.main') || {}).scrollTop || 0;
    const fab = document.getElementById('fab'); if (!fab) return;
    fab.classList.toggle('mini', sc > 40 && sc > lastY); lastY = sc;
    document.body.classList.toggle('scrolled', sc > 4);
  }, true);

  /* ---------- bottom sheets: swipe down to close + Android back button ---------- */
  const baseModal = R.modal;
  R.modal = function (opts) {
    const m = baseModal.call(this, opts);
    if (!R.isMobile()) return m;
    const sheet = m.querySelector('.modal');
    const grip = document.createElement('div'); grip.className = 'grip'; sheet.prepend(grip);
    let y0 = null, dy = 0, t0 = 0;
    const start = e => { if (e.target.closest('input,select,textarea,button:not([data-close])')) return; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); sheet.style.transition = 'none'; };
    const move = e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; m.style.background = `rgba(10,30,70,${Math.max(0, .55 - dy / 600)})`; };
    const end = () => { if (y0 === null) return; sheet.style.transition = ''; const fast = dy > 40 && Date.now() - t0 < 250; if (dy > 110 || fast) { sheet.style.transform = 'translateY(100%)'; setTimeout(() => m.close(), 180); } else { sheet.style.transform = ''; m.style.background = ''; } y0 = null; };
    [grip, sheet.querySelector('.m-head')].forEach(el => { if (!el) return; el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: true }); el.addEventListener('touchend', end); });
    try { history.pushState({ rcmSheet: Date.now() }, ''); m._pushed = true; } catch (e) { }
    return m;
  };
  // when a sheet is removed by its own buttons, undo the history entry we added
  new MutationObserver(ms => ms.forEach(mu => mu.removedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('modal-bg') && n._pushed && !n._popped) { R._ignorePop = (R._ignorePop || 0) + 1; history.back(); } }))).observe(document.body, { childList: true });
  addEventListener('popstate', () => {
    if (R._ignorePop) { R._ignorePop--; return; }
    const top = [...document.querySelectorAll('.modal-bg')].pop();
    if (top) { top._popped = true; top.close(); return; }
    if (document.body.classList.contains('side-open')) document.body.classList.remove('side-open');
  });

  /* ---------- organogram: tap a box to show its actions (no hover on phones) ---------- */
  document.addEventListener('click', e => {
    const n = e.target.closest('.org-node'); if (!n || e.target.closest('button')) return;
    document.querySelectorAll('.org-node.show').forEach(x => x !== n && x.classList.remove('show')); n.classList.toggle('show');
  });

  /* ---------- install as an app ---------- */
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (isStandalone()) document.documentElement.classList.add('standalone');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); R._installEvt = e; });
  addEventListener('appinstalled', () => { R._installEvt = null; R.toast('Club Manager installed on this device'); });
  R.act.installApp = async () => { const e = R._installEvt; if (!e) return; document.querySelectorAll('.modal-bg').forEach(m => m.close && m.close()); e.prompt(); try { await e.userChoice; } catch (x) { } R._installEvt = null; };

  /* keep the chrome right when rotating or resizing */
  mq.addEventListener ? mq.addEventListener('change', () => R.render()) : mq.addListener(() => R.render());
})();
