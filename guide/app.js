/* =========================================================
   EVERYTHING ROTARY — shared site script
   © brianodoch.com
   Builds header, footer, table of contents, search, progress
   tracking, image loading from Wikimedia Commons, flip cards…
   ========================================================= */
(function () {
  const AUTHOR = 'Brian Odoch Emmanuel';
  const PAGES = [
    { id: 'history',      file: 'history.html',      title: 'History',                      emo: '📜', c: 'azure',     blurb: 'From four friends in a Chicago office in 1905 to a global movement.' },
    { id: 'founders',     file: 'founders.html',     title: 'Founders',                     emo: '👥', c: 'cranberry', blurb: 'Paul Harris and the founding four — who they were and why it mattered.' },
    { id: 'mission',      file: 'mission.html',      title: 'Mission, Vision & Philosophy', emo: '🎯', c: 'gold',      blurb: 'Service Above Self, the Object of Rotary, the Four-Way Test & core values.' },
    { id: 'constitution', file: 'constitution.html', title: 'Constitution & Bylaws',        emo: '⚖️', c: 'violet',    blurb: 'The rulebook: RI Constitution, RI Bylaws, Standard Club Constitution & how laws change.' },
    { id: 'structure',    file: 'structure.html',    title: 'Structure, Roles & Duties',    emo: '🏛️', c: 'turquoise', blurb: 'Club → District → Zone → RI. Who does what, and their responsibilities.' },
    { id: 'leadership',   file: 'leadership.html',   title: 'Leadership: Global & Local',   emo: '🌍', c: 'royal',     blurb: 'RI Presidents & themes, the Board, Trustees, and how leaders are chosen.' },
    { id: 'changes',      file: 'changes.html',      title: 'Changes & Milestones',         emo: '🔄', c: 'orange',    blurb: 'How Rotary has evolved — women, flexibility, Rotaract, new focus areas.' },
    { id: 'foundation',   file: 'foundation.html',   title: 'The Rotary Foundation & Polio',emo: '💛', c: 'cardinal',  blurb: 'Grants, the 7 Areas of Focus, giving & the fight to End Polio Now.' },
    { id: 'family',       file: 'family.html',       title: 'Rotary Family & Programs',     emo: '🤝', c: 'grass',     blurb: 'Rotaract, Interact, RCCs, Youth Exchange, RYLA, Peace Fellows & more.' },
    { id: 'uganda',       file: 'uganda.html',       title: 'Rotary in Uganda',             emo: '🇺🇬', c: 'sky',       blurb: 'Districts 9213 & 9214, local leaders, landmark projects & the Peace Center.' },
    { id: 'glossary',     file: 'glossary.html',     title: 'Glossary & Calendar',          emo: '📖', c: 'slate',     blurb: 'Every Rotary word explained A–Z, plus the Rotary monthly calendar.' },
    { id: 'quiz',         file: 'quiz.html',         title: 'Test Yourself Quiz',           emo: '🧠', c: 'violet',    blurb: 'Fun quiz to check what you have learned. Can you score 100%?' }
  ];
  window.ROTARY_PAGES = PAGES;

  /* ---------- Rotary-style wheel (24 cogs, 6 spokes, keyway) ---------- */
  function wheel(color = '#F7A81B', hole = '#fff') {
    let teeth = '';
    for (let i = 0; i < 24; i++) teeth += `<rect x="-4.2" y="-49" width="8.4" height="9" rx="1.2" transform="rotate(${i * 15})"/>`;
    let spokes = '';
    for (let i = 0; i < 6; i++) spokes += `<rect x="-3.2" y="-28" width="6.4" height="20" transform="rotate(${i * 60 + 30})"/>`;
    return `<svg viewBox="-50 -50 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g fill="${color}">${teeth}${spokes}
      <circle r="11.5"/></g><circle r="36.5" fill="none" stroke="${color}" stroke-width="9"/>
      <circle r="27" fill="none" stroke="${color}" stroke-width="2.6"/>
      <circle r="4.2" fill="${hole}"/><rect x="-1.9" y="-7.4" width="3.8" height="4.5" fill="${hole}"/></svg>`;
  }
  window.rotaryWheel = wheel;

  const here = document.body.dataset.page || 'home';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('er_done') || '[]'); } catch (e) { return []; } },
    set(v) { try { localStorage.setItem('er_done', JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- header ---------- */
  const header = document.getElementById('site-header');
  if (header) {
    const done = store.get();
    header.className = 'site-header';
    header.innerHTML = `<div class="wrap bar">
      <a class="brand" href="index.html" title="Everything Rotary — home">${wheel()}<span class="wm"><b>Rotary</b><small>Everything Rotary</small></span></a>
      <nav class="mainnav" id="mainnav">
        <a href="index.html" class="${here === 'home' ? 'active' : ''}">🏠 Home</a>
        ${PAGES.map(p => `<a href="${p.file}" class="${here === p.id ? 'active' : ''} ${done.includes(p.id) ? 'done' : ''}">${p.emo} ${({ mission: 'Mission', constitution: 'Rules', structure: 'Structure', leadership: 'Leaders', changes: 'Changes', foundation: 'Foundation', family: 'Family', uganda: 'Uganda', glossary: 'Glossary', quiz: 'Quiz' })[p.id] || p.title}</a>`).join('')}
        <a href="../" class="nav-app" title="Run your club: members, planner, finance, reports"><i class="fa-solid fa-gears"></i> Club Manager</a>
      </nav>
      <div class="navtools">
        <button class="iconbtn" id="searchBtn" title="Search (press /)">🔍</button>
        <button class="iconbtn" id="menuBtn" title="Menu">☰</button>
      </div></div>`;
    document.getElementById('menuBtn').onclick = () => document.getElementById('mainnav').classList.toggle('open');
  }

  /* ---------- page hero decoration ---------- */
  document.querySelectorAll('.page-hero').forEach(h => {
    const d = document.createElement('div'); d.className = 'wheel-bg'; d.innerHTML = wheel('#fff', 'transparent'); h.prepend(d);
    const cur = PAGES.find(p => p.id === here);
    if (cur && !h.querySelector('.crumbs')) {
      const c = document.createElement('div'); c.className = 'crumbs';
      c.innerHTML = `<a href="index.html">Home</a> › ${cur.title}`;
      h.querySelector('.wrap').prepend(c);
    }
  });
  document.querySelectorAll('[data-wheel]').forEach(el => el.innerHTML = wheel(el.dataset.wheel || '#F7A81B', el.dataset.hole || '#17458F'));

  /* ---------- footer ---------- */
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML = `<div class="wrap"><div class="cols">
      <div><a class="brand" href="index.html" style="color:#fff">${wheel()}<span class="wm"><b style="color:#fff">Rotary</b><small>Everything Rotary</small></span></a>
        <p style="margin-top:16px">A fun, colourful learning guide to Rotary: its history, rules, mission, leadership, structure and philosophy — all in one place.</p>
</div>
      <div><h4>Lessons 1–6</h4>${PAGES.slice(0, 6).map(p => `<a href="${p.file}">${p.emo} ${p.title}</a>`).join('')}</div>
      <div><h4>Lessons 7–12</h4>${PAGES.slice(6).map(p => `<a href="${p.file}">${p.emo} ${p.title}</a>`).join('')}</div>
    </div>
    <div class="credit-line">Authored by <b>${AUTHOR}</b> · © ${new Date().getFullYear()} <a href="https://brianodoch.com" target="_blank" rel="noopener">brianodoch.com</a></div>
    <div class="fine">An independent educational guide; it is not an official publication of Rotary International. Rotary, the Rotary wheel and related marks are trademarks of Rotary International. For official, binding texts always consult <a href="https://my.rotary.org/en/manuals-procedure" target="_blank" rel="noopener" style="display:inline">rotary.org</a>. Historic photographs courtesy of Wikimedia Commons contributors. Information current as of November 2026.</div></div>`;
  }

  /* ---------- reading bar & back to top ---------- */
  const bar = document.createElement('div'); bar.id = 'readbar'; document.body.prepend(bar);
  const top = document.createElement('button'); top.id = 'toTop'; top.textContent = '↑'; top.title = 'Back to top';
  top.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' }); document.body.append(top);
  const toast = document.createElement('div'); toast.className = 'toast'; document.body.append(toast);
  function say(msg) { toast.textContent = msg; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
  window.rotarySay = say;

  /* ---------- table of contents ---------- */
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const content = document.querySelector('.content');
  const toc = document.getElementById('toc');
  const heads = content ? [...content.querySelectorAll('h2')] : [];
  heads.forEach(h => { if (!h.id) h.id = slug(h.textContent); });
  if (toc && heads.length) {
    toc.innerHTML = '<h4>On this page</h4>' + heads.map(h => `<a href="#${h.id}">${h.textContent}</a>`).join('');
  }
  const tocLinks = toc ? [...toc.querySelectorAll('a')] : [];
  function onScroll() {
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%';
    top.classList.toggle('show', h.scrollTop > 600);
    if (tocLinks.length) {
      let cur = heads[0];
      heads.forEach(x => { if (x.getBoundingClientRect().top < 140) cur = x; });
      tocLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
    }
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- side-by-side layout: picture next to its text, no floats ---------- */
  document.querySelectorAll('figure.float-r, figure.float-l').forEach(fig => {
    const left = fig.classList.contains('float-l');
    const wrap = document.createElement('div'); wrap.className = 'media' + (left ? ' img-left' : '');
    const text = document.createElement('div'); text.className = 'media-text';
    let n = fig.nextSibling;
    while (n && !(n.nodeType === 1 && n.matches('h2,h3,.clear,figure,.grid2,.grid3,.grid4,.tbl-wrap,.flips,.timeline,.steps'))) { const nx = n.nextSibling; text.append(n); n = nx; }
    fig.before(wrap);
    fig.classList.remove('float-r', 'float-l'); fig.style.width = '';
    if (left) wrap.append(fig, text); else wrap.append(text, fig);
  });
  document.querySelectorAll('.content .clear').forEach(c => c.remove());

  /* ---------- images from Wikimedia Commons with branded fallback ---------- */
  function fallback(img) {
    const box = document.createElement('div');
    box.className = 'img-fallback';
    box.innerHTML = `${wheel('#F7A81B', '#17458F')}<div><b>${img.alt || 'Rotary'}</b><br><small>Image loads when you are online</small></div>`;
    img.replaceWith(box);
  }
  document.querySelectorAll('img[data-c]').forEach(img => {
    const name = img.dataset.c.replace(/ /g, '_');
    img.loading = img.loading || 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => { if (img.closest('.avatar')) { img.remove(); } else fallback(img); }, { once: true });
    img.src = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(name) + '?width=' + (img.dataset.w || 900);
    const fig = img.closest('figure');
    if (fig && !fig.querySelector('.credit')) {
      const cap = fig.querySelector('figcaption') || fig.appendChild(document.createElement('figcaption'));
      const cr = document.createElement('a'); cr.className = 'credit'; cr.target = '_blank'; cr.rel = 'noopener';
      cr.href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(name); cr.textContent = 'Photo: Wikimedia Commons (see licence)';
      cap.append(cr);
    }
  });

  /* ---------- flip cards ---------- */
  document.querySelectorAll('.flip').forEach(f => {
    f.tabIndex = 0;
    f.addEventListener('click', () => f.classList.toggle('on'));
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.classList.toggle('on'); } });
  });

  /* ---------- timeline filters ---------- */
  document.querySelectorAll('.tl-filter').forEach(fl => {
    const target = document.querySelector(fl.dataset.for);
    fl.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      fl.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
      const k = b.dataset.k;
      target.querySelectorAll('.tl').forEach(t => t.style.display = (k === 'all' || (t.dataset.k || '').includes(k)) ? '' : 'none');
    });
  });

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 }) : null;
  document.querySelectorAll('.card,.tl,.tile,.flip,.person,figure.photo,details,.callout').forEach(el => { if (io) { el.classList.add('reveal'); io.observe(el); } });

  /* ---------- lesson complete + pager ---------- */
  const idx = PAGES.findIndex(p => p.id === here);
  if (content && idx > -1) {
    const box = document.createElement('div'); box.className = 'complete-box';
    const isDone = () => store.get().includes(here);
    box.innerHTML = `<h3 style="margin-top:0">Finished this lesson? 🎉</h3><p>Mark it complete to track your progress on the home page.</p><button class="btn btn-royal" id="doneBtn"></button>`;
    const prev = PAGES[idx - 1], next = PAGES[idx + 1];
    const pg = document.createElement('div'); pg.className = 'pager';
    pg.innerHTML = (prev ? `<a href="${prev.file}"><small>← Previous lesson</small>${prev.emo} ${prev.title}</a>` : `<a href="index.html"><small>← Back</small>🏠 Home</a>`) +
                   (next ? `<a class="next" href="${next.file}"><small>Next lesson →</small>${next.emo} ${next.title}</a>` : `<a class="next" href="index.html"><small>All done →</small>🏠 Home</a>`);
    content.append(box, pg);
    const btn = document.getElementById('doneBtn');
    const paint = () => { btn.textContent = isDone() ? '✓ Completed — click to undo' : 'Mark lesson complete ✓'; btn.classList.toggle('done', isDone()); };
    btn.onclick = () => {
      let d = store.get();
      if (d.includes(here)) d = d.filter(x => x !== here); else { d.push(here); say('🎉 Great work! ' + d.length + ' of ' + PAGES.length + ' lessons done'); }
      store.set(d); paint();
    };
    paint();
  }

  /* ---------- home progress & tiles ---------- */
  const tiles = document.getElementById('tiles');
  if (tiles) {
    const d = store.get();
    tiles.innerHTML = PAGES.map((p, i) => `<a class="tile c-${p.c} ${d.includes(p.id) ? 'is-done' : ''}" href="${p.file}">
      <div class="top"><span class="num">LESSON ${i + 1}</span><span class="done-badge">✓ DONE</span><div class="emo">${p.emo}</div><h3>${p.title}</h3></div>
      <div class="body">${p.blurb}</div></a>`).join('');
    const ring = document.getElementById('ring');
    if (ring) {
      const pct = Math.round(d.length / PAGES.length * 100);
      ring.style.setProperty('--p', pct); ring.querySelector('b').textContent = pct + '%';
      document.getElementById('ringText').textContent = d.length ? `You've completed ${d.length} of ${PAGES.length} lessons. Keep rolling! 🛞` : 'Start with Lesson 1 and work your way round the wheel. Each lesson takes 5–10 minutes.';
    }
  }

  /* ---------- site-wide search ---------- */
  const IDX = [
    ['history', '', 'History of Rotary', '1905 Chicago founding, growth, timeline'],
    ['history', 'first-meeting', 'The first meeting (23 Feb 1905)', 'Unity Building room 711 Dearborn Street Loehr office'],
    ['history', 'name', 'Why is it called “Rotary”?', 'rotating meetings offices name origin'],
    ['history', 'spread', 'How Rotary spread worldwide', 'San Francisco Winnipeg Dublin London Havana international'],
    ['history', 'wheel', 'The Rotary wheel emblem', 'logo emblem cogs spokes keyway Montague Bear masterbrand'],
    ['history', 'war-peace', 'Rotary, war & the United Nations', 'UN charter 1945 San Francisco UNESCO'],
    ['founders', '', 'Founders of Rotary', 'Paul Harris Gustavus Loehr Silvester Schiele Hiram Shorey'],
    ['founders', 'paul-harris', 'Paul P. Harris', 'founder lawyer Racine Wisconsin Wallingford Vermont Jean Thomson Comely Bank'],
    ['founders', 'founding-four', 'The founding four', 'Loehr mining engineer Schiele coal Shorey tailor'],
    ['founders', 'builders', 'Early builders', 'Chesley Perry Arch Klumph Herbert Taylor Homer Wood Arthur Sheldon'],
    ['mission', '', 'Mission, Vision & Philosophy', 'mission statement vision statement'],
    ['mission', 'object', 'The Object of Rotary', 'four parts ideal of service acquaintance'],
    ['mission', 'four-way-test', 'The Four-Way Test', 'truth fair goodwill better friendships beneficial Herbert Taylor'],
    ['mission', 'mottos', 'Mottos: Service Above Self', 'One profits most who serves best motto'],
    ['mission', 'core-values', 'Core values', 'fellowship integrity diversity service leadership'],
    ['mission', 'avenues', 'Five Avenues of Service', 'club vocational community international youth'],
    ['mission', 'code', 'Rotary Code of Conduct', 'ethics integrity harassment'],
    ['mission', 'action-plan', 'Rotary Action Plan', 'priorities increase impact expand reach engagement adapt'],
    ['constitution', '', 'Constitution & Bylaws', 'constitutional documents rules'],
    ['constitution', 'documents', 'The constitutional documents', 'RI Constitution RI Bylaws Standard Rotary Club Constitution club bylaws'],
    ['constitution', 'standard-club', 'Standard Rotary Club Constitution', 'meetings membership attendance dues classification'],
    ['constitution', 'council', 'Council on Legislation', 'COL enactments resolutions three years Council on Resolutions'],
    ['constitution', 'policies', 'Codes of policies & Manual of Procedure', 'Rotary Code of Policies Foundation Manual of Procedure'],
    ['structure', '', 'Structure, Roles & Responsibilities', 'organisation chart'],
    ['structure', 'levels', 'Four levels of Rotary', 'club district zone international'],
    ['structure', 'club-roles', 'Club officers & duties', 'president secretary treasurer sergeant-at-arms vice president directors'],
    ['structure', 'committees', 'Club committees', 'membership public image service projects foundation administration'],
    ['structure', 'district-roles', 'District leaders', 'district governor assistant governor DGE DGN'],
    ['structure', 'zone-roles', 'Zone & regional leaders', 'RI director coordinators RRFC RPIC'],
    ['structure', 'ri-roles', 'Rotary International leaders', 'president board trustees general secretary'],
    ['leadership', '', 'Leadership: International & Local', 'leaders'],
    ['leadership', 'current', 'Current leaders 2026–27', 'Olayinka Hakeem Babalola Create Lasting Impact Larry Lunsford Jennifer Jones John Hewko'],
    ['leadership', 'presidents', 'RI Presidents & themes', 'presidential themes list'],
    ['leadership', 'selection', 'How leaders are chosen', 'nominating committee president-nominee elect governor election'],
    ['leadership', 'local', 'Local leadership', 'district governor uganda'],
    ['changes', '', 'Changes & Milestones', 'evolution reform'],
    ['changes', 'women', 'Women in Rotary', 'Duarte Supreme Court 1987 1989 Sylvia Whitlock Jennifer Jones'],
    ['changes', 'flexibility', '2016 flexibility reforms', 'meeting frequency membership types e-clubs'],
    ['foundation', '', 'The Rotary Foundation', 'TRF Arch Klumph endowment'],
    ['foundation', 'areas-of-focus', 'Seven Areas of Focus', 'peace disease water maternal education economic environment'],
    ['foundation', 'grants', 'Grants', 'district grants global grants programs of scale SHARE DDF'],
    ['foundation', 'polio', 'End Polio Now', 'PolioPlus GPEI Gates Foundation polio day'],
    ['foundation', 'recognition', 'Paul Harris Fellow & recognition', 'PHF Major Donor Arch Klumph Society'],
    ['family', '', 'Rotary Family & Programs', 'youth programs'],
    ['family', 'rotaract', 'Rotaract', 'young adults 18 1968'],
    ['family', 'interact', 'Interact', 'teens 12 18 1962'],
    ['family', 'peace', 'Rotary Peace Centers', 'peace fellowship Makerere Duke Bradford'],
    ['family', 'youth-exchange', 'Rotary Youth Exchange & RYLA', 'exchange students leadership awards'],
    ['uganda', '', 'Rotary in Uganda', 'Uganda Kampala'],
    ['uganda', 'districts', 'Districts 9213 & 9214', 'district 9211 split governors'],
    ['uganda', 'ug-leaders', 'Uganda district governors', 'Gerald Obai Daniel Ddamulira Kitakule Kawooya Fabian Kasi'],
    ['uganda', 'ug-projects', 'Landmark Ugandan projects', 'cancer run blood water polio'],
    ['glossary', '', 'Glossary A–Z', 'words terms jargon'],
    ['glossary', 'calendar', 'Rotary monthly calendar', 'months themes Rotary year July'],
    ['quiz', '', 'Quiz', 'test questions']
  ];
  const panel = document.createElement('div'); panel.id = 'searchPanel';
  panel.innerHTML = `<div class="searchbox"><input id="sInput" placeholder="Search Everything Rotary… (e.g. Four-Way Test, Paul Harris, governor)" autocomplete="off"><div id="searchResults"></div><div class="hint">↑↓ to move · Enter to open · Esc to close</div></div>`;
  document.body.append(panel);
  const sIn = panel.querySelector('#sInput'), sRes = panel.querySelector('#searchResults');
  function render(q) {
    q = q.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const hits = IDX.filter(r => { const hay = (r[2] + ' ' + r[3]).toLowerCase(); return words.every(w => hay.includes(w)); }).slice(0, 14);
    const list = q ? hits : IDX.filter(r => !r[1]);
    sRes.innerHTML = list.map((r, i) => { const p = PAGES.find(x => x.id === r[0]); return `<a href="${p.file}${r[1] ? '#' + r[1] : ''}" class="${i === 0 ? 'sel' : ''}"><b>${p.emo} ${r[2]}</b><small>${p.title}</small></a>`; }).join('') || '<div class="hint">No matches — try another word.</div>';
  }
  function openS() { panel.classList.add('open'); sIn.value = ''; render(''); setTimeout(() => sIn.focus(), 30); }
  function closeS() { panel.classList.remove('open'); }
  sIn.addEventListener('input', () => render(sIn.value));
  sIn.addEventListener('keydown', e => {
    const as = [...sRes.querySelectorAll('a')]; let i = as.findIndex(a => a.classList.contains('sel'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (as[i]) as[i].classList.remove('sel'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + as.length) % as.length; as[i].classList.add('sel'); as[i].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter' && as[i]) location.href = as[i].href;
  });
  panel.addEventListener('click', e => { if (e.target === panel) closeS(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') closeS();
    if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openS(); }
  });
  const sb = document.getElementById('searchBtn'); if (sb) sb.onclick = openS;

  /* ---------- Professional icons: swap every emoji for a Font Awesome icon ----------
     (the Uganda flag becomes a real flag image; the wheel becomes the Rotary wheel) */
  const UG = '\u{1F1FA}\u{1F1EC}';
  const FLAG_SRC = 'https://commons.wikimedia.org/wiki/Special:FilePath/Flag_of_Uganda.svg?width=120';
  const ICONS = {
    '💛': 'hand-holding-heart', '✅': 'circle-check', '🏠': 'house', '🌍': 'earth-africa', '🎓': 'graduation-cap', '🤝': 'handshake',
    '⚖': 'scale-balanced', '🧭': 'compass', '🔍': 'magnifying-glass', '🔎': 'magnifying-glass', '🧠': 'brain', '🎯': 'bullseye',
    '👥': 'users', '🕊': 'dove', '🚀': 'rocket', '🙋': 'hand', '📚': 'book-open', '🌱': 'seedling', '🗓': 'calendar-days',
    '🛠': 'screwdriver-wrench', '🏛': 'landmark', '🏆': 'trophy', '📍': 'location-dot', '🎉': 'star', '📜': 'scroll',
    '🔄': 'arrows-rotate', '💧': 'droplet', '🩺': 'stethoscope', '✈': 'plane', '🏘': 'people-roof', '🎸': 'guitar', '🌐': 'globe',
    '🎖': 'medal', '👑': 'crown', '🛡': 'shield-halved', '🩸': 'hand-holding-droplet', '🔁': 'rotate-right', '🤱': 'person-breastfeeding',
    '🌳': 'tree', '💼': 'briefcase', '🏢': 'building', '🗳': 'check-to-slot', '📖': 'book', '✍': 'pen-nib', '💻': 'laptop',
    '📈': 'chart-line', '💬': 'comments', '🌈': 'people-group', '👩‍💼': 'user-tie', '🧑‍💼': 'user-tie', '👂': 'ear-listen',
    '🤲': 'hands-holding', '📸': 'camera', '❌': 'circle-xmark', '🤓': 'lightbulb', '💡': 'lightbulb', '🧑‍🤝‍🧑': 'people-arrows',
    '📌': 'thumbtack', '💉': 'syringe', '🏃': 'person-running', '🗒': 'note-sticky', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal',
    '🏅': 'award', '🗺': 'map', '➕': 'plus', '📣': 'bullhorn', '🗂': 'folder-open', '💵': 'money-bill-wave', '🚫': 'ban', '🔔': 'bell',
    '🧩': 'puzzle-piece', '⭐': 'star', '📒': 'book', '📗': 'book', '📕': 'book', '📘': 'book', '🌸': 'spa', '🏳': 'flag', '🎵': 'music',
    '🗣': 'comment-dots', '👋': 'hand-sparkles', '😄': 'face-smile', '🟦': 'square', '🔵': 'circle', '🧵': 'scissors', '🪨': 'fire',
    '⛏': 'helmet-safety', '❓': 'circle-question', '🧑‍⚖️': 'gavel', '👪': 'people-roof', '🛰': 'satellite', '🛂': 'passport',
    '⏱': 'stopwatch', '☰': 'bars'
  };
  const MEDAL = { '🥇': '#D4A017', '🥈': '#9EA3A8', '🥉': '#B0753F' };
  const keys = Object.keys(ICONS).concat([UG, '🛞']).sort((a, b) => b.length - a.length);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const EMO = new RegExp('(' + keys.map(esc).join('|') + ')\\uFE0F?', 'gu');
  function iconEl(e) {
    if (e === UG) { const img = document.createElement('img'); img.className = 'flag'; img.alt = 'Uganda flag'; img.referrerPolicy = 'no-referrer'; img.src = FLAG_SRC; return img; }
    if (e === '🛞') { const s = document.createElement('span'); s.className = 'ico-wheel'; s.innerHTML = wheel('currentColor', 'transparent'); return s; }
    const i = document.createElement('i'); i.className = 'ico fa-solid fa-' + ICONS[e]; i.setAttribute('aria-hidden', 'true');
    if (MEDAL[e]) i.style.color = MEDAL[e];
    return i;
  }
  function iconify(root) {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const hits = []; while (w.nextNode()) { EMO.lastIndex = 0; if (EMO.test(w.currentNode.nodeValue)) hits.push(w.currentNode); }
    hits.forEach(t => {
      if (t.parentNode && /^(SCRIPT|STYLE|TITLE|TEXTAREA|INPUT)$/.test(t.parentNode.nodeName)) return;
      const frag = document.createDocumentFragment(); let last = 0; const s = t.nodeValue;
      s.replace(EMO, (m, e, off) => { if (off > last) frag.append(s.slice(last, off)); frag.append(iconEl(e.replace(/️/g, ''))); last = off + m.length; return m; });
      if (last < s.length) frag.append(s.slice(last));
      t.replaceWith(frag);
    });
  }
  // normalise map keys without variation selectors so both spellings match
  Object.keys(ICONS).forEach(k => { const n = k.replace(/️/g, ''); if (n !== k) { ICONS[n] = ICONS[k]; } });
  iconify(document.body);
  // layout changed after the browser jumped to #anchor — jump again so the section is in view
  if (location.hash) { const tgt = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (tgt) requestAnimationFrame(() => tgt.scrollIntoView()); }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) iconify(n); else if (n.nodeType === 3) iconify(n.parentNode); }))).observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll('[data-open-search]').forEach(b => b.onclick = openS);
})();
