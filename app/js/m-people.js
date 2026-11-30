/* =========================================================
   ROTARY CLUB MANAGER — welcome, dashboard, clubs, districts,
   members (registration) and leadership organograms
   ========================================================= */
(function () {
  const R = window.RCM, E = R.esc;

  /* ---------- shared calculations ---------- */
  const COUNTED = ['Regular meeting', 'Club assembly', 'Annual general meeting', 'Online meeting', 'Joint meeting'];
  R.isActive = m => ['Active', 'On leave'].includes(m.status);
  R.activeMembers = (cid = R.cid()) => R.byClub('members', cid).filter(m => m.status === 'Active');
  R.clubMeetings = (cid = R.cid(), year = R.year()) => R.byClub('meetings', cid).filter(m => R.inRY(m.date, year) && COUNTED.includes(m.type));
  R.attendance = (memberId, cid = R.cid(), year = R.year()) => {
    const m = R.get('members', memberId); const ms = R.clubMeetings(cid, year).filter(x => !m || !m.joinDate || x.date >= m.joinDate);
    const att = ms.filter(x => (x.attendees || []).includes(memberId) || (x.makeups || []).includes(memberId)).length;
    return { held: ms.length, att, pct: R.pct(att, ms.length) };
  };
  R.clubAttendance = (cid = R.cid(), year = R.year()) => {
    const ms = R.clubMeetings(cid, year); if (!ms.length) return 0;
    const act = R.activeMembers(cid).length || 1;
    return Math.round(R.sum(ms, x => (x.attendees || []).length) / ms.length / act * 100);
  };
  R.yearTx = (cid = R.cid(), year = R.year()) => R.byClub('transactions', cid).filter(t => R.inRY(t.date, year));
  R.memberDues = (memberId, year = R.year()) => {
    const billed = R.sum(R.all('invoices').filter(i => i.memberId === memberId && i.year === year), i => i.amount);
    const paid = R.sum(R.all('transactions').filter(t => t.memberId === memberId && t.categoryId === 'cat4100' && t.type === 'income' && R.inRY(t.date, year)), t => t.amount);
    return { billed, paid, balance: billed - paid };
  };
  R.accountBalance = acc => acc.opening + R.sum(R.all('transactions').filter(t => t.accountId === acc.id), t => t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : -t.amount) + R.sum(R.all('transactions').filter(t => t.type === 'transfer' && t.toAccountId === acc.id), t => t.amount);
  R.clubCash = (cid = R.cid()) => R.sum(R.byClub('accounts', cid), R.accountBalance);
  R.trfGiving = (cid = R.cid(), year = R.year()) => R.sum(R.byClub('contributions', cid).filter(c => R.inRY(c.date, year)), c => c.amountUSD);
  R.memberTRFTotal = mid => R.sum(R.all('contributions').filter(c => c.memberId === mid), c => c.amountUSD) + R.num((R.get('members', mid) || {}).trfPrior);
  R.holder = (positionId, year = R.year()) => R.all('appointments').find(a => a.positionId === positionId && a.year === year);
  R.rolesOf = (memberId, year = R.year()) => R.all('appointments').filter(a => a.memberId === memberId && a.year === year).map(a => (R.get('positions', a.positionId) || {}).title).filter(Boolean);
  const statusColor = s => ({ Active: 'green', Prospect: 'blue', Proposed: 'violet', 'On leave': 'orange', Resigned: 'grey', Terminated: 'red' }[s] || 'grey');
  R.statusBadge = s => R.badge(s || '—', statusColor(s));

  /* ========== WELCOME / FIRST RUN ========== */
  R.modules.welcome = {
    title: 'Welcome', needsClub: false,
    render: () => `<div class="welcome">
      <div class="w-hero"><div class="w-logo">${R.wheel('#F7A81B', '#17458F')}</div><div><h1>Rotary Club Manager</h1>
      <p>One place to run your club and district: <b>members, leadership, year planner, attendance, dues &amp; accounting, Foundation giving, projects, documents and reports</b>. Built for Districts 9213 &amp; 9214 in Uganda — and ready for Rotary clubs anywhere.</p></div></div>
      <div class="grid3">
        <div class="card"><h3><i class="fa-solid fa-flask"></i> Practise with TEST clubs</h3><p>Creates 3 clearly marked TEST clubs (2 Rotary, 1 Rotaract) with members, meetings, dues, projects, giving and documents. They stay out of district totals and can be removed in one click.</p>${R.can('clubs') ? '<button class="btn primary" data-act="loadDemo">Create TEST clubs</button>' : ''}</div>
        <div class="card"><h3><i class="fa-solid fa-people-roof"></i> Register your real club</h3><p>Start fresh: register your club in District 9213, 9214 or any district, then add members.</p>${R.can('clubs') ? '<button class="btn gold" data-act="clubForm">Register a club</button>' : ''}</div>
        <div class="card"><h3><i class="fa-solid fa-cloud"></i> Share with your club &amp; district</h3><p>${R.mode === 'cloud' ? 'You are connected to the cloud: everyone with access sees the same live data.' : 'Right now data is saved on this device. Connect a free Supabase database to give officers their own logins and live shared data.'}</p><a class="btn" href="#/settings/cloud">Cloud setup</a></div>
        <div class="card"><h3><i class="fa-solid fa-file-image"></i> Share the flyer</h3><p>A printable two-sided handbill explaining the Club Manager, with a QR code and a 5-step quick-start guide.</p><a class="btn gold" href="flyer.html" target="_blank">Open the flyer</a> <a class="btn" href="Rotary-Club-Manager-Flyer.pdf" download>Download PDF</a></div>
      </div>
      <div class="card"><h3>What you can do</h3><div class="feature-grid">
        ${[['calendar-days', 'Year planner', 'The full Rotary annual cycle pre-loaded: theme months, RI deadlines, PETS, assemblies, conference. Generate club meetings and export to Google/Outlook calendars.'],
        ['users', 'Member registration', 'Prospect → proposed → active pipeline, classifications, contacts, RI IDs, birthdays, CSV import/export.'],
        ['sitemap', 'Custom organograms', 'Club and district leadership charts per Rotary year, with standard Rotary roles you can rename, add or re-arrange.'],
        ['clipboard-user', 'Meetings & attendance', 'Record meetings, attendance, make-ups, guests and minutes. Attendance % per member and club.'],
        ['coins', 'Dues & accounting', 'Bill dues, record payments (cash, bank, MTN MoMo, Airtel Money), receipts, chart of accounts, budget vs actual.'],
        ['hand-holding-heart', 'Foundation giving', 'Track Annual Fund, PolioPlus and Endowment gifts, Paul Harris Fellow progress and EREY.'],
        ['diagram-project', 'Projects', 'Areas of Focus, grants, budgets, beneficiaries and volunteer hours.'],
        ['folder-open', 'Documents', 'Store constitutions, minutes, receipts and grant files; generate agendas, certificates and letters.'],
        ['chart-pie', 'Reports', 'Monthly report to the AG/district, financial statements, dues status, giving and district roll-ups.']].map(([i, t, d]) => `<div class="feat"><i class="fa-solid fa-${i}"></i><div><b>${t}</b><p>${d}</p></div></div>`).join('')}
      </div></div></div>`
  };
  R.act.loadDemo = () => {
    if (R.state.clubs.some(c => c.sample)) return R.toast('TEST clubs already exist. Remove them first (Settings → Backup & data) to recreate.', 'err');
    R.seedDemo(); R.toast('TEST clubs created — explore freely'); location.hash = '#/dashboard'; R.render();
  };

  /* ========== DASHBOARD ========== */
  R.modules.dashboard = {
    title: 'Dashboard',
    render: () => {
      const c = R.club(), y = R.year(), cur = R.cur();
      const act = R.activeMembers(), all = R.byClub('members');
      const newM = all.filter(m => R.inRY(m.joinDate, y)).length;
      const left = all.filter(m => ['Resigned', 'Terminated'].includes(m.status) && R.inRY(m.leftDate, y)).length;
      const inv = R.byClub('invoices').filter(i => i.year === y), billed = R.sum(inv, i => i.amount);
      const tx = R.yearTx(), duesPaid = R.sum(tx.filter(t => t.categoryId === 'cat4100' && t.type === 'income'), t => t.amount);
      const inc = R.sum(tx.filter(t => t.type === 'income'), t => t.amount), exp = R.sum(tx.filter(t => t.type === 'expense'), t => t.amount);
      const today = R.today(), soon = R.addDays(today, 21);
      const evs = R.all('events').filter(e => (e.clubId === c.id || (!e.clubId && (e.districtId === c.districtId || !e.districtId))) && e.date >= today && e.date <= soon && e.cat !== 'theme').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
      const tasks = R.byClub('tasks').filter(t => t.status !== 'Done').sort((a, b) => (a.due || '9').localeCompare(b.due || '9')).slice(0, 6);
      const mm = String(new Date().getMonth() + 1).padStart(2, '0');
      const bdays = act.filter(m => m.dob && m.dob.slice(5, 7) === mm).sort((a, b) => a.dob.slice(8).localeCompare(b.dob.slice(8)));
      const owing = act.map(m => ({ m, d: R.memberDues(m.id) })).filter(x => x.d.balance > 0).sort((a, b) => b.d.balance - a.d.balance).slice(0, 6);
      const months = R.MONTHS.map((lbl, i) => { const mo = (i + 6) % 12 + 1, yr = i < 6 ? R.ryStart(y) : R.ryStart(y) + 1, p = `${yr}-${String(mo).padStart(2, '0')}`; const t = tx.filter(x => x.date.startsWith(p)); return { label: lbl, a: R.sum(t.filter(x => x.type === 'income'), x => x.amount), b: R.sum(t.filter(x => x.type === 'expense'), x => x.amount) }; });
      const projects = R.byClub('projects').filter(p => p.status === 'In progress' || p.status === 'Planned');
      const theme = R.cycleFor(y).find(e => e.cat === 'theme' && e.date.slice(0, 7) === today.slice(0, 7));
      return `${R.head(`${E(c.name)}`, `${E(c.type)} · District ${E((R.district() || {}).number || '—')} · Rotary year ${y}${theme ? ' · <b>' + E(theme.title.replace('Theme month: ', '')) + '</b>' : ''}`,
        R.W(`<button class="btn primary" data-act="memberForm"><i class="fa-solid fa-user-plus"></i> Add member</button><button class="btn" data-act="meetingForm"><i class="fa-solid fa-clipboard-check"></i> Record meeting</button><button class="btn" data-act="txForm" data-type="income"><i class="fa-solid fa-plus"></i> Record payment</button>`))}
      ${R.backupDue && R.backupDue() ? `<div class="note backup-note"><i class="fa-solid fa-shield-halved"></i> <b>Weekly backup due.</b> ${R.prefs.lastBackup ? 'Last backup on this device: ' + R.fmtDate(R.prefs.lastBackup.slice(0, 10)) + '.' : 'No backup has been downloaded on this device yet.'} Keep a copy off-line in case anything goes wrong. <button class="btn sm primary" data-act="exportAll"><i class="fa-solid fa-download"></i> Download backup now</button></div>` : ''}
      <div class="kpis">
        ${R.kpi('users', 'Active members', act.length, `${newM} new · ${left} left this year`, 'royal', '#/members')}
        ${R.kpi('clipboard-check', 'Average attendance', R.clubAttendance() + '%', `${R.clubMeetings().length} meetings this year`, 'cranberry', '#/meetings')}
        ${R.kpi('coins', 'Dues collected', R.pct(duesPaid, billed) + '%', `${R.money(duesPaid)} of ${R.money(billed)}`, 'gold', '#/finance/dues')}
        ${R.kpi('building-columns', 'Cash & bank', R.money(R.clubCash()), `Income ${R.money(inc)} · Spent ${R.money(exp)}`, 'sky', '#/finance')}
        ${R.kpi('hand-holding-heart', 'Foundation giving', R.usd(R.trfGiving()), 'this Rotary year (USD)', 'cardinal', '#/finance/giving')}
        ${R.kpi('diagram-project', 'Active projects', projects.length, `${R.byClub('projects').length} total`, 'grass', '#/projects')}
      </div>
      <div class="grid2">
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-calendar-days"></i> Coming up (3 weeks)</h3><a href="#/planner">Planner →</a></div>
          ${evs.length ? `<ul class="agenda">${evs.map(e => `<li><span class="dot" style="background:${(R.EVENT_CATS[e.cat] || R.EVENT_CATS.other)[1]}"></span><b>${R.fmtShort(e.date)}</b> ${E(e.title)}</li>`).join('')}</ul>` : '<p class="muted">Nothing scheduled. Open the planner to load the Rotary annual cycle.</p>'}</div>
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-list-check"></i> Open tasks</h3><a href="#/operations">All tasks →</a></div>
          ${tasks.length ? `<ul class="agenda">${tasks.map(t => `<li><span class="dot" style="background:${t.due && t.due < today ? 'var(--cardinal)' : 'var(--gold)'}"></span><b>${t.due ? R.fmtShort(t.due) : '—'}</b> ${E(t.title)} <small class="muted">${E(R.memberName(t.assigneeId))}</small></li>`).join('')}</ul>` : '<p class="muted">No open tasks.</p>'}</div>
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-chart-column"></i> Income vs spending (${y})</h3><span class="legend"><i class="lg a"></i>Income <i class="lg b"></i>Spending</span></div>${R.bars(months, v => R.money(v))}</div>
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-triangle-exclamation"></i> Dues outstanding</h3><a href="#/finance/dues">Dues →</a></div>
          ${owing.length ? R.table({ rows: owing, cols: [{ label: 'Member', f: x => E(x.m.firstName + ' ' + x.m.lastName) }, { label: 'Balance', num: 1, f: x => R.money(x.d.balance) }] }) : '<p class="muted">Everyone is up to date — or no dues have been billed yet.</p>'}</div>
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-cake-candles"></i> Birthdays this month</h3></div>
          ${bdays.length ? `<ul class="agenda">${bdays.map(m => `<li><span class="dot" style="background:var(--cranberry)"></span><b>${R.fmtShort(new Date().getFullYear() + m.dob.slice(4))}</b> ${E(m.firstName + ' ' + m.lastName)}</li>`).join('')}</ul>` : '<p class="muted">No birthdays recorded this month.</p>'}</div>
        <div class="card"><div class="card-h"><h3><i class="fa-solid fa-people-group"></i> Membership mix</h3><a href="#/reports/membership">Report →</a></div>${mix(act)}</div>
      </div>`;
    }
  };
  function mix(act) {
    const g = k => { const o = {}; act.forEach(m => { const v = m[k] || 'Not recorded'; o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const ages = act.map(m => R.age(m.dob)).filter(a => a !== null);
    const row = (l, n) => `<div class="mix-row"><span>${E(l)}</span>${R.progress(n, act.length || 1, 'azure')}<b>${n}</b></div>`;
    return `<div class="mix"><h4>Gender</h4>${g('gender').map(([l, n]) => row(l, n)).join('')}<h4>Membership type</h4>${g('memberType').map(([l, n]) => row(l, n)).join('')}
      <p class="muted small">Average age: ${ages.length ? Math.round(R.sum(ages, a => a) / ages.length) : '—'} · Under 40: ${ages.filter(a => a < 40).length}</p></div>`;
  }

  /* ========== CLUBS (multi-club registration) ========== */
  const clubFields = () => [
    { type: 'section', label: 'Club identity' },
    { k: 'name', label: 'Club name', req: 1, ph: 'Rotary Club of …' }, { k: 'type', label: 'Club type', type: 'select', options: R.CLUB_TYPES, req: 1, def: 'Rotary club' },
    { k: 'districtId', label: 'District', type: 'select', req: 1, options: () => R.state.districts.map(d => [d.id, 'District ' + d.number + ' – ' + d.country]) },
    { k: 'clubNumber', label: 'RI club ID number', ph: 'From My Rotary' }, { k: 'charterDate', label: 'Charter date', type: 'date' },
    { k: 'area', label: 'Area / AG group', ph: 'e.g. Area 4' }, { k: 'sponsorClubId', label: 'Sponsor club (for Rotaract, Interact, satellite, RCC)', type: 'select', options: () => R.state.clubs.map(c => [c.id, c.name]) },
    { type: 'section', label: 'Meetings' },
    { k: 'meetingDay', label: 'Meeting day', type: 'select', options: R.DAYS }, { k: 'meetingTime', label: 'Time', type: 'time' },
    { k: 'frequency', label: 'Frequency', type: 'select', options: R.FREQ, def: 'weekly' }, { k: 'venue', label: 'Venue / online link' },
    { type: 'section', label: 'Money' },
    { k: 'currency', label: 'Currency', type: 'select', options: R.CURRENCIES, def: 'UGX', blank: false }, { k: 'duesAmount', label: 'Annual club dues per member', type: 'number', min: 0 },
    { k: 'duesPeriod', label: 'Billing', type: 'select', options: R.DUES_PERIODS, def: 'semiannual' }, { k: 'admissionFee', label: 'Admission / induction fee', type: 'number', min: 0 },
    { type: 'section', label: 'Contacts' },
    { k: 'email', label: 'Club email', type: 'email' }, { k: 'phone', label: 'Club phone', type: 'tel' }, { k: 'website', label: 'Website / social page' }, { k: 'address', label: 'Postal address' },
    { k: 'status', label: 'Status', type: 'select', options: ['Active', 'Chartering', 'Suspended', 'Terminated'], def: 'Active' }
  ];
  R.act.clubForm = d => {
    const c = R.get('clubs', d.id) || {};
    R.openForm({ title: c.id ? 'Edit club' : 'Register a club', wide: 1, col: 'clubs', fields: clubFields(), values: c, onSave: v => {
      const o = R.upsert('clubs', Object.assign(c, v)); R.setupClub(o);
      if (!c.createdAt || !R.prefs.activeClubId) { R.prefs.activeClubId = o.id; R.savePrefs(); }
      R.toast(c.id ? 'Club saved' : 'Club registered — default accounts and leadership roles created');
    } });
  };
  R.act.useClub = d => { R.prefs.activeClubId = d.id; R.savePrefs(); location.hash = '#/dashboard'; R.render(); };
  R.act.delClub = d => { const c = R.get('clubs', d.id);
    const money = R.MONEY.reduce((n, col) => n + R.byClubAll(col, c.id).filter(x => !x.sample).length, 0);
    if (money && !c.sample) return R.modal({ title: 'This club has financial records', body: `<p><b>${E(c.name)}</b> has ${money} payment, charge or gift records. Financial records are never deleted, so the club can’t be removed.</p><p>If the club has closed, edit it and set its <b>Status</b> to “Terminated”. Its history stays available for audits and district reports.</p>`, actions: [{ label: 'Close' }, { label: 'Edit club', cls: 'primary', onClick: () => { setTimeout(() => R.act.clubForm({ id: c.id }), 10); } }] });
    R.confirm(`Delete <b>${E(c.name)}</b> and ALL its members, meetings, money records and documents? This cannot be undone.`, () => {
    R.COLS.forEach(col => { if (col !== 'clubs' && col !== 'audit') R.all(col).filter(x => x.clubId === c.id).forEach(x => R.remove(col, x.id, { noAudit: true })); });
    R.remove('clubs', c.id); if (R.prefs.activeClubId === c.id) { R.prefs.activeClubId = (R.state.clubs[0] || {}).id; R.savePrefs(); } R.render(); }); };
  R.modules.clubs = {
    title: 'Clubs', needsClub: false,
    render: () => {
      const rows = R.state.clubs.slice().sort((a, b) => a.name.localeCompare(b.name));
      return `${R.head('Clubs', 'Every club you manage — Rotary, Rotaract, Interact, satellite clubs and Rotary Community Corps.', R.can('clubs') ? '<button class="btn primary" data-act="clubForm"><i class="fa-solid fa-plus"></i> Register club</button>' : '')}
      ${R.filterBox('#clubsT', 'Search clubs…')}
      ${R.table({ id: 'clubsT', rows, empty: 'No clubs registered yet.', cols: [
        { label: 'Club', f: c => `<b>${E(c.name)}</b>${c.id === R.cid() ? ' ' + R.badge('current', 'gold') : ''}${c.sample ? ' <span class="badge b-test">TEST</span>' : ''}<br><small class="muted">${E(c.type)}${c.clubNumber ? ' · ID ' + E(c.clubNumber) : ''}</small>` },
        { label: 'District', f: c => 'D' + E((R.get('districts', c.districtId) || {}).number || '—') + (c.area ? `<br><small class="muted">${E(c.area)}</small>` : '') },
        { label: 'Members', num: 1, f: c => R.activeMembers(c.id).length },
        { label: 'Meets', f: c => `${E(c.meetingDay || '—')} ${E(c.meetingTime || '')}<br><small class="muted">${E(c.venue || '')}</small>` },
        { label: 'Status', f: c => R.badge(c.status || 'Active', c.status === 'Active' || !c.status ? 'green' : 'orange') }],
        actions: c => `<button class="icon-btn" title="Open" data-act="useClub" data-id="${c.id}"><i class="fa-solid fa-arrow-right-to-bracket"></i></button>${R.W(`<button class="icon-btn" title="Edit" data-act="clubForm" data-id="${c.id}"><i class="fa-solid fa-pen"></i></button>`)}${R.can('clubs') && R.can('delete') ? `<button class="icon-btn danger" title="Delete" data-act="delClub" data-id="${c.id}"><i class="fa-solid fa-trash"></i></button>` : ''}` })}`;
    }
  };

  /* ========== DISTRICTS ========== */
  const distFields = [{ k: 'number', label: 'District number', req: 1, ph: 'e.g. 9213' }, { k: 'country', label: 'Country / countries', req: 1 }, { k: 'region', label: 'Region' },
    { k: 'governor', label: 'District Governor (current)' }, { k: 'governorYear', label: 'Governor’s Rotary year', type: 'select', options: () => R.ryList() }, { k: 'website', label: 'Website' }, { k: 'notes', label: 'Notes', type: 'textarea' }];
  R.act.distForm = d => { const o = R.get('districts', d.id) || {}; R.openForm({ title: o.id ? 'Edit district' : 'Add district', col: 'districts', fields: distFields, values: o, onSave: v => { if (!o.id) { const cand = 'd' + v.number.replace(/\D/g, ''); o.id = cand.length > 1 && !R.get('districts', cand) ? cand : R.uid(); } o.name = 'Rotary International District ' + v.number; R.upsert('districts', Object.assign(o, v)); } }); };
  R.modules.districts = {
    title: 'Districts', needsClub: false,
    render: () => {
      const y = R.year();
      return `${R.head('Districts', 'District roll-up of every club you can see. Pre-loaded with Uganda’s Districts 9213 and 9214 — add any district in the world.', R.can('super') ? '<button class="btn primary" data-act="distForm"><i class="fa-solid fa-plus"></i> Add district</button>' : '')}
      ${R.state.districts.map(d => {
        const allCs = R.state.clubs.filter(c => c.districtId === d.id), cs = allCs.filter(c => !c.sample), testN = allCs.length - cs.length;
        const mem = R.sum(cs, c => R.activeMembers(c.id).length), give = R.sum(cs, c => R.trfGiving(c.id, y));
        const billed = R.sum(R.all('invoices').filter(i => cs.some(c => c.id === i.clubId) && i.year === y), i => i.amount);
        const paid = R.sum(R.all('transactions').filter(t => cs.some(c => c.id === t.clubId) && t.categoryId === 'cat4100' && R.inRY(t.date, y)), t => t.amount);
        const proj = R.all('projects').filter(p => cs.some(c => c.id === p.clubId));
        return `<div class="card district-card"><div class="card-h"><h2><i class="fa-solid fa-map-location-dot"></i> District ${E(d.number)} <small class="muted">${E(d.country)}</small></h2>
          <div>${R.can('super') || (R.can('admin') && R.roleRow && R.roleRow.district_id === d.id) ? `<button class="btn sm" data-act="distForm" data-id="${d.id}"><i class="fa-solid fa-pen"></i> Edit</button>` : ''} <a class="btn sm" href="#/leadership/district/${d.id}"><i class="fa-solid fa-sitemap"></i> District organogram</a> <a class="btn sm" href="#/reports/district/${d.id}"><i class="fa-solid fa-file-lines"></i> Consolidated report</a></div></div>
          <p class="muted">Governor ${y}: <b>${E(d.governor || '—')}</b>${d.notes ? ' · ' + E(d.notes) : ''}</p>
          <div class="kpis small">${R.kpi('people-roof', 'Clubs', cs.length)}${R.kpi('users', 'Active members', mem, '', 'cranberry')}${R.kpi('coins', 'Dues collected', R.pct(paid, billed) + '%', '', 'gold')}${R.kpi('hand-holding-heart', 'Foundation giving', R.usd(give), y, 'cardinal')}${R.kpi('diagram-project', 'Projects', proj.length, `${R.sum(proj, p => R.num(p.beneficiaries)).toLocaleString()} beneficiaries`, 'grass')}</div>
          ${testN ? `<p class="muted small"><i class="fa-solid fa-flask"></i> ${testN} TEST club(s) are listed below but left out of the totals above.</p>` : ''}
          ${R.table({ rows: allCs, empty: 'No clubs in this district yet.', cols: [{ label: 'Club', f: c => `<a href="#" data-act="useClub" data-id="${c.id}">${E(c.name)}</a>${c.sample ? ' <span class="badge b-test">TEST</span>' : ''}` }, { label: 'Area', k: 'area' }, { label: 'Type', k: 'type' },
            { label: 'Members', num: 1, f: c => R.activeMembers(c.id).length }, { label: 'Attendance', num: 1, f: c => R.clubAttendance(c.id, y) + '%' }, { label: 'Giving (USD)', num: 1, f: c => R.usd(R.trfGiving(c.id, y)) }, { label: 'Projects', num: 1, f: c => R.all('projects').filter(p => p.clubId === c.id).length }] })}</div>`;
      }).join('')}`;
    }
  };

  /* ========== MEMBERS ========== */
  const memberFields = () => [
    { type: 'section', label: 'Personal details' },
    { k: 'firstName', label: 'First name', req: 1 }, { k: 'lastName', label: 'Last name', req: 1 }, { k: 'otherNames', label: 'Other names' },
    { k: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Prefer not to say'] }, { k: 'dob', label: 'Date of birth', type: 'date' }, { k: 'nationalId', label: 'National ID / passport no.' },
    { type: 'section', label: 'Contacts' },
    { k: 'phone', label: 'Phone (WhatsApp)', type: 'tel', ph: '+2567…' }, { k: 'email', label: 'Email', type: 'email' }, { k: 'address', label: 'Home / work address' },
    { k: 'emergencyName', label: 'Emergency contact name' }, { k: 'emergencyPhone', label: 'Emergency contact phone', type: 'tel' }, { k: 'spouse', label: 'Spouse / partner name' },
    { type: 'section', label: 'Profession' },
    { k: 'classification', label: 'Classification', req: 1, ph: 'e.g. Banking – Retail', list: () => [...new Set(R.all('members').map(m => m.classification).filter(Boolean))] },
    { k: 'profession', label: 'Profession / job title' }, { k: 'employer', label: 'Employer / business' },
    { type: 'section', label: 'Rotary membership' },
    { k: 'status', label: 'Status', type: 'select', options: R.MEMBER_STATUS, def: 'Active', blank: false }, { k: 'memberType', label: 'Membership type', type: 'select', options: R.MEMBER_TYPES, def: 'Active', blank: false },
    { k: 'joinDate', label: 'Date joined / inducted', type: 'date' }, { k: 'riId', label: 'RI member ID' },
    { k: 'proposerId', label: 'Proposed by', type: 'select', options: () => R.memberOpts() }, { k: 'mentorId', label: 'Mentor', type: 'select', options: () => R.memberOpts() },
    { k: 'phf', label: 'Paul Harris recognition', type: 'select', options: ['', 'PHF', 'PHF+1', 'PHF+2', 'PHF+3', 'PHF+4', 'PHF+5', 'PHF+6', 'PHF+7', 'PHF+8', 'Major Donor', 'Arch Klumph Society'] },
    { k: 'trfPrior', label: 'Foundation giving before using this app (USD)', type: 'number', min: 0, help: 'Used for Paul Harris Fellow progress.' },
    { k: 'otherClubs', label: 'Other Rotary/Rotaract membership', ph: 'e.g. dual Rotaract member' }, { k: 'leftDate', label: 'Date left (if resigned/terminated)', type: 'date' },
    { k: 'skills', label: 'Skills & interests', type: 'textarea', ph: 'Skills to offer projects, fellowships, languages…' }, { k: 'notes', label: 'Notes', type: 'textarea' },
    { type: 'section', label: 'Data protection & consent (Uganda DPPA 2019)' },
    { k: 'consentDate', label: 'Date consent was given', type: 'date', help: 'Record when the member agreed to the club’s privacy notice.' },
    { k: 'consentMethod', label: 'How consent was given', type: 'select', options: ['Signed consent form', 'Email / WhatsApp message', 'Online form', 'Verbal at a meeting (minuted)'] },
    { k: 'consentScopes', label: 'The member agrees to', type: 'checks', options: R.CONSENT_SCOPES }
  ];
  R.act.memberForm = d => {
    const m = R.get('members', d.id) || { clubId: R.cid(), status: d.status || 'Active', joinDate: R.today() };
    R.openForm({ title: m.id ? 'Edit member' : 'Register a member', wide: 1, col: 'members', fields: memberFields(), values: m, onSave: v => {
      const was = m.status; R.upsert('members', Object.assign(m, v));
      if (was !== v.status && ['Resigned', 'Terminated'].includes(v.status) && !v.leftDate) { m.leftDate = R.today(); R.upsert('members', m, { noAudit: true }); }
      R.toast('Member saved');
    } });
  };
  R.act.delMember = d => {
    const m = R.get('members', d.id);
    const linked = R.MONEY.reduce((n, col) => n + (R.state[col] || []).filter(x => x.memberId === m.id).length, 0) + R.all('meetings').filter(x => (x.attendees || []).includes(m.id)).length;
    if (linked && !m.sample) return R.modal({ title: 'Keep this member’s history', body: `<p><b>${E(m.firstName + ' ' + m.lastName)}</b> is linked to ${linked} payments, gifts or meeting records, so deleting would break the books and attendance history.</p><ul><li>If they left the club, set their status to <b>Resigned</b> or <b>Terminated</b>.</li><li>If they asked for their personal data to be removed (Data Protection and Privacy Act), use <b>Erase personal data</b>: their name and contacts are removed but the money records stay balanced.</li></ul>`,
      actions: [{ label: 'Cancel' }, { label: '<i class="fa-solid fa-user-slash"></i> Erase personal data…', cls: 'danger', onClick: () => { setTimeout(() => R.act.memberErase({ id: m.id }), 10); } }, { label: 'Edit status', cls: 'primary', onClick: () => { setTimeout(() => R.act.memberForm({ id: m.id }), 10); } }] });
    R.confirm(`Delete <b>${E(m.firstName + ' ' + m.lastName)}</b>? They have no payments or attendance yet, so nothing else is affected.`, () => { R.remove('members', m.id); R.render(); });
  };
  R.act.memberView = d => {
    const m = R.get('members', d.id); if (!m) return; const y = R.year();
    const at = R.attendance(m.id), du = R.memberDues(m.id), trf = R.memberTRFTotal(m.id), roles = R.rolesOf(m.id);
    const pays = R.all('transactions').filter(t => t.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
    const gifts = R.all('contributions').filter(c => c.memberId === m.id).sort((a, b) => b.date.localeCompare(a.date));
    const nextPHF = Math.floor(trf / 1000) * 1000 + 1000;
    const wa = m.phone ? `https://wa.me/${m.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Dear ${m.firstName}, greetings from ${R.club().name}. `)}` : '';
    R.modal({ title: `<i class="fa-solid fa-id-card"></i> ${E(m.firstName + ' ' + m.lastName)}`, wide: 1, body: `<div class="profile">
      <div class="p-side"><div class="avatar xl">${R.initials(m.firstName + ' ' + m.lastName)}</div>${R.statusBadge(m.status)} ${R.badge(m.memberType || 'Active', 'blue')}
        <p><b>${E(m.classification || '')}</b><br><span class="muted">${E([m.profession, m.employer].filter(Boolean).join(', '))}</span></p>
        <p>${m.phone ? `<i class="fa-solid fa-phone"></i> ${E(m.phone)}<br>` : ''}${m.email ? `<i class="fa-solid fa-envelope"></i> ${E(m.email)}` : ''}</p>
        ${wa ? `<a class="btn sm" target="_blank" rel="noopener" href="${wa}"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : ''}
        <p class="muted small">Joined ${R.fmtDate(m.joinDate) || '—'}${m.riId ? '<br>RI ID ' + E(m.riId) : ''}${m.dob ? '<br>Birthday ' + R.fmtShort(m.dob) : ''}${m.proposerId ? '<br>Proposed by ' + E(R.memberName(m.proposerId)) : ''}${m.nationalId ? '<br>ID no. ' + E(R.can('delete') ? m.nationalId : m.nationalId.replace(/.(?=.{3})/g, '•')) : ''}</p>
        <p class="small">${m.consentDate ? `<span class="badge b-green"><i class="fa-solid fa-user-shield"></i> Consent ${R.fmtDate(m.consentDate)}</span>` : m.erasedAt ? '<span class="badge b-grey">Personal data erased</span>' : '<span class="badge b-orange"><i class="fa-solid fa-triangle-exclamation"></i> No consent recorded</span>'}</p></div>
      <div class="p-main"><div class="kpis small">${R.kpi('clipboard-check', 'Attendance ' + y, at.pct + '%', `${at.att} of ${at.held}`, 'cranberry')}${R.kpi('coins', 'Dues balance', R.money(du.balance), `Paid ${R.money(du.paid)} of ${R.money(du.billed)}`, du.balance > 0 ? 'orange' : 'grass')}${R.kpi('hand-holding-heart', 'Foundation total', R.usd(trf), m.phf || 'Not yet PHF', 'gold')}</div>
        <p><b>Paul Harris progress:</b> ${R.usd(trf % 1000)} of US$1,000 towards the next recognition (${R.usd(nextPHF)} total) ${R.progress(trf % 1000, 1000)}</p>
        <p><b>Roles ${y}:</b> ${roles.length ? roles.map(r => R.badge(r, 'gold')).join(' ') : '<span class="muted">none</span>'}</p>
        <h4>Recent payments</h4>${R.table({ rows: pays, empty: 'No payments recorded.', cols: [{ label: 'Date', f: t => R.fmtDate(t.date) }, { label: 'For', f: t => E((R.get('categories', t.categoryId) || {}).name || t.description) }, { label: 'Method', k: 'method' }, { label: 'Amount', num: 1, f: t => R.money(t.amount) }] })}
        <h4>Foundation gifts</h4>${R.table({ rows: gifts, empty: 'No Foundation gifts recorded.', cols: [{ label: 'Date', f: c => R.fmtDate(c.date) }, { label: 'Fund', k: 'fund' }, { label: 'USD', num: 1, f: c => R.usd(c.amountUSD) }] })}
        ${m.skills ? `<h4>Skills &amp; interests</h4><p>${E(m.skills)}</p>` : ''}${m.notes ? `<h4>Notes</h4><p>${E(m.notes)}</p>` : ''}</div></div>`,
      actions: [...(R.can('delete') ? [{ label: '<i class="fa-solid fa-user-slash"></i> Erase data', cls: 'danger', onClick: () => { setTimeout(() => R.act.memberErase({ id: m.id }), 10); } }] : []), ...(R.can('write') ? [{ label: '<i class="fa-solid fa-file-export"></i> Data report', onClick: () => { R.act.memberExport({ id: m.id }); return false; } }] : []), { label: '<i class="fa-solid fa-file-invoice"></i> Statement', onClick: () => { R.act.memberStatement({ id: m.id }); return false; } }, ...(R.can('write') ? [{ label: '<i class="fa-solid fa-pen"></i> Edit', cls: 'primary', onClick: () => { setTimeout(() => R.act.memberForm({ id: m.id }), 10); } }] : [])]
    });
  };
  /* ---------- data-protection: subject access report and erasure ---------- */
  R.act.memberExport = d => {
    const m = R.get('members', d.id), name = m.firstName + ' ' + m.lastName;
    const pays = (R.state.transactions || []).filter(t => t.memberId === m.id), gifts = (R.state.contributions || []).filter(g => g.memberId === m.id), inv = (R.state.invoices || []).filter(i => i.memberId === m.id);
    const meets = R.all('meetings').filter(x => (x.attendees || []).includes(m.id)).length, roles = R.all('appointments').filter(a => a.memberId === m.id).map(a => `${(R.get('positions', a.positionId) || {}).title} (${a.year})`);
    const skip = ['id', 'clubId', 'history', 'updatedAt', 'createdAt', 'updatedBy', 'sample'];
    const rows = Object.entries(m).filter(([k, v]) => !skip.includes(k) && v !== '' && v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => `<tr><th>${E(k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()))}</th><td>${E(Array.isArray(v) ? v.join(', ') : k.endsWith('Id') && R.memberName(v) ? R.memberName(v) : v)}</td></tr>`).join('');
    R.printDoc('Personal data held — ' + name, `<p>Prepared on ${R.fmtDate(R.today())} in response to a request under the Data Protection and Privacy Act, 2019.</p><h3>Personal details</h3><table class="kv">${rows}</table>
      <h3>Club activity</h3><table class="kv"><tr><th>Meetings attended (recorded)</th><td>${meets}</td></tr><tr><th>Leadership roles</th><td>${E(roles.join('; ') || '—')}</td></tr><tr><th>Charges billed</th><td>${inv.length} (${R.money(R.sum(inv, i => i.amount))})</td></tr><tr><th>Payments recorded</th><td>${pays.length} (${R.money(R.sum(pays.filter(p => p.status !== 'void'), p => p.amount))})</td></tr><tr><th>Foundation gifts</th><td>${gifts.length} (${R.usd(R.sum(gifts.filter(g => g.status !== 'void'), g => g.amountUSD))})</td></tr></table>
      <p class="muted small">Who can see this data: club officers with a role in this app, the district (summaries only) and Rotary International. To correct or erase it, contact the Club Secretary.</p>`);
    R.download(`personal-data-${name.replace(/\W+/g, '-')}.json`, JSON.stringify({ member: m, charges: inv, payments: pays, foundationGifts: gifts, rolesHeld: roles, meetingsAttended: meets }, null, 2), 'application/json');
    R.log('Exported personal data', name, m.clubId);
  };
  R.act.memberErase = d => {
    const m = R.get('members', d.id);
    R.openForm({ title: 'Erase personal data', col: 'members', values: m, saveLabel: 'Erase permanently', fields: [{ k: 'erasedReason', label: 'Reason / request reference', req: 1, type: 'textarea', ph: 'e.g. Written request from member dated …' }],
      extra: `<div class="note"><b>This cannot be undone.</b> Name, phone, email, address, date of birth, ID number, emergency contacts, skills and notes for <b>${E(m.firstName + ' ' + m.lastName)}</b> will be permanently removed. Money records, attendance counts and Foundation totals stay so the books still balance, linked to “Erased member”.</div>`,
      onSave: v => {
        const tag = 'Erased member ' + m.id.slice(-4).toUpperCase();
        ['otherNames', 'gender', 'dob', 'nationalId', 'phone', 'email', 'address', 'emergencyName', 'emergencyPhone', 'spouse', 'profession', 'employer', 'skills', 'notes', 'riId', 'consentScopes', 'otherClubs', 'history'].forEach(k => delete m[k]);
        Object.assign(m, { firstName: 'Erased', lastName: 'member ' + m.id.slice(-4).toUpperCase(), classification: '—', status: ['Active', 'On leave', 'Prospect', 'Proposed'].includes(m.status) ? 'Resigned' : m.status, leftDate: m.leftDate || R.today(), erasedAt: new Date().toISOString(), erasedBy: R.user ? R.user.email : 'This device', erasedReason: v.erasedReason });
        R.upsert('members', m, { noAudit: true }); R.log('Erased personal data', tag + ' — ' + v.erasedReason, m.clubId); R.toast('Personal data erased');
      } });
  };
  R.act.memberCSV = () => {
    const ms = R.byClub('members'); const f = memberFields().filter(x => x.k);
    R.csv(`members-${R.club().name}.csv`, [f.map(x => x.label), ...ms.map(m => f.map(x => x.type === 'select' && x.k.endsWith('Id') ? R.memberName(m[x.k]) : m[x.k] ?? ''))]);
  };
  R.act.memberImport = () => {
    R.modal({ title: 'Import members from CSV / Excel', body: `<p>Save your spreadsheet as <b>CSV</b>. The first row must be headings. Recognised headings: <code>First name, Last name, Gender, Phone, Email, Classification, Profession, Employer, Status, Membership type, Date joined, Date of birth, RI member ID</code>.</p>
      <p><button class="btn sm" data-act="memberTemplate"><i class="fa-solid fa-download"></i> Download a template</button></p><input type="file" id="csvIn" accept=".csv,text/csv">`,
      actions: [{ label: 'Cancel' }, { label: 'Import', cls: 'primary', onClick: async m => {
        const f = m.querySelector('#csvIn').files[0]; if (!f) { R.toast('Choose a CSV file', 'err'); return false; }
        const rows = R.parseCSV(await f.text()); const h = rows.shift().map(x => x.trim().toLowerCase());
        const map = { 'first name': 'firstName', 'firstname': 'firstName', 'last name': 'lastName', 'surname': 'lastName', 'gender': 'gender', 'phone': 'phone', 'phone (whatsapp)': 'phone', 'email': 'email', 'classification': 'classification', 'profession': 'profession', 'profession / job title': 'profession', 'employer': 'employer', 'employer / business': 'employer', 'status': 'status', 'membership type': 'memberType', 'date joined': 'joinDate', 'date joined / inducted': 'joinDate', 'date of birth': 'dob', 'ri member id': 'riId' };
        const list = rows.map(r => { const o = { clubId: R.cid(), status: 'Active', memberType: 'Active' }; h.forEach((k, i) => { if (map[k] && r[i] !== undefined && r[i].trim()) o[map[k]] = r[i].trim(); }); return o; }).filter(o => o.firstName);
        list.forEach(o => { ['joinDate', 'dob'].forEach(k => { if (o[k] && !/^\d{4}-\d\d-\d\d$/.test(o[k])) { const d = new Date(o[k]); o[k] = isNaN(d) ? '' : R.iso(d); } }); });
        R.bulk('members', list); R.log('Imported members', list.length + ' members', R.cid()); R.toast(`Imported ${list.length} members`); R.render();
      } }] });
  };
  R.act.memberTemplate = () => R.csv('member-import-template.csv', [['First name', 'Last name', 'Gender', 'Phone', 'Email', 'Classification', 'Profession', 'Employer', 'Status', 'Membership type', 'Date joined', 'Date of birth', 'RI member ID'], ['Jane', 'Example', 'Female', '+256700000000', 'jane@example.com', 'Banking', 'Branch manager', 'Example Bank', 'Active', 'Active', '2024-07-15', '1985-04-20', '']]);
  R.modules.members = {
    title: 'Members',
    render: (status = 'Active') => {
      const all = R.byClub('members'); const counts = {}; all.forEach(m => counts[m.status] = (counts[m.status] || 0) + 1);
      const rows = all.filter(m => status === 'all' || m.status === status).sort((a, b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName));
      return `${R.head('Members', `${R.activeMembers().length} active members · register, track and manage your club’s people.`,
        `${R.W('<button class="btn primary" data-act="memberForm"><i class="fa-solid fa-user-plus"></i> Register member</button><button class="btn" data-act="memberImport"><i class="fa-solid fa-file-import"></i> Import</button>')}<button class="btn" data-act="memberCSV"><i class="fa-solid fa-file-csv"></i> Export</button>`)}
      ${(() => { const n = all.filter(m => R.isActive(m) && !m.consentDate).length; return n ? `<div class="note"><i class="fa-solid fa-user-shield"></i> <b>${n} active member(s)</b> have no data-protection consent recorded. Share the club’s privacy notice and record consent in each profile. <a href="#/settings/privacy">Privacy notice &amp; consent form →</a></div>` : ''; })()}
      <div class="pipeline">${['Prospect', 'Proposed', 'Active', 'On leave', 'Resigned', 'Terminated', 'all'].map(s => `<a href="#/members/${s}" class="pipe ${s === status ? 'on' : ''}"><b>${s === 'all' ? all.length : counts[s] || 0}</b><span>${s === 'all' ? 'Everyone' : s}</span></a>`).join('<i class="fa-solid fa-chevron-right pipe-sep"></i>')}</div>
      ${R.filterBox('#memT', 'Search by name, classification, phone…')}
      ${R.table({ id: 'memT', rows, empty: status === 'Prospect' ? 'No prospects. Add people you are inviting to join, then move them along the pipeline.' : 'No members in this list.', cols: [
        { label: 'Member', f: m => `<a href="#" data-act="memberView" data-id="${m.id}" class="m-name"><span class="avatar sm">${R.initials(m.firstName + ' ' + m.lastName)}</span><span><b>${E(m.firstName + ' ' + m.lastName)}</b><small>${E(R.rolesOf(m.id).join(', ') || m.memberType || '')}</small></span></a>` },
        { label: 'Classification', f: m => E(m.classification || '—') },
        { label: 'Contact', f: m => `${E(m.phone || '')}<br><small class="muted">${E(m.email || '')}</small>` },
        { label: 'Joined', f: m => R.fmtDate(m.joinDate) },
        { label: 'Attendance', num: 1, f: m => R.attendance(m.id).pct + '%' },
        { label: 'Dues bal.', num: 1, f: m => { const b = R.memberDues(m.id).balance; return b > 0 ? `<span class="neg">${R.money(b)}</span>` : R.money(b); } },
        { label: 'Status', f: m => R.statusBadge(m.status) + (R.isActive(m) && !m.consentDate ? ' <i class="fa-solid fa-user-shield" style="color:var(--orange)" title="No data-protection consent recorded"></i>' : '') }],
        actions: m => `<button class="icon-btn" title="Profile" data-act="memberView" data-id="${m.id}"><i class="fa-solid fa-id-card"></i></button>${R.W(`<button class="icon-btn" title="Edit" data-act="memberForm" data-id="${m.id}"><i class="fa-solid fa-pen"></i></button>`)}${R.D(`<button class="icon-btn danger" title="Delete" data-act="delMember" data-id="${m.id}"><i class="fa-solid fa-trash"></i></button>`)}` })}`;
    }
  };

  /* ========== LEADERSHIP & ORGANOGRAM ========== */
  const scopeItems = (scope, owner) => R.all('positions').filter(p => p.scope === scope && (scope === 'club' ? p.clubId === owner : p.districtId === owner)).sort((a, b) => (a.order || 0) - (b.order || 0));
  R.modules.leadership = {
    title: 'Leadership',
    render: (scope = 'club', ownerArg = '') => {
      const y = R.year(); const isD = scope === 'district';
      const owner = isD ? (ownerArg || (R.district() || {}).id) : R.cid();
      const ownerName = isD ? 'District ' + ((R.get('districts', owner) || {}).number || '') : R.club().name;
      const pos = scopeItems(scope, owner);
      const canEdit = isD ? (R.can('super') || (R.role === 'district_admin' && R.roleRow && R.roleRow.district_id === owner)) : R.can('write');
      const roots = pos.filter(p => !p.parentId || !pos.some(x => x.id === p.parentId));
      const node = p => { const h = R.holder(p.id, y); const kids = pos.filter(x => x.parentId === p.id);
        return `<li><div class="org-node g-${E((p.group || '').split(' ')[0].toLowerCase())}"><div class="on-title">${E(p.title)}</div><div class="on-name">${h ? E(h.memberId ? R.memberName(h.memberId) : h.name) : '<em>Vacant</em>'}</div>
          ${canEdit ? `<div class="on-acts"><button title="Assign" data-act="assignPos" data-id="${p.id}"><i class="fa-solid fa-user-check"></i></button><button title="Add role under this" data-act="posForm" data-parent="${p.id}" data-scope="${scope}" data-owner="${owner}"><i class="fa-solid fa-plus"></i></button><button title="Edit role" data-act="posForm" data-id="${p.id}"><i class="fa-solid fa-pen"></i></button></div>` : ''}</div>
          ${kids.length ? `<ul>${kids.map(node).join('')}</ul>` : ''}</li>`; };
      return `${R.head(`Leadership · ${E(ownerName)}`, `Organogram for Rotary year ${y}. Rename, add, remove and re-arrange roles to match your bylaws; assign members for each year.`,
        `${canEdit ? `<button class="btn primary" data-act="posForm" data-scope="${scope}" data-owner="${owner}"><i class="fa-solid fa-plus"></i> Add role</button><button class="btn" data-act="copyAppts" data-scope="${scope}" data-owner="${owner}"><i class="fa-solid fa-copy"></i> Copy last year’s team</button>${!pos.length ? `<button class="btn gold" data-act="loadTpl" data-scope="${scope}" data-owner="${owner}"><i class="fa-solid fa-wand-magic-sparkles"></i> Load standard roles</button>` : ''}` : ''}<button class="btn" data-act="printOrg"><i class="fa-solid fa-print"></i> Print</button>`)}
      ${R.tabs([['club', '<i class="fa-solid fa-people-roof"></i> Club'], ['district', '<i class="fa-solid fa-map-location-dot"></i> District']], scope, 'leadership')}
      ${isD ? `<div class="inline-form"><label>District</label><select data-change="pickDistrict">${R.state.districts.map(d => `<option value="${d.id}" ${d.id === owner ? 'selected' : ''}>District ${E(d.number)}</option>`).join('')}</select></div>` : ''}
      <div class="org-wrap" id="orgChart">${pos.length ? `<ul class="org">${roots.map(node).join('')}</ul>` : `<div class="empty"><i class="fa-solid fa-sitemap"></i><p>No roles yet. ${canEdit ? 'Click <b>Load standard roles</b> to start from Rotary’s recommended structure.' : ''}</p></div>`}</div>
      <h2 class="sec">Roles &amp; responsibilities (${y})</h2>
      ${R.table({ rows: pos, cols: [{ label: 'Role', f: p => `<b>${E(p.title)}</b><br><small class="muted">${E(p.group || '')}</small>` }, { label: 'Holder ' + y, f: p => { const h = R.holder(p.id, y); return h ? E(h.memberId ? R.memberName(h.memberId) : h.name) : '<em class="muted">Vacant</em>'; } }, { label: 'Responsibilities', f: p => `<small>${E(p.duties || '')}</small>` }],
        actions: p => canEdit ? `<button class="icon-btn" data-act="assignPos" data-id="${p.id}" title="Assign"><i class="fa-solid fa-user-check"></i></button><button class="icon-btn" data-act="posForm" data-id="${p.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>` : '' })}`;
    }
  };
  R.modules.leadership.mount = view => { const w = view.querySelector('#orgChart'); if (w) w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2; };
  R.act.pickDistrict = (d, el) => { location.hash = '#/leadership/district/' + el.value; };
  R.act.loadTpl = d => { R.loadPositions(d.scope, d.owner, d.scope === 'district' ? 'district' : R.templateFor(R.club())); R.toast('Standard roles loaded'); R.render(); };
  R.act.posForm = d => {
    const p = R.get('positions', d.id) || { scope: d.scope, clubId: d.scope === 'club' ? d.owner : undefined, districtId: d.scope === 'district' ? d.owner : undefined, parentId: d.parent || null, order: 999 };
    const sibs = scopeItems(p.scope, p.scope === 'club' ? p.clubId : p.districtId).filter(x => x.id !== p.id);
    const fields = [{ k: 'title', label: 'Role title', req: 1 }, { k: 'group', label: 'Group', list: ['Officer', 'Director', 'Committee', 'Adviser', 'Governor line', 'District officer', 'Committee chair', 'Assistant governor'] },
      { k: 'parentId', label: 'Reports to', type: 'select', options: sibs.map(x => [x.id, x.title]) }, { k: 'order', label: 'Display order', type: 'number', help: 'Lower numbers appear first.' }, { k: 'duties', label: 'Responsibilities', type: 'textarea' }];
    R.modal({ title: p.id ? 'Edit role' : 'Add role', body: R.formHTML(fields, p), actions: [...(p.id && R.can('delete') ? [{ label: '<i class="fa-solid fa-trash"></i> Delete role', cls: 'danger', onClick: () => { R.all('positions').filter(x => x.parentId === p.id).forEach(x => { x.parentId = p.parentId; R.upsert('positions', x, { noAudit: true }); }); R.all('appointments').filter(a => a.positionId === p.id).forEach(a => R.remove('appointments', a.id, { noAudit: true })); R.remove('positions', p.id); R.render(); } }] : []), { label: 'Cancel' },
      { label: 'Save', cls: 'primary', onClick: m => { const v = R.readForm(m, fields); if (!v) return false; v.parentId = v.parentId || null; R.upsert('positions', Object.assign(p, v)); R.render(); } }] });
  };
  R.act.assignPos = d => {
    const p = R.get('positions', d.id), y = R.year(), cur = R.holder(p.id, y) || { positionId: p.id, year: y, clubId: p.clubId, districtId: p.districtId };
    const opts = p.scope === 'club' ? R.memberOpts(p.clubId) : R.state.members.filter(m => R.isActive(m) && R.get('clubs', m.clubId) && R.get('clubs', m.clubId).districtId === p.districtId).map(m => [m.id, `${m.firstName} ${m.lastName} — ${(R.get('clubs', m.clubId) || {}).name}`]);
    const fields = [{ k: 'memberId', label: 'Member', type: 'select', options: opts }, { k: 'name', label: '…or type a name (non-member / other club)' }, { k: 'from', label: 'From', type: 'date', def: R.ryFrom(y) }, { k: 'to', label: 'To', type: 'date', def: R.ryTo(y) }];
    R.modal({ title: `Assign: ${E(p.title)} (${y})`, body: R.formHTML(fields, cur), actions: [...(cur.id ? [{ label: 'Make vacant', cls: 'danger', onClick: () => { R.remove('appointments', cur.id); R.render(); } }] : []), { label: 'Cancel' },
      { label: 'Assign', cls: 'primary', onClick: m => { const v = R.readForm(m, fields); if (!v.memberId && !v.name) { R.toast('Choose a member or type a name', 'err'); return false; } R.upsert('appointments', Object.assign(cur, v)); R.render(); } }] });
  };
  R.act.copyAppts = d => {
    const y = R.year(), prev = (R.ryStart(y) - 1) + '-' + String(R.ryStart(y)).slice(2);
    const pos = scopeItems(d.scope, d.owner); let n = 0;
    pos.forEach(p => { if (R.holder(p.id, y)) return; const old = R.holder(p.id, prev); if (old) { R.upsert('appointments', Object.assign({}, old, { id: undefined, year: y, from: R.ryFrom(y), to: R.ryTo(y) }), { noAudit: true }); n++; } });
    R.toast(n ? `Copied ${n} appointments from ${prev}` : `Nothing to copy from ${prev}`); R.render();
  };
  R.act.printOrg = () => R.printDoc('Leadership organogram ' + R.year(), document.getElementById('orgChart').outerHTML + (document.querySelector('.tbl-wrap') || {}).outerHTML);
})();
