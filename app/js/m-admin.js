/* =========================================================
   ROTARY CLUB MANAGER — documents, templates, settings,
   cloud connection, backups and users & access
   ========================================================= */
(function () {
  const R = window.RCM, E = R.esc;
  const size = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
  const officerOf = (title, cid = R.cid()) => { const p = R.all('positions').find(p => p.clubId === cid && p.title === title); const h = p && R.holder(p.id); return h ? (h.memberId ? R.memberName(h.memberId) : h.name) : ''; };

  /* ========== DOCUMENTS ========== */
  R.modules.documents = {
    title: 'Documents',
    render: (tab = 'library', catF = '') => {
      const top = R.head('Documents', 'The club’s filing cabinet: constitution, bylaws, minutes, receipts, grant files and photos — plus ready-made templates.', R.W('<button class="btn primary" data-act="docUpload"><i class="fa-solid fa-cloud-arrow-up"></i> Upload files</button>')) +
        R.tabs([['library', '<i class="fa-solid fa-folder-open"></i> Library'], ['templates', '<i class="fa-solid fa-file-pen"></i> Templates & generators']], tab, 'documents');
      if (tab === 'templates') return top + `<div class="report-grid">${Object.entries(R.TEMPLATES).map(([k, t]) => `<a class="card rep" href="#" data-act="tplOpen" data-k="${k}"><i class="fa-solid fa-${t.icon}"></i><div><b>${t.title}</b><p>${t.desc}</p></div></a>`).join('')}</div>`;
      const docs = R.byClub('docs').filter(d => !catF || d.category === catF).filter(d => d.access !== 'Officers only' || R.can('write')).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      const counts = {}; R.byClub('docs').forEach(d => counts[d.category] = (counts[d.category] || 0) + 1);
      return top + `<div class="legend-chips"><a class="chip ${!catF ? 'on' : ''}" href="#/documents/library">All (${R.byClub('docs').length})</a>${R.DOC_CATS.filter(c => counts[c]).map(c => `<a class="chip ${catF === c ? 'on' : ''}" href="#/documents/library/${encodeURIComponent(c)}">${E(c)} (${counts[c]})</a>`).join('')}</div>
        ${R.filterBox('#docT', 'Search documents…')}
        ${R.table({ id: 'docT', rows: docs, empty: 'No documents yet. Upload your constitution, bylaws and recent minutes to start.', cols: [
          { label: 'Document', f: d => `<a href="#" data-act="docOpen" data-id="${d.id}"><i class="fa-solid ${icon(d)}"></i> <b>${E(d.title)}</b></a><br><small class="muted">${E(d.fileName)}${d.tags ? ' · ' + E(d.tags) : ''}</small>` },
          { label: 'Category', f: d => R.badge(d.category || 'Other', 'blue') }, { label: 'Rotary year', k: 'year' }, { label: 'Size', f: d => size(d.size || 0) },
          { label: 'Added', f: d => `${R.fmtDate((d.createdAt || '').slice(0, 10))}<br><small class="muted">${E(d.updatedBy || '')}</small>` }, { label: 'Access', f: d => d.access === 'Officers only' ? R.badge('Officers', 'violet') : R.badge('All members', 'green') }],
          actions: d => `<button class="icon-btn" title="Open" data-act="docOpen" data-id="${d.id}"><i class="fa-solid fa-eye"></i></button><button class="icon-btn" title="Download" data-act="docDown" data-id="${d.id}"><i class="fa-solid fa-download"></i></button>${R.W(`<button class="icon-btn" title="Edit details" data-act="docEdit" data-id="${d.id}"><i class="fa-solid fa-pen"></i></button>`)}${R.D(`<button class="icon-btn danger" data-act="docDel" data-id="${d.id}"><i class="fa-solid fa-trash"></i></button>`)}` })}
        <p class="muted small"><i class="fa-solid fa-circle-info"></i> ${R.mode === 'cloud' ? 'Files are stored securely in your Supabase storage; only people with access to this club can open them.' : 'Files are stored in this browser. Export a backup with documents included, or connect the cloud to share them.'}</p>`;
    }
  };
  const icon = d => /pdf/.test(d.mime) ? 'fa-file-pdf' : /image/.test(d.mime) ? 'fa-file-image' : /sheet|excel|csv/.test(d.mime + d.fileName) ? 'fa-file-excel' : /word|document/.test(d.mime) ? 'fa-file-word' : /html/.test(d.mime) ? 'fa-file-code' : 'fa-file-lines';
  const docFields = () => [{ k: 'title', label: 'Title (leave blank to use file name)' }, { k: 'category', label: 'Category', type: 'select', options: R.DOC_CATS, def: 'Other', blank: false }, { k: 'year', label: 'Rotary year', type: 'select', options: R.ryList(), def: R.year(), blank: false },
    { k: 'access', label: 'Who can see it', type: 'select', options: ['All members', 'Officers only'], blank: false }, { k: 'tags', label: 'Tags', ph: 'e.g. global grant, borehole' }, { k: 'notes', label: 'Notes', type: 'textarea' }];
  R.act.docUpload = () => R.modal({ title: 'Upload documents', wide: 1, body: `<div class="drop" id="drop"><i class="fa-solid fa-cloud-arrow-up"></i><p>Drag files here or <label class="link">browse<input type="file" id="docFiles" multiple hidden></label></p><div id="fileList" class="muted small"></div></div>${R.formHTML(docFields())}`,
    onOpen: m => { const inp = m.querySelector('#docFiles'), list = m.querySelector('#fileList'), drop = m.querySelector('#drop'); m._files = []; const show = () => list.innerHTML = m._files.map(f => `${E(f.name)} (${size(f.size)})`).join('<br>');
      inp.onchange = () => { m._files = [...inp.files]; show(); }; drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); m._files = [...e.dataTransfer.files]; show(); }; },
    actions: [{ label: 'Cancel' }, { label: '<i class="fa-solid fa-upload"></i> Upload', cls: 'primary', onClick: async m => {
      const v = R.readForm(m, docFields()); if (!m._files.length) { R.toast('Choose at least one file', 'err'); return false; }
      const max = R.mode === 'cloud' ? 50e6 : 25e6; let ok = 0;
      for (const f of m._files) {
        if (f.size > max) { R.toast(`${f.name} is larger than ${size(max)} — skipped`, 'err'); continue; }
        const doc = { id: R.uid(), clubId: R.cid(), title: v.title && m._files.length === 1 ? v.title : f.name.replace(/\.[^.]+$/, ''), fileName: f.name, mime: f.type, size: f.size, category: v.category, year: v.year, access: v.access, tags: v.tags, notes: v.notes };
        try { await R.filePut(doc, f); R.upsert('docs', doc); ok++; } catch (e) { R.toast('Upload failed: ' + e.message, 'err'); }
      }
      R.toast(`${ok} file(s) uploaded`); R.render();
    } }] });
  R.act.docOpen = async d => { const doc = R.get('docs', d.id); try { const b = await R.fileGet(doc); if (!b) throw new Error('File not found on this device'); const u = URL.createObjectURL(b); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); } catch (e) { R.toast(e.message, 'err'); } };
  R.act.docDown = async d => { const doc = R.get('docs', d.id); try { const b = await R.fileGet(doc); if (!b) throw new Error('File not found on this device'); R.download(doc.fileName, b); } catch (e) { R.toast(e.message, 'err'); } };
  R.act.docEdit = d => { const doc = R.get('docs', d.id); R.openForm({ title: 'Document details', col: 'docs', fields: docFields(), values: doc, onSave: async v => { if (!v.title) v.title = doc.title; Object.assign(doc, v); try { await R.fileMove(doc); } catch (e) { R.toast('Could not change file privacy: ' + e.message, 'err'); return false; } R.upsert('docs', doc); } }); };
  R.act.docDel = d => { const doc = R.get('docs', d.id); R.confirm(`Delete <b>${E(doc.title)}</b> permanently?`, async () => { await R.fileDel(doc); R.remove('docs', doc.id); R.render(); }); };

  /* ---------- templates & generators ---------- */
  const today = () => R.fmtDate(R.today());
  const sig = (...who) => `<div class="sign">${who.map(w => `<div>${w}</div>`).join('')}</div>`;
  R.TEMPLATES = {
    agenda: { icon: 'list-ol', title: 'Board meeting agenda', desc: 'Standard Rotary board agenda with reports from each officer and director.', fields: [{ k: 'date', label: 'Meeting date', type: 'date', def: R.today() }, { k: 'venue', label: 'Venue' }],
      html: v => `<p><b>Date:</b> ${R.fmtDate(v.date)} · <b>Venue:</b> ${E(v.venue || R.club().venue || '')}</p><ol class="agenda-doc"><li>Call to order and Four-Way Test</li><li>Apologies</li><li>Adoption of the agenda</li><li>Minutes of the previous board meeting and matters arising</li><li>President’s remarks</li><li>Secretary’s report (membership changes, correspondence)</li><li>Treasurer’s report (cash position, dues collection, budget vs actual)</li><li>Club Administration</li><li>Membership (prospects, retention, new members)</li><li>Public Image</li><li>Service Projects (Community, Vocational, International, Youth)</li><li>The Rotary Foundation (giving, grants)</li><li>District matters &amp; upcoming events</li><li>Any other business</li><li>Date of next meeting and close</li></ol>${sig('Secretary', 'President')}` },
    agm: { icon: 'users-rectangle', title: 'AGM notice & agenda', desc: 'Notice of the annual general meeting with election of officers.', fields: [{ k: 'date', label: 'AGM date', type: 'date' }, { k: 'venue', label: 'Venue' }, { k: 'time', label: 'Time', type: 'time' }],
      html: v => `<p>Notice is hereby given that the <b>Annual General Meeting</b> of ${E(R.club().name)} will be held on <b>${R.fmtDate(v.date)}</b> at <b>${E(v.time || '')}</b>, ${E(v.venue || '')}.</p><h3>Agenda</h3><ol class="agenda-doc"><li>Call to order, invocation and Four-Way Test</li><li>Confirmation of quorum</li><li>Minutes of the previous AGM</li><li>President’s annual report</li><li>Treasurer’s report and presentation of the financial statement</li><li>Report of the auditor</li><li>Election of officers and directors for the coming Rotary year</li><li>Appointment of auditor</li><li>Any other business</li><li>Closing</li></ol><p>Nominations may be submitted to the Secretary in line with the club bylaws.</p>${sig('Club Secretary')}` },
    proposal: { icon: 'user-plus', title: 'Membership proposal form', desc: 'Form for proposing a new member, with classification and board approval.', fields: [],
      html: () => `<table class="kv form-doc">${['Full name of candidate', 'Date of birth', 'Phone / email', 'Home / business address', 'Profession & employer', 'Proposed classification', 'Proposed membership type', 'Proposer (member)', 'Seconder (member)', 'Reasons for proposal'].map(x => `<tr><th>${x}</th><td>&nbsp;</td></tr>`).join('')}</table><h3>For board use</h3><table class="kv form-doc"><tr><th>Classification check</th><td></td></tr><tr><th>Board decision &amp; date</th><td></td></tr><tr><th>Induction date</th><td></td></tr></table>${sig('Proposer', 'Secretary', 'President')}` },
    induction: { icon: 'certificate', title: 'Induction certificate', desc: 'Welcome certificate for a newly inducted member.', fields: [{ k: 'memberId', label: 'Member', type: 'select', options: () => R.memberOpts(), req: 1 }, { k: 'date', label: 'Induction date', type: 'date', def: R.today() }],
      html: v => `<div class="cert"><div class="cert-wheel">${R.wheel('#F7A81B', '#fff')}</div><p class="cert-sm">This is to certify that</p><p class="cert-name">${E(R.memberName(v.memberId))}</p><p>was inducted as a member of</p><p class="cert-club">${E(R.club().name)}</p><p>on ${R.fmtDate(v.date)}, and joins 1.2 million people of action dedicated to <b>Service Above Self</b>.</p>${sig('President', 'Secretary')}</div>` },
    appreciation: { icon: 'award', title: 'Certificate of appreciation', desc: 'Thank speakers, partners, sponsors and volunteers.', fields: [{ k: 'name', label: 'Presented to', req: 1 }, { k: 'reason', label: 'In appreciation of', req: 1, ph: 'e.g. your inspiring talk on maternal health' }, { k: 'date', label: 'Date', type: 'date', def: R.today() }],
      html: v => `<div class="cert"><div class="cert-wheel">${R.wheel('#F7A81B', '#fff')}</div><p class="cert-sm">Certificate of Appreciation</p><p class="cert-name">${E(v.name)}</p><p>in appreciation of ${E(v.reason)}.</p><p class="cert-club">${E(R.club().name)}</p><p>${R.fmtDate(v.date)}</p>${sig('President')}</div>` },
    letter: { icon: 'envelope-open-text', title: 'Official letter', desc: 'Letterhead letter signed by the President or Secretary.', fields: [{ k: 'to', label: 'To (name & address)', type: 'textarea', req: 1 }, { k: 'subject', label: 'Subject', req: 1 }, { k: 'body', label: 'Letter text', type: 'textarea', rows: 8, req: 1 }, { k: 'signer', label: 'Signed by', type: 'select', options: ['President', 'Secretary', 'Treasurer'], blank: false }],
      html: v => `<p>${today()}</p><p>${E(v.to).replace(/\n/g, '<br>')}</p><p><b>RE: ${E(v.subject).toUpperCase()}</b></p><div class="pre">${E(v.body)}</div><p>Yours in Rotary service,</p>${sig(E(officerOf(v.signer) || v.signer) + '<br>' + E(v.signer))}` },
    reminder: { icon: 'bell', title: 'Dues reminder letter', desc: 'Polite reminder with the member’s current balance.', fields: [{ k: 'memberId', label: 'Member', type: 'select', options: () => R.memberOpts(), req: 1 }],
      html: v => { const m = R.get('members', v.memberId), d = R.memberDues(m.id); return `<p>${today()}</p><p>Dear ${E(m.firstName)},</p><p>Greetings from ${E(R.club().name)}. Our records show a balance of <b>${R.money(d.balance)}</b> on your club dues for the Rotary year ${R.year()} (billed ${R.money(d.billed)}, paid ${R.money(d.paid)}).</p><p>Your dues pay our Rotary International and district obligations and keep our club strong. Kindly clear the balance by bank transfer, Mobile Money or with the Treasurer. If you have already paid, please accept our thanks and share the reference so we can update our records.</p><p>Thank you for your Service Above Self.</p>${sig(E(officerOf('Treasurer') || 'Treasurer') + '<br>Treasurer')}`; } },
    project: { icon: 'diagram-project', title: 'Project proposal outline', desc: 'Grant-ready outline based on Rotary’s project requirements.', fields: [{ k: 'projectId', label: 'Project (optional)', type: 'select', options: () => R.byClub('projects').map(p => [p.id, p.name]) }],
      html: v => { const p = R.get('projects', v.projectId) || {}; return `<table class="kv form-doc">${[['Project title', p.name], ['Area of Focus', p.areaOfFocus], ['Community need (from needs assessment)', p.description], ['Goals & measurable objectives', ''], ['Beneficiaries (number & who)', p.beneficiaries], ['Activities & timeline', (p.start ? R.fmtDate(p.start) + ' – ' + R.fmtDate(p.end) : '')], ['Host & international partners', p.partners], ['Budget & funding sources', p.budget ? R.money(p.budget) + ' · ' + (p.grantType || '') : ''], ['Sustainability plan (who maintains it after Rotary?)', ''], ['Monitoring & evaluation (how will results be measured?)', p.outcomes], ['Project lead', R.memberName(p.leadMemberId)]].map(([a, b]) => `<tr><th>${a}</th><td>${E(b || '')}&nbsp;</td></tr>`).join('')}</table>`; } },
    handover: { icon: 'people-arrows', title: 'Officer handover checklist', desc: 'Everything outgoing officers should pass to incoming officers on 30 June.', fields: [],
      html: () => `<table class="kv form-doc">${[['President', 'Goals achieved vs Club Central; open projects; key contacts; club regalia (collar, bell, gavel, banners)'], ['Secretary', 'Membership register; minutes book; correspondence; My Rotary access; officer reporting to RI'], ['Treasurer', 'Closed books & bank reconciliation; audited accounts; bank & mobile money signatory changes; receipt books; unpaid dues list; RI and district invoices'], ['Foundation Director', 'Giving records; open grants & reports due; club qualification (MOU) status'], ['Service Projects', 'Project files, reports, partner contacts, photos'], ['Public Image', 'Social media logins (transfer ownership securely), brand assets, media contacts'], ['All', 'Documents uploaded to this app; tasks reassigned']].map(([a, b]) => `<tr><th>${a}</th><td>${b}<br><br>☐ Done &nbsp; Signed: ____________</td></tr>`).join('')}</table>${sig('Outgoing President', 'Incoming President')}` }
  };
  R.act.tplOpen = d => {
    const t = R.TEMPLATES[d.k], fields = (t.fields || []).map(f => Object.assign({}, f));
    const go = v => { const html = t.html(v || {}); R.modal({ title: t.title, wide: 1, body: `<div class="doc-preview">${html}</div>`, actions: [...(R.can('write') ? [{ label: '<i class="fa-solid fa-folder-plus"></i> Save to library', onClick: async () => { const doc = { id: R.uid(), clubId: R.cid(), title: t.title + ' – ' + today(), fileName: t.title.replace(/\W+/g, '-') + '.html', mime: 'text/html', category: d.k === 'agenda' || d.k === 'agm' ? 'Agendas' : d.k.includes('cert') || d.k === 'induction' || d.k === 'appreciation' ? 'Certificates' : 'Letters & correspondence', year: R.year(), access: 'All members' }; const blob = new Blob([`<!DOCTYPE html><meta charset="utf-8"><title>${E(doc.title)}</title><link rel="stylesheet" href="${new URL('app.css', location.href)}"><body class="print-doc"><h1 class="pd-title">${E(t.title)}</h1>${html}</body>`], { type: 'text/html' }); doc.size = blob.size; try { await R.filePut(doc, blob); R.upsert('docs', doc); R.toast('Saved to the document library'); } catch (e) { R.toast(e.message, 'err'); } } }] : []), { label: '<i class="fa-solid fa-print"></i> Print / PDF', cls: 'primary', onClick: () => { R.printDoc(t.title, html); return false; } }] }); };
    if (!fields.length) return go({});
    R.openForm({ title: t.title, fields, saveLabel: 'Generate', onSave: v => { setTimeout(() => go(v), 30); } });
  };

  /* ========== USERS & ACCESS (cloud) ========== */
  R.modules.users = {
    title: 'Users & access', admin: true, needsClub: false,
    render: () => {
      if (R.mode !== 'cloud') return `${R.head('Users & access')}<div class="empty big"><i class="fa-solid fa-user-lock"></i><h3>Logins need the cloud</h3><p>In local mode the app is used on one device without logins. Connect your Supabase project to give each officer their own login and role.</p><a class="btn primary" href="#/settings/cloud">Set up the cloud</a></div>`;
      setTimeout(loadUsers, 10);
      return `${R.head('Users & access', 'Approve new sign-ups and decide what each person can see and do.', '<button class="btn" data-act="reloadUsers"><i class="fa-solid fa-rotate"></i> Refresh</button>')}
        <div class="card"><h3>How access works</h3><div class="feature-grid">${Object.entries({ super_admin: 'Everything in every district, including adding districts and assigning district admins.', district_admin: 'All clubs in their district: register clubs, see every club’s data, approve users for their district.', club_admin: 'Full control of one club, including deleting records and approving members.', club_officer: 'Day-to-day work in one club: members, meetings, money, documents. Cannot delete.', member: 'View-only access to their club: planner, notices, documents for all members, own statement.' }).map(([k, v]) => `<div class="feat"><i class="fa-solid fa-user-shield"></i><div><b>${R.ROLES[k]}</b><p>${v}</p></div></div>`).join('')}</div>
        <p class="muted small">New people sign up on the login screen with their email. They appear below as “Pending approval” until you assign a role.</p></div>
        <div id="usersBox"><div class="empty"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading users…</p></div></div>`;
    }
  };
  async function loadUsers() {
    const box = document.getElementById('usersBox'); if (!box) return;
    const { data, error } = await R.sb.from('user_roles').select('*').order('created_at', { ascending: false });
    if (error) { box.innerHTML = `<div class="empty"><p>${E(error.message)}</p></div>`; return; }
    R._users = data;
    box.innerHTML = R.table({ rows: data, empty: 'No users yet.', cols: [{ label: 'Person', f: u => `<b>${E(u.full_name || u.email)}</b><br><small class="muted">${E(u.email)}</small>` }, { label: 'Role', f: u => R.badge(R.ROLES[u.role] || u.role, u.role === 'pending' ? 'orange' : u.role.includes('admin') ? 'violet' : 'blue') },
      { label: 'District', f: u => E((R.get('districts', u.district_id) || {}).number || '—') }, { label: 'Club', f: u => E((R.get('clubs', u.club_id) || {}).name || '—') }, { label: 'Since', f: u => R.fmtDate((u.created_at || '').slice(0, 10)) }],
      actions: u => u.user_id === R.user.id ? '<small class="muted">you</small>' : `<button class="btn sm" data-act="userRole" data-id="${u.user_id}"><i class="fa-solid fa-user-gear"></i> Set access</button>` });
  }
  R.act.reloadUsers = loadUsers;
  R.act.userRole = d => {
    const u = R._users.find(x => x.user_id === d.id);
    const roles = Object.keys(R.ROLES).filter(r => R.can('super') || !['super_admin', 'district_admin'].includes(r));
    const myD = R.roleRow && R.roleRow.district_id;
    const fields = [{ k: 'full_name', label: 'Full name' }, { k: 'role', label: 'Role', type: 'select', options: roles.map(r => [r, R.ROLES[r]]), blank: false },
      { k: 'district_id', label: 'District', type: 'select', options: R.state.districts.filter(x => R.can('super') || x.id === myD).map(x => [x.id, 'District ' + x.number]) },
      { k: 'club_id', label: 'Club (for club roles)', type: 'select', options: R.state.clubs.filter(c => R.can('super') || c.districtId === myD).map(c => [c.id, c.name]) }];
    R.openForm({ title: 'Access for ' + E(u.email), fields, values: u, onSave: async v => {
      if (['club_admin', 'club_officer', 'member'].includes(v.role) && !v.club_id) { R.toast('Choose a club for this role', 'err'); return false; }
      if (v.club_id) v.district_id = (R.get('clubs', v.club_id) || {}).districtId || v.district_id;
      if (v.role === 'district_admin' && !v.district_id) { R.toast('Choose a district', 'err'); return false; }
      const { error } = await R.sb.rpc('set_user_role', { target: u.user_id, new_role: v.role, d: v.district_id || null, c: v.club_id || null, name: v.full_name || null });
      if (error) R.toast(error.message, 'err'); else { R.toast('Access updated'); loadUsers(); }
    } });
  };

  /* ========== SETTINGS ========== */
  R.modules.settings = {
    title: 'Settings', needsClub: false,
    render: (tab = 'general') => {
      const top = R.head('Settings', 'Cloud connection, backups, data and preferences.') + R.tabs([['general', '<i class="fa-solid fa-sliders"></i> General'], ['cloud', '<i class="fa-solid fa-cloud"></i> Cloud & logins'], ['data', '<i class="fa-solid fa-database"></i> Backup & data'], ['privacy', '<i class="fa-solid fa-user-shield"></i> Privacy & consent'], ['recovery', '<i class="fa-solid fa-trash-arrow-up"></i> Recover deleted'], ['about', '<i class="fa-solid fa-circle-info"></i> About']], tab, 'settings');
      if (tab === 'privacy') {
        if (!R.club()) return top + R.needClub();
        const c = R.club(), act = R.byClub('members').filter(R.isActive), withC = act.filter(m => m.consentDate);
        return top + `<div class="grid2"><div class="card"><h3><i class="fa-solid fa-file-shield"></i> ${E(c.name)} privacy notice</h3><p class="muted small">Share this with every member (e.g. at induction and on WhatsApp). Placeholders in {BRACES} are filled in automatically. This is a starting template, not legal advice — have it reviewed by a member with legal expertise.</p>
            <textarea id="privText" rows="18" class="mono" ${R.can('write') ? '' : 'readonly'}>${E(c.privacyNotice || R.DEFAULT_PRIVACY)}</textarea>
            <div class="card-acts">${R.W('<button class="btn primary" data-act="savePrivacy"><i class="fa-solid fa-floppy-disk"></i> Save notice</button>')}<button class="btn" data-act="printPrivacy"><i class="fa-solid fa-print"></i> Print notice</button><button class="btn" data-act="printConsent"><i class="fa-solid fa-file-signature"></i> Print consent form</button></div></div>
          <div class="card"><h3><i class="fa-solid fa-scale-balanced"></i> Your duties under the Data Protection and Privacy Act, 2019</h3>
            <div class="kpis small">${R.kpi('user-check', 'Consent recorded', `${withC.length} / ${act.length}`, R.pct(withC.length, act.length) + '% of active members', withC.length === act.length ? 'grass' : 'orange')}</div>
            <ul class="steps-list small"><li><b>Consent & purpose:</b> collect only what the club needs, tell members why (the notice), and record their consent in each profile.</li>
            <li><b>Access:</b> any member can ask what you hold — use <b>Data report</b> on their profile.</li><li><b>Correction:</b> update the profile and the change is kept in history.</li>
            <li><b>Erasure:</b> use <b>Erase data</b> on the profile; money records stay balanced but anonymised.</li>
            <li><b>Security:</b> only give officers the role they need (Users &amp; access); national ID numbers are masked for non-admins; “Officers only” documents are hidden from members by the database.</li>
            <li><b>Breaches:</b> if data is lost or exposed, inform the Personal Data Protection Office and affected members promptly.</li>
            <li><b>Registration:</b> organisations processing personal data may need to register with the Personal Data Protection Office (PDPO) — the district can register on behalf of its clubs.</li></ul>
            ${act.length - withC.length ? `<h4>Members without consent</h4><p class="small">${act.filter(m => !m.consentDate).map(m => `<a href="#" data-act="memberForm" data-id="${m.id}">${E(m.firstName + ' ' + m.lastName)}</a>`).join(', ')}</p>` : ''}</div></div>`;
      }
      if (tab === 'recovery') {
        if (R.mode !== 'cloud') return top + `<div class="empty big"><i class="fa-solid fa-trash-arrow-up"></i><h3>Available with the cloud</h3><p>In cloud mode the database keeps a tamper-proof copy of every change and deletion, so admins can restore anything deleted by mistake.</p></div>`;
        if (!R.can('admin') && R.role !== 'club_admin') return top + `<div class="empty"><p>Only admins can recover deleted records.</p></div>`;
        setTimeout(loadDeleted, 10);
        return top + `<div class="card"><h3><i class="fa-solid fa-trash-arrow-up"></i> Recently deleted</h3><p class="muted small">Every deletion is kept by the database. Restore anything removed by mistake (TEST data removals are listed too).</p><div id="delBox"><p class="muted">Loading…</p></div></div>`;
      }
      const cfg = R.cfg();
      if (tab === 'cloud') return top + `<div class="grid2"><div class="card"><h3>Connection status</h3>
          ${R.mode === 'cloud' ? `<p class="ok-line"><i class="fa-solid fa-circle-check"></i> Connected to <b>${E(cfg.url.replace(/^https?:\/\//, ''))}</b> as <b>${E(R.user ? R.user.email : '')}</b> (${E(R.ROLES[R.role])}).</p><p>${R.pending() ? R.pending() + ' change(s) waiting to save.' : 'Everything is saved.'}</p>
            <div class="card-acts"><button class="btn" data-act="signOut"><i class="fa-solid fa-right-from-bracket"></i> Sign out</button>${R.can('super') ? '<button class="btn" data-act="pushLocal"><i class="fa-solid fa-upload"></i> Copy this device’s local data to the cloud</button>' : ''}${cfg.fromFile ? '' : '<button class="btn danger" data-act="disconnect">Disconnect this device</button>'}</div>`
          : `<p><i class="fa-solid fa-laptop"></i> <b>Local mode.</b> Data is saved only in this browser on this device.</p>
            ${(window.RCM_CONFIG || {}).supabaseUrl ? `<div class="note"><b>Your club’s shared cloud is set up.</b> This device was switched to offline mode. <button class="btn primary sm" data-act="useShared"><i class="fa-solid fa-cloud"></i> Use the shared cloud</button></div>` : ''}
            ${R.formHTML([{ k: 'url', label: 'Supabase Project URL', ph: 'https://xxxxxxxx.supabase.co', full: 1 }, { k: 'key', label: 'Supabase anon (public) key', ph: 'eyJhbGciOi… or sb_publishable_…', full: 1, help: 'Use the <b>anon / publishable</b> key only — never the service_role key.' }], { url: cfg.url, key: cfg.key })}
            <div class="card-acts"><button class="btn" data-act="testCloud"><i class="fa-solid fa-plug"></i> Test connection</button><button class="btn primary" data-act="connectCloud"><i class="fa-solid fa-cloud"></i> Connect &amp; sign in</button></div>`}</div>
        <div class="card"><h3>Set up your cloud in 10 minutes</h3><ol class="steps-list">
          <li>Go to <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a> and create a free account and a new project (choose a region close to Uganda, e.g. Europe or South Africa if offered).</li>
          <li>Open <b>SQL Editor → New query</b>, paste the contents of <a href="supabase/schema.sql" target="_blank">schema.sql</a> and click <b>Run</b>. This creates the secure tables, roles and file storage.</li>
          <li>Open <b>Project Settings → API</b> and copy the <b>Project URL</b> and the <b>anon / publishable key</b>.</li>
          <li>Paste them here and click <b>Connect &amp; sign in</b>. Create your account — <b>the first account becomes Super admin</b>.</li>
          <li>Optional: put the same two values in <code>app/config.js</code> and publish, so every device connects automatically.</li>
          <li>Invite officers to sign up, then approve them under <b>Users &amp; access</b>.</li></ol>
          <p class="muted small">Security: every row is protected by Postgres row-level security. Club users only ever receive their own club’s data; district admins see their district.</p></div></div>`;
      if (tab === 'data') return top + `<div class="grid2"><div class="card"><h3><i class="fa-solid fa-download"></i> Backup</h3><p>Download everything as one file. Keep backups safe — they contain personal data.</p>
          <label class="chk"><input type="checkbox" id="bkDocs" checked> Include uploaded documents</label><div class="card-acts"><button class="btn primary" data-act="exportAll"><i class="fa-solid fa-file-export"></i> Download backup</button></div>
          <h3><i class="fa-solid fa-upload"></i> Restore</h3><p>Load a backup file. Records with the same ID are updated; others are added.</p><input type="file" id="bkFile" accept=".json,application/json"><div class="card-acts">${R.W('<button class="btn" data-act="importAll"><i class="fa-solid fa-file-import"></i> Restore backup</button>')}</div></div>
        <div class="card"><h3><i class="fa-solid fa-flask"></i> TEST clubs (practice data)</h3>
          ${(() => { const t = testSet(); return t.clubs.length ? `<p><b>${t.clubs.length} TEST club(s)</b> with <b>${t.total}</b> linked records and <b>${t.docs}</b> test file(s):</p><ul class="small">${t.clubs.map(c => `<li>${E(c.name)}</li>`).join('')}</ul>` : '<p>Create three clearly marked TEST clubs that exercise every feature. Every test record carries a hidden <code>sample</code> tag, so removing them never touches live data.</p>'; })()}
          <div class="card-acts">${R.can('clubs') ? '<button class="btn" data-act="loadDemo"><i class="fa-solid fa-flask"></i> Create TEST clubs</button>' : ''}${R.can('clubs') && R.can('delete') ? '<button class="btn danger" data-act="delSample"><i class="fa-solid fa-broom"></i> Remove all TEST data</button>' : ''}</div>
          ${R.mode === 'local' ? `<h3><i class="fa-solid fa-triangle-exclamation"></i> Danger zone</h3><p>Erase everything stored on this device.</p><button class="btn danger" data-act="resetAll">Erase all local data</button>` : ''}
          <h3><i class="fa-solid fa-chart-simple"></i> What’s stored</h3>${R.table({ rows: R.COLS.map(c => ({ c, n: R.state[c].length })).filter(x => x.n), cols: [{ label: 'Records', f: x => E(x.c) }, { label: 'Count', num: 1, f: x => x.n }] })}</div></div>`;
      if (tab === 'about') return top + `<div class="card"><div class="w-hero"><div class="w-logo">${R.wheel('#F7A81B', '#17458F')}</div><div><h2>Rotary Club Manager</h2><p>Part of <b>Everything Rotary</b> · Authored by <b>Brian Odoch Emmanuel</b>.</p><p class="muted">An independent tool to help Rotary clubs and districts run day-to-day operations. It is not an official product of Rotary International and does not replace My Rotary, Rotary Club Central or the Grant Center — use it alongside them.</p><p><a href="../index.html"><i class="fa-solid fa-arrow-left"></i> Back to the Everything Rotary learning guide</a></p></div></div></div>`;
      return top + `<div class="card"><h3>Preferences</h3>${R.formHTML([{ k: 'currency', label: 'Default currency for new clubs', type: 'select', options: R.CURRENCIES, blank: false }], R.prefs)}<button class="btn primary" data-act="savePrefs">Save</button>
        <p class="muted small">Each club has its own currency and dues settings under <a href="#/clubs">Clubs</a>.</p></div>
        <div class="card"><h3>Your role</h3><p>${E(R.ROLES[R.role])}${R.roleRow && R.roleRow.club_id ? ' · ' + E((R.get('clubs', R.roleRow.club_id) || {}).name || '') : ''}</p></div>`;
    }
  };
  R.act.savePrefs = (d, el) => { R.prefs.currency = el.closest('.card').querySelector('#f_currency').value; R.savePrefs(); R.toast('Saved'); };
  const cfgFromForm = () => ({ url: (document.getElementById('f_url') || {}).value.trim().replace(/\/+$/, ''), key: (document.getElementById('f_key') || {}).value.trim() });
  R.act.testCloud = async () => {
    const c = cfgFromForm(); if (!/^https:\/\/.+/.test(c.url) || c.key.length < 20) return R.toast('Enter the Project URL (https://…) and the anon key', 'err');
    if (/service_role/.test(atobSafe(c.key))) return R.toast('That is the service_role key. Use the anon / publishable key instead.', 'err');
    try { const sb = window.supabase.createClient(c.url, c.key); const { error } = await sb.from('records').select('id').limit(1); if (error && !/permission|JWT|row-level/i.test(error.message)) throw error; R.toast('Connection works and the schema is installed'); }
    catch (e) { R.toast('Problem: ' + (e.message || e) + (/relation|does not exist|schema cache/i.test(e.message || '') ? ' — run schema.sql in the Supabase SQL editor first.' : ''), 'err'); }
  };
  const atobSafe = k => { try { return atob(k.split('.')[1] || ''); } catch (e) { return ''; } };
  R.act.connectCloud = () => { const c = cfgFromForm(); if (!/^https:\/\/.+/.test(c.url) || c.key.length < 20) return R.toast('Enter the Project URL and anon key', 'err'); if (/service_role/.test(atobSafe(c.key))) return R.toast('Never use the service_role key here.', 'err'); R.saveCfg(c); location.hash = '#/dashboard'; location.reload(); };
  R.act.useShared = () => { R.clearCfg(); location.hash = '#/dashboard'; location.reload(); };
  R.act.disconnect = () => R.confirm('Disconnect this device from the cloud and return to local mode? Cloud data stays safe online.', () => { R.saveCfg({ url: '', key: '', off: true }); location.reload(); }, 'Disconnect');
  R.act.pushLocal = () => {
    const local = R.loadLocal(); const n = R.sum(R.COLS, c => local[c].length);
    if (!n) return R.toast('No local data found on this device', 'err');
    R.confirm(`Copy ${n} records from this device into the cloud? Existing cloud records with the same ID will be updated.`, async () => {
      R.COLS.forEach(c => local[c].forEach(o => { if (!R.get(c, o.id)) R.state[c].push(o); R.upsert(c, o, { noAudit: true }); }));
      for (const d of local.docs) { try { const db = await new Promise(r => { const q = indexedDB.open('rcm_files', 1); q.onsuccess = () => r(q.result); q.onupgradeneeded = () => q.result.createObjectStore('files'); }); const blob = await new Promise(r => { const g = db.transaction('files').objectStore('files').get(d.id); g.onsuccess = () => r(g.result); g.onerror = () => r(null); }); if (blob) { await R.filePut(d, blob); R.upsert('docs', d, { noAudit: true }); } } catch (e) { console.warn(e); } }
      R.toast('Local data is being copied to the cloud'); R.render();
    }, 'Copy to cloud');
  };
  R.act.exportAll = async () => {
    const out = { app: 'rotary-club-manager', version: 1, exportedAt: new Date().toISOString(), mode: R.mode, state: R.state, files: {} };
    if ((document.getElementById('bkDocs') || { checked: true }).checked) for (const d of R.state.docs) { try { const b = await R.fileGet(d); if (b) out.files[d.id] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); } catch (e) { } }
    R.download(`rotary-club-manager-backup-${R.today()}.json`, JSON.stringify(out), 'application/json'); R.log('Downloaded backup', ''); R.prefs.lastBackup = new Date().toISOString(); R.savePrefs(); R.toast('Backup downloaded — store it somewhere safe'); R.render();
  };
  R.act.importAll = async () => {
    const f = document.getElementById('bkFile').files[0]; if (!f) return R.toast('Choose a backup file', 'err');
    let j; try { j = JSON.parse(await f.text()); } catch (e) { return R.toast('That file is not a valid backup', 'err'); }
    if (j.app !== 'rotary-club-manager' || !j.state) return R.toast('That file is not a Rotary Club Manager backup', 'err');
    R.confirm('Restore this backup? Matching records will be overwritten.', async () => {
      let n = 0; R.COLS.forEach(c => (j.state[c] || []).forEach(o => { R.upsert(c, o, { noAudit: true }); n++; }));
      for (const [id, url] of Object.entries(j.files || {})) { const d = R.get('docs', id); if (d) { try { const b = await (await fetch(url)).blob(); await R.filePut(d, b); R.upsert('docs', d, { noAudit: true }); } catch (e) { } } }
      R.log('Restored backup', n + ' records'); R.toast(`Restored ${n} records`); R.start(R.mode === 'cloud');
    }, 'Restore');
  };
  /* TEST data = records tagged sample:true, or anything inside a TEST club. Live records are never tagged. */
  function testSet() {
    const ids = new Set(R.state.clubs.filter(c => c.sample).map(c => c.id)), list = [];
    R.COLS.filter(c => c !== 'districts').forEach(c => R.all(c).forEach(x => { if (x.sample || ids.has(x.clubId) || (c === 'clubs' && ids.has(x.id))) list.push([c, x]); }));
    return { clubs: R.state.clubs.filter(c => c.sample), list, total: list.length, docs: list.filter(([c]) => c === 'docs').length, ids };
  }
  R.act.delSample = () => {
    const t = testSet(); if (!t.total) return R.toast('There is no TEST data to remove');
    const live = R.state.clubs.length - t.clubs.length;
    R.confirm(`Remove <b>${t.clubs.length} TEST club(s)</b> and <b>${t.total} test records</b> (including ${t.docs} test file(s))?<br><br><i class="fa-solid fa-shield-halved"></i> Your <b>${live} live club(s)</b> and their data are not affected.`, async () => {
      for (const [c, x] of t.list) if (c === 'docs') await R.fileDel(x);
      // children first, clubs last
      t.list.sort((a, b) => (a[0] === 'clubs') - (b[0] === 'clubs')).forEach(([c, x]) => R.remove(c, x.id, { noAudit: true }));
      if (!R.get('clubs', R.prefs.activeClubId)) { R.prefs.activeClubId = (R.state.clubs[0] || {}).id || null; R.savePrefs(); }
      R.log('Removed TEST data', `${t.clubs.length} clubs, ${t.total} records`); R.toast('All TEST data removed — live data untouched'); location.hash = R.state.clubs.length ? '#/dashboard' : '#/welcome'; R.render();
    }, 'Remove TEST data');
  };
  R.act.resetAll = () => R.confirm('Erase ALL clubs, members, money records and documents stored on this device? Download a backup first if unsure.', () => { localStorage.removeItem('rcm_state_v1'); indexedDB.deleteDatabase('rcm_files'); localStorage.removeItem('rcm_prefs_v1'); location.hash = ''; location.reload(); }, 'Erase everything');

  /* ---------- privacy notice & consent form ---------- */
  const fillNotice = t => { const c = R.club(), d = R.district(); return t.replace(/\{CLUB\}/g, c.name).replace(/\{DISTRICT\}/g, d ? d.number : '').replace(/\{SECRETARY\}/g, officerOf('Secretary') || 'the Club Secretary').replace(/\{EMAIL\}/g, c.email || ''); };
  R.act.savePrivacy = () => { const c = R.club(); c.privacyNotice = document.getElementById('privText').value; R.upsert('clubs', c); R.toast('Privacy notice saved'); };
  R.act.printPrivacy = () => R.printDoc('Privacy notice', `<div class="pre">${E(fillNotice(document.getElementById('privText').value))}</div>`);
  R.act.printConsent = () => R.printDoc('Member data consent form', `<p>I have read the club’s privacy notice and agree that <b>${E(R.club().name)}</b> may keep and use my personal data as described. Please tick what you agree to:</p>
    <table class="kv form-doc">${R.CONSENT_SCOPES.map(s => `<tr><th>☐</th><td>${E(s)}</td></tr>`).join('')}</table>
    <table class="kv form-doc"><tr><th>Full name</th><td></td></tr><tr><th>Phone / email</th><td></td></tr><tr><th>Signature</th><td></td></tr><tr><th>Date</th><td></td></tr></table>
    <p class="muted small">You can withdraw consent for optional uses, or ask to see, correct or erase your data, at any time by contacting the Club Secretary.</p>${''}<div class="sign"><div>Received by (Secretary)</div><div>Date entered in Club Manager</div></div>`);

  /* ---------- recover deleted records (cloud history) ---------- */
  async function loadDeleted() {
    const box = document.getElementById('delBox'); if (!box) return;
    const { data, error } = await R.sb.from('record_history').select('id,record_id,collection,old_data,changed_by_email,changed_at').eq('action', 'delete').order('changed_at', { ascending: false }).limit(200);
    if (error) { box.innerHTML = `<p class="muted">Not available yet: ${E(error.message)}. Re-run the latest database script.</p>`; return; }
    const rows = data.filter(h => !R.get(h.collection, h.record_id) && h.collection !== 'audit');
    R._deleted = rows;
    box.innerHTML = R.table({ rows, empty: 'Nothing has been deleted.', cols: [{ label: 'Deleted', f: h => new Date(h.changed_at).toLocaleString('en-GB') }, { label: 'By', f: h => E(h.changed_by_email || '') }, { label: 'Type', f: h => E(h.collection) }, { label: 'Item', f: h => { const o = h.old_data || {}; return `${o.sample ? '<span class="badge b-test">TEST</span> ' : ''}${E(o.title || o.name || (o.firstName ? o.firstName + ' ' + (o.lastName || '') : '') || o.description || o.fund || h.record_id)}`; } }],
      actions: h => `<button class="btn sm" data-act="restoreDeleted" data-id="${h.id}"><i class="fa-solid fa-rotate-left"></i> Restore</button>` });
  }
  R.act.restoreDeleted = d => { const h = R._deleted.find(x => String(x.id) === d.id); if (!h) return; R.confirm(`Restore this ${E(h.collection.replace(/s$/, ''))}?`, () => { const o = Object.assign({}, h.old_data, { id: h.record_id }); if (!R.get(h.collection, o.id)) { R.upsert(h.collection, o, { noAudit: true }); R.log('Restored deleted ' + h.collection.replace(/s$/, ''), o.title || o.name || o.description || '', o.clubId); } R.toast('Restored'); setTimeout(loadDeleted, 600); }, 'Restore'); };

  /* ---------- backup reminder for admins ---------- */
  R.backupDue = () => R.can('delete') && R.state.clubs.some(c => !c.sample) && (!R.prefs.lastBackup || (Date.now() - new Date(R.prefs.lastBackup)) > 7 * 864e5);
})();
