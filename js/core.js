/* =========================================================
   ROTARY CLUB MANAGER — core engine
   Data store (local browser or Supabase cloud), sync queue,
   auth, permissions, router and a small UI kit.
   Part of "Everything Rotary" · Authored by Brian Odoch Emmanuel
   ========================================================= */
(function () {
  const R = window.RCM = { modules: {}, act: {}, state: null, mode: 'local', user: null, role: 'super_admin', roleRow: null, sb: null };
  const KEY = 'rcm_state_v1', CACHE = 'rcm_cloud_cache_v1', PREFS = 'rcm_prefs_v1', CFG = 'rcm_cloud_cfg', QUEUE = 'rcm_queue_v1';
  const COLS = ['districts', 'clubs', 'members', 'positions', 'appointments', 'events', 'meetings', 'accounts', 'categories',
    'transactions', 'invoices', 'contributions', 'budgets', 'projects', 'tasks', 'docs', 'announcements', 'audit'];
  R.COLS = COLS;

  /* ---------------- utilities ---------------- */
  R.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  R.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  R.iso = d => { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  R.today = () => R.iso(new Date());
  R.parse = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  R.addDays = (s, n) => { const d = R.parse(s); d.setDate(d.getDate() + n); return R.iso(d); };
  R.ry = (d = new Date()) => { d = typeof d === 'string' ? R.parse(d) : d; const s = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return s + '-' + String(s + 1).slice(2); };
  R.ryStart = y => +String(y).slice(0, 4);
  R.ryFrom = y => `${R.ryStart(y)}-07-01`;
  R.ryTo = y => `${R.ryStart(y) + 1}-06-30`;
  R.inRY = (date, y) => !!date && date >= R.ryFrom(y) && date <= R.ryTo(y);
  R.ryList = () => { const c = R.ryStart(R.ry()); return [-4, -3, -2, -1, 0, 1].map(i => { const s = c + i; return s + '-' + String(s + 1).slice(2); }); };
  R.fmtDate = s => s ? R.parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  R.fmtShort = s => s ? R.parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
  R.num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isNaN(n) ? 0 : n; };
  R.sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
  R.money = (n, cur) => {
    cur = cur || R.cur();
    try { return new Intl.NumberFormat('en-UG', { style: 'currency', currency: cur, maximumFractionDigits: ['UGX', 'KES', 'TZS', 'RWF', 'JPY'].includes(cur) ? 0 : 2 }).format(n || 0); }
    catch (e) { return cur + ' ' + Math.round(n || 0).toLocaleString(); }
  };
  R.usd = n => R.money(n, 'USD');
  R.pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  R.MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  R.age = dob => { if (!dob) return null; const d = R.parse(dob), t = new Date(); let a = t.getFullYear() - d.getFullYear(); if (t < new Date(t.getFullYear(), d.getMonth(), d.getDate())) a--; return a; };
  R.initials = n => String(n || '?').split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
  R.wheel = (color = '#F7A81B', hole = '#fff') => {
    let t = ''; for (let i = 0; i < 24; i++) t += `<rect x="-4.2" y="-49" width="8.4" height="9" rx="1.2" transform="rotate(${i * 15})"/>`;
    let s = ''; for (let i = 0; i < 6; i++) s += `<rect x="-3.2" y="-28" width="6.4" height="20" transform="rotate(${i * 60 + 30})"/>`;
    return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="${color}">${t}${s}<circle r="11.5"/></g><circle r="36.5" fill="none" stroke="${color}" stroke-width="9"/><circle r="27" fill="none" stroke="${color}" stroke-width="2.6"/><circle r="4.2" fill="${hole}"/><rect x="-1.9" y="-7.4" width="3.8" height="4.5" fill="${hole}"/></svg>`;
  };

  /* ---------------- preferences & config ---------------- */
  const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  R.prefs = Object.assign({ activeClubId: null, activeYear: R.ry(), currency: 'UGX', sidebar: true }, readJSON(PREFS, {}));
  R.savePrefs = () => writeJSON(PREFS, R.prefs);
  R.cfg = () => {
    const file = window.RCM_CONFIG || {}, saved = readJSON(CFG, {});
    if (saved.off) return { url: '', key: '', off: true };
    const url = saved.url || file.supabaseUrl || '', key = saved.key || file.supabaseAnonKey || '';
    return { url: url.trim(), key: key.trim(), fromFile: !!(file.supabaseUrl && !saved.url) };
  };
  R.saveCfg = c => writeJSON(CFG, c);
  R.clearCfg = () => localStorage.removeItem(CFG);
  R.year = () => R.prefs.activeYear;
  R.club = () => R.get('clubs', R.prefs.activeClubId) || R.state.clubs[0] || null;
  R.cid = () => (R.club() || {}).id;
  R.district = () => { const c = R.club(); return c ? R.get('districts', c.districtId) : R.state.districts[0]; };
  R.cur = () => (R.club() || {}).currency || R.prefs.currency || 'UGX';

  /* ---------------- state ---------------- */
  R.blank = () => { const s = { version: 1 }; COLS.forEach(c => s[c] = []); return s; };
  const normal = s => { s = s || R.blank(); COLS.forEach(c => s[c] = Array.isArray(s[c]) ? s[c] : []); return s; };
  R.loadLocal = () => normal(readJSON(KEY, null));
  let saveT; R.persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (!writeJSON(R.mode === 'cloud' ? CACHE : KEY, R.state)) R.toast('Browser storage is full — export a backup and remove large documents', 'err'); }, 120); };

  /* ---------------- store API ---------------- */
  // money records are never deleted: they are voided. Voided ones are left out of every total.
  R.MONEY = ['transactions', 'invoices', 'contributions'];
  const live = (c, a) => R.MONEY.includes(c) ? a.filter(x => x.status !== 'void') : a;
  R.all = (c, f) => { let a = live(c, R.state[c] || []); if (f) a = a.filter(x => Object.entries(f).every(([k, v]) => x[k] === v)); return a; };
  R.get = (c, id) => id ? (R.state[c] || []).find(x => x.id === id) : undefined;
  R.byClub = (c, cid = R.cid()) => live(c, (R.state[c] || []).filter(x => x.clubId === cid));
  R.byClubAll = (c, cid = R.cid()) => (R.state[c] || []).filter(x => x.clubId === cid);
  /* closed books: nothing dated on or before club.lockedThrough may change */
  R.lockDate = (cid = R.cid()) => (R.get('clubs', cid) || {}).lockedThrough || '';
  R.isLocked = (date, cid = R.cid()) => { const l = R.lockDate(cid); return !!(l && date && date <= l); };
  /* keep a local change history (the cloud keeps its own tamper-proof history) */
  R.trackChange = (o, before, note) => {
    if (R.mode === 'cloud' || !before) return;
    const diff = {}; Object.keys(Object.assign({}, before, o)).forEach(k => { if (!['history', 'updatedAt', 'updatedBy'].includes(k) && JSON.stringify(before[k]) !== JSON.stringify(o[k])) diff[k] = [before[k], o[k]]; });
    if (!Object.keys(diff).length && !note) return;
    o.history = (before.history || []).concat([{ at: new Date().toISOString(), by: 'This device', note: note || '', diff }]).slice(-30);
  };
  R.scopeOf = (c, o) => {
    if (c === 'districts') return { club_id: null, district_id: o.id };
    if (c === 'clubs') return { club_id: o.id, district_id: o.districtId || null };
    if (o.clubId) { const cl = R.get('clubs', o.clubId); return { club_id: o.clubId, district_id: cl ? cl.districtId : (o.districtId || null) }; }
    return { club_id: null, district_id: o.districtId || null };
  };
  R.upsert = (c, o, opt = {}) => {
    o.id = o.id || R.uid(); o.updatedAt = new Date().toISOString();
    if (R.user) o.updatedBy = R.user.email;
    if (R._tagTest && c !== 'districts' && c !== 'categories' && c !== 'audit') o.sample = true;
    if (R._before && R._before.id === o.id) R.trackChange(o, R._before.data);
    const a = R.state[c], i = a.findIndex(x => x.id === o.id);
    if (i > -1) a[i] = o; else { o.createdAt = o.createdAt || o.updatedAt; a.push(o); }
    queue({ op: 'up', c, o });
    if (!opt.noAudit && c !== 'audit') R.log((i > -1 ? 'Updated ' : 'Added ') + c.replace(/s$/, ''), o.title || o.name || o.firstName && (o.firstName + ' ' + (o.lastName || '')) || o.description || '', o.clubId);
    R.persist(); return o;
  };
  R.bulk = (c, list) => { list.forEach(o => { o.id = o.id || R.uid(); if (R._tagTest) o.sample = true; o.createdAt = o.createdAt || new Date().toISOString(); R.state[c].push(o); queue({ op: 'up', c, o }); }); R.persist(); };
  R.remove = (c, id, opt = {}) => {
    const o = R.get(c, id); if (!o) return;
    R.state[c] = R.state[c].filter(x => x.id !== id);
    queue({ op: 'del', c, id });
    if (!opt.noAudit) R.log('Deleted ' + c.replace(/s$/, ''), o.title || o.name || (o.firstName ? o.firstName + ' ' + (o.lastName || '') : '') || o.description || '', o.clubId);
    R.persist();
  };
  R.log = (action, label, clubId) => {
    const a = { id: R.uid(), at: new Date().toISOString(), by: R.user ? R.user.email : 'This device', action, label: String(label).slice(0, 120), clubId: clubId || (R.state.clubs.length ? R.cid() : null) || null };
    R.state.audit.push(a); if (R.state.audit.length > 1500) R.state.audit.splice(0, R.state.audit.length - 1500);
    if (a.clubId && R.role !== 'member') queue({ op: 'up', c: 'audit', o: a });
  };

  /* ---------------- cloud sync queue (Supabase) ---------------- */
  let Q = readJSON(QUEUE, []), flushing = false, flushT;
  function queue(item) {
    if (R.mode !== 'cloud') return;
    const k = item.c + ':' + (item.o ? item.o.id : item.id);
    Q = Q.filter(x => (x.c + ':' + (x.o ? x.o.id : x.id)) !== k); Q.push(item);
    writeJSON(QUEUE, Q); setSync(); clearTimeout(flushT); flushT = setTimeout(R.flush, 400);
  }
  R.pending = () => Q.length;
  R.flush = async () => {
    if (R.mode !== 'cloud' || !R.sb || flushing || !Q.length) { setSync(); return; }
    if (!navigator.onLine) { setSync(); return; }
    flushing = true; setSync();
    const keyOf = x => x.c + ':' + (x.o ? x.o.id : x.id);
    const send = async batch => {
      const ups = batch.filter(x => x.op === 'up').map(x => { const sc = R.scopeOf(x.c, x.o); return { id: x.o.id, collection: x.c, club_id: sc.club_id, district_id: sc.district_id, data: x.o }; });
      const dels = batch.filter(x => x.op === 'del').map(x => x.id);
      if (ups.length) { const { error } = await R.sb.from('records').upsert(ups); if (error) throw error; }
      if (dels.length) { const { error } = await R.sb.from('records').delete().in('id', dels); if (error) throw error; }
    };
    const denied = e => e && (e.code === '42501' || /row-level security|permission denied|not allowed/i.test(e.message || ''));
    const drop = keys => { Q = Q.filter(x => !keys.has(keyOf(x))); writeJSON(QUEUE, Q); };
    const batch = Q.slice(0, 400);
    try { await send(batch); drop(new Set(batch.map(keyOf))); }
    catch (e) {
      if (!denied(e)) { console.error(e); R.toast('Cloud save failed: ' + (e.message || e) + '. Changes are kept and will retry.', 'err'); flushing = false; setSync(); setTimeout(R.flush, 15000); return; }
      // one or more items were refused by the database rules: save the rest one by one, discard refused ones
      let refused = 0;
      for (const item of batch) {
        try { await send([item]); drop(new Set([keyOf(item)])); }
        catch (e2) { if (denied(e2)) { refused++; R._lastRefusal = e2.message; drop(new Set([keyOf(item)])); } else { flushing = false; setSync(); setTimeout(R.flush, 15000); return; } }
      }
      if (refused) { R.toast(`${refused} change(s) were refused by the database: ${(R._lastRefusal || 'your role does not allow them').replace(/^.*?:\s*/, '')}. Reloading cloud data…`, 'err'); try { R.state = await R.cloudLoad(); R.persist(); R.softRender(); } catch (e3) { } }
    }
    flushing = false; setSync(); if (Q.length) R.flush();
  };
  addEventListener('online', () => R.flush());
  function setSync() {
    const el = document.getElementById('syncState'); if (!el) return;
    if (R.mode !== 'cloud') { el.innerHTML = '<i class="fa-solid fa-laptop"></i> Saved on this device'; el.className = 'sync local'; return; }
    if (!navigator.onLine) { el.innerHTML = `<i class="fa-solid fa-plug-circle-xmark"></i> Offline · ${Q.length} waiting`; el.className = 'sync warn'; return; }
    if (flushing || Q.length) { el.innerHTML = `<i class="fa-solid fa-arrows-rotate fa-spin"></i> Saving ${Q.length}…`; el.className = 'sync busy'; return; }
    el.innerHTML = '<i class="fa-solid fa-cloud"></i> All changes saved'; el.className = 'sync ok';
  }
  R.setSync = setSync;

  R.cloudLoad = async () => {
    const s = R.blank(); let from = 0; const size = 1000;
    for (; ;) {
      const { data, error } = await R.sb.from('records').select('id,collection,data').range(from, from + size - 1);
      if (error) throw error;
      data.forEach(r => { if (s[r.collection]) s[r.collection].push(Object.assign(r.data, { id: r.id })); });
      if (data.length < size) break; from += size;
    }
    // re-apply anything still waiting to be saved from this device
    Q.forEach(x => { const a = s[x.c]; if (!a) return; const id = x.o ? x.o.id : x.id; const i = a.findIndex(y => y.id === id); if (x.op === 'del') { if (i > -1) a.splice(i, 1); } else if (i > -1) a[i] = x.o; else a.push(x.o); });
    return s;
  };
  R.subscribe = () => {
    if (R.channel) R.sb.removeChannel(R.channel);
    R.channel = R.sb.channel('records-live').on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, p => {
      const row = p.new && p.new.id ? p.new : p.old; if (!row || !row.collection) { if (p.eventType === 'DELETE' && p.old && p.old.id) { COLS.forEach(c => R.state[c] = R.state[c].filter(x => x.id !== p.old.id)); R.softRender(); } return; }
      const a = R.state[row.collection]; if (!a) return;
      const i = a.findIndex(x => x.id === row.id);
      if (p.eventType === 'DELETE') { if (i > -1) a.splice(i, 1); }
      else { const o = Object.assign(p.new.data, { id: p.new.id }); if (i > -1) a[i] = o; else a.push(o); }
      R.persist(); R.softRender();
    }).subscribe();
  };

  /* ---------------- permissions ---------------- */
  R.ROLES = { super_admin: 'Super admin (all districts)', district_admin: 'District admin', club_admin: 'Club admin', club_officer: 'Club officer', member: 'Member (view only)', pending: 'Pending approval' };
  R.can = what => {
    const r = R.role;
    if (what === 'admin') return r === 'super_admin' || r === 'district_admin';
    if (what === 'super') return r === 'super_admin';
    if (what === 'clubs') return r === 'super_admin' || r === 'district_admin';
    if (what === 'write') return ['super_admin', 'district_admin', 'club_admin', 'club_officer'].includes(r);
    if (what === 'delete') return ['super_admin', 'district_admin', 'club_admin'].includes(r);
    return false;
  };
  R.W = html => R.can('write') ? html : '';
  R.D = html => R.can('delete') ? html : '';

  /* ---------------- UI kit ---------------- */
  R.toast = (msg, kind = 'ok') => {
    let t = document.getElementById('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.append(t); }
    t.className = 'toast show ' + kind; t.innerHTML = `<i class="fa-solid ${kind === 'err' ? 'fa-triangle-exclamation' : 'fa-circle-check'}"></i> ${R.esc(msg)}`;
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), kind === 'err' ? 6000 : 2800);
  };
  R.modal = ({ title, body, wide, actions = [], onOpen }) => {
    const m = document.createElement('div'); m.className = 'modal-bg';
    m.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><div class="m-head"><h3>${title}</h3><button class="icon-btn" data-close title="Close"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="m-body">${body}</div>${actions.length ? `<div class="m-foot">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-i="${i}">${a.label}</button>`).join('')}</div>` : ''}</div>`;
    document.body.append(m); document.body.classList.add('has-modal');
    const close = () => { m.remove(); if (!document.querySelector('.modal-bg')) { document.body.classList.remove('has-modal'); if (R._dirty) { R._dirty = false; R.render(); } } };
    m.addEventListener('click', async e => {
      if (e.target === m || e.target.closest('[data-close]')) return close();
      const b = e.target.closest('.m-foot .btn'); if (!b) return;
      const a = actions[+b.dataset.i]; if (!a.onClick) return close();
      const r = await a.onClick(m); if (r !== false) close();
    });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    m.close = close; if (onOpen) onOpen(m);
    const f = m.querySelector('input,select,textarea'); if (f) setTimeout(() => f.focus(), 30);
    return m;
  };
  R.confirm = (msg, yes, label = 'Delete') => R.modal({ title: 'Please confirm', body: `<p>${msg}</p>`, actions: [{ label: 'Cancel' }, { label, cls: 'danger', onClick: () => { yes(); } }] });

  /* form builder: fields = [{k,label,type,options,req,full,help,step,min,ph}] */
  const optList = o => (typeof o === 'function' ? o() : o || []).map(x => Array.isArray(x) ? x : [x, x]);
  R.formHTML = (fields, v = {}) => `<form class="f-grid" onsubmit="return false">${fields.map(f => {
    if (f.type === 'section') return `<div class="f-section full">${f.label}</div>`;
    const val = v[f.k] ?? f.def ?? '', id = 'f_' + f.k, req = f.req ? ' <b class="req">*</b>' : '';
    let inp;
    if (f.type === 'select') inp = `<select id="${id}" name="${f.k}">${f.blank !== false ? '<option value="">— Select —</option>' : ''}${optList(f.options).map(([a, b]) => `<option value="${R.esc(a)}" ${String(a) === String(val) ? 'selected' : ''}>${R.esc(b)}</option>`).join('')}</select>`;
    else if (f.type === 'textarea') inp = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 3}" placeholder="${R.esc(f.ph || '')}">${R.esc(val)}</textarea>`;
    else if (f.type === 'checkbox') inp = `<label class="chk"><input type="checkbox" id="${id}" name="${f.k}" ${val ? 'checked' : ''}> ${R.esc(f.text || '')}</label>`;
    else if (f.type === 'checks') { const sel = new Set(val || []); inp = `<div class="checks" id="${id}">${optList(f.options).map(([a, b]) => `<label class="chk"><input type="checkbox" value="${R.esc(a)}" ${sel.has(a) ? 'checked' : ''}> ${R.esc(b)}</label>`).join('') || '<em class="muted">Nothing to choose yet</em>'}</div>`; }
    else inp = `<input id="${id}" name="${f.k}" type="${f.type || 'text'}" value="${R.esc(val)}" ${f.step ? `step="${f.step}"` : ''} ${f.min !== undefined ? `min="${f.min}"` : ''} placeholder="${R.esc(f.ph || '')}" ${f.list ? `list="${id}_l"` : ''}>${f.list ? `<datalist id="${id}_l">${optList(f.list).map(([a]) => `<option value="${R.esc(a)}">`).join('')}</datalist>` : ''}`;
    return `<div class="f-row ${f.full || f.type === 'textarea' || f.type === 'checks' ? 'full' : ''}"><label for="${id}">${f.label}${req}</label>${inp}${f.help ? `<small class="muted">${f.help}</small>` : ''}</div>`;
  }).join('')}</form>`;
  R.readForm = (root, fields) => {
    const o = {}; let ok = true;
    fields.forEach(f => {
      if (f.type === 'section') return;
      const el = root.querySelector('#f_' + f.k); if (!el) return;
      let v;
      if (f.type === 'checkbox') v = el.checked;
      else if (f.type === 'checks') v = [...el.querySelectorAll('input:checked')].map(x => x.value);
      else if (f.type === 'number') v = el.value === '' ? '' : R.num(el.value);
      else v = el.value.trim();
      el.classList.remove('bad');
      if (f.req && (v === '' || v === null || (Array.isArray(v) && !v.length))) { ok = false; el.classList.add('bad'); }
      o[f.k] = v;
    });
    if (!ok) R.toast('Please fill in the required fields', 'err');
    return ok ? o : null;
  };
  /* latest copy of a record (from the cloud when connected) — used to detect edit conflicts */
  R.latest = async (col, id) => {
    if (R.mode === 'cloud' && R.sb && navigator.onLine) { try { const { data } = await R.sb.from('records').select('data').eq('id', id).maybeSingle(); if (data) return Object.assign(data.data, { id }); } catch (e) { } }
    return R.get(col, id);
  };
  R.ask = (msg, yesLabel = 'Continue', title = 'Please confirm') => new Promise(res => { let done = false; const m = R.modal({ title, body: `<p>${msg}</p>`, actions: [{ label: 'Cancel', onClick: () => { done = true; res(false); } }, { label: yesLabel, cls: 'primary', onClick: () => { done = true; res(true); } }] }); const obs = new MutationObserver(() => { if (!document.body.contains(m)) { obs.disconnect(); if (!done) res(false); } }); obs.observe(document.body, { childList: true }); });
  R.conflictCheck = async (col, values, ver) => {
    if (!col || !values.id) return true;
    const latest = await R.latest(col, values.id);
    if (latest && ver && latest.updatedAt && latest.updatedAt !== ver) {
      const when = new Date(latest.updatedAt).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
      const ok = await R.ask(`<i class="fa-solid fa-user-pen"></i> <b>${R.esc(latest.updatedBy || 'Someone else')}</b> changed this record at <b>${when}</b> while you were editing it.<br><br>Save your version anyway? Fields you edited will replace theirs; everything else they changed is kept.`, 'Save my changes', 'Someone else edited this');
      if (!ok) return false;
    }
    // start from the newest copy so other people's changes to fields not on this form are kept
    if (latest && latest !== values) { Object.keys(values).forEach(k => delete values[k]); Object.assign(values, JSON.parse(JSON.stringify(latest))); }
    return true;
  };
  R.openForm = ({ title, fields, values = {}, onSave, wide, saveLabel = 'Save', extra = '', col }) => {
    const ver = values.updatedAt, before = values.id ? JSON.parse(JSON.stringify(values)) : null;
    return R.modal({
      title, wide, body: R.formHTML(fields, values) + extra,
      actions: [{ label: 'Cancel' }, { label: `<i class="fa-solid fa-floppy-disk"></i> ${saveLabel}`, cls: 'primary', onClick: async m => {
        const v = R.readForm(m, fields); if (!v) return false;
        if (!(await R.conflictCheck(col, values, ver))) return false;
        R._before = before ? { id: before.id, data: before } : null;
        const r = await onSave(v, m); R._before = null; if (r === false) return false; R.render();
      } }]
    });
  };

  /* table: cols = [{k,label,f:(row)=>html,cls,num}] */
  const lbl = s => R.esc(String(s).replace(/<[^>]+>/g, '').trim());
  R.table = ({ rows, cols, actions, empty = 'Nothing here yet.', id, foot }) => rows.length ? `<div class="tbl-wrap"><table class="rt" ${id ? `id="${id}"` : ''}><thead><tr>${cols.map(c => `<th class="${c.num ? 'num' : ''}">${c.label}</th>`).join('')}${actions ? '<th></th>' : ''}</tr></thead>
    <tbody>${rows.map(r => `<tr>${cols.map((c, i) => `<td data-label="${lbl(c.label)}" class="${c.num ? 'num' : ''} ${i === 0 ? 'first' : ''} ${c.cls || ''}"><span class="cv">${c.f ? c.f(r) : R.esc(r[c.k] ?? '')}</span></td>`).join('')}${actions ? `<td class="acts">${actions(r)}</td>` : ''}</tr>`).join('')}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ''}</table></div>`
    : `<div class="empty"><i class="fa-regular fa-folder-open"></i><p>${empty}</p></div>`;
  R.filterBox = (target, ph = 'Search…') => `<div class="searchbar"><i class="fa-solid fa-magnifying-glass"></i><input class="tbl-filter" data-target="${target}" placeholder="${ph}"></div>`;
  R.kpi = (icon, label, value, sub = '', color = 'royal', href = '') => `<${href ? `a href="${href}"` : 'div'} class="kpi k-${color}"><div class="k-ico"><i class="fa-solid fa-${icon}"></i></div><div><div class="k-val">${value}</div><div class="k-lbl">${label}</div>${sub ? `<div class="k-sub">${sub}</div>` : ''}</div></${href ? 'a' : 'div'}>`;
  R.badge = (t, c = 'grey') => `<span class="badge b-${c}">${R.esc(t)}</span>`;
  R.bars = (items, fmt = v => v) => { const max = Math.max(1, ...items.map(i => Math.max(i.a || 0, i.b || 0))); return `<div class="bars">${items.map(i => `<div class="bar-col" title="${R.esc(i.label)}: ${fmt(i.a)}${i.b !== undefined ? ' / ' + fmt(i.b) : ''}"><div class="bar-pair"><div class="bar a" style="height:${(i.a || 0) / max * 100}%"></div>${i.b !== undefined ? `<div class="bar b" style="height:${(i.b || 0) / max * 100}%"></div>` : ''}</div><span>${R.esc(i.label)}</span></div>`).join('')}</div>`; };
  R.progress = (v, max, color = 'gold') => `<div class="prog"><i style="width:${Math.min(100, R.pct(v, max))}%;background:var(--${color})"></i></div>`;
  R.tabs = (list, cur, base) => `<div class="tabs">${list.map(([k, l]) => `<a href="#/${base}/${k}" class="${k === cur ? 'on' : ''}">${l}</a>`).join('')}</div>`;
  R.head = (title, sub, btns = '') => `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="ph-btns">${btns}</div></div>`;
  R.memberName = id => { const m = R.get('members', id); return m ? `${m.firstName} ${m.lastName}`.trim() : ''; };
  R.memberOpts = (cid = R.cid(), all = false) => R.byClub('members', cid).filter(m => all || !['Resigned', 'Terminated', 'Prospect'].includes(m.status)).sort((a, b) => (a.firstName + a.lastName).localeCompare(b.firstName + b.lastName)).map(m => [m.id, `${m.firstName} ${m.lastName}`]);
  R.needClub = () => R.club() ? '' : `<div class="empty big"><i class="fa-solid fa-people-roof"></i><h3>No club yet</h3><p>Register your first club to start.</p>${R.can('clubs') ? '<a class="btn primary" href="#/clubs">Register a club</a>' : '<p class="muted">Ask your district admin to give you access to a club.</p>'}</div>`;

  /* downloads, CSV & printing */
  R.download = (name, content, type = 'text/plain') => { const b = content instanceof Blob ? content : new Blob([content], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  R.csv = (name, rows) => { const s = rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n'); R.download(name, '﻿' + s, 'text/csv'); };
  R.parseCSV = text => { const rows = []; let row = [], v = '', q = false; for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { v += '"'; i++; } else if (c === '"') q = false; else v += c; } else if (c === '"') q = true; else if (c === ',') { row.push(v); v = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(v); rows.push(row); row = []; v = ''; } else v += c; } if (v || row.length) { row.push(v); rows.push(row); } return rows.filter(r => r.some(x => x.trim())); };
  R.printDoc = (title, html) => {
    const c = R.club(), d = R.district();
    const w = window.open('', '_blank'); if (!w) { R.toast('Allow pop-ups to print', 'err'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${R.esc(title)}</title><link rel="stylesheet" href="${new URL('app.css', location.href)}"><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"></head>
      <body class="print-doc"><div class="pd-head"><div class="pd-logo">${R.wheel('#F7A81B', '#fff')}</div><div><div class="pd-org">${R.esc(c ? c.name : 'Rotary')}</div><div class="pd-sub">${d ? 'Rotary International District ' + R.esc(d.number) : ''}${c && c.clubNumber ? ' · Club ID ' + R.esc(c.clubNumber) : ''}</div></div></div>
      <h1 class="pd-title">${R.esc(title)}</h1>${html}<div class="pd-foot">Generated ${new Date().toLocaleString('en-GB')} · Rotary Club Manager (Everything Rotary)</div>
      <script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  };

  /* ---------------- router & rendering ---------------- */
  R.route = () => { const h = location.hash.replace(/^#\/?/, '').split('/'); return { mod: h[0] || 'dashboard', a: decodeURIComponent(h[1] || ''), b: decodeURIComponent(h[2] || '') }; };
  R.render = () => {
    if (!R.state) return;
    const view = document.getElementById('view'); if (!view) return;
    const r = R.route(), m = R.modules[r.mod] || R.modules.dashboard;
    if (m.admin && !R.can('admin')) { view.innerHTML = `<div class="empty big"><i class="fa-solid fa-lock"></i><h3>Admins only</h3></div>`; return; }
    document.querySelectorAll('.side a[data-mod]').forEach(a => a.classList.toggle('on', a.dataset.mod === (R.modules[r.mod] ? r.mod : 'dashboard')));
    R.renderTop();
    try {
      const testBanner = R.shot ? '' : R.demo ? `<div class="test-banner"><i class="fa-solid fa-play"></i><div><b>DEMO — explore freely.</b> Sample data in your browser only; nothing you do here is saved. <a href="./">Sign in to the real Club Manager →</a></div></div>` : R.club() && R.club().sample && m.needsClub !== false ?`<div class="test-banner"><i class="fa-solid fa-flask"></i><div><b>TEST CLUB — practice data.</b> Everything in this club is for trying out features and can be removed in one click under <a href="#/settings/data">Settings → Backup &amp; data → Remove all TEST data</a>. It is excluded from district totals.</div></div>` : '';
      view.innerHTML = (m.needsClub !== false && !R.club()) ? R.needClub() : testBanner + m.render(r.a || undefined, r.b || undefined);
    }
    catch (e) { console.error(e); view.innerHTML = `<div class="empty big"><i class="fa-solid fa-bug"></i><h3>Something went wrong</h3><p>${R.esc(e.message)}</p></div>`; }
    if (m.mount) m.mount(view, r.a, r.b);
    document.title = (m.title || 'Club Manager') + ' · Rotary Club Manager';
    setSync();
  };
  R.softRender = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => { if (document.querySelector('.modal-bg')) R._dirty = true; else R.render(); }, 250); }; })();
  R.renderTop = () => {
    const sel = document.getElementById('clubSel'), ysel = document.getElementById('yearSel');
    if (sel) {
      const ds = R.state.districts;
      const clubs = R.state.clubs.slice().sort((a, b) => a.name.localeCompare(b.name));
      sel.innerHTML = clubs.length ? ds.map(d => { const cs = clubs.filter(c => c.districtId === d.id); return cs.length ? `<optgroup label="District ${R.esc(d.number)}">${cs.map(c => `<option value="${c.id}" ${c.id === R.cid() ? 'selected' : ''}>${R.esc(c.name)}</option>`).join('')}</optgroup>` : ''; }).join('') + clubs.filter(c => !R.get('districts', c.districtId)).map(c => `<option value="${c.id}" ${c.id === R.cid() ? 'selected' : ''}>${R.esc(c.name)}</option>`).join('') : '<option>No clubs yet</option>';
    }
    if (ysel) ysel.innerHTML = R.ryList().map(y => `<option ${y === R.year() ? 'selected' : ''} value="${y}">${innerWidth < 820 ? '' : 'Rotary year '}${y}</option>`).join('');
    const who = document.getElementById('whoami');
    if (who) who.innerHTML = R.mode === 'cloud' && R.user ? `<span class="avatar sm">${R.initials(R.roleRow && R.roleRow.full_name || R.user.email)}</span><span class="who-t"><b>${R.esc(R.roleRow && R.roleRow.full_name || R.user.email)}</b><small>${R.esc(R.ROLES[R.role] || R.role)}</small></span>` : `<span class="avatar sm"><i class="fa-solid fa-laptop"></i></span><span class="who-t"><b>Local mode</b><small>Data on this device</small></span>`;
    document.querySelectorAll('.side a[data-admin]').forEach(a => a.style.display = R.can('admin') ? '' : 'none');
  };

  /* global events */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const fn = R.act[a.dataset.act]; if (!fn) return;
    e.preventDefault(); fn(a.dataset, a, e);
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'clubSel') { R.prefs.activeClubId = e.target.value; R.savePrefs(); R.render(); }
    if (e.target.id === 'yearSel') { R.prefs.activeYear = e.target.value; R.savePrefs(); R.render(); }
    const a = e.target.closest('[data-change]'); if (a && R.act[a.dataset.change]) R.act[a.dataset.change](a.dataset, a, e);
  });
  document.addEventListener('input', e => {
    if (!e.target.classList.contains('tbl-filter')) return;
    const q = e.target.value.toLowerCase(), t = document.querySelector(e.target.dataset.target); if (!t) return;
    t.querySelectorAll('tbody tr, .filterable').forEach(tr => tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none');
  });
  addEventListener('hashchange', () => { R.render(); document.querySelector('.main')?.scrollTo(0, 0); document.body.classList.remove('side-open'); });

  /* ---------------- files (documents) ---------------- */
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('rcm_files', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  R.filePut = async (doc, blob) => {
    if (R.mode === 'cloud') { const path = R.docPath(doc); const { error } = await R.sb.storage.from('documents').upload(path, blob, { upsert: true, contentType: blob.type || 'application/octet-stream' }); if (error) throw error; doc.path = path; return; }
    const db = await idb(); await new Promise((res, rej) => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').put(blob, doc.id); t.oncomplete = res; t.onerror = () => rej(t.error); });
  };
  // officers-only files live in an "officers" folder that the storage rules hide from members
  R.docPath = doc => `${doc.clubId || 'district-' + doc.districtId}/${doc.access === 'Officers only' ? 'officers/' : ''}${doc.id}-${doc.fileName.replace(/[^\w.\-]+/g, '_')}`;
  R.fileMove = async doc => {
    if (R.mode !== 'cloud' || !doc.path) return;
    const to = R.docPath(doc); if (to === doc.path) return;
    const { error } = await R.sb.storage.from('documents').move(doc.path, to); if (error) throw error; doc.path = to;
  };
  R.fileGet = async doc => {
    if (doc.path && R.mode === 'cloud') { const { data, error } = await R.sb.storage.from('documents').download(doc.path); if (error) throw error; return data; }
    const db = await idb(); return new Promise((res, rej) => { const r = db.transaction('files').objectStore('files').get(doc.id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  };
  R.fileDel = async doc => {
    try {
      if (doc.path && R.mode === 'cloud') await R.sb.storage.from('documents').remove([doc.path]);
      else { const db = await idb(); db.transaction('files', 'readwrite').objectStore('files').delete(doc.id); }
    } catch (e) { console.warn(e); }
  };

  /* ---------------- boot ---------------- */
  R.boot = async () => {
    // DEMO MODE (?demo): sample clubs in memory only — nothing is saved, the cloud is never contacted
    const qs = new URLSearchParams(location.search);
    if (qs.has('demo')) {
      R.demo = true; R.shot = qs.has('shot'); R.mode = 'local'; R.role = 'super_admin';
      R.persist = () => { }; R.savePrefs = () => { };
      R.prefs = Object.assign({}, R.prefs, { activeClubId: null, activeYear: R.ry(), lastBackup: new Date().toISOString() });
      R.filePut = async () => { }; R.fileGet = async () => new Blob(['Demo document'], { type: 'text/plain' });
      R.state = R.blank(); R.seedDemo();
      // demo shows clean names (the TEST labels are only for practice data inside real accounts)
      R.COLS.forEach(c => R.state[c].forEach(o => ['name', 'title', 'description', 'venue', 'location'].forEach(k => { if (typeof o[k] === 'string') o[k] = o[k].replace(/^TEST – /, '').replace(/\s*\(test\)$/i, ''); })));
      document.body.classList.add('demo-mode'); if (R.shot) document.body.classList.add('shot-mode');
      return R.start();
    }
    const cfg = R.cfg();
    if (cfg.url && cfg.key && window.supabase) {
      R.mode = 'cloud';
      R.sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true } });
      const { data } = await R.sb.auth.getSession();
      if (!data.session) return R.showAuth();
      await R.afterLogin(data.session.user);
    } else {
      R.mode = 'local'; R.role = 'super_admin'; R.state = R.loadLocal();
      R.start();
    }
  };
  R.afterLogin = async user => {
    R.user = user;
    let { data: row } = await R.sb.from('user_roles').select('*').eq('user_id', user.id).maybeSingle();
    R.roleRow = row; R.role = row ? row.role : 'pending';
    if (R.role === 'pending') return R.showPending();
    R.state = normal(readJSON(CACHE, null)); R.start(true);
    try {
      R.state = await R.cloudLoad();
      if (!R.state.districts.length && R.role === 'super_admin' && R.seedBase) R.seedBase();
      if (!R.prefs.activeClubId || !R.get('clubs', R.prefs.activeClubId)) { R.prefs.activeClubId = (R.roleRow && R.roleRow.club_id) || (R.state.clubs[0] || {}).id || null; R.savePrefs(); }
      R.persist(); R.render(); R.subscribe(); R.flush();
    }
    catch (e) { R.toast('Could not load cloud data: ' + e.message, 'err'); }
  };
  R.start = (cloud) => {
    document.getElementById('authScreen')?.remove();
    document.body.classList.add('ready');
    if (!R.state.districts.length && !cloud && R.seedBase) R.seedBase();
    if (R.prefs.activeClubId && !R.get('clubs', R.prefs.activeClubId)) R.prefs.activeClubId = null;
    if (!R.prefs.activeClubId && R.state.clubs[0]) { R.prefs.activeClubId = R.state.clubs[0].id; R.savePrefs(); }
    if (!location.hash) location.hash = (R.state.clubs.length || cloud) ? '#/dashboard' : '#/welcome';
    R.render();
  };

  /* auth screens (cloud mode) */
  R.showAuth = (msg = '') => {
    document.body.classList.remove('ready');
    const box = document.getElementById('authScreen') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'authScreen' }));
    box.className = 'auth';
    box.innerHTML = `<div class="auth-card"><div class="auth-logo">${R.wheel('#F7A81B', '#17458F')}</div><h1>Rotary Club Manager</h1><p class="muted">Districts 9213 &amp; 9214 · and Rotary clubs everywhere</p>
      ${msg ? `<div class="note">${R.esc(msg)}</div>` : ''}
      <div class="f-grid one"><div class="f-row full"><label>Email</label><input id="aEmail" type="email" autocomplete="email"></div>
      <div class="f-row full"><label>Password</label><input id="aPass" type="password" autocomplete="current-password"></div></div>
      <button class="btn primary block" data-act="authIn"><i class="fa-solid fa-right-to-bracket"></i> Sign in</button>
      <div class="auth-links"><a href="#" data-act="authUp">Create an account</a> · <a href="#" data-act="authMagic">Email me a sign-in link</a> · <a href="#" data-act="authReset">Forgot password</a></div>
      <a class="btn block" href="?demo#/dashboard"><i class="fa-solid fa-play"></i> Try the demo — no account needed</a>
      <hr><a href="#" data-act="useLocal" class="muted small"><i class="fa-solid fa-laptop"></i> Use offline on this device instead</a></div>`;
  };
  R.showPending = () => {
    document.body.classList.remove('ready');
    const box = document.getElementById('authScreen') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'authScreen' }));
    box.className = 'auth';
    box.innerHTML = `<div class="auth-card"><div class="auth-logo">${R.wheel('#F7A81B', '#17458F')}</div><h1>Almost there</h1>
      <p>You are signed in as <b>${R.esc(R.user.email)}</b>, but no one has given you access yet.</p>
      <p class="muted">Ask your club or district admin to open <b>Users &amp; access</b> and assign you a role and club.</p>
      <button class="btn primary block" data-act="recheck"><i class="fa-solid fa-rotate"></i> Check again</button>
      <button class="btn block" data-act="signOut">Sign out</button></div>`;
  };
  const val = id => (document.getElementById(id) || {}).value?.trim() || '';
  R.act.authIn = async () => { const { data, error } = await R.sb.auth.signInWithPassword({ email: val('aEmail'), password: val('aPass') }); if (error) return R.showAuth(error.message); R.afterLogin(data.user); };
  R.act.authUp = async () => {
    if (!val('aEmail') || val('aPass').length < 8) return R.showAuth('Enter your email and a password of at least 8 characters, then click “Create an account”.');
    const { data, error } = await R.sb.auth.signUp({ email: val('aEmail'), password: val('aPass'), options: { emailRedirectTo: location.href.split('#')[0] } });
    if (error) return R.showAuth(error.message);
    if (data.session) return R.afterLogin(data.user);
    R.showAuth('Account created. Check your email to confirm, then sign in.');
  };
  R.act.authMagic = async () => { if (!val('aEmail')) return R.showAuth('Type your email first.'); const { error } = await R.sb.auth.signInWithOtp({ email: val('aEmail'), options: { emailRedirectTo: location.href.split('#')[0] } }); R.showAuth(error ? error.message : 'Check your email for a sign-in link.'); };
  R.act.authReset = async () => { if (!val('aEmail')) return R.showAuth('Type your email first.'); const { error } = await R.sb.auth.resetPasswordForEmail(val('aEmail'), { redirectTo: location.href.split('#')[0] }); R.showAuth(error ? error.message : 'Password reset email sent.'); };
  R.act.recheck = () => R.afterLogin(R.user);
  R.act.signOut = async () => { if (R.sb) await R.sb.auth.signOut(); localStorage.removeItem(CACHE); location.hash = ''; location.reload(); };
  R.act.useLocal = () => { R.confirm('Switch to offline mode on this device? Cloud data will not be shown until you reconnect in Settings.', () => { R.clearCfg(); writeJSON(CFG, { url: '', key: '', off: true }); location.reload(); }, 'Use offline'); };
  R.act.toggleSide = (d, el, e) => { e.stopPropagation(); document.body.classList.toggle('side-open'); };
  // tap outside the sliding menu (phones) closes it
  document.addEventListener('click', e => { if (document.body.classList.contains('side-open') && !e.target.closest('.side') && !e.target.closest('.menu')) document.body.classList.remove('side-open'); });
})();
