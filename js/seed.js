/* =========================================================
   ROTARY CLUB MANAGER — Rotary knowledge base & seed data
   The annual Rotary cycle, standard club & district roles,
   a club chart of accounts, and optional sample data.
   ========================================================= */
(function () {
  const R = window.RCM;

  /* ---------- districts pre-loaded for Uganda ---------- */
  R.BASE_DISTRICTS = [
    { id: 'd9213', number: '9213', name: 'Rotary International District 9213', country: 'Uganda', region: 'Africa', governor: 'Gerald Obai', governorYear: '2026-27', website: '', notes: 'Formed 2021 from District 9211.' },
    { id: 'd9214', number: '9214', name: 'Rotary International District 9214', country: 'Uganda', region: 'Africa', governor: 'Daniel Ddamulira', governorYear: '2026-27', website: '', notes: 'Formed 2021 from District 9211.' }
  ];

  /* ---------- reference lists ---------- */
  R.CLUB_TYPES = ['Rotary club', 'Rotary e-club', 'Rotary satellite club', 'Rotaract club', 'Interact club', 'Rotary Community Corps', 'Corporate club', 'Passport club', 'Cause-based club'];
  R.MEMBER_TYPES = ['Active', 'Honorary', 'Corporate', 'Associate', 'Family', 'Rotaractor (dual)'];
  R.MEMBER_STATUS = ['Prospect', 'Proposed', 'Active', 'On leave', 'Resigned', 'Terminated'];
  R.FREQ = [['weekly', 'Every week'], ['fortnightly', 'Every 2 weeks'], ['twice-monthly', '1st & 3rd week of month'], ['monthly', 'Monthly']];
  R.DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  R.DUES_PERIODS = [['annual', 'Annually (1 invoice)'], ['semiannual', 'Twice a year (Jul & Jan)'], ['quarterly', 'Quarterly'], ['monthly', 'Monthly']];
  R.PAY_METHODS = ['Cash', 'Bank transfer', 'MTN Mobile Money', 'Airtel Money', 'Cheque', 'Card', 'Other'];
  R.AREAS = ['Peacebuilding & conflict prevention', 'Disease prevention & treatment', 'Water, sanitation & hygiene', 'Maternal & child health', 'Basic education & literacy', 'Community economic development', 'Supporting the environment', 'Club / fellowship (not an area of focus)'];
  R.AVENUES = ['Club Service', 'Vocational Service', 'Community Service', 'International Service', 'Youth Service'];
  R.GRANTS = ['Club funds only', 'District grant', 'Global grant', 'Programs of Scale', 'Disaster response grant', 'Partner funding'];
  R.TRF_FUNDS = ['Annual Fund – SHARE', 'PolioPlus', 'Endowment', 'Global grant support', 'Disaster Response Fund', 'Peace Centers', 'Other'];
  R.DOC_CATS = ['Constitution & bylaws', 'Minutes', 'Agendas', 'Financial statements', 'Receipts & invoices', 'Grant documents', 'Project reports', 'Letters & correspondence', 'Membership forms', 'Certificates', 'Policies', 'Photos & media', 'Other'];
  R.MEETING_TYPES = ['Regular meeting', 'Board meeting', 'Club assembly', 'Annual general meeting', 'Fellowship', 'Service project', 'Online meeting', 'Joint meeting'];
  R.EVENT_CATS = {
    meeting: ['Club meeting', '#17458F'], board: ['Board meeting', '#0C2D63'], project: ['Service project', '#009739'], fundraiser: ['Fundraiser', '#FF7600'],
    fellowship: ['Fellowship', '#D41367'], training: ['Training', '#901F93'], district: ['District event', '#00A2E0'], ri: ['Rotary International', '#F7A81B'],
    deadline: ['Deadline', '#E02927'], theme: ['Monthly theme', '#657F99'], other: ['Other', '#54565A']
  };
  R.CONSENT_SCOPES = ['Club records & Rotary International reporting', 'Contact by phone, WhatsApp, SMS & email', 'Listing in the club directory shared with members', 'Birthday & anniversary greetings in the bulletin', 'Photos in club social media & publicity'];
  R.DEFAULT_PRIVACY = `PRIVACY NOTICE — {CLUB}

1. Who we are. {CLUB} is a Rotary club in Rotary International District {DISTRICT}. The club is the data controller for the personal data described here.

2. What we collect. Name, contact details (phone, email, address), date of birth, profession and classification, membership history, meeting attendance, dues and payments, Foundation giving, and, where you choose, emergency contacts and photographs.

3. Why we collect it. To run the club: membership records, communication, meetings, accounting and receipts, reporting to Rotary International and the district, service projects, and fellowship (for example birthday greetings).

4. Legal basis. Your consent and the club's legitimate need to administer membership and keep proper financial records, in line with the Data Protection and Privacy Act, 2019 (Uganda).

5. Who can see it. Club officers who need it for their role, the district (summary reports), and Rotary International. We never sell your data. Data is stored securely with access controls.

6. How long we keep it. While you are a member, then up to 7 years for financial records as required for accounting, after which personal details are erased or anonymised.

7. Your rights. You may ask to see your data, correct it, withdraw consent for optional uses, or ask for your personal data to be erased (financial records may be kept anonymised). Contact the Club Secretary.

8. Contact. Club Secretary: {SECRETARY} · {EMAIL}`;
  R.CURRENCIES = ['UGX', 'USD', 'KES', 'TZS', 'RWF', 'EUR', 'GBP', 'ZAR', 'NGN', 'GHS', 'INR'];

  /* ---------- chart of accounts ---------- */
  R.BASE_CATEGORIES = [
    ['4100', 'Member dues', 'income'], ['4110', 'Admission / induction fees', 'income'], ['4200', 'Fines & happy bucks', 'income'],
    ['4300', 'Fundraising events', 'income'], ['4400', 'Donations & sponsorship', 'income'], ['4500', 'Grant income (district / global)', 'income'],
    ['4600', 'Meal & meeting contributions', 'income'], ['4700', 'Foundation gifts collected (to remit)', 'income'], ['4900', 'Other income', 'income'],
    ['5100', 'RI per capita dues', 'expense'], ['5110', 'District dues & levies', 'expense'], ['5200', 'Meals & meeting costs', 'expense'],
    ['5210', 'Venue hire', 'expense'], ['5300', 'Service project costs', 'expense'], ['5400', 'Administration & stationery', 'expense'],
    ['5410', 'Bank & mobile money charges', 'expense'], ['5420', 'Communication & internet', 'expense'], ['5500', 'Fellowship & social events', 'expense'],
    ['5600', 'Remittance to The Rotary Foundation', 'expense'], ['5700', 'Training & conferences (PETS, conference, convention)', 'expense'],
    ['5800', 'Awards, gifts & regalia', 'expense'], ['5900', 'Other expenses', 'expense']
  ].map(([code, name, type]) => ({ id: 'cat' + code, code, name, type, system: true }));

  /* ---------- standard leadership templates ---------- */
  R.POS_TEMPLATES = {
    rotary: [
      ['pres', 'President', null, 'Officer'], ['pe', 'President-elect', 'pres', 'Officer'], ['vp', 'Vice President', 'pres', 'Officer'],
      ['ipp', 'Immediate Past President', 'pres', 'Officer'], ['sec', 'Secretary', 'pres', 'Officer'], ['tre', 'Treasurer', 'pres', 'Officer'],
      ['saa', 'Sergeant-at-Arms', 'pres', 'Officer'], ['adm', 'Club Administration Director', 'pres', 'Director'], ['mem', 'Membership Director', 'pres', 'Director'],
      ['pi', 'Public Image Director', 'pres', 'Director'], ['sp', 'Service Projects Director', 'pres', 'Director'], ['trf', 'Rotary Foundation Director', 'pres', 'Director'],
      ['comm', 'Community Service Chair', 'sp', 'Committee'], ['voc', 'Vocational Service Chair', 'sp', 'Committee'], ['intl', 'International Service Chair', 'sp', 'Committee'],
      ['youth', 'Youth Service Chair', 'sp', 'Committee'], ['trainer', 'Club Trainer', 'adm', 'Committee'], ['bulletin', 'Bulletin & Social Media Editor', 'pi', 'Committee'],
      ['fund', 'Fundraising Chair', 'trf', 'Committee']
    ],
    rotaract: [
      ['pres', 'President', null, 'Officer'], ['pe', 'President-elect', 'pres', 'Officer'], ['vp', 'Vice President', 'pres', 'Officer'], ['ipp', 'Immediate Past President', 'pres', 'Officer'],
      ['sec', 'Secretary', 'pres', 'Officer'], ['tre', 'Treasurer', 'pres', 'Officer'], ['saa', 'Sergeant-at-Arms', 'pres', 'Officer'],
      ['cs', 'Club Service Director', 'pres', 'Director'], ['coms', 'Community Service Director', 'pres', 'Director'], ['is', 'International Service Director', 'pres', 'Director'],
      ['pd', 'Professional Development Director', 'pres', 'Director'], ['pr', 'Public Relations Director', 'pres', 'Director'], ['adv', 'Rotary Club Adviser', 'pres', 'Adviser']
    ],
    interact: [
      ['pres', 'President', null, 'Officer'], ['vp', 'Vice President', 'pres', 'Officer'], ['sec', 'Secretary', 'pres', 'Officer'], ['tre', 'Treasurer', 'pres', 'Officer'],
      ['proj', 'Projects Director', 'pres', 'Director'], ['pr', 'Publicity Director', 'pres', 'Director'], ['tadv', 'Teacher / Faculty Adviser', 'pres', 'Adviser'], ['radv', 'Rotary Club Adviser', 'pres', 'Adviser']
    ],
    district: [
      ['dg', 'District Governor', null, 'Governor line'], ['dge', 'District Governor-elect', 'dg', 'Governor line'], ['dgn', 'District Governor-nominee', 'dg', 'Governor line'],
      ['dgnd', 'District Governor-nominee-designate', 'dg', 'Governor line'], ['ipdg', 'Immediate Past District Governor', 'dg', 'Governor line'],
      ['dsec', 'District Secretary', 'dg', 'District officer'], ['dtre', 'District Treasurer', 'dg', 'District officer'], ['dtr', 'District Trainer', 'dg', 'District officer'],
      ['drfc', 'District Rotary Foundation Chair', 'dg', 'Committee chair'], ['dgsc', 'District Grants Subcommittee Chair', 'drfc', 'Committee chair'], ['dpp', 'District PolioPlus Chair', 'drfc', 'Committee chair'],
      ['dmem', 'District Membership Chair', 'dg', 'Committee chair'], ['dpi', 'District Public Image Chair', 'dg', 'Committee chair'], ['dyouth', 'District Youth Service Chair', 'dg', 'Committee chair'],
      ['drr', 'District Rotaract Representative', 'dyouth', 'Committee chair'], ['dyep', 'District Youth Exchange Chair', 'dyouth', 'Committee chair'], ['dconf', 'District Conference Chair', 'dg', 'Committee chair'],
      ['ag1', 'Assistant Governor – Area 1', 'dg', 'Assistant governor'], ['ag2', 'Assistant Governor – Area 2', 'dg', 'Assistant governor'], ['ag3', 'Assistant Governor – Area 3', 'dg', 'Assistant governor'], ['ag4', 'Assistant Governor – Area 4', 'dg', 'Assistant governor']
    ]
  };
  R.POS_DUTIES = {
    'President': 'Leads the club for the Rotary year; chairs meetings and the board; sets goals in Rotary Club Central; represents the club.',
    'President-elect': 'Attends PETS and district training; plans next year’s goals, budget and committee chairs.',
    'Secretary': 'Membership and attendance records; minutes; correspondence; reports changes to RI and the district.',
    'Treasurer': 'Keeps the books; collects dues; pays RI and district dues; monthly reports; supports the annual audit.',
    'Sergeant-at-Arms': 'Meeting logistics, order, welcoming guests, fines and happy bucks.',
    'Club Trainer': 'New-member orientation and leadership development.',
    'District Governor': 'Officer of RI; visits every club; supports and motivates clubs; oversees district finances, grants and conference.',
    'Assistant Governor – Area 1': 'Supports a group of clubs, visits them and reports to the governor.'
  };

  /* ---------- the Rotary annual cycle (month index 7=Jul … 6=Jun) ---------- */
  R.CYCLE = [
    [7, 1, 'New Rotary year begins – new officers take office', 'ri', 'Club officers, governors and the RI President start their terms.'],
    [7, 1, 'Theme month: new Rotary year', 'theme', ''],
    [7, 1, 'RI semiannual club invoice issued (July)', 'deadline', 'Check the due date on the invoice in My Rotary and pay promptly.'],
    [7, 15, 'Club assembly: confirm goals in Rotary Club Central', 'meeting', 'Agree annual goals for membership, service, Foundation giving and public image.'],
    [7, 20, 'Submit club annual plan & budget to the board', 'board', 'Treasurer presents the approved budget.'],
    [7, 31, 'Pay RI club invoice (July)', 'deadline', 'Avoid termination for non-payment.'],
    [8, 1, 'Theme month: Membership & New Club Development', 'theme', ''],
    [8, 10, 'Monthly report to Assistant Governor / District', 'deadline', 'Membership, attendance, projects and Foundation giving.'],
    [8, 25, 'Rotary Cancer Run (Kampala) – confirm date with organisers', 'district', 'Annual flagship fundraiser in Uganda, usually late August.'],
    [9, 1, 'Theme month: Basic Education & Literacy', 'theme', ''],
    [9, 1, 'District Governor official visits season (Jul–Dec)', 'district', 'Prepare club assembly and board for the DG visit.'],
    [10, 1, 'Theme month: Community Economic Development', 'theme', ''],
    [10, 24, 'World Polio Day', 'ri', 'Hold a polio awareness event and raise funds for PolioPlus.'],
    [11, 1, 'Theme month: The Rotary Foundation', 'theme', 'Promote Annual Fund giving and Paul Harris Fellow recognition.'],
    [11, 5, 'World Interact Week', 'ri', ''],
    [11, 15, 'Nominate club officers for next Rotary year', 'board', 'Nominating committee presents a slate.'],
    [12, 1, 'Theme month: Disease Prevention & Treatment', 'theme', ''],
    [12, 10, 'Annual general meeting & officer elections', 'meeting', 'Elect officers for the next year (by 31 December). Present financial statement.'],
    [12, 31, 'Report incoming club officers to RI', 'deadline', 'Enter next year’s officers in My Rotary so they receive training materials.'],
    [1, 1, 'Theme month: Vocational Service', 'theme', ''],
    [1, 1, 'RI semiannual club invoice issued (January)', 'deadline', 'Membership numbers on 1 January set the invoice.'],
    [1, 15, 'International Assembly (incoming governors) – new RI theme revealed', 'ri', ''],
    [1, 31, 'Pay RI club invoice (January)', 'deadline', ''],
    [2, 1, 'Theme month: Peacebuilding & Conflict Prevention', 'theme', ''],
    [2, 23, 'Rotary’s anniversary – World Understanding & Peace Day', 'ri', 'Rotary was founded on 23 February 1905.'],
    [2, 28, 'Presidents-elect Training Seminar (PETS) – confirm date', 'training', 'President-elect attends; district sets the date.'],
    [3, 1, 'Theme month: Water, Sanitation & Hygiene', 'theme', ''],
    [3, 13, 'World Rotaract Week', 'ri', ''],
    [4, 1, 'Theme month: Maternal & Child Health', 'theme', ''],
    [4, 25, 'District Training Assembly – confirm date', 'training', 'Incoming officers and committee chairs attend.'],
    [5, 1, 'Theme month: Youth Service', 'theme', ''],
    [5, 15, 'Club budget & plan for next year approved by incoming board', 'board', ''],
    [5, 30, 'District Conference – confirm date', 'district', 'Annual celebration of the district.'],
    [6, 1, 'Theme month: Rotary Fellowships', 'theme', ''],
    [6, 15, 'Rotary International Convention – see rotary.org for host city', 'ri', ''],
    [6, 20, 'Handover / installation of incoming officers', 'fellowship', ''],
    [6, 30, 'Rotary Citation & Club Central achievements deadline', 'deadline', 'Record achievements in Rotary Club Central by 30 June.'],
    [6, 30, 'Year-end: close the books & prepare accounts for audit', 'deadline', 'Treasurer closes the year; hand over records to the incoming treasurer.']
  ];
  R.cycleFor = year => {
    const s = R.ryStart(year);
    return R.CYCLE.map(([m, d, title, cat, notes]) => {
      const y = m >= 7 ? s : s + 1; const last = new Date(y, m, 0).getDate();
      return { date: `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`, title, cat, notes, source: 'cycle' };
    });
  };

  /* ---------- setup helpers ---------- */
  R.seedBase = () => {
    R.BASE_DISTRICTS.forEach(d => { if (!R.get('districts', d.id)) R.upsert('districts', Object.assign({}, d), { noAudit: true }); });
    R.BASE_CATEGORIES.forEach(c => { if (!R.get('categories', c.id)) R.upsert('categories', Object.assign({}, c), { noAudit: true }); });
  };
  R.templateFor = club => /rotaract/i.test(club.type) ? 'rotaract' : /interact/i.test(club.type) ? 'interact' : 'rotary';
  R.loadPositions = (scope, ownerId, tpl) => {
    const map = {}; const list = R.POS_TEMPLATES[tpl] || [];
    list.forEach(([key, title, parent, group], i) => { map[key] = R.uid(); });
    R.bulk('positions', list.map(([key, title, parent, group], i) => ({ id: map[key], scope, clubId: scope === 'club' ? ownerId : undefined, districtId: scope === 'district' ? ownerId : undefined, title, parentId: parent ? map[parent] : null, group, order: i, duties: R.POS_DUTIES[title] || '' })));
  };
  R.setupClub = club => {
    if (!R.byClub('accounts', club.id).length) R.bulk('accounts', [
      { clubId: club.id, name: 'Cash box', type: 'cash', opening: 0 },
      { clubId: club.id, name: 'Club bank account', type: 'bank', opening: 0 },
      { clubId: club.id, name: 'Mobile Money (MTN / Airtel)', type: 'mobile', opening: 0 }]);
    if (!R.all('positions').some(p => p.scope === 'club' && p.clubId === club.id)) R.loadPositions('club', club.id, R.templateFor(club));
  };
  R.ensureCycle = (year, opts = {}) => {
    const have = new Set(R.all('events').filter(e => e.source === 'cycle' && e.clubId === (opts.clubId || null) && e.districtId === (opts.districtId || null)).map(e => e.date + e.title));
    const add = R.cycleFor(year).filter(e => !have.has(e.date + e.title)).map(e => Object.assign(e, { clubId: opts.clubId || null, districtId: opts.districtId || null }));
    if (add.length) R.bulk('events', add);
    return add.length;
  };

  /* ---------- optional sample data so people can explore ---------- */
  R.seedDemo = () => {
    R.seedBase();
    R._tagTest = true;
    try { seedTest(); } finally { R._tagTest = false; }
    seedTestDocs();
  };
  // a couple of generated documents so the document library has something to open
  async function seedTestDocs() {
    const c = R.state.clubs.find(x => x.sample && /Sandbox City/.test(x.name)); if (!c || !R.TEMPLATES) return;
    const prev = R.prefs.activeClubId; R.prefs.activeClubId = c.id;
    const list = [['agenda', 'Agendas', { date: R.today(), venue: c.venue }], ['handover', 'Letters & correspondence', {}], ['proposal', 'Membership forms', {}]];
    for (const [k, cat, v] of list) {
      const t = R.TEMPLATES[k], html = t.html(v);
      const blob = new Blob([`<!DOCTYPE html><meta charset="utf-8"><title>${t.title}</title><body style="font-family:sans-serif;padding:30px"><h1>TEST – ${t.title}</h1>${html}</body>`], { type: 'text/html' });
      const doc = { id: R.uid(), clubId: c.id, title: 'TEST – ' + t.title, fileName: 'TEST-' + k + '.html', mime: 'text/html', size: blob.size, category: cat, year: R.year(), access: 'All members', tags: 'test', sample: true };
      try { await R.filePut(doc, blob); R.upsert('docs', doc, { noAudit: true }); } catch (e) { console.warn('test doc', e); }
    }
    R.prefs.activeClubId = prev; R.softRender();
  }
  function seedTest() {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = a => a[Math.floor(rnd() * a.length)];
    const year = R.ry(), y0 = R.ryStart(year);
    const clubs = [
      { name: 'TEST – Rotary Club of Sandbox City', type: 'Rotary club', districtId: 'd9213', meetingDay: 'Tuesday', meetingTime: '18:30', venue: 'Sandbox Hotel, Kampala (test)', frequency: 'weekly', duesAmount: 1200000, duesPeriod: 'semiannual', admissionFee: 200000, currency: 'UGX', charterDate: '1998-03-14', clubNumber: 'TEST-001', area: 'Test Area' },
      { name: 'TEST – Rotary Club of Sandbox Lakeside', type: 'Rotary club', districtId: 'd9214', meetingDay: 'Thursday', meetingTime: '18:00', venue: 'Sandbox Gardens, Entebbe (test)', frequency: 'weekly', duesAmount: 900000, duesPeriod: 'annual', admissionFee: 150000, currency: 'UGX', charterDate: '2010-09-02', clubNumber: 'TEST-002', area: 'Test Area' },
      { name: 'TEST – Rotaract Club of Sandbox University', type: 'Rotaract club', districtId: 'd9213', meetingDay: 'Saturday', meetingTime: '16:00', venue: 'Sandbox Campus Hall (test)', frequency: 'fortnightly', duesAmount: 100000, duesPeriod: 'annual', admissionFee: 20000, currency: 'UGX', charterDate: '2015-02-20', clubNumber: 'TEST-003', area: 'Test Area' }
    ].map(c => R.upsert('clubs', Object.assign(c, { email: 'test@example.com', phone: '', status: 'Active', sample: true, notes: 'Practice club — safe to delete.' }), { noAudit: true }));
    clubs[2].sponsorClubId = clubs[0].id;
    clubs.forEach(R.setupClub);
    const first = ['Sarah', 'John', 'Grace', 'Peter', 'Esther', 'David', 'Ruth', 'Moses', 'Brenda', 'Isaac', 'Juliet', 'Patrick', 'Agnes', 'Henry', 'Lydia', 'Robert', 'Doreen', 'Simon', 'Martha', 'Ivan', 'Joan', 'Daniel', 'Rebecca', 'Allan', 'Prossy', 'Kenneth', 'Faith', 'Paul', 'Winnie', 'Samuel'];
    const last = ['Namusoke', 'Okello', 'Atim', 'Mugisha', 'Nakato', 'Ssemakula', 'Akello', 'Kato', 'Auma', 'Tumusiime', 'Nabirye', 'Opio', 'Nansubuga', 'Byaruhanga', 'Achieng', 'Wasswa', 'Kyomugisha', 'Ochieng', 'Nalubega', 'Mwesigwa', 'Amony', 'Kizza', 'Nakimuli', 'Ouma', 'Babirye', 'Asiimwe', 'Adong', 'Lubega', 'Nankya', 'Ekwaru'];
    const jobs = ['Banking', 'Medicine – Paediatrics', 'Law', 'Civil engineering', 'Education', 'Agribusiness', 'Accounting', 'Pharmacy', 'ICT', 'Hospitality', 'Real estate', 'Insurance', 'Journalism', 'Architecture', 'Transport & logistics', 'Telecoms', 'Nursing', 'Public administration'];
    let ni = 0;
    clubs.forEach((club, ci) => {
      const n = [18, 11, 9][ci];
      const ms = [];
      for (let i = 0; i < n; i++, ni++) {
        const fn = first[ni % first.length], ln = last[(ni * 7) % last.length];
        const status = i < n - 2 ? 'Active' : (i === n - 2 ? 'Prospect' : 'On leave');
        ms.push({ id: R.uid(), clubId: club.id, firstName: fn, lastName: ln, gender: ['Sarah', 'Grace', 'Esther', 'Ruth', 'Brenda', 'Juliet', 'Agnes', 'Lydia', 'Doreen', 'Martha', 'Joan', 'Rebecca', 'Prossy', 'Faith', 'Winnie'].includes(fn) ? 'Female' : 'Male',
          phone: '+2567' + String(Math.floor(rnd() * 1e8)).padStart(8, '0'), email: `${fn}.${ln}@example.com`.toLowerCase(), classification: pick(jobs), profession: '', employer: '',
          memberType: ci === 2 ? 'Active' : (i === 3 ? 'Honorary' : (i === 5 ? 'Corporate' : 'Active')), status,
          joinDate: `${y0 - 1 - Math.floor(rnd() * (ci === 2 ? 3 : 15))}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-15`,
          dob: `${(ci === 2 ? 2000 : 1965) + Math.floor(rnd() * (ci === 2 ? 6 : 25))}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 27)).padStart(2, '0')}`,
          riId: String(9000000 + Math.floor(rnd() * 999999)), phf: rnd() > .6 ? 'PHF' : '', sample: true });
      }
      R.bulk('members', ms);
      const act = ms.filter(m => m.status === 'Active');
      // leadership
      const pos = R.all('positions').filter(p => p.scope === 'club' && p.clubId === club.id);
      R.bulk('appointments', pos.slice(0, Math.min(pos.length, act.length)).map((p, i) => ({ clubId: club.id, positionId: p.id, memberId: act[i].id, year })));
      // meetings & attendance from July to today
      const dayIdx = R.DAYS.indexOf(club.meetingDay); let d = new Date(y0, 6, 1); while (d.getDay() !== dayIdx) d.setDate(d.getDate() + 1);
      const step = club.frequency === 'fortnightly' ? 14 : 7, meets = [];
      while (R.iso(d) <= R.today()) { meets.push({ clubId: club.id, date: R.iso(d), type: 'Regular meeting', topic: pick(['Club business', 'Guest speaker: health', 'Vocational talk', 'Project update', 'Fellowship evening', 'Foundation talk']), speaker: '', attendees: act.filter(() => rnd() > .3).map(m => m.id), guests: rnd() > .6 ? [{ name: 'Guest ' + pick(first), phone: '' }] : [], minutes: '' }); d.setDate(d.getDate() + step); }
      R.bulk('meetings', meets);
      // finance
      const acc = R.byClub('accounts', club.id), bank = acc.find(a => a.type === 'bank'), mob = acc.find(a => a.type === 'mobile'), cash = acc.find(a => a.type === 'cash');
      bank.opening = [32000000, 14000000, 1500000][ci]; R.upsert('accounts', bank, { noAudit: true });
      const per = club.duesPeriod === 'semiannual' ? 2 : 1, amt = club.duesAmount / per;
      const inv = act.filter(m => m.memberType !== 'Honorary').map(m => ({ clubId: club.id, memberId: m.id, year, period: per === 2 ? 'Jul–Dec' : 'Full year', date: `${y0}-07-01`, due: `${y0}-07-31`, amount: amt, description: 'Club dues ' + year + (per === 2 ? ' (1st half)' : '') }));
      R.bulk('invoices', inv);
      const tx = [];
      inv.forEach(iv => { if (rnd() > .25) { const paid = rnd() > .3 ? iv.amount : Math.round(iv.amount / 2); tx.push({ clubId: club.id, date: `${y0}-0${7 + Math.floor(rnd() * 3)}-${String(5 + Math.floor(rnd() * 20)).padStart(2, '0')}`, type: 'income', categoryId: 'cat4100', accountId: rnd() > .5 ? mob.id : bank.id, amount: paid, memberId: iv.memberId, invoiceId: iv.id, method: rnd() > .5 ? 'MTN Mobile Money' : 'Bank transfer', description: 'Dues payment', ref: 'R' + Math.floor(rnd() * 99999) }); } });
      meets.forEach(m => { if (rnd() > .4) tx.push({ clubId: club.id, date: m.date, type: 'income', categoryId: 'cat4200', accountId: cash.id, amount: Math.round(20 + rnd() * 80) * 1000, method: 'Cash', description: 'Happy bucks & fines' }); if (ci < 2 && rnd() > .3) tx.push({ clubId: club.id, date: m.date, type: 'expense', categoryId: 'cat5200', accountId: bank.id, amount: Math.round(150 + rnd() * 250) * 1000, method: 'Bank transfer', description: 'Fellowship meal' }); });
      tx.push({ clubId: club.id, date: `${y0}-07-28`, type: 'expense', categoryId: 'cat5100', accountId: bank.id, amount: [3200000, 2100000, 0][ci], method: 'Bank transfer', description: 'RI semiannual invoice (July)' });
      tx.push({ clubId: club.id, date: `${y0}-08-12`, type: 'expense', categoryId: 'cat5110', accountId: bank.id, amount: [1500000, 1000000, 200000][ci], method: 'Bank transfer', description: 'District dues' });
      tx.push({ clubId: club.id, date: `${y0}-09-20`, type: 'income', categoryId: 'cat4300', accountId: bank.id, amount: [8500000, 4000000, 900000][ci], method: 'Bank transfer', description: 'Charity golf / fun day proceeds' });
      R.bulk('transactions', tx.filter(t => t.amount > 0 && t.date <= R.today()));
      // budgets
      R.bulk('budgets', [['cat4100', club.duesAmount * act.length], ['cat4200', 3000000], ['cat4300', 10000000], ['cat5100', 6400000], ['cat5110', 1500000], ['cat5200', 9000000], ['cat5300', 12000000], ['cat5600', 4000000]].map(([c, a]) => ({ clubId: club.id, year, categoryId: c, amount: Math.round(a * (ci === 2 ? .15 : 1)) })));
      // projects
      const pj = [
        { name: 'Borehole for Demo Primary School', areaOfFocus: R.AREAS[2], avenue: 'Community Service', grantType: 'Global grant', budget: 45000000, status: 'In progress', beneficiaries: 1200, volunteerHours: 160, start: `${y0}-08-01`, end: `${y0 + 1}-03-31`, partners: 'Partner club abroad; local water office' },
        { name: 'Maternal health camp', areaOfFocus: R.AREAS[3], avenue: 'Community Service', grantType: 'District grant', budget: 12000000, status: 'Completed', beneficiaries: 450, volunteerHours: 90, start: `${y0}-09-10`, end: `${y0}-09-12`, partners: 'Health centre IV' },
        { name: 'Tree planting with Interact clubs', areaOfFocus: R.AREAS[6], avenue: 'Youth Service', grantType: 'Club funds only', budget: 3000000, status: 'Planned', beneficiaries: 5000, volunteerHours: 0, start: `${y0 + 1}-03-21`, end: `${y0 + 1}-03-21`, partners: 'Local schools' }
      ].slice(0, ci === 2 ? 1 : 3).map(p => Object.assign(p, { budget: Math.round(p.budget * [1, .4, .05][ci]), clubId: club.id, leadMemberId: pick(act).id, description: '' }));
      R.bulk('projects', pj);
      R.bulk('transactions', pj.filter(p => p.status !== 'Planned').map(p => ({ clubId: club.id, date: p.start, type: 'expense', categoryId: 'cat5300', accountId: bank.id, amount: Math.round(p.budget * .4), projectId: p.id, method: 'Bank transfer', description: 'Project spend: ' + p.name })));
      // Foundation giving
      R.bulk('contributions', act.filter(() => rnd() > .45).map(m => ({ clubId: club.id, memberId: m.id, date: `${y0}-${String(8 + Math.floor(rnd() * 4)).padStart(2, '0')}-10`, fund: pick(R.TRF_FUNDS.slice(0, 2)), amountUSD: pick([26, 100, 100, 250, 500, 1000]), method: 'Via club', ref: '', notes: '' })).filter(c => c.date <= R.today()));
      // tasks
      R.bulk('tasks', [['Prepare DG visit club assembly', 'In progress'], ['Submit monthly report to AG', 'To do'], ['Follow up unpaid dues', 'To do'], ['Book venue for district conference', 'Done']].map(([t, s], i) => ({ clubId: club.id, title: t, status: s, assigneeId: act[i % act.length].id, due: R.addDays(R.today(), 3 + i * 4), priority: i === 2 ? 'High' : 'Normal' })));
      R.ensureCycle(year, { clubId: club.id });

      /* ---- extra coverage so every screen has something to test ---- */
      const past = d => d <= R.today() ? d : R.today();
      const newbie = { clubId: club.id, firstName: 'Test', lastName: 'Newmember ' + (ci + 1), gender: 'Female', phone: '+256700000' + (100 + ci), email: `newmember${ci + 1}@example.com`, classification: 'Test – Software development', memberType: 'Active', status: 'Active', joinDate: past(`${y0}-09-15`), dob: `1995-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(Math.min(28, new Date().getDate() + 2)).padStart(2, '0')}`, proposerId: act[0].id, mentorId: act[1].id, skills: 'Websites, social media', notes: 'Joined this Rotary year (test).' };
      R.upsert('members', newbie, { noAudit: true });
      R.bulk('members', [
        { clubId: club.id, firstName: 'Test', lastName: 'Proposed ' + (ci + 1), status: 'Proposed', memberType: 'Active', classification: 'Test – Insurance', phone: '+256700000' + (200 + ci), proposerId: act[2].id },
        { clubId: club.id, firstName: 'Test', lastName: 'Resigned ' + (ci + 1), status: 'Resigned', memberType: 'Active', classification: 'Test – Retail', joinDate: `${y0 - 3}-02-01`, leftDate: past(`${y0}-10-01`), notes: 'Moved abroad (test).' }]);
      const adm = R.upsert('invoices', { clubId: club.id, memberId: newbie.id, year, period: 'Other', date: newbie.joinDate, due: R.addDays(newbie.joinDate, 14), amount: club.admissionFee, description: 'Admission fee' }, { noAudit: true });
      R.upsert('transactions', { clubId: club.id, date: newbie.joinDate, type: 'income', categoryId: 'cat4110', accountId: mob.id, amount: club.admissionFee, memberId: newbie.id, method: 'Airtel Money', ref: 'TEST-AM-' + ci, description: 'Admission fee – ' + newbie.firstName + ' ' + newbie.lastName, receiptNo: `${y0}-T${ci}01` }, { noAudit: true });
      R.upsert('transactions', { clubId: club.id, date: past(`${y0}-10-05`), type: 'transfer', accountId: cash.id, toAccountId: bank.id, amount: 200000, method: 'Bank transfer', description: 'Bank the cash box (test transfer)' }, { noAudit: true });
      if (pj[0]) R.upsert('transactions', { clubId: club.id, date: past(`${y0}-10-20`), type: 'income', categoryId: 'cat4400', accountId: bank.id, amount: Math.round(pj[0].budget * .3), projectId: pj[0].id, method: 'Bank transfer', description: 'Partner donation for ' + pj[0].name }, { noAudit: true });
      const special = [['Board meeting', `${y0}-08-04`], ['Club assembly', `${y0}-09-08`], ['Fellowship', `${y0}-10-18`]].filter(([, d]) => d <= R.today());
      R.bulk('meetings', special.map(([type, date]) => ({ clubId: club.id, date, type, topic: type === 'Club assembly' ? 'DG visit preparation' : type === 'Board meeting' ? 'Monthly board' : 'Family fun day', attendees: act.slice(0, Math.ceil(act.length * .7)).map(m => m.id), makeups: act.slice(-1).map(m => m.id), guests: [{ name: 'Test Guest ' + type.split(' ')[0], phone: '+256700999' + ci, invitedBy: act[0].firstName }], minutes: 'TEST minutes: reports received; decisions recorded; next steps agreed.' })));
      R.bulk('contributions', [
        { clubId: club.id, memberId: act[0].id, date: past(`${y0}-10-24`), fund: 'PolioPlus', amountUSD: 250, method: 'Direct online (rotary.org)', ref: 'TEST-TRF-1' },
        { clubId: club.id, memberId: act[1].id, date: past(`${y0}-11-05`), fund: 'Endowment', amountUSD: 1000, method: 'Bequest / pledge', ref: 'TEST-TRF-2' },
        { clubId: club.id, donorName: 'Test Corporate Sponsor Ltd', date: past(`${y0}-11-10`), fund: 'Annual Fund – SHARE', amountUSD: 500, method: 'Via club', ref: 'TEST-TRF-3' }]);
      R.bulk('announcements', [
        { clubId: club.id, date: R.addDays(R.today(), -2), title: 'TEST notice: dues for the year', body: 'This is a test notice. Members are reminded to clear dues via Mobile Money or bank.', pinned: true },
        { clubId: club.id, date: R.addDays(R.today(), -5), title: 'TEST notice: project volunteers needed', body: 'Sign up with the Service Projects Director for the borehole hand-over.' }]);
      R.bulk('events', [
        { clubId: club.id, date: R.addDays(R.today(), 4), time: '09:00', title: 'TEST – Charity fun run', cat: 'fundraiser', location: 'Sandbox Grounds' },
        { clubId: club.id, date: R.addDays(R.today(), 10), title: 'TEST – Borehole hand-over', cat: 'project', location: 'Sandbox Primary School' },
        { clubId: club.id, date: R.addDays(R.today(), 16), endDate: R.addDays(R.today(), 17), title: 'TEST – Leadership retreat', cat: 'training' },
        { clubId: club.id, date: R.addDays(R.today(), 1), time: '19:00', title: 'TEST – Members’ dinner', cat: 'fellowship' }]);
      if (ci === 0) R.upsert('categories', { clubId: club.id, code: '4350', name: 'TEST – Golf day sponsorship', type: 'income' }, { noAudit: true });
    });
    R.prefs.activeClubId = clubs[0].id; R.savePrefs();
    R.log('Created TEST clubs', '3 practice clubs', clubs[0].id);
  };
})();
