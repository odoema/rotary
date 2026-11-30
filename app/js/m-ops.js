/* =========================================================
   ROTARY CLUB MANAGER — year planner, meetings & attendance,
   service projects and daily operations
   ========================================================= */
(function () {
  const R = window.RCM, E = R.esc;

  /* ========== YEAR PLANNER ========== */
  const visibleEvents = () => { const c = R.club(); return R.all('events').filter(e => e.clubId === c.id || (!e.clubId && (e.districtId === c.districtId || !e.districtId))); };
  const hidden = () => new Set(R.prefs.hideCats || []);
  const catOf = e => R.EVENT_CATS[e.cat] || R.EVENT_CATS.other;
  R.modules.planner = {
    title: 'Year planner',
    render: (view = 'month', ym = '') => {
      const y = R.year();
      if (!ym) { const t = R.today().slice(0, 7); ym = R.inRY(t + '-01', y) ? t : R.ryFrom(y).slice(0, 7); }
      const h = hidden(), evs = visibleEvents().filter(e => !h.has(e.cat));
      const cycleCount = R.all('events').filter(e => e.source === 'cycle' && e.clubId === R.cid() && R.inRY(e.date, y)).length;
      const top = `${R.head('Year planner', `Rotary year ${y} · club, district and Rotary International dates in one calendar.`,
        `${R.W(`<button class="btn primary" data-act="eventForm"><i class="fa-solid fa-plus"></i> Add event</button><button class="btn ${cycleCount ? '' : 'gold'}" data-act="loadCycle"><i class="fa-solid fa-rotate"></i> ${cycleCount ? 'Refresh' : 'Load'} Rotary annual cycle</button><button class="btn" data-act="genMeetings"><i class="fa-solid fa-repeat"></i> Generate club meetings</button>`)}<button class="btn" data-act="exportICS"><i class="fa-solid fa-calendar-plus"></i> Export to calendar</button><button class="btn" data-act="printPlan"><i class="fa-solid fa-print"></i> Print year plan</button>`)}
        ${R.tabs([['month', '<i class="fa-solid fa-calendar"></i> Month'], ['year', '<i class="fa-solid fa-list"></i> Whole year']], view, 'planner')}
        <div class="legend-chips">${Object.entries(R.EVENT_CATS).map(([k, [l, c]]) => `<button class="chip ${h.has(k) ? 'off' : ''}" data-act="toggleCat" data-k="${k}"><i style="background:${c}"></i>${l}</button>`).join('')}</div>`;
      if (view === 'year') {
        return top + `<div class="year-list" id="yearPlan">${R.MONTHS.map((m, i) => {
          const mo = (i + 6) % 12 + 1, yr = i < 6 ? R.ryStart(y) : R.ryStart(y) + 1, p = `${yr}-${String(mo).padStart(2, '0')}`;
          const list = evs.filter(e => e.date.startsWith(p)).sort((a, b) => a.date.localeCompare(b.date) || (a.cat === 'theme' ? -1 : 1));
          return `<div class="card ym"><h3>${new Date(yr, mo - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h3>${list.length ? `<ul class="agenda">${list.map(e => `<li data-act="eventForm" data-id="${e.id}" class="clickable"><span class="dot" style="background:${catOf(e)[1]}"></span><b>${e.cat === 'theme' ? '' : R.fmtShort(e.date)}</b> ${e.cat === 'theme' ? `<em>${E(e.title)}</em>` : E(e.title)}</li>`).join('')}</ul>` : '<p class="muted small">No events</p>'}</div>`;
        }).join('')}</div>`;
      }
      const [yy, mm] = ym.split('-').map(Number), first = new Date(yy, mm - 1, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      const prev = R.iso(new Date(yy, mm - 2, 1)).slice(0, 7), next = R.iso(new Date(yy, mm, 1)).slice(0, 7);
      const theme = evs.find(e => e.cat === 'theme' && e.date.startsWith(ym));
      let cells = ''; const d = new Date(start);
      for (let i = 0; i < 42; i++) {
        const iso = R.iso(d), inM = d.getMonth() === mm - 1, list = evs.filter(e => e.cat !== 'theme' && (e.date === iso || (e.endDate && e.date < iso && e.endDate >= iso)));
        cells += `<div class="cal-cell ${inM ? '' : 'out'} ${iso === R.today() ? 'today' : ''}" ${R.can('write') ? `data-act="eventForm" data-date="${iso}"` : ''}><span class="cal-d">${d.getDate()}</span>${list.map(e => `<span class="cal-ev" style="--c:${catOf(e)[1]}" data-act="eventForm" data-id="${e.id}" title="${E(e.title)}">${e.time ? E(e.time) + ' ' : ''}${E(e.title)}</span>`).join('')}</div>`;
        d.setDate(d.getDate() + 1); if (i === 34 && d.getMonth() !== mm - 1) break;
      }
      return top + `<div class="cal-head"><a class="btn sm" href="#/planner/month/${prev}"><i class="fa-solid fa-chevron-left"></i></a><h2>${first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><a class="btn sm" href="#/planner/month/${next}"><i class="fa-solid fa-chevron-right"></i></a>${theme ? `<span class="theme-pill"><i class="fa-solid fa-star"></i> ${E(theme.title.replace('Theme month: ', ''))}</span>` : ''}</div>
        <div class="cal"><div class="cal-dow">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>
        <div class="card cal-list"><h3>This month</h3>${(() => { const l = evs.filter(e => e.cat !== 'theme' && e.date.startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date)); return l.length ? `<ul class="agenda">${l.map(e => `<li class="clickable" data-act="eventForm" data-id="${e.id}"><span class="dot" style="background:${catOf(e)[1]}"></span><b>${R.fmtShort(e.date)}</b> ${e.time ? E(e.time) + ' · ' : ''}${E(e.title)}</li>`).join('')}</ul>` : '<p class="muted">No events this month.</p>'; })()}</div>`;
    }
  };
  R.act.toggleCat = (d, el, e) => { e.stopPropagation(); const h = hidden(); h.has(d.k) ? h.delete(d.k) : h.add(d.k); R.prefs.hideCats = [...h]; R.savePrefs(); R.render(); };
  R.act.eventForm = (d, el, ev) => {
    if (ev) ev.stopPropagation();
    const e = R.get('events', d.id) || { date: d.date || R.today(), cat: 'meeting', clubId: R.cid() };
    const canDistrict = R.can('admin');
    const fields = [{ k: 'title', label: 'Title', req: 1 }, { k: 'cat', label: 'Category', type: 'select', options: Object.entries(R.EVENT_CATS).map(([k, v]) => [k, v[0]]), blank: false },
      { k: 'date', label: 'Date', type: 'date', req: 1 }, { k: 'endDate', label: 'End date (multi-day)', type: 'date' }, { k: 'time', label: 'Time', type: 'time' }, { k: 'location', label: 'Venue / link' },
      ...(canDistrict ? [{ k: 'scope', label: 'Show to', type: 'select', blank: false, options: [['club', 'This club only'], ['district', 'Every club in the district'], ...(R.can('super') ? [['all', 'Everyone (all districts)']] : [])] }] : []),
      { k: 'notes', label: 'Notes', type: 'textarea' }];
    const vals = Object.assign({ scope: e.clubId ? 'club' : e.districtId ? 'district' : 'all' }, e);
    const ro = !R.can('write') || (!e.clubId && !canDistrict && e.id);
    R.modal({ title: e.id ? (ro ? E(e.title) : 'Edit event') : 'Add event', body: ro ? `<p><b>${R.fmtDate(e.date)}</b>${e.time ? ' · ' + E(e.time) : ''}</p><p>${R.badge(catOf(e)[0], 'blue')}</p><p>${E(e.notes || '')}</p>${e.location ? `<p><i class="fa-solid fa-location-dot"></i> ${E(e.location)}</p>` : ''}` : R.formHTML(fields, vals),
      actions: ro ? [{ label: 'Close' }] : [...(e.id && R.can('delete') ? [{ label: 'Delete', cls: 'danger', onClick: () => { R.remove('events', e.id); R.render(); } }] : []), { label: 'Cancel' },
        { label: 'Save', cls: 'primary', onClick: m => { const v = R.readForm(m, fields); if (!v) return false; const sc = v.scope || 'club'; delete v.scope; Object.assign(e, v); e.clubId = sc === 'club' ? R.cid() : null; e.districtId = sc === 'district' ? R.club().districtId : null; R.upsert('events', e); R.render(); } }] });
  };
  R.act.loadCycle = () => { const n = R.ensureCycle(R.year(), { clubId: R.cid() }); R.toast(n ? `Added ${n} Rotary dates for ${R.year()}` : 'The Rotary annual cycle is already loaded'); R.render(); };
  R.act.genMeetings = () => {
    const c = R.club();
    const fields = [{ k: 'meetingDay', label: 'Meeting day', type: 'select', options: R.DAYS, req: 1 }, { k: 'meetingTime', label: 'Time', type: 'time' }, { k: 'frequency', label: 'Frequency', type: 'select', options: R.FREQ, blank: false },
      { k: 'venue', label: 'Venue' }, { k: 'board', label: 'Board meetings', type: 'checkbox', text: 'Also add a monthly board meeting (first meeting week of each month)', def: true }];
    R.openForm({ title: 'Generate club meetings for ' + R.year(), fields, values: c, saveLabel: 'Generate', onSave: v => {
      const y = R.year(), di = R.DAYS.indexOf(v.meetingDay); let d = R.parse(R.ryFrom(y)); while (d.getDay() !== di) d.setDate(d.getDate() + 1);
      const end = R.ryTo(y), have = new Set(R.all('events').filter(e => e.clubId === c.id && ['meeting', 'board'].includes(e.cat)).map(e => e.date + e.cat)), add = []; let lastBoardMonth = '';
      for (; R.iso(d) <= end; d.setDate(d.getDate() + 7)) {
        const iso = R.iso(d), wk = Math.ceil(d.getDate() / 7);
        const take = v.frequency === 'weekly' || (v.frequency === 'fortnightly' && Math.round((d - R.parse(R.ryFrom(y))) / 864e5 / 7) % 2 === 0) || (v.frequency === 'twice-monthly' && (wk === 1 || wk === 3)) || (v.frequency === 'monthly' && wk === 1);
        if (take && !have.has(iso + 'meeting')) add.push({ clubId: c.id, date: iso, time: v.meetingTime, title: 'Club meeting', cat: 'meeting', location: v.venue, source: 'gen' });
        if (v.board && iso.slice(0, 7) !== lastBoardMonth && wk === 1) { lastBoardMonth = iso.slice(0, 7); if (!have.has(iso + 'board')) add.push({ clubId: c.id, date: iso, time: v.meetingTime, title: 'Board meeting', cat: 'board', location: v.venue, source: 'gen' }); }
      }
      R.bulk('events', add); Object.assign(c, { meetingDay: v.meetingDay, meetingTime: v.meetingTime, frequency: v.frequency, venue: v.venue }); R.upsert('clubs', c, { noAudit: true });
      R.toast(`Added ${add.length} meetings to the planner`);
    } });
  };
  R.act.exportICS = () => {
    const ev = visibleEvents().filter(e => R.inRY(e.date, R.year()) && !hidden().has(e.cat));
    const dt = s => s.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const esc = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Everything Rotary//Club Manager//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + esc(R.club().name + ' ' + R.year())];
    ev.forEach(e => { lines.push('BEGIN:VEVENT', 'UID:' + e.id + '@rotary-club-manager', 'DTSTAMP:' + stamp);
      if (e.time) { const t = e.time.replace(':', '') + '00'; lines.push('DTSTART:' + dt(e.date) + 'T' + t, 'DURATION:PT2H'); } else lines.push('DTSTART;VALUE=DATE:' + dt(e.date), 'DTEND;VALUE=DATE:' + dt(R.addDays(e.endDate || e.date, 1)));
      lines.push('SUMMARY:' + esc(e.title), 'DESCRIPTION:' + esc((catOf(e)[0]) + (e.notes ? ' – ' + e.notes : '')), ...(e.location ? ['LOCATION:' + esc(e.location)] : []), 'END:VEVENT'); });
    lines.push('END:VCALENDAR'); R.download(`rotary-plan-${R.year()}.ics`, lines.join('\r\n'), 'text/calendar'); R.toast('Calendar file downloaded — open it to add to Google, Outlook or your phone');
  };
  R.act.printPlan = () => { location.hash = '#/planner/year'; setTimeout(() => R.printDoc('Year plan ' + R.year(), document.getElementById('yearPlan').outerHTML), 150); };

  /* ========== MEETINGS & ATTENDANCE ========== */
  R.modules.meetings = {
    title: 'Meetings & attendance',
    render: (tab = 'list') => {
      const y = R.year(), ms = R.byClub('meetings').filter(m => R.inRY(m.date, y)).sort((a, b) => b.date.localeCompare(a.date));
      const act = R.activeMembers().length || 1;
      const top = R.head('Meetings & attendance', `${R.clubMeetings().length} counted meetings in ${y} · average attendance ${R.clubAttendance()}%`, R.W('<button class="btn primary" data-act="meetingForm"><i class="fa-solid fa-clipboard-check"></i> Record a meeting</button>')) +
        R.tabs([['list', '<i class="fa-solid fa-list"></i> Meetings'], ['members', '<i class="fa-solid fa-user-check"></i> By member'], ['guests', '<i class="fa-solid fa-user-plus"></i> Guests & visitors']], tab, 'meetings');
      if (tab === 'members') {
        const rows = R.byClub('members').filter(R.isActive).map(m => ({ m, a: R.attendance(m.id) })).sort((a, b) => b.a.pct - a.a.pct);
        return top + R.filterBox('#attT') + R.table({ id: 'attT', rows, cols: [{ label: 'Member', f: x => E(x.m.firstName + ' ' + x.m.lastName) }, { label: 'Attended', num: 1, f: x => x.a.att }, { label: 'Held', num: 1, f: x => x.a.held }, { label: 'Attendance', f: x => `<div class="mix-row">${R.progress(x.a.pct, 100, x.a.pct >= 60 ? 'grass' : 'cardinal')}<b>${x.a.pct}%</b></div>` }] });
      }
      if (tab === 'guests') {
        const rows = []; ms.forEach(m => (m.guests || []).forEach(g => rows.push(Object.assign({ date: m.date }, g))));
        return top + `<p class="muted">Guests are potential members — follow up and add good prospects to the membership pipeline.</p>` + R.table({ rows, empty: 'No guests recorded yet.', cols: [{ label: 'Date', f: g => R.fmtDate(g.date) }, { label: 'Guest', k: 'name' }, { label: 'Phone', k: 'phone' }, { label: 'Invited by', k: 'invitedBy' }],
          actions: g => R.W(`<button class="btn sm" data-act="guestToProspect" data-name="${E(g.name)}" data-phone="${E(g.phone || '')}"><i class="fa-solid fa-user-plus"></i> Add as prospect</button>`) });
      }
      return top + R.table({ rows: ms, empty: 'No meetings recorded in this Rotary year. Click “Record a meeting”.', cols: [
        { label: 'Date', f: m => `<b>${R.fmtDate(m.date)}</b>` }, { label: 'Type', f: m => R.badge(m.type, m.type === 'Board meeting' ? 'violet' : 'blue') },
        { label: 'Programme', f: m => `${E(m.topic || '')}${m.speaker ? `<br><small class="muted">Speaker: ${E(m.speaker)}</small>` : ''}` },
        { label: 'Present', num: 1, f: m => (m.attendees || []).length }, { label: '%', num: 1, f: m => R.pct((m.attendees || []).length, act) + '%' },
        { label: 'Guests', num: 1, f: m => (m.guests || []).length }],
        actions: m => `<button class="icon-btn" title="Print minutes" data-act="printMinutes" data-id="${m.id}"><i class="fa-solid fa-print"></i></button>${R.W(`<button class="icon-btn" title="Edit" data-act="meetingForm" data-id="${m.id}"><i class="fa-solid fa-pen"></i></button>`)}${R.D(`<button class="icon-btn danger" data-act="delMeeting" data-id="${m.id}"><i class="fa-solid fa-trash"></i></button>`)}` });
    }
  };
  R.act.delMeeting = d => R.confirm('Delete this meeting record?', () => { R.remove('meetings', d.id); R.render(); });
  R.act.guestToProspect = d => R.act.memberForm({ status: 'Prospect' }) || setTimeout(() => { const f = document.querySelector('#f_firstName'); if (f) { const [a, ...b] = d.name.split(' '); f.value = a; document.querySelector('#f_lastName').value = b.join(' '); document.querySelector('#f_phone').value = d.phone; } }, 50);
  R.act.meetingForm = d => {
    const m = R.get('meetings', d.id) || { clubId: R.cid(), date: R.today(), type: 'Regular meeting', attendees: [], guests: [], makeups: [] };
    const ver = m.updatedAt;
    const people = R.byClub('members').filter(R.isActive).sort((a, b) => a.firstName.localeCompare(b.firstName));
    const fields = [{ k: 'date', label: 'Date', type: 'date', req: 1 }, { k: 'type', label: 'Meeting type', type: 'select', options: R.MEETING_TYPES, blank: false }, { k: 'topic', label: 'Programme / topic' }, { k: 'speaker', label: 'Speaker' }];
    const set = new Set(m.attendees || []), mk = new Set(m.makeups || []);
    const body = R.formHTML(fields, m) + `<div class="f-section">Attendance <small class="muted">(${people.length} active members)</small> <button class="btn sm" data-act="checkAll">All present</button> <button class="btn sm" data-act="checkNone">Clear</button></div>
      <div class="att-grid">${people.map(p => `<label class="att ${set.has(p.id) ? 'on' : ''}"><input type="checkbox" class="attChk" value="${p.id}" ${set.has(p.id) ? 'checked' : ''}><span class="avatar sm">${R.initials(p.firstName + ' ' + p.lastName)}</span>${E(p.firstName + ' ' + p.lastName)}<select class="mkSel" data-id="${p.id}" title="Absent but made up elsewhere"><option value="">—</option><option value="mk" ${mk.has(p.id) ? 'selected' : ''}>Make-up</option></select></label>`).join('')}</div>
      <div class="f-grid"><div class="f-row full"><label>Guests &amp; visiting Rotarians <small class="muted">— one per line: Name, phone, invited by</small></label><textarea id="mGuests" rows="3">${E((m.guests || []).map(g => [g.name, g.phone, g.invitedBy].filter(Boolean).join(', ')).join('\n'))}</textarea></div>
      <div class="f-row"><label>Fines / happy bucks collected</label><input id="mFines" type="number" min="0" placeholder="0" ${m.finesTxId ? 'disabled title="Already recorded in Finance"' : ''}></div>
      <div class="f-row"><label>Received into</label><select id="mFinesAcc">${R.byClub('accounts').map(a => `<option value="${a.id}">${E(a.name)}</option>`).join('')}</select></div>
      <div class="f-row full"><label>Minutes / notes</label><textarea id="mMinutes" rows="5">${E(m.minutes || '')}</textarea></div>
      <div class="f-row full"><label>Action items <small class="muted">— one per line; each becomes a task</small></label><textarea id="mActions" rows="2" placeholder="e.g. Treasurer to send dues reminders"></textarea></div></div>`;
    R.modal({ title: m.id ? 'Edit meeting' : 'Record a meeting', wide: 1, body, onOpen: el => el.addEventListener('change', e => { if (e.target.classList.contains('attChk')) e.target.closest('.att').classList.toggle('on', e.target.checked); }),
      actions: [{ label: 'Cancel' }, { label: '<i class="fa-solid fa-floppy-disk"></i> Save meeting', cls: 'primary', onClick: async el => {
        const v = R.readForm(el, fields); if (!v) return false;
        if (!(await R.conflictCheck('meetings', m, ver))) return false;
        Object.assign(m, v);
        m.attendees = [...el.querySelectorAll('.attChk:checked')].map(x => x.value);
        m.makeups = [...el.querySelectorAll('.mkSel')].filter(s => s.value === 'mk').map(s => s.dataset.id);
        m.guests = el.querySelector('#mGuests').value.split('\n').map(l => l.split(',').map(x => x.trim())).filter(a => a[0]).map(([name, phone, invitedBy]) => ({ name, phone: phone || '', invitedBy: invitedBy || '' }));
        m.minutes = el.querySelector('#mMinutes').value;
        const fines = R.num(el.querySelector('#mFines').value);
        if (fines > 0 && !m.finesTxId && R.isLocked(m.date)) R.toast('Fines not recorded: the books are closed for that date', 'err');
        else if (fines > 0 && !m.finesTxId) { const t = R.upsert('transactions', { clubId: R.cid(), date: m.date, type: 'income', categoryId: 'cat4200', accountId: el.querySelector('#mFinesAcc').value, amount: fines, method: 'Cash', description: 'Fines & happy bucks – ' + R.fmtDate(m.date) }); m.finesTxId = t.id; }
        el.querySelector('#mActions').value.split('\n').map(x => x.trim()).filter(Boolean).forEach(t => R.upsert('tasks', { clubId: R.cid(), title: t, status: 'To do', due: R.addDays(m.date, 7), priority: 'Normal', source: 'Meeting ' + m.date }));
        R.upsert('meetings', m); R.toast(`Meeting saved · ${m.attendees.length} present`); R.render();
      } }] });
  };
  R.act.checkAll = (d, el) => el.closest('.modal').querySelectorAll('.attChk').forEach(c => { c.checked = true; c.closest('.att').classList.add('on'); });
  R.act.checkNone = (d, el) => el.closest('.modal').querySelectorAll('.attChk').forEach(c => { c.checked = false; c.closest('.att').classList.remove('on'); });
  R.act.printMinutes = d => {
    const m = R.get('meetings', d.id), present = (m.attendees || []).map(R.memberName).filter(Boolean).sort(), absent = R.byClub('members').filter(x => x.status === 'Active' && !(m.attendees || []).includes(x.id)).map(x => x.firstName + ' ' + x.lastName);
    R.printDoc(`${m.type} – ${R.fmtDate(m.date)}`, `<table class="kv"><tr><th>Date</th><td>${R.fmtDate(m.date)}</td></tr><tr><th>Programme</th><td>${E(m.topic || '')}</td></tr><tr><th>Speaker</th><td>${E(m.speaker || '')}</td></tr><tr><th>Attendance</th><td>${present.length} present, ${absent.length} absent${(m.makeups || []).length ? ', ' + m.makeups.length + ' make-ups' : ''}</td></tr></table>
      <h3>Present</h3><p>${E(present.join(', ') || '—')}</p><h3>Apologies / absent</h3><p>${E(absent.join(', ') || '—')}</p>${(m.guests || []).length ? `<h3>Guests</h3><p>${E(m.guests.map(g => g.name).join(', '))}</p>` : ''}
      <h3>Minutes</h3><div class="pre">${E(m.minutes || '')}</div><div class="sign"><div>Secretary</div><div>President</div></div>`);
  };

  /* ========== PROJECTS ========== */
  const projFields = () => [{ k: 'name', label: 'Project name', req: 1, full: 1 }, { k: 'areaOfFocus', label: 'Area of Focus', type: 'select', options: R.AREAS, req: 1 }, { k: 'avenue', label: 'Avenue of Service', type: 'select', options: R.AVENUES },
    { k: 'status', label: 'Status', type: 'select', options: ['Idea', 'Planned', 'In progress', 'Completed', 'Reported', 'Cancelled'], def: 'Planned', blank: false }, { k: 'grantType', label: 'Funding', type: 'select', options: R.GRANTS },
    { k: 'grantNumber', label: 'Grant number (if any)' }, { k: 'start', label: 'Start date', type: 'date' }, { k: 'end', label: 'End date', type: 'date' }, { k: 'budget', label: 'Budget (' + R.cur() + ')', type: 'number', min: 0 },
    { k: 'beneficiaries', label: 'People reached', type: 'number', min: 0 }, { k: 'volunteerHours', label: 'Volunteer hours', type: 'number', min: 0 }, { k: 'leadMemberId', label: 'Project lead', type: 'select', options: () => R.memberOpts() },
    { k: 'location', label: 'Location (village / district)' }, { k: 'partners', label: 'Partners (host / international clubs, NGOs, government)' },
    { k: 'description', label: 'Need & description', type: 'textarea' }, { k: 'outcomes', label: 'Results / impact measured', type: 'textarea' }];
  R.act.projForm = d => { const p = R.get('projects', d.id) || { clubId: R.cid() }; R.openForm({ title: p.id ? 'Edit project' : 'New service project', wide: 1, col: 'projects', fields: projFields(), values: p, onSave: v => { R.upsert('projects', Object.assign(p, v)); } }); };
  R.projSpent = p => R.sum(R.all('transactions').filter(t => t.projectId === p.id && t.type === 'expense'), t => t.amount);
  R.projRaised = p => R.sum(R.all('transactions').filter(t => t.projectId === p.id && t.type === 'income'), t => t.amount);
  R.modules.projects = {
    title: 'Service projects',
    render: (st = 'all') => {
      const all = R.byClub('projects'), rows = all.filter(p => st === 'all' || p.status === st);
      const byArea = R.AREAS.map(a => ({ label: a.split(' ')[0], a: all.filter(p => p.areaOfFocus === a).length }));
      return `${R.head('Service projects', 'Plan, fund and report your service — aligned to Rotary’s Areas of Focus.', R.W('<button class="btn primary" data-act="projForm"><i class="fa-solid fa-plus"></i> New project</button>'))}
      <div class="kpis">${R.kpi('diagram-project', 'Projects', all.length)}${R.kpi('coins', 'Total budget', R.money(R.sum(all, p => R.num(p.budget))), '', 'gold')}${R.kpi('money-bill-trend-up', 'Spent so far', R.money(R.sum(all, R.projSpent)), '', 'orange')}${R.kpi('people-group', 'People reached', R.sum(all, p => R.num(p.beneficiaries)).toLocaleString(), '', 'grass')}${R.kpi('clock', 'Volunteer hours', R.sum(all, p => R.num(p.volunteerHours)).toLocaleString(), '', 'violet')}</div>
      <div class="pipeline">${['all', 'Idea', 'Planned', 'In progress', 'Completed', 'Reported'].map(s => `<a class="pipe ${s === st ? 'on' : ''}" href="#/projects/${s}"><b>${s === 'all' ? all.length : all.filter(p => p.status === s).length}</b><span>${s === 'all' ? 'All' : s}</span></a>`).join('')}</div>
      <div class="proj-grid">${rows.map(p => { const sp = R.projSpent(p); return `<div class="card proj"><div class="card-h"><h3>${E(p.name)}</h3>${R.badge(p.status, p.status === 'Completed' || p.status === 'Reported' ? 'green' : p.status === 'In progress' ? 'orange' : 'blue')}</div>
        <p class="muted small"><i class="fa-solid fa-bullseye"></i> ${E(p.areaOfFocus || '')}<br><i class="fa-solid fa-hand-holding-dollar"></i> ${E(p.grantType || '')}${p.location ? `<br><i class="fa-solid fa-location-dot"></i> ${E(p.location)}` : ''}</p>
        <p class="small">Spent ${R.money(sp)} of ${R.money(p.budget)}</p>${R.progress(sp, R.num(p.budget) || 1, sp > R.num(p.budget) ? 'cardinal' : 'grass')}
        <p class="small"><b>${R.num(p.beneficiaries).toLocaleString()}</b> people · <b>${R.num(p.volunteerHours)}</b> hrs · Lead: ${E(R.memberName(p.leadMemberId) || '—')}</p>
        <div class="card-acts"><button class="btn sm" data-act="projView" data-id="${p.id}"><i class="fa-solid fa-eye"></i> Details</button>${R.W(`<button class="btn sm" data-act="projForm" data-id="${p.id}"><i class="fa-solid fa-pen"></i> Edit</button><button class="btn sm" data-act="txForm" data-type="expense" data-project="${p.id}"><i class="fa-solid fa-receipt"></i> Add cost</button>`)}</div></div>`; }).join('') || '<div class="empty"><i class="fa-solid fa-diagram-project"></i><p>No projects here yet.</p></div>'}</div>
      <div class="card"><h3>Projects by Area of Focus</h3>${R.bars(byArea)}</div>`;
    }
  };
  R.act.projView = d => {
    const p = R.get('projects', d.id), tx = R.all('transactions').filter(t => t.projectId === p.id).sort((a, b) => a.date.localeCompare(b.date));
    R.modal({ title: E(p.name), wide: 1, body: `<table class="kv">${[['Area of Focus', p.areaOfFocus], ['Avenue', p.avenue], ['Status', p.status], ['Funding', p.grantType + (p.grantNumber ? ' · ' + p.grantNumber : '')], ['Dates', R.fmtDate(p.start) + ' – ' + R.fmtDate(p.end)], ['Location', p.location], ['Partners', p.partners], ['Lead', R.memberName(p.leadMemberId)], ['Budget', R.money(p.budget)], ['Raised for project', R.money(R.projRaised(p))], ['Spent', R.money(R.projSpent(p))], ['People reached', R.num(p.beneficiaries).toLocaleString()], ['Volunteer hours', p.volunteerHours]].map(([a, b]) => `<tr><th>${a}</th><td>${E(b || '—')}</td></tr>`).join('')}</table>
      ${p.description ? `<h4>Need &amp; description</h4><p>${E(p.description)}</p>` : ''}${p.outcomes ? `<h4>Results</h4><p>${E(p.outcomes)}</p>` : ''}
      <h4>Money in &amp; out</h4>${R.table({ rows: tx, empty: 'No transactions linked yet. Use “Add cost” or link a transaction to this project.', cols: [{ label: 'Date', f: t => R.fmtDate(t.date) }, { label: 'Description', k: 'description' }, { label: 'In', num: 1, f: t => t.type === 'income' ? R.money(t.amount) : '' }, { label: 'Out', num: 1, f: t => t.type === 'expense' ? R.money(t.amount) : '' }] })}`,
      actions: [{ label: '<i class="fa-solid fa-print"></i> Print project report', onClick: m => { R.printDoc('Project report: ' + p.name, m.querySelector('.m-body').innerHTML); return false; } }, { label: 'Close' }] });
  };

  /* ========== DAILY OPERATIONS ========== */
  R.modules.operations = {
    title: 'Daily operations',
    render: (tab = 'today') => {
      const top = R.head('Daily operations', 'Today’s agenda, tasks, notices and the weekly bulletin.', R.W('<button class="btn primary" data-act="taskForm"><i class="fa-solid fa-plus"></i> New task</button><button class="btn" data-act="noticeForm"><i class="fa-solid fa-bullhorn"></i> New notice</button>')) +
        R.tabs([['today', '<i class="fa-solid fa-sun"></i> Today'], ['tasks', '<i class="fa-solid fa-list-check"></i> Tasks'], ['notices', '<i class="fa-solid fa-bullhorn"></i> Notices'], ['bulletin', '<i class="fa-brands fa-whatsapp"></i> Weekly bulletin']], tab, 'operations');
      const today = R.today(), wk = R.addDays(today, 7), c = R.club();
      if (tab === 'tasks') {
        const ts = R.byClub('tasks'); const col = s => ts.filter(t => t.status === s).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
        return top + `<div class="kanban">${['To do', 'In progress', 'Done'].map((s, i) => `<div class="kcol"><h3>${s} <span class="badge b-grey">${col(s).length}</span></h3>${col(s).map(t => `<div class="kcard ${t.priority === 'High' ? 'hi' : ''} ${t.due && t.due < today && s !== 'Done' ? 'late' : ''}"><b>${E(t.title)}</b><small>${t.due ? '<i class="fa-regular fa-calendar"></i> ' + R.fmtShort(t.due) : ''} ${t.assigneeId ? '· ' + E(R.memberName(t.assigneeId)) : ''}</small>${t.notes ? `<p class="small muted">${E(t.notes)}</p>` : ''}
          ${R.W(`<div class="k-acts">${i > 0 ? `<button class="icon-btn" data-act="moveTask" data-id="${t.id}" data-to="${['To do', 'In progress', 'Done'][i - 1]}"><i class="fa-solid fa-arrow-left"></i></button>` : ''}<button class="icon-btn" data-act="taskForm" data-id="${t.id}"><i class="fa-solid fa-pen"></i></button>${i < 2 ? `<button class="icon-btn" data-act="moveTask" data-id="${t.id}" data-to="${['To do', 'In progress', 'Done'][i + 1]}"><i class="fa-solid fa-arrow-right"></i></button>` : ''}</div>`)}</div>`).join('')}</div>`).join('')}</div>`;
      }
      if (tab === 'notices') {
        const ns = R.byClub('announcements').sort((a, b) => b.date.localeCompare(a.date));
        return top + (ns.length ? ns.map(n => `<div class="card notice"><div class="card-h"><h3>${n.pinned ? '<i class="fa-solid fa-thumbtack"></i> ' : ''}${E(n.title)}</h3><small class="muted">${R.fmtDate(n.date)}</small></div><p>${E(n.body).replace(/\n/g, '<br>')}</p>${R.W(`<div class="card-acts"><button class="btn sm" data-act="noticeForm" data-id="${n.id}">Edit</button></div>`)}</div>`).join('') : '<div class="empty"><i class="fa-solid fa-bullhorn"></i><p>No notices yet.</p></div>');
      }
      if (tab === 'bulletin') return top + `<div class="grid2"><div class="card"><h3>Weekly bulletin</h3><p class="muted">Auto-written from your planner, notices, birthdays and dues. Edit it, then copy to WhatsApp or email.</p><textarea id="bulletin" rows="22" class="mono">${E(R.bulletin())}</textarea>
        <div class="card-acts"><button class="btn primary" data-act="copyBulletin"><i class="fa-solid fa-copy"></i> Copy</button><a class="btn" target="_blank" rel="noopener" id="waShare" href="https://wa.me/?text=${encodeURIComponent(R.bulletin())}"><i class="fa-brands fa-whatsapp"></i> Share on WhatsApp</a><button class="btn" data-act="printBulletin"><i class="fa-solid fa-print"></i> Print</button></div></div>
        <div class="card"><h3>Dues reminders</h3><p class="muted">Send a polite personal reminder on WhatsApp to members with a balance.</p>${R.table({ rows: R.activeMembers().map(m => ({ m, b: R.memberDues(m.id).balance })).filter(x => x.b > 0), empty: 'No outstanding dues.', cols: [{ label: 'Member', f: x => E(x.m.firstName + ' ' + x.m.lastName) }, { label: 'Balance', num: 1, f: x => R.money(x.b) }],
          actions: x => x.m.phone ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${x.m.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Dear ${x.m.firstName}, warm greetings from ${c.name}. This is a friendly reminder that your club dues balance for ${R.year()} is ${R.money(x.b)}. Thank you for your continued Service Above Self!`)}"><i class="fa-brands fa-whatsapp"></i> Remind</a>` : '<small class="muted">no phone</small>' })}</div></div>`;
      // today
      const evToday = visibleEvents().filter(e => e.date === today && e.cat !== 'theme'), evWeek = visibleEvents().filter(e => e.date > today && e.date <= wk && e.cat !== 'theme').sort((a, b) => a.date.localeCompare(b.date));
      const late = R.byClub('tasks').filter(t => t.status !== 'Done' && t.due && t.due <= today);
      const md = today.slice(5), mdw = R.addDays(today, 7).slice(5);
      const bd = R.activeMembers().filter(m => m.dob && (md <= mdw ? m.dob.slice(5) >= md && m.dob.slice(5) <= mdw : m.dob.slice(5) >= md || m.dob.slice(5) <= mdw));
      const anniv = R.activeMembers().filter(m => m.joinDate && m.joinDate.slice(5, 7) === today.slice(5, 7) && m.joinDate.slice(0, 4) < today.slice(0, 4));
      return top + `<div class="today-banner"><div><h2>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2><p>${E(c.name)} · next meeting: <b>${(() => { const n = visibleEvents().filter(e => e.cat === 'meeting' && e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0]; return n ? R.fmtDate(n.date) + (n.time ? ' at ' + E(n.time) : '') : 'not scheduled'; })()}</b></p></div><div class="tb-q">“Of the things we think, say or do: Is it the truth? Is it fair to all concerned? Will it build goodwill and better friendships? Will it be beneficial to all concerned?”</div></div>
        <div class="grid2">
          <div class="card"><h3><i class="fa-solid fa-calendar-day"></i> Today</h3>${evToday.length ? `<ul class="agenda">${evToday.map(e => `<li><span class="dot" style="background:${catOf(e)[1]}"></span>${e.time ? `<b>${E(e.time)}</b> ` : ''}${E(e.title)}</li>`).join('')}</ul>` : '<p class="muted">Nothing scheduled today.</p>'}
            <h3><i class="fa-solid fa-calendar-week"></i> Next 7 days</h3>${evWeek.length ? `<ul class="agenda">${evWeek.map(e => `<li><span class="dot" style="background:${catOf(e)[1]}"></span><b>${R.fmtShort(e.date)}</b> ${E(e.title)}</li>`).join('')}</ul>` : '<p class="muted">Quiet week.</p>'}</div>
          <div class="card"><h3><i class="fa-solid fa-circle-exclamation"></i> Overdue &amp; due today</h3>${late.length ? `<ul class="agenda">${late.map(t => `<li><span class="dot" style="background:var(--cardinal)"></span><b>${R.fmtShort(t.due)}</b> ${E(t.title)} <small class="muted">${E(R.memberName(t.assigneeId))}</small></li>`).join('')}</ul>` : '<p class="muted">All caught up.</p>'}
            <h3><i class="fa-solid fa-cake-candles"></i> Birthdays this week</h3>${bd.length ? `<ul class="agenda">${bd.map(m => `<li><span class="dot" style="background:var(--cranberry)"></span><b>${R.fmtShort(today.slice(0, 4) + m.dob.slice(4))}</b> ${E(m.firstName + ' ' + m.lastName)}${m.phone ? ` <a target="_blank" rel="noopener" href="https://wa.me/${m.phone.replace(/\D/g, '')}?text=${encodeURIComponent('Happy birthday ' + m.firstName + '! Warm wishes from all your friends at ' + c.name + '.')}"><i class="fa-brands fa-whatsapp"></i></a>` : ''}</li>`).join('')}</ul>` : '<p class="muted">None this week.</p>'}
            <h3><i class="fa-solid fa-award"></i> Rotary anniversaries this month</h3>${anniv.length ? `<ul class="agenda">${anniv.map(m => `<li><span class="dot" style="background:var(--gold)"></span>${E(m.firstName + ' ' + m.lastName)} — ${today.slice(0, 4) - m.joinDate.slice(0, 4)} years</li>`).join('')}</ul>` : '<p class="muted">None this month.</p>'}</div>
        </div>`;
    }
  };
  R.act.taskForm = d => { const t = R.get('tasks', d.id) || { clubId: R.cid(), status: 'To do', priority: 'Normal' }; R.openForm({ title: t.id ? 'Edit task' : 'New task', col: 'tasks', values: t, fields: [{ k: 'title', label: 'Task', req: 1, full: 1 }, { k: 'assigneeId', label: 'Assigned to', type: 'select', options: () => R.memberOpts() }, { k: 'due', label: 'Due date', type: 'date' }, { k: 'status', label: 'Status', type: 'select', options: ['To do', 'In progress', 'Done'], blank: false }, { k: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Normal', 'High'], blank: false }, { k: 'notes', label: 'Notes', type: 'textarea' }], onSave: v => { R.upsert('tasks', Object.assign(t, v)); } }); };
  R.act.moveTask = d => { const t = R.get('tasks', d.id); t.status = d.to; if (d.to === 'Done') t.doneAt = R.today(); R.upsert('tasks', t); R.render(); };
  R.act.noticeForm = d => { const n = R.get('announcements', d.id) || { clubId: R.cid(), date: R.today() }; R.openForm({ title: n.id ? 'Edit notice' : 'New notice', col: 'announcements', values: n, fields: [{ k: 'title', label: 'Title', req: 1, full: 1 }, { k: 'date', label: 'Date', type: 'date' }, { k: 'pinned', label: 'Pin', type: 'checkbox', text: 'Pin to top and include in bulletin' }, { k: 'body', label: 'Message', type: 'textarea', rows: 6 }], onSave: v => { R.upsert('announcements', Object.assign(n, v)); } }); };
  R.bulletin = () => {
    const c = R.club(), today = R.today(), two = R.addDays(today, 14), ev = visibleEvents().filter(e => e.date >= today && e.date <= two && e.cat !== 'theme').sort((a, b) => a.date.localeCompare(b.date));
    // only members who agreed to birthday greetings are named in the shared bulletin
    const md = today.slice(5), mdw = R.addDays(today, 7).slice(5), bd = R.activeMembers().filter(m => m.dob && m.dob.slice(5) >= md && m.dob.slice(5) <= mdw && (m.consentScopes || []).includes(R.CONSENT_SCOPES[3]));
    const notes = R.byClub('announcements').filter(n => n.pinned || n.date >= R.addDays(today, -7)).slice(0, 4);
    const theme = R.cycleFor(R.year()).find(e => e.cat === 'theme' && e.date.slice(0, 7) === today.slice(0, 7));
    const lastM = R.byClub('meetings').filter(m => m.date <= today).sort((a, b) => b.date.localeCompare(a.date))[0];
    return [`*${c.name.toUpperCase()}*`, `_Weekly bulletin · ${R.fmtDate(today)}_`, theme ? `🛞 ${theme.title.replace('Theme month: ', '')} Month` : '', '',
      lastM ? `*Last meeting (${R.fmtShort(lastM.date)})*: ${lastM.topic || lastM.type} — ${(lastM.attendees || []).length} members present. Thank you!` : '', '',
      '*📅 Coming up*', ...(ev.length ? ev.map(e => `• ${R.fmtShort(e.date)}${e.time ? ' ' + e.time : ''} — ${e.title}${e.location ? ' @ ' + e.location : ''}`) : ['• Watch this space']), '',
      ...(notes.length ? ['*📢 Notices*', ...notes.map(n => `• *${n.title}*: ${n.body || ''}`), ''] : []),
      ...(bd.length ? ['*🎂 Happy birthday*', ...bd.map(m => `• ${m.firstName} ${m.lastName} (${R.fmtShort(today.slice(0, 4) + m.dob.slice(4))})`), ''] : []),
      `*💛 Foundation giving this year:* ${R.usd(R.trfGiving())}`, `*👥 Members:* ${R.activeMembers().length} active`, '',
      '_Of the things we think, say or do: Is it the TRUTH? Is it FAIR to all concerned? Will it build GOODWILL and BETTER FRIENDSHIPS? Will it be BENEFICIAL to all concerned?_', '', 'Service Above Self.'].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
  };
  R.act.copyBulletin = () => { const t = document.getElementById('bulletin'); navigator.clipboard.writeText(t.value).then(() => R.toast('Bulletin copied — paste into WhatsApp or email'), () => { t.select(); document.execCommand('copy'); R.toast('Copied'); }); };
  R.act.printBulletin = () => R.printDoc('Weekly bulletin', `<div class="pre">${E(document.getElementById('bulletin').value)}</div>`);
  document.addEventListener('input', e => { if (e.target.id === 'bulletin') { const a = document.getElementById('waShare'); if (a) a.href = 'https://wa.me/?text=' + encodeURIComponent(e.target.value); } });
})();
