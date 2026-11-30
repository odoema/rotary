/* =========================================================
   ROTARY CLUB MANAGER — finance (accounting, dues & billing,
   Foundation giving, budget, accounts) and reports
   ========================================================= */
(function () {
  const R = window.RCM, E = R.esc;
  const cat = id => R.get('categories', id) || { name: '—', type: '' };
  const cats = type => R.all('categories').filter(c => (!type || c.type === type) && (!c.clubId || c.clubId === R.cid())).sort((a, b) => a.code.localeCompare(b.code));

  /* ---------- transactions ---------- */
  R.act.txForm = d => {
    const t = R.get('transactions', d.id) || { clubId: R.cid(), date: R.today(), type: d.type || 'income', categoryId: d.project ? 'cat5300' : (d.type === 'expense' ? 'cat5200' : 'cat4100'), memberId: d.member || '', projectId: d.project || '', amount: d.amount ? R.num(d.amount) : '', invoiceId: d.invoice || '', method: 'Cash' };
    if (t.id && (t.status === 'void' || R.isLocked(t.date))) return R.act.recView({ col: 'transactions', id: t.id });
    const accs = R.byClub('accounts');
    const fields = () => [{ k: 'type', label: 'Type', type: 'select', blank: false, options: [['income', 'Money in (income)'], ['expense', 'Money out (expense)'], ['transfer', 'Transfer between accounts']] },
      { k: 'date', label: 'Date', type: 'date', req: 1 }, { k: 'amount', label: `Amount (${R.cur()})`, type: 'number', min: 0, req: 1 },
      { k: 'categoryId', label: 'Category', type: 'select', options: cats().map(c => [c.id, `${c.code} · ${c.name} (${c.type})`]) },
      { k: 'accountId', label: 'Account (from / into)', type: 'select', req: 1, options: accs.map(a => [a.id, a.name]), def: (accs[0] || {}).id }, { k: 'toAccountId', label: 'Transfer to (transfers only)', type: 'select', options: accs.map(a => [a.id, a.name]) },
      { k: 'method', label: 'Payment method', type: 'select', options: R.PAY_METHODS, blank: false }, { k: 'ref', label: 'Reference / receipt no. / MoMo ID' },
      { k: 'memberId', label: 'Member (if a member paid)', type: 'select', options: () => R.memberOpts(R.cid(), true) }, { k: 'projectId', label: 'Project (if for a project)', type: 'select', options: () => R.byClub('projects').map(p => [p.id, p.name]) },
      { k: 'description', label: 'Description', full: 1 }];
    R.openForm({ title: t.id ? 'Edit transaction' : (t.type === 'expense' ? 'Record money out' : 'Record money in'), wide: 1, col: 'transactions', fields: fields(), values: t,
      extra: R.lockDate() ? `<p class="muted small"><i class="fa-solid fa-lock"></i> Books are closed up to ${R.fmtDate(R.lockDate())}. Use a later date.</p>` : '', onSave: v => {
      if (R.isLocked(v.date)) { R.toast(`The books are closed up to ${R.fmtDate(R.lockDate())}. Choose a later date.`, 'err'); return false; }
      if (v.type === 'transfer' && (!v.toAccountId || v.toAccountId === v.accountId)) { R.toast('Choose a different account to transfer to', 'err'); return false; }
      if (v.type !== 'transfer' && !v.categoryId) { R.toast('Choose a category', 'err'); return false; }
      if (v.type !== 'transfer' && cat(v.categoryId).type !== v.type) { R.toast(`That category is for ${cat(v.categoryId).type}. Pick a matching one.`, 'err'); return false; }
      const isNew = !t.id; Object.assign(t, v); if (!t.description) t.description = cat(t.categoryId).name + (t.memberId ? ' – ' + R.memberName(t.memberId) : '');
      if (!t.receiptNo && t.type === 'income') t.receiptNo = nextReceipt();
      R.upsert('transactions', t); R.toast('Saved');
      if (isNew && t.type === 'income' && t.memberId) setTimeout(() => R.modal({ title: 'Payment recorded', body: `<p>${R.money(t.amount)} from <b>${E(R.memberName(t.memberId))}</b> saved as receipt <b>${E(t.receiptNo)}</b>.</p>`, actions: [{ label: 'Close' }, { label: '<i class="fa-solid fa-print"></i> Print receipt', cls: 'primary', onClick: () => R.act.receipt({ id: t.id }) }] }), 50);
    } });
  };
  const nextReceipt = () => { const y = R.ryStart(R.year()); const n = R.byClub('transactions').filter(t => t.receiptNo && t.receiptNo.startsWith(y + '-')).length + 1; return `${y}-${String(n).padStart(4, '0')}`; };
  /* ---------- void (never delete) money records ---------- */
  const COL_NAME = { transactions: 'transaction', invoices: 'charge', contributions: 'Foundation gift' };
  R.act.voidRec = d => {
    const o = R.get(d.col, d.id); if (!o) return;
    if (o.status === 'void') return R.toast('Already voided', 'err');
    if (R.isLocked(o.date, o.clubId)) return R.toast(`The books are closed up to ${R.fmtDate(R.lockDate(o.clubId))}. Record a correcting entry in an open period instead.`, 'err');
    const linked = d.col === 'contributions' && o.txId ? R.get('transactions', o.txId) : null;
    R.openForm({ title: `Void ${COL_NAME[d.col]}`, saveLabel: 'Void it', col: d.col, values: o, fields: [{ k: 'voidReason', label: 'Reason (required — kept permanently)', type: 'textarea', req: 1, ph: 'e.g. Entered twice; wrong member; payment bounced' }],
      extra: `<p class="muted small"><i class="fa-solid fa-shield-halved"></i> Money records are never deleted. A voided ${COL_NAME[d.col]} stays visible (struck through) with your name and reason, and is left out of all totals.${linked ? ' The linked club income entry will be voided too.' : ''}</p>`,
      onSave: v => {
        const stamp = { status: 'void', voidReason: v.voidReason, voidedAt: new Date().toISOString(), voidedBy: R.user ? R.user.email : 'This device' };
        Object.assign(o, stamp); R.upsert(d.col, o); R.log('Voided ' + COL_NAME[d.col], `${o.description || o.fund || ''} ${o.amount || o.amountUSD || ''} — ${v.voidReason}`, o.clubId);
        if (linked && linked.status !== 'void' && !R.isLocked(linked.date)) { Object.assign(linked, stamp, { voidReason: 'Linked gift voided: ' + v.voidReason }); R.upsert('transactions', linked, { noAudit: true }); }
        R.toast('Voided — kept on record');
      } });
  };
  /* read-only view with change history */
  R.act.recView = async d => {
    const o = R.get(d.col, d.id); if (!o) return;
    const rows = Object.entries({ Date: R.fmtDate(o.date), Amount: o.amount !== undefined ? R.money(o.amount) : R.usd(o.amountUSD), Description: o.description || o.fund || '', Member: R.memberName(o.memberId) || o.donorName || '', Category: o.categoryId ? cat(o.categoryId).name : '', Method: o.method || '', Reference: o.receiptNo || o.ref || '', 'Recorded by': o.updatedBy || '' }).filter(([, v]) => v);
    const m = R.modal({ title: `${o.status === 'void' ? '<span class="badge b-red">VOID</span> ' : ''}${R.isLocked(o.date, o.clubId) ? '<i class="fa-solid fa-lock"></i> ' : ''}${E(COL_NAME[d.col] || 'Record')} details`, wide: 1,
      body: `${o.status === 'void' ? `<div class="note"><b>Voided</b> by ${E(o.voidedBy || '')} on ${new Date(o.voidedAt).toLocaleString('en-GB')}: ${E(o.voidReason || '')}</div>` : ''}${R.isLocked(o.date, o.clubId) && o.status !== 'void' ? `<div class="note"><i class="fa-solid fa-lock"></i> This is in a closed period (books closed up to ${R.fmtDate(R.lockDate(o.clubId))}), so it can’t be changed.</div>` : ''}
        <table class="kv">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${E(b)}</td></tr>`).join('')}</table><h4><i class="fa-solid fa-clock-rotate-left"></i> Change history</h4><div id="histBox"><p class="muted">Loading…</p></div>`,
      actions: [...(o.type === 'income' && o.status !== 'void' ? [{ label: '<i class="fa-solid fa-receipt"></i> Receipt', onClick: () => { R.act.receipt({ id: o.id }); return false; } }] : []), { label: 'Close' }] });
    m.querySelector('#histBox').innerHTML = await R.historyHTML(d.col, o);
  };
  R.act.history = d => R.act.recView(d);
  const FIELD = { amount: 'Amount', amountUSD: 'Amount (USD)', date: 'Date', description: 'Description', categoryId: 'Category', accountId: 'Account', memberId: 'Member', method: 'Method', ref: 'Reference', status: 'Status', voidReason: 'Void reason', fund: 'Fund', type: 'Type' };
  const fmtVal = (k, v) => v === undefined || v === '' || v === null ? '—' : k === 'amount' ? R.money(v) : k === 'amountUSD' ? R.usd(v) : k === 'categoryId' ? cat(v).name : k === 'accountId' ? ((R.get('accounts', v) || {}).name || v) : k === 'memberId' ? (R.memberName(v) || v) : String(v);
  R.historyHTML = async (col, o) => {
    let items = [];
    if (R.mode === 'cloud') {
      const { data, error } = await R.sb.from('record_history').select('action,old_data,new_data,changed_by_email,changed_at').eq('record_id', o.id).order('changed_at', { ascending: false }).limit(50);
      if (error) return `<p class="muted small">History is not available yet (${E(error.message)}). Re-run the latest database script.</p>`;
      items = data.map(h => { const diff = {}; if (h.action === 'update') Object.keys(FIELD).forEach(k => { const a = (h.old_data || {})[k], b = (h.new_data || {})[k]; if (JSON.stringify(a) !== JSON.stringify(b)) diff[k] = [a, b]; }); return { at: h.changed_at, by: h.changed_by_email || 'unknown', note: h.action === 'delete' ? 'Deleted' : '', diff }; });
    } else items = (o.history || []).slice().reverse();
    const created = `<li><b>${o.createdAt ? new Date(o.createdAt).toLocaleString('en-GB') : ''}</b> — created${o.updatedBy && !items.length ? ' by ' + E(o.updatedBy) : ''}</li>`;
    return `<ul class="hist">${items.map(h => `<li><b>${new Date(h.at).toLocaleString('en-GB')}</b> — ${E(h.by)}${h.note ? ` · <i>${E(h.note)}</i>` : ''}${Object.keys(h.diff || {}).filter(k => FIELD[k]).map(k => `<br><span class="muted small">${FIELD[k]}: ${E(fmtVal(k, h.diff[k][0]))} → <b>${E(fmtVal(k, h.diff[k][1]))}</b></span>`).join('')}</li>`).join('')}${created}</ul>`;
  };
  /* ---------- closing the books ---------- */
  R.act.closeBooks = () => {
    const c = R.club(), cur = c.lockedThrough || '';
    const lastMonthEnd = R.iso(new Date(new Date().getFullYear(), new Date().getMonth(), 0));
    R.openForm({ title: 'Close the books', col: 'clubs', values: c, saveLabel: 'Close books', fields: [{ k: 'lockTo', label: 'Close everything dated on or before', type: 'date', req: 1, def: lastMonthEnd }],
      extra: `<p class="muted small">Do this after the treasurer has reconciled the cash book with the bank and Mobile Money statements. After closing, payments, charges and gifts in that period can’t be added, edited or voided — not even by admins. Only a district admin can reopen.${cur ? `<br>Currently closed up to <b>${R.fmtDate(cur)}</b>.` : ''}</p>`,
      onSave: v => {
        if (cur && v.lockTo < cur && !['super_admin', 'district_admin'].includes(R.role)) { R.toast('Only a district admin can reopen closed books', 'err'); return false; }
        if (v.lockTo > R.today()) { R.toast('You can’t close a period that hasn’t ended yet', 'err'); return false; }
        c.lockedThrough = v.lockTo; c.lockedBy = R.user ? R.user.email : 'This device'; c.lockedAt = new Date().toISOString();
        R.upsert('clubs', c); R.log('Closed the books', 'up to ' + v.lockTo, c.id); R.toast('Books closed up to ' + R.fmtDate(v.lockTo));
      } });
  };
  R.act.reopenBooks = () => {
    const c = R.club();
    R.openForm({ title: 'Reopen the books', col: 'clubs', values: c, saveLabel: 'Reopen', fields: [{ k: 'lockTo', label: 'Keep closed up to (leave blank to fully reopen)', type: 'date' }, { k: 'why', label: 'Reason', req: 1, type: 'textarea' }],
      onSave: v => { c.lockedThrough = v.lockTo || ''; R.upsert('clubs', c); R.log('Reopened the books', (v.lockTo ? 'to ' + v.lockTo : 'fully') + ' — ' + v.why, c.id); R.toast('Books reopened'); } });
  };
  R.act.receipt = d => {
    const t = R.get('transactions', d.id), c = R.club();
    R.printDoc('Official receipt', `<div class="receipt"><table class="kv"><tr><th>Receipt no.</th><td><b>${E(t.receiptNo || t.id.slice(-6))}</b></td></tr><tr><th>Date</th><td>${R.fmtDate(t.date)}</td></tr><tr><th>Received from</th><td>${E(R.memberName(t.memberId) || t.payer || '—')}</td></tr>
      <tr><th>Amount</th><td class="big">${R.money(t.amount)}</td></tr><tr><th>Being payment for</th><td>${E(t.description || cat(t.categoryId).name)}</td></tr><tr><th>Method</th><td>${E(t.method || '')}${t.ref ? ' · Ref ' + E(t.ref) : ''}</td></tr></table>
      <div class="sign"><div>Treasurer</div><div>Date</div></div><p class="muted small">Thank you for supporting ${E(c.name)}. Service Above Self.</p></div>`);
  };

  /* ---------- dues & billing ---------- */
  const periodsFor = p => ({ annual: ['Full year'], semiannual: ['Jul–Dec', 'Jan–Jun'], quarterly: ['Q1 Jul–Sep', 'Q2 Oct–Dec', 'Q3 Jan–Mar', 'Q4 Apr–Jun'], monthly: R.MONTHS })[p] || ['Full year'];
  const periodStart = (period, y) => { const s = R.ryStart(y), map = { 'Full year': [s, 7], 'Jul–Dec': [s, 7], 'Jan–Jun': [s + 1, 1], 'Q1 Jul–Sep': [s, 7], 'Q2 Oct–Dec': [s, 10], 'Q3 Jan–Mar': [s + 1, 1], 'Q4 Apr–Jun': [s + 1, 4] }; const i = R.MONTHS.indexOf(period); const [yy, mm] = map[period] || (i > -1 ? [i < 6 ? s : s + 1, (i + 6) % 12 + 1] : [s, 7]); return `${yy}-${String(mm).padStart(2, '0')}-01`; };
  R.act.billDues = () => {
    const c = R.club(), ps = periodsFor(c.duesPeriod || 'annual'), y = R.year();
    const lockedP = ps.filter(p => R.isLocked(periodStart(p, y)));
    const fields = [{ k: 'period', label: 'Billing period', type: 'select', options: ps, blank: false }, { k: 'amount', label: `Amount per member (${R.cur()})`, type: 'number', req: 1, def: Math.round(R.num(c.duesAmount) / ps.length) || '' },
      { k: 'due', label: 'Due date', type: 'date' }, { k: 'types', label: 'Bill these membership types', type: 'checks', options: R.MEMBER_TYPES, def: R.MEMBER_TYPES.filter(t => t !== 'Honorary') }, { k: 'description', label: 'Invoice description', def: 'Club dues ' + y }];
    R.openForm({ title: 'Bill dues to members · ' + y, fields, saveLabel: 'Create invoices', extra: `<p class="muted small">Club dues are set to ${R.money(c.duesAmount)} a year, billed ${E((R.DUES_PERIODS.find(x => x[0] === c.duesPeriod) || [, 'annually'])[1])}. Change this under Clubs → Edit. Members already billed for this period are skipped.</p>`, onSave: v => {
      if (lockedP.includes(v.period)) { R.toast('That billing period is in closed books', 'err'); return false; }
      const start = periodStart(v.period, y), have = new Set(R.byClub('invoices').filter(i => i.year === y && i.period === v.period).map(i => i.memberId));
      const list = R.activeMembers().filter(m => v.types.includes(m.memberType || 'Active') && !have.has(m.id)).map(m => ({ clubId: c.id, memberId: m.id, year: y, period: v.period, date: start, due: v.due || R.addDays(start, 30), amount: v.amount, description: v.description + ' (' + v.period + ')' }));
      R.bulk('invoices', list); R.log('Billed dues', `${list.length} members · ${v.period}`, c.id); R.toast(`Created ${list.length} invoices`);
    } });
  };
  R.act.addInvoice = d => { const iv = R.get('invoices', d.id) || { clubId: R.cid(), year: R.year(), date: R.today(), memberId: d.member || '' }; if (iv.id && (iv.status === 'void' || R.isLocked(iv.date))) return R.act.recView({ col: 'invoices', id: iv.id }); R.openForm({ title: iv.id ? 'Edit charge' : 'Add a charge to a member', values: iv, col: 'invoices', fields: [{ k: 'memberId', label: 'Member', type: 'select', req: 1, options: () => R.memberOpts(R.cid(), true) }, { k: 'description', label: 'Description', req: 1, ph: 'e.g. Admission fee, conference levy' }, { k: 'amount', label: 'Amount', type: 'number', req: 1 }, { k: 'date', label: 'Date', type: 'date' }, { k: 'due', label: 'Due', type: 'date' }, { k: 'period', label: 'Period label', def: 'Other' }], onSave: v => { if (R.isLocked(v.date)) { R.toast('The books are closed for that date', 'err'); return false; } R.upsert('invoices', Object.assign(iv, v)); } }); };

  /* ---------- Foundation giving ---------- */
  R.act.giftForm = d => {
    const g = R.get('contributions', d.id) || { clubId: R.cid(), date: R.today(), fund: R.TRF_FUNDS[0], method: 'Via club', memberId: d.member || '' };
    const fields = [{ k: 'memberId', label: 'Donor (member)', type: 'select', options: () => R.memberOpts(R.cid(), true) }, { k: 'donorName', label: '…or donor name (non-member / club gift)' }, { k: 'date', label: 'Date', type: 'date', req: 1 },
      { k: 'fund', label: 'Fund', type: 'select', options: R.TRF_FUNDS, blank: false }, { k: 'amountUSD', label: 'Amount (USD)', type: 'number', req: 1, min: 0, help: 'Foundation credit is recorded in US dollars.' },
      { k: 'method', label: 'How it was given', type: 'select', options: ['Direct online (rotary.org)', 'Via club', 'Rotary Direct (recurring)', 'Bequest / pledge'], blank: false }, { k: 'ref', label: 'TRF receipt / reference' },
      { k: 'localAmount', label: `Money the club received (${R.cur()}) — optional`, type: 'number', min: 0, help: 'If filled, an income entry is added to the club books (to remit to TRF).' }, { k: 'accountId', label: 'Received into', type: 'select', options: R.byClub('accounts').map(a => [a.id, a.name]) },
      { k: 'notes', label: 'Notes', type: 'textarea' }];
    if (g.id && (g.status === 'void' || R.isLocked(g.date))) return R.act.recView({ col: 'contributions', id: g.id });
    R.openForm({ title: g.id ? 'Edit Foundation gift' : 'Record a Foundation gift', fields, values: g, col: 'contributions', onSave: v => {
      if (!v.memberId && !v.donorName) { R.toast('Choose a member or type the donor name', 'err'); return false; }
      if (R.isLocked(v.date)) { R.toast('The books are closed for that date', 'err'); return false; }
      Object.assign(g, v);
      if (v.localAmount > 0 && v.accountId && !g.txId) { const t = R.upsert('transactions', { clubId: R.cid(), date: g.date, type: 'income', categoryId: 'cat4700', accountId: v.accountId, amount: v.localAmount, memberId: g.memberId, method: 'Cash', description: 'Foundation gift collected – ' + g.fund, receiptNo: nextReceipt() }); g.txId = t.id; }
      R.upsert('contributions', g);
    } });
  };
  R.phfLevel = usd => usd >= 250000 ? 'Arch Klumph Society' : usd >= 10000 ? 'Major Donor' : usd >= 2000 ? 'PHF+' + Math.min(8, Math.floor(usd / 1000) - 1) : usd >= 1000 ? 'PHF' : '';

  /* ---------- FINANCE MODULE ---------- */
  R.modules.finance = {
    title: 'Finance',
    render: (tab = 'overview') => {
      const y = R.year(), tx = R.yearTx();
      const top = R.head('Finance & accounting', `Rotary year ${y} · all amounts in ${R.cur()} (Foundation giving in USD)`,
        R.W(`<button class="btn primary" data-act="txForm" data-type="income"><i class="fa-solid fa-circle-plus"></i> Money in</button><button class="btn" data-act="txForm" data-type="expense"><i class="fa-solid fa-circle-minus"></i> Money out</button><button class="btn" data-act="txForm" data-type="transfer"><i class="fa-solid fa-right-left"></i> Transfer</button>`)) +
        R.tabs([['overview', '<i class="fa-solid fa-gauge"></i> Overview'], ['transactions', '<i class="fa-solid fa-book"></i> Cash book'], ['dues', '<i class="fa-solid fa-file-invoice-dollar"></i> Dues & billing'], ['giving', '<i class="fa-solid fa-hand-holding-heart"></i> Foundation giving'], ['budget', '<i class="fa-solid fa-scale-balanced"></i> Budget'], ['accounts', '<i class="fa-solid fa-building-columns"></i> Accounts & categories']], tab, 'finance');
      if (tab === 'transactions') {
        const showVoid = !!R.prefs.showVoid, voids = R.byClubAll('transactions').filter(t => t.status === 'void' && R.inRY(t.date, y));
        const rows = (showVoid ? tx.concat(voids) : tx).slice().sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''));
        return top + lockNote() + `<div class="toolbar">${R.filterBox('#txT', 'Search description, member, ref…')}<label class="chk"><input type="checkbox" data-change="toggleVoid" ${showVoid ? 'checked' : ''}> Show voided (${voids.length})</label><button class="btn sm" data-act="txCSV"><i class="fa-solid fa-file-csv"></i> Export CSV</button></div>` + R.table({ id: 'txT', rows, empty: 'No transactions in this Rotary year.', cols: [
          { label: 'Date', f: t => `${R.isLocked(t.date) ? '<i class="fa-solid fa-lock muted" title="Closed period"></i> ' : ''}${R.fmtDate(t.date)}` }, { label: 'Description', f: t => `${t.status === 'void' ? `<span class="badge b-red">VOID</span> <s>${E(t.description || '')}</s><br><small class="neg">${E(t.voidReason || '')} — ${E(t.voidedBy || '')}</small>` : E(t.description || '')}${t.memberId ? `<br><small class="muted">${E(R.memberName(t.memberId))}</small>` : ''}` },
          { label: 'Category', f: t => t.type === 'transfer' ? R.badge('Transfer', 'grey') : `<small>${E(cat(t.categoryId).code)} ${E(cat(t.categoryId).name)}</small>` },
          { label: 'Account', f: t => `<small>${E((R.get('accounts', t.accountId) || {}).name || '')}${t.type === 'transfer' ? ' → ' + E((R.get('accounts', t.toAccountId) || {}).name || '') : ''}</small>` },
          { label: 'Method / ref', f: t => `<small>${E(t.method || '')}<br>${E(t.receiptNo || t.ref || '')}</small>` },
          { label: 'In', num: 1, f: t => t.type === 'income' ? `<span class="pos">${R.money(t.amount)}</span>` : '' }, { label: 'Out', num: 1, f: t => t.type === 'expense' ? `<span class="neg">${R.money(t.amount)}</span>` : t.type === 'transfer' ? R.money(t.amount) : '' }],
          foot: `<tr><th colspan="5">Totals</th><th class="num">${R.money(R.sum(tx.filter(t => t.type === 'income'), t => t.amount))}</th><th class="num">${R.money(R.sum(tx.filter(t => t.type === 'expense'), t => t.amount))}</th><th></th></tr>`,
          actions: t => moneyActs('transactions', t) });
      }
      if (tab === 'dues') {
        const inv = R.byClub('invoices').filter(i => i.year === y);
        const mems = R.byClub('members').filter(m => R.isActive(m) || inv.some(i => i.memberId === m.id));
        const rows = mems.map(m => ({ m, d: R.memberDues(m.id) })).sort((a, b) => b.d.balance - a.d.balance);
        const billed = R.sum(rows, r => r.d.billed), paid = R.sum(rows, r => r.d.paid);
        return top + `<div class="kpis small">${R.kpi('file-invoice', 'Billed', R.money(billed), inv.length + ' invoices')}${R.kpi('circle-check', 'Collected', R.money(paid), R.pct(paid, billed) + '%', 'grass')}${R.kpi('hourglass-half', 'Outstanding', R.money(billed - paid), rows.filter(r => r.d.balance > 0).length + ' members', 'orange')}</div>
          <div class="toolbar">${R.W('<button class="btn gold" data-act="billDues"><i class="fa-solid fa-file-invoice-dollar"></i> Bill dues</button><button class="btn" data-act="addInvoice"><i class="fa-solid fa-plus"></i> Add a charge</button>')}<a class="btn" href="#/reports/dues"><i class="fa-solid fa-print"></i> Dues report</a><a class="btn" href="#/operations/bulletin"><i class="fa-brands fa-whatsapp"></i> Send reminders</a>${R.filterBox('#duesT')}</div>` +
          R.table({ id: 'duesT', rows, empty: 'No dues billed yet. Click “Bill dues”.', cols: [{ label: 'Member', f: r => `<a href="#" data-act="memberView" data-id="${r.m.id}">${E(r.m.firstName + ' ' + r.m.lastName)}</a> <small class="muted">${E(r.m.memberType || '')}</small>` }, { label: 'Billed', num: 1, f: r => R.money(r.d.billed) }, { label: 'Paid', num: 1, f: r => R.money(r.d.paid) }, { label: 'Balance', num: 1, f: r => r.d.balance > 0 ? `<b class="neg">${R.money(r.d.balance)}</b>` : R.money(r.d.balance) },
            { label: 'Status', f: r => !r.d.billed ? R.badge('Not billed', 'grey') : r.d.balance <= 0 ? R.badge('Paid', 'green') : r.d.paid > 0 ? R.badge('Part paid', 'orange') : R.badge('Unpaid', 'red') }],
            actions: r => `${R.W(r.d.balance > 0 ? `<button class="btn sm" data-act="txForm" data-type="income" data-member="${r.m.id}" data-amount="${r.d.balance}"><i class="fa-solid fa-money-bill-wave"></i> Pay</button>` : '')}<button class="icon-btn" title="Statement" data-act="memberStatement" data-id="${r.m.id}"><i class="fa-solid fa-file-invoice"></i></button>` }) +
          `<details class="card charges"><summary><b><i class="fa-solid fa-list"></i> All charges this year (${inv.length})</b> <small class="muted">— open to view, void or check history</small></summary>${R.table({ rows: R.byClubAll('invoices').filter(i => i.year === y).sort((a, b) => b.date.localeCompare(a.date)), cols: [{ label: 'Date', f: i => R.fmtDate(i.date) }, { label: 'Member', f: i => E(R.memberName(i.memberId)) }, { label: 'Charge', f: i => i.status === 'void' ? `<span class="badge b-red">VOID</span> <s>${E(i.description)}</s><br><small class="neg">${E(i.voidReason || '')}</small>` : E(i.description) }, { label: 'Amount', num: 1, f: i => R.money(i.amount) }], actions: i => moneyActs('invoices', i) })}</details>`;
      }
      if (tab === 'giving') {
        const gs = R.byClub('contributions').filter(g => R.inRY(g.date, y)).sort((a, b) => b.date.localeCompare(a.date));
        const act = R.activeMembers(), tot = R.sum(gs, g => g.amountUSD), donors = new Set(gs.map(g => g.memberId).filter(Boolean));
        const annual = R.sum(gs.filter(g => g.fund.startsWith('Annual')), g => g.amountUSD), perCap = act.length ? annual / act.length : 0;
        const erey = act.length && act.every(m => R.sum(gs.filter(g => g.memberId === m.id && g.fund.startsWith('Annual')), g => g.amountUSD) >= 25) && perCap >= 100;
        const near = act.map(m => ({ m, t: R.memberTRFTotal(m.id) })).map(x => Object.assign(x, { to: 1000 - x.t % 1000 })).sort((a, b) => a.to - b.to).slice(0, 8);
        return top + `<div class="kpis small">${R.kpi('hand-holding-heart', 'Given this year', R.usd(tot), gs.length + ' gifts', 'cardinal')}${R.kpi('users', 'Donors', `${donors.size} / ${act.length}`, R.pct(donors.size, act.length) + '% of members', 'royal')}${R.kpi('chart-simple', 'Annual Fund per capita', R.usd(perCap), 'target US$100+', perCap >= 100 ? 'grass' : 'orange')}${R.kpi('syringe', 'PolioPlus', R.usd(R.sum(gs.filter(g => g.fund === 'PolioPlus'), g => g.amountUSD)), '', 'gold')}${R.kpi('medal', 'EREY club', erey ? 'Achieved' : 'Not yet', 'every member ≥ $25 & $100 per capita', erey ? 'grass' : 'sky')}</div>
          <div class="toolbar">${R.W('<button class="btn primary" data-act="giftForm"><i class="fa-solid fa-plus"></i> Record gift</button>')}<a class="btn" href="#/reports/giving"><i class="fa-solid fa-print"></i> Giving report</a></div>
          <div class="grid2"><div>${R.table({ rows: gs, empty: 'No Foundation gifts recorded this year.', cols: [{ label: 'Date', f: g => R.fmtDate(g.date) }, { label: 'Donor', f: g => E(R.memberName(g.memberId) || g.donorName || '') }, { label: 'Fund', k: 'fund' }, { label: 'USD', num: 1, f: g => R.usd(g.amountUSD) }], actions: g => moneyActs('contributions', g) })}</div>
          <div class="card"><h3><i class="fa-solid fa-award"></i> Closest to their next Paul Harris recognition</h3>${R.table({ rows: near, cols: [{ label: 'Member', f: x => E(x.m.firstName + ' ' + x.m.lastName) }, { label: 'Total', num: 1, f: x => R.usd(x.t) }, { label: 'Needs', num: 1, f: x => R.usd(x.to) }, { label: '', f: x => R.progress(1000 - x.to, 1000) }] })}<p class="muted small">Totals include “giving before using this app” from member profiles.</p></div></div>`;
      }
      if (tab === 'budget') {
        const bs = R.byClub('budgets').filter(b => b.year === y), bud = id => (bs.find(b => b.categoryId === id) || {}).amount || 0;
        const act = id => R.sum(tx.filter(t => t.categoryId === id), t => t.amount);
        const sec = type => cats(type).map(c => `<tr><td>${E(c.code)} ${E(c.name)}</td><td class="num">${R.can('write') ? `<input class="bud-in" type="number" min="0" data-cat="${c.id}" value="${bud(c.id) || ''}" placeholder="0">` : R.money(bud(c.id))}</td><td class="num">${R.money(act(c.id))}</td><td class="num ${type === 'expense' ? (act(c.id) > bud(c.id) && bud(c.id) ? 'neg' : '') : (act(c.id) >= bud(c.id) ? 'pos' : '')}">${R.money(act(c.id) - bud(c.id))}</td><td>${bud(c.id) ? R.progress(act(c.id), bud(c.id), type === 'expense' && act(c.id) > bud(c.id) ? 'cardinal' : 'grass') : ''}</td></tr>`).join('');
        const tI = R.sum(cats('income'), c => bud(c.id)), tE = R.sum(cats('expense'), c => bud(c.id));
        return top + `<p class="muted">Type the approved budget for each line. Actual figures come from the cash book automatically.</p><div class="tbl-wrap"><table class="budget"><thead><tr><th>Line</th><th class="num">Budget</th><th class="num">Actual</th><th class="num">Variance</th><th>Progress</th></tr></thead>
          <tbody><tr class="grp"><td colspan="5">Income</td></tr>${sec('income')}<tr class="tot"><td>Total budgeted income</td><td class="num">${R.money(tI)}</td><td class="num">${R.money(R.sum(tx.filter(t => t.type === 'income'), t => t.amount))}</td><td></td><td></td></tr>
          <tr class="grp"><td colspan="5">Expenses</td></tr>${sec('expense')}<tr class="tot"><td>Total budgeted expenses</td><td class="num">${R.money(tE)}</td><td class="num">${R.money(R.sum(tx.filter(t => t.type === 'expense'), t => t.amount))}</td><td></td><td></td></tr>
          <tr class="tot"><td>Budgeted surplus / (deficit)</td><td class="num">${R.money(tI - tE)}</td><td colspan="3"></td></tr></tbody></table></div>${R.W('<button class="btn primary" data-act="saveBudget"><i class="fa-solid fa-floppy-disk"></i> Save budget</button>')}`;
      }
      if (tab === 'accounts') {
        const c = R.club(), lk = c.lockedThrough;
        return top + `<div class="card lock-card"><div class="card-h"><h3><i class="fa-solid fa-${lk ? 'lock' : 'lock-open'}"></i> Closing the books</h3><div>${['super_admin', 'district_admin', 'club_admin'].includes(R.role) ? `<button class="btn primary sm" data-act="closeBooks"><i class="fa-solid fa-lock"></i> Close the books…</button>` : ''}${lk && ['super_admin', 'district_admin'].includes(R.role) ? ` <button class="btn sm" data-act="reopenBooks"><i class="fa-solid fa-lock-open"></i> Reopen…</button>` : ''}</div></div>
          <p>${lk ? `Books are <b>closed up to ${R.fmtDate(lk)}</b>${c.lockedBy ? ` (by ${E(c.lockedBy)})` : ''}. Payments, charges and Foundation gifts dated on or before then can’t be added, changed or voided.` : 'The books are open. After each month’s bank and Mobile Money reconciliation, a club admin should close that month so nothing in it can be changed.'}</p>
          <p class="muted small"><i class="fa-solid fa-shield-halved"></i> Money records are never deleted — mistakes are <b>voided</b> with a reason, and every change is kept in the record’s history${R.mode === 'cloud' ? ', enforced by the database itself' : ''}.</p></div>
          <div class="grid2"><div class="card"><div class="card-h"><h3>Bank, cash &amp; mobile money accounts</h3>${R.W('<button class="btn sm" data-act="accForm"><i class="fa-solid fa-plus"></i> Add</button>')}</div>${R.table({ rows: R.byClub('accounts'), cols: [{ label: 'Account', f: a => `<i class="fa-solid fa-${a.type === 'bank' ? 'building-columns' : a.type === 'mobile' ? 'mobile-screen' : 'wallet'}"></i> ${E(a.name)}<br><small class="muted">${E(a.number || '')}</small>` }, { label: 'Opening', num: 1, f: a => R.money(a.opening) }, { label: 'Balance now', num: 1, f: a => `<b>${R.money(R.accountBalance(a))}</b>` }], actions: a => R.W(`<button class="icon-btn" data-act="accForm" data-id="${a.id}"><i class="fa-solid fa-pen"></i></button>`) })}</div>
          <div class="card"><div class="card-h"><h3>Chart of accounts (categories)</h3>${R.W('<button class="btn sm" data-act="catForm"><i class="fa-solid fa-plus"></i> Add</button>')}</div>${R.table({ rows: cats(), cols: [{ label: 'Code', k: 'code' }, { label: 'Name', k: 'name' }, { label: 'Type', f: c => R.badge(c.type, c.type === 'income' ? 'green' : 'red') }], actions: c => !c.system ? R.W(`<button class="icon-btn" data-act="catForm" data-id="${c.id}"><i class="fa-solid fa-pen"></i></button>`) : '' })}</div></div>`;
      }
      // overview
      const inc = tx.filter(t => t.type === 'income'), exp = tx.filter(t => t.type === 'expense');
      const byCat = list => { const o = {}; list.forEach(t => o[t.categoryId] = (o[t.categoryId] || 0) + t.amount); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
      const months = R.MONTHS.map((lbl, i) => { const mo = (i + 6) % 12 + 1, yr = i < 6 ? R.ryStart(y) : R.ryStart(y) + 1, p = `${yr}-${String(mo).padStart(2, '0')}`; return { label: lbl, a: R.sum(inc.filter(t => t.date.startsWith(p)), t => t.amount), b: R.sum(exp.filter(t => t.date.startsWith(p)), t => t.amount) }; });
      const tI = R.sum(inc, t => t.amount), tE = R.sum(exp, t => t.amount);
      return top + `<div class="kpis">${R.byClub('accounts').map(a => R.kpi(a.type === 'bank' ? 'building-columns' : a.type === 'mobile' ? 'mobile-screen' : 'wallet', a.name, R.money(R.accountBalance(a)), '', a.type === 'bank' ? 'royal' : a.type === 'mobile' ? 'gold' : 'grass')).join('')}${R.kpi('scale-balanced', 'Surplus this year', R.money(tI - tE), `In ${R.money(tI)} · Out ${R.money(tE)}`, tI >= tE ? 'grass' : 'cardinal')}</div>
        <div class="card"><div class="card-h"><h3>Monthly income vs spending</h3><span class="legend"><i class="lg a"></i>Income <i class="lg b"></i>Spending</span></div>${R.bars(months, v => R.money(v))}</div>
        <div class="grid2"><div class="card"><h3>Income by category</h3>${byCat(inc).map(([c, v]) => `<div class="mix-row"><span>${E(cat(c).name)}</span>${R.progress(v, tI, 'grass')}<b>${R.money(v)}</b></div>`).join('') || '<p class="muted">No income yet.</p>'}</div>
        <div class="card"><h3>Spending by category</h3>${byCat(exp).map(([c, v]) => `<div class="mix-row"><span>${E(cat(c).name)}</span>${R.progress(v, tE, 'cardinal')}<b>${R.money(v)}</b></div>`).join('') || '<p class="muted">No spending yet.</p>'}</div></div>`;
    }
  };
  function moneyActs(col, o) {
    const locked = R.isLocked(o.date, o.clubId), dead = o.status === 'void' || locked;
    const editAct = { transactions: 'txForm', contributions: 'giftForm', invoices: 'addInvoice' }[col];
    return `${col === 'transactions' && o.type === 'income' && o.status !== 'void' ? `<button class="icon-btn" title="Receipt" data-act="receipt" data-id="${o.id}"><i class="fa-solid fa-receipt"></i></button>` : ''}<button class="icon-btn" title="Details & history" data-act="recView" data-col="${col}" data-id="${o.id}"><i class="fa-solid fa-clock-rotate-left"></i></button>${!dead ? R.W(`<button class="icon-btn" title="Edit" data-act="${editAct}" data-id="${o.id}"><i class="fa-solid fa-pen"></i></button><button class="icon-btn danger" title="Void" data-act="voidRec" data-col="${col}" data-id="${o.id}"><i class="fa-solid fa-ban"></i></button>`) : ''}`;
  }
  const lockNote = () => R.lockDate() ? `<p class="muted small"><i class="fa-solid fa-lock"></i> Books closed up to <b>${R.fmtDate(R.lockDate())}</b> — earlier entries are read-only.</p>` : '';
  R.act.toggleVoid = (d, el) => { R.prefs.showVoid = el.checked; R.savePrefs(); R.render(); };
  R.act.txCSV = () => { const tx = R.yearTx().sort((a, b) => a.date.localeCompare(b.date)); R.csv(`cashbook-${R.year()}.csv`, [['Date', 'Type', 'Code', 'Category', 'Description', 'Member', 'Account', 'Method', 'Receipt/Ref', 'In', 'Out'], ...tx.map(t => [t.date, t.type, cat(t.categoryId).code, cat(t.categoryId).name, t.description, R.memberName(t.memberId), (R.get('accounts', t.accountId) || {}).name, t.method, t.receiptNo || t.ref, t.type === 'income' ? t.amount : '', t.type !== 'income' ? t.amount : ''])]); };
  R.act.saveBudget = () => { const y = R.year(); document.querySelectorAll('.bud-in').forEach(i => { const b = R.byClub('budgets').find(x => x.year === y && x.categoryId === i.dataset.cat) || { clubId: R.cid(), year: y, categoryId: i.dataset.cat }; const v = R.num(i.value); if (v !== (b.amount || 0)) { b.amount = v; R.upsert('budgets', b, { noAudit: true }); } }); R.log('Updated budget', y, R.cid()); R.toast('Budget saved'); R.render(); };
  R.act.accForm = d => { const a = R.get('accounts', d.id) || { clubId: R.cid(), type: 'bank', opening: 0 }; R.openForm({ title: a.id ? 'Edit account' : 'Add account', col: 'accounts', values: a, fields: [{ k: 'name', label: 'Account name', req: 1 }, { k: 'type', label: 'Type', type: 'select', options: [['bank', 'Bank'], ['mobile', 'Mobile money'], ['cash', 'Cash'], ['other', 'Other']], blank: false }, { k: 'number', label: 'Account / phone number' }, { k: 'opening', label: 'Opening balance (start of using the app)', type: 'number' }, { k: 'signatories', label: 'Signatories', type: 'textarea' }], onSave: v => { R.upsert('accounts', Object.assign(a, v)); } }); };
  R.act.catForm = d => { const c = R.get('categories', d.id) || { clubId: R.cid() }; R.openForm({ title: c.id ? 'Edit category' : 'Add category', values: c, fields: [{ k: 'code', label: 'Code', req: 1, ph: 'e.g. 4350' }, { k: 'name', label: 'Name', req: 1 }, { k: 'type', label: 'Type', type: 'select', options: ['income', 'expense'], req: 1 }], onSave: v => { R.upsert('categories', Object.assign(c, v)); } }); };

  /* ========== REPORTS ========== */
  const kv = rows => `<table class="kv">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>`;
  const tbl = (head, rows, foot) => `<div class="tbl-wrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map(c => `<th>${c}</th>`).join('')}</tr></tfoot>` : ''}</table></div>`;
  const ie = (cid, y) => { const tx = R.yearTx(cid, y); const line = type => cats(type).map(c => [c, R.sum(tx.filter(t => t.categoryId === c.id), t => t.amount)]).filter(x => x[1]); return { inc: line('income'), exp: line('expense'), tI: R.sum(tx.filter(t => t.type === 'income'), t => t.amount), tE: R.sum(tx.filter(t => t.type === 'expense'), t => t.amount) }; };
  R.REPORTS = {
    monthly: { icon: 'file-signature', title: 'Monthly report to AG / District', desc: 'Membership changes, attendance, projects, Foundation giving and upcoming events for one month.', build: ym => {
      ym = ym || R.today().slice(0, 7); const c = R.club(), from = ym + '-01', to = R.iso(new Date(+ym.slice(0, 4), +ym.slice(5), 0));
      const all = R.byClub('members'), joined = all.filter(m => m.joinDate >= from && m.joinDate <= to), left = all.filter(m => m.leftDate >= from && m.leftDate <= to);
      const ms = R.byClub('meetings').filter(m => m.date >= from && m.date <= to), act = R.activeMembers().length;
      const gifts = R.byClub('contributions').filter(g => g.date >= from && g.date <= to), pj = R.byClub('projects').filter(p => (p.start || '') <= to && (p.end || '9') >= from);
      const tx = R.byClub('transactions').filter(t => t.date >= from && t.date <= to);
      const html = `<div class="no-print inline-form"><label>Month</label><input type="month" value="${ym}" data-change="pickMonth"></div>
        ${kv([['Club', E(c.name)], ['District', E((R.district() || {}).number || '')], ['Month', new Date(+ym.slice(0, 4), +ym.slice(5) - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })], ['President', E((() => { const p = R.all('positions').find(p => p.clubId === c.id && p.title === 'President'); const h = p && R.holder(p.id); return h ? (h.memberId ? R.memberName(h.memberId) : h.name) : '—'; })())], ['Secretary', E((() => { const p = R.all('positions').find(p => p.clubId === c.id && p.title === 'Secretary'); const h = p && R.holder(p.id); return h ? (h.memberId ? R.memberName(h.memberId) : h.name) : '—'; })())]])}
        <h3>1. Membership</h3>${kv([['Active members at month end', act], ['New members', joined.length + (joined.length ? ' — ' + E(joined.map(m => m.firstName + ' ' + m.lastName).join(', ')) : '')], ['Members who left', left.length + (left.length ? ' — ' + E(left.map(m => m.firstName + ' ' + m.lastName).join(', ')) : '')], ['Prospects in pipeline', all.filter(m => m.status === 'Prospect' || m.status === 'Proposed').length]])}
        <h3>2. Meetings &amp; attendance</h3>${tbl(['Date', 'Type', 'Programme', 'Present', '%'], ms.map(m => [R.fmtDate(m.date), E(m.type), E(m.topic || ''), (m.attendees || []).length, R.pct((m.attendees || []).length, act) + '%']))}<p>Average attendance: <b>${ms.length ? Math.round(R.sum(ms, m => R.pct((m.attendees || []).length, act)) / ms.length) : 0}%</b></p>
        <h3>3. Service projects</h3>${tbl(['Project', 'Area of Focus', 'Status', 'People reached'], pj.map(p => [E(p.name), E(p.areaOfFocus), E(p.status), R.num(p.beneficiaries).toLocaleString()]))}
        <h3>4. The Rotary Foundation</h3>${kv([['Gifts this month (USD)', R.usd(R.sum(gifts, g => g.amountUSD))], ['Year to date (USD)', R.usd(R.trfGiving())]])}
        <h3>5. Finance summary</h3>${kv([['Income this month', R.money(R.sum(tx.filter(t => t.type === 'income'), t => t.amount))], ['Expenses this month', R.money(R.sum(tx.filter(t => t.type === 'expense'), t => t.amount))], ['Cash & bank balance', R.money(R.clubCash())]])}
        <h3>6. Challenges / support needed from the district</h3><div class="pre fill">&nbsp;</div><div class="sign"><div>Club Secretary</div><div>Club President</div></div>`;
      return { html, rows: [['Item', 'Value'], ['Active members', act], ['New', joined.length], ['Left', left.length], ['Meetings', ms.length], ['Gifts USD', R.sum(gifts, g => g.amountUSD)]] };
    } },
    ie: { icon: 'scale-balanced', title: 'Income & expenditure statement', desc: 'Income and spending by category for the Rotary year, with budget comparison.', build: () => {
      const y = R.year(), r = ie(R.cid(), y), bud = id => (R.byClub('budgets').find(b => b.year === y && b.categoryId === id) || {}).amount || 0;
      const rows = l => l.map(([c, v]) => [E(c.code + ' ' + c.name), R.money(bud(c.id)), R.money(v)]);
      return { html: `<p>For the Rotary year 1 July ${R.ryStart(y)} – 30 June ${R.ryStart(y) + 1}</p><h3>Income</h3>${tbl(['Category', 'Budget', 'Actual'], rows(r.inc), ['Total income', '', R.money(r.tI)])}<h3>Expenditure</h3>${tbl(['Category', 'Budget', 'Actual'], rows(r.exp), ['Total expenditure', '', R.money(r.tE)])}${kv([['<b>Surplus / (deficit)</b>', `<b>${R.money(r.tI - r.tE)}</b>`]])}<div class="sign"><div>Treasurer</div><div>President</div><div>Auditor</div></div>`,
        rows: [['Type', 'Code', 'Category', 'Actual'], ...r.inc.map(([c, v]) => ['Income', c.code, c.name, v]), ...r.exp.map(([c, v]) => ['Expense', c.code, c.name, v])] };
    } },
    cash: { icon: 'building-columns', title: 'Cash & bank position', desc: 'Opening balance, money in and out and closing balance for every account.', build: () => {
      const rows = R.byClub('accounts').map(a => { const t = R.all('transactions').filter(x => x.accountId === a.id || x.toAccountId === a.id); const i = R.sum(t.filter(x => (x.type === 'income' && x.accountId === a.id) || (x.type === 'transfer' && x.toAccountId === a.id)), x => x.amount), o = R.sum(t.filter(x => x.accountId === a.id && x.type !== 'income'), x => x.amount); return [a.name, a.opening, i, o, R.accountBalance(a)]; });
      return { html: tbl(['Account', 'Opening', 'Money in', 'Money out', 'Balance'], rows.map(r => [E(r[0]), ...r.slice(1).map(v => R.money(v))]), ['Total', '', '', '', R.money(R.clubCash())]) + `<p class="muted small">As at ${R.fmtDate(R.today())}. Reconcile with bank and mobile money statements monthly.</p>`, rows: [['Account', 'Opening', 'In', 'Out', 'Balance'], ...rows] };
    } },
    dues: { icon: 'file-invoice-dollar', title: 'Dues status', desc: 'Billed, paid and outstanding dues for every member.', build: () => {
      const rows = R.byClub('members').filter(R.isActive).map(m => [m.firstName + ' ' + m.lastName, R.memberDues(m.id)]).sort((a, b) => b[1].balance - a[1].balance);
      return { html: tbl(['Member', 'Billed', 'Paid', 'Balance'], rows.map(([n, d]) => [E(n), R.money(d.billed), R.money(d.paid), d.balance > 0 ? `<b>${R.money(d.balance)}</b>` : R.money(d.balance)]), ['Total', R.money(R.sum(rows, r => r[1].billed)), R.money(R.sum(rows, r => r[1].paid)), R.money(R.sum(rows, r => r[1].balance))]), rows: [['Member', 'Billed', 'Paid', 'Balance'], ...rows.map(([n, d]) => [n, d.billed, d.paid, d.balance])] };
    } },
    giving: { icon: 'hand-holding-heart', title: 'Foundation giving', desc: 'Gifts by member and fund, Paul Harris progress and EREY.', build: () => {
      const y = R.year(), gs = R.byClub('contributions').filter(g => R.inRY(g.date, y));
      const rows = R.activeMembers().map(m => { const mine = gs.filter(g => g.memberId === m.id); return [m.firstName + ' ' + m.lastName, R.sum(mine.filter(g => g.fund.startsWith('Annual')), g => g.amountUSD), R.sum(mine.filter(g => g.fund === 'PolioPlus'), g => g.amountUSD), R.sum(mine.filter(g => !g.fund.startsWith('Annual') && g.fund !== 'PolioPlus'), g => g.amountUSD), R.memberTRFTotal(m.id), m.phf || R.phfLevel(R.memberTRFTotal(m.id))]; });
      return { html: tbl(['Member', 'Annual Fund', 'PolioPlus', 'Other', 'Lifetime', 'Recognition'], rows.map(r => [E(r[0]), R.usd(r[1]), R.usd(r[2]), R.usd(r[3]), R.usd(r[4]), E(r[5] || '')]), ['Total', R.usd(R.sum(rows, r => r[1])), R.usd(R.sum(rows, r => r[2])), R.usd(R.sum(rows, r => r[3])), '', '']), rows: [['Member', 'Annual Fund', 'PolioPlus', 'Other', 'Lifetime', 'Recognition'], ...rows] };
    } },
    membership: { icon: 'people-group', title: 'Membership & diversity', desc: 'Counts by status, type, gender and age; joiners, leavers and classifications.', build: () => {
      const y = R.year(), all = R.byClub('members'), act = all.filter(m => m.status === 'Active');
      const grp = (list, f) => { const o = {}; list.forEach(m => { const k = f(m) || 'Not recorded'; o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
      const band = m => { const a = R.age(m.dob); return a === null ? null : a < 30 ? 'Under 30' : a < 40 ? '30–39' : a < 50 ? '40–49' : a < 60 ? '50–59' : '60+'; };
      const block = (t, l) => `<h3>${t}</h3>${tbl(['', 'Members', '%'], l.map(([k, v]) => [E(k), v, R.pct(v, act.length) + '%']))}`;
      const joined = all.filter(m => R.inRY(m.joinDate, y)), left = all.filter(m => R.inRY(m.leftDate, y));
      return { html: kv([['Active members', act.length], ['Joined this Rotary year', joined.length], ['Left this Rotary year', left.length], ['Net change', joined.length - left.length], ['Retention', R.pct(act.length, act.length + left.length) + '%']]) + block('By gender', grp(act, m => m.gender)) + block('By age', grp(act, band)) + block('By membership type', grp(act, m => m.memberType)) + `<h3>Classifications</h3>${tbl(['Classification', 'Members'], grp(act, m => m.classification).map(([k, v]) => [E(k), v]))}`,
        rows: [['Name', 'Status', 'Type', 'Gender', 'Age', 'Classification', 'Joined'], ...all.map(m => [m.firstName + ' ' + m.lastName, m.status, m.memberType, m.gender, R.age(m.dob) ?? '', m.classification, m.joinDate])] };
    } },
    attendance: { icon: 'clipboard-check', title: 'Attendance', desc: 'Attendance percentage for each member this Rotary year.', build: () => {
      const rows = R.byClub('members').filter(R.isActive).map(m => [m.firstName + ' ' + m.lastName, R.attendance(m.id)]).sort((a, b) => b[1].pct - a[1].pct);
      return { html: `<p>Club average: <b>${R.clubAttendance()}%</b> across ${R.clubMeetings().length} meetings.</p>` + tbl(['Member', 'Attended', 'Held', '%'], rows.map(([n, a]) => [E(n), a.att, a.held, a.pct + '%'])), rows: [['Member', 'Attended', 'Held', '%'], ...rows.map(([n, a]) => [n, a.att, a.held, a.pct])] };
    } },
    projects: { icon: 'diagram-project', title: 'Projects & impact', desc: 'All projects with budgets, spending, people reached and volunteer hours.', build: () => {
      const ps = R.byClub('projects');
      return { html: tbl(['Project', 'Area of Focus', 'Funding', 'Status', 'Budget', 'Spent', 'People', 'Hours'], ps.map(p => [E(p.name), E(p.areaOfFocus), E(p.grantType || ''), E(p.status), R.money(p.budget), R.money(R.projSpent(p)), R.num(p.beneficiaries).toLocaleString(), R.num(p.volunteerHours)]), ['Total', '', '', '', R.money(R.sum(ps, p => R.num(p.budget))), R.money(R.sum(ps, R.projSpent)), R.sum(ps, p => R.num(p.beneficiaries)).toLocaleString(), R.sum(ps, p => R.num(p.volunteerHours))]),
        rows: [['Project', 'Area', 'Funding', 'Status', 'Budget', 'Spent', 'People', 'Hours'], ...ps.map(p => [p.name, p.areaOfFocus, p.grantType, p.status, p.budget, R.projSpent(p), p.beneficiaries, p.volunteerHours])] };
    } },
    annual: { icon: 'book-open', title: 'Annual report (Rotary year summary)', desc: 'A one-document summary of the year for the AGM and handover.', build: () => {
      const y = R.year(), r = ie(R.cid(), y), ps = R.byClub('projects').filter(p => R.inRY(p.start, y) || R.inRY(p.end, y));
      return { html: kv([['Rotary year', y], ['Active members', R.activeMembers().length], ['New members', R.byClub('members').filter(m => R.inRY(m.joinDate, y)).length], ['Meetings held', R.clubMeetings().length], ['Average attendance', R.clubAttendance() + '%'], ['Projects', ps.length], ['People reached', R.sum(ps, p => R.num(p.beneficiaries)).toLocaleString()], ['Volunteer hours', R.sum(ps, p => R.num(p.volunteerHours))], ['Foundation giving', R.usd(R.trfGiving())], ['Total income', R.money(r.tI)], ['Total expenditure', R.money(r.tE)], ['Surplus / (deficit)', R.money(r.tI - r.tE)], ['Cash & bank at report date', R.money(R.clubCash())]]) +
        `<h3>Leadership team</h3>${tbl(['Role', 'Holder'], R.all('positions').filter(p => p.clubId === R.cid()).sort((a, b) => a.order - b.order).map(p => { const h = R.holder(p.id, y); return [E(p.title), E(h ? (h.memberId ? R.memberName(h.memberId) : h.name) : '—')]; }))}<h3>Projects</h3>${tbl(['Project', 'Area', 'Status', 'People'], ps.map(p => [E(p.name), E(p.areaOfFocus), E(p.status), R.num(p.beneficiaries).toLocaleString()]))}`, rows: [['Item', 'Value'], ['Members', R.activeMembers().length], ['Income', r.tI], ['Expenditure', r.tE]] };
    } },
    district: { icon: 'map-location-dot', title: 'District consolidated report', desc: 'Every club in a district side by side — for governors and assistant governors.', club: false, build: did => {
      const d = R.get('districts', did) || R.district(), y = R.year(), cs = R.state.clubs.filter(c => c.districtId === d.id && !!c.sample === !!(R.club() || {}).sample); // live clubs only, or TEST clubs only when testing
      const rows = cs.map(c => { const inv = R.all('invoices').filter(i => i.clubId === c.id && i.year === y); const paid = R.sum(R.all('transactions').filter(t => t.clubId === c.id && t.categoryId === 'cat4100' && R.inRY(t.date, y)), t => t.amount); return [c.name, c.area || '', R.activeMembers(c.id).length, R.byClub('members', c.id).filter(m => R.inRY(m.joinDate, y)).length, R.clubAttendance(c.id, y), R.pct(paid, R.sum(inv, i => i.amount)), R.trfGiving(c.id, y), R.byClub('projects', c.id).length]; });
      return { html: `<div class="no-print inline-form"><label>District</label><select data-change="pickRepDistrict">${R.state.districts.map(x => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>District ${E(x.number)}</option>`).join('')}</select></div><p>District ${E(d.number)} · ${E(d.country)} · Governor ${E(d.governor || '—')} · Rotary year ${y}</p>` + tbl(['Club', 'Area', 'Members', 'New', 'Attendance', 'Dues collected', 'Giving (USD)', 'Projects'], rows.map(r => [E(r[0]), E(r[1]), r[2], r[3], r[4] + '%', r[5] + '%', R.usd(r[6]), r[7]]), ['Total', '', R.sum(rows, r => r[2]), R.sum(rows, r => r[3]), '', '', R.usd(R.sum(rows, r => r[6])), R.sum(rows, r => r[7])]),
        rows: [['Club', 'Area', 'Members', 'New', 'Attendance %', 'Dues %', 'Giving USD', 'Projects'], ...rows] };
    } },
    audit: { icon: 'clock-rotate-left', title: 'Activity log', desc: 'Who changed what and when — for accountability and handovers.', build: () => {
      const a = R.state.audit.filter(x => !x.clubId || x.clubId === R.cid()).slice(-400).reverse();
      return { html: tbl(['When', 'Who', 'Action', 'Item'], a.map(x => [new Date(x.at).toLocaleString('en-GB'), E(x.by), E(x.action), E(x.label)])), rows: [['When', 'Who', 'Action', 'Item'], ...a.map(x => [x.at, x.by, x.action, x.label])] };
    } }
  };
  R.act.pickMonth = (d, el) => { location.hash = '#/reports/monthly/' + el.value; };
  R.act.pickRepDistrict = (d, el) => { location.hash = '#/reports/district/' + el.value; };
  R.act.memberStatement = d => {
    const m = R.get('members', d.id), y = R.year(), inv = R.all('invoices').filter(i => i.memberId === m.id && i.year === y), pay = R.all('transactions').filter(t => t.memberId === m.id && t.type === 'income' && R.inRY(t.date, y));
    const lines = [...inv.map(i => ({ date: i.date, d: i.description, ch: i.amount, pd: 0 })), ...pay.map(t => ({ date: t.date, d: (t.description || '') + (t.receiptNo ? ' · ' + t.receiptNo : ''), ch: 0, pd: t.amount }))].sort((a, b) => a.date.localeCompare(b.date));
    let bal = 0;
    R.printDoc(`Member statement – ${m.firstName} ${m.lastName}`, `<p>Rotary year ${y} · ${E(m.firstName + ' ' + m.lastName)} ${m.riId ? '· RI ID ' + E(m.riId) : ''}</p>` + tbl(['Date', 'Details', 'Charged', 'Paid', 'Balance'], lines.map(l => { bal += l.ch - l.pd; return [R.fmtDate(l.date), E(l.d), l.ch ? R.money(l.ch) : '', l.pd ? R.money(l.pd) : '', R.money(bal)]; })) + `<p>Balance due: <b>${R.money(R.memberDues(m.id, y).balance)}</b></p><p>Foundation giving (lifetime): <b>${R.usd(R.memberTRFTotal(m.id))}</b></p>`);
  };
  R.modules.reports = {
    title: 'Reports',
    render: (id, param) => {
      if (id && R.REPORTS[id]) {
        const r = R.REPORTS[id], out = r.build(param);
        R._report = { id, title: r.title, out };
        return `${R.head(`<i class="fa-solid fa-${r.icon}"></i> ${r.title}`, r.district ? '' : E(R.club().name), `<a class="btn" href="#/reports"><i class="fa-solid fa-arrow-left"></i> All reports</a><button class="btn primary" data-act="printReport"><i class="fa-solid fa-print"></i> Print / PDF</button><button class="btn" data-act="csvReport"><i class="fa-solid fa-file-csv"></i> Excel (CSV)</button>`)}<div class="card report" id="reportBody">${out.html}</div>`;
      }
      return `${R.head('Reports', 'Ready-made reports for the board, the AGM, your assistant governor and the district. Print to PDF or export to Excel.')}
        <div class="report-grid">${Object.entries(R.REPORTS).map(([k, r]) => `<a class="card rep" href="#/reports/${k}"><i class="fa-solid fa-${r.icon}"></i><div><b>${r.title}</b><p>${r.desc}</p></div></a>`).join('')}</div>`;
    }
  };
  R.act.printReport = () => { const b = document.getElementById('reportBody').cloneNode(true); b.querySelectorAll('.no-print').forEach(x => x.remove()); R.printDoc(R._report.title, b.innerHTML); };
  R.act.csvReport = () => R.csv(`${R._report.id}-${R.year()}.csv`, R._report.out.rows);
})();
