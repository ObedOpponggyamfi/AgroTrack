'use strict';
/* AgroTrack core: database, stores, labour, harvest, money and profit.
   Money is stored in pesewas, areas in acres, dates as YYYY-MM-DD. */
const NB = window.Native;
const chk = s => { const r = JSON.parse(s); if (r.error) throw new Error(r.error); return r; };
const DB = {
  q: (sql, ...p) => chk(NB.query(sql, JSON.stringify(p))).rows,
  one: (sql, ...p) => DB.q(sql, ...p)[0] || null,
  val: (sql, ...p) => { const r = DB.one(sql, ...p); return r ? Object.values(r)[0] : null; },
  run: (sql, ...p) => chk(NB.run(sql, JSON.stringify(p))),
  ins(t, o) { const k = Object.keys(o); return DB.run(`INSERT INTO ${t}(${k}) VALUES(${k.map(() => '?')})`, ...Object.values(o)).id; },
  upd(t, id, o) { const k = Object.keys(o); DB.run(`UPDATE ${t} SET ${k.map(x => x + '=?')} WHERE id=?`, ...Object.values(o), id); },
  put(t, id, o) { if (id) { DB.upd(t, id, o); return id; } return DB.ins(t, o); },
  depth: 0,
  tx(f) {
    if (DB.depth) return f();
    chk(NB.begin()); DB.depth = 1; let ok = false;
    try { const r = f(); ok = true; return r; } finally { DB.depth = 0; chk(NB.end(ok)); }
  }
};
const SCHEMA_VERSION = 1;
const TABLES = ['settings', 'users', 'farms', 'plots', 'crops', 'parties', 'cycles', 'diary', 'inputs', 'purchases', 'uses', 'use_lots', 'labour', 'harvests', 'produce_out', 'sales', 'expenses', 'payments', 'audit'];
const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, k TEXT UNIQUE, v TEXT);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, salt TEXT, hash TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS farms(id INTEGER PRIMARY KEY, name TEXT NOT NULL, location TEXT, note TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS plots(id INTEGER PRIMARY KEY, farm_id INTEGER NOT NULL, name TEXT NOT NULL, area REAL NOT NULL, tenure TEXT, note TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS crops(id INTEGER PRIMARY KEY, name TEXT NOT NULL, unit TEXT, kg REAL, days INTEGER, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS parties(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT, type TEXT, rate INTEGER, note TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS cycles(id INTEGER PRIMARY KEY, crop_id INTEGER NOT NULL, plot_id INTEGER NOT NULL, variety TEXT, season TEXT, area REAL NOT NULL, start TEXT NOT NULL, planted TEXT, due TEXT, unit TEXT NOT NULL, kg REAL NOT NULL, target REAL, price INTEGER, closed TEXT, note TEXT);
CREATE TABLE IF NOT EXISTS diary(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cycle_id INTEGER, type TEXT, note TEXT, done INTEGER DEFAULT 1, user_id INTEGER);
CREATE TABLE IF NOT EXISTS inputs(id INTEGER PRIMARY KEY, name TEXT NOT NULL, cat TEXT, unit TEXT, min REAL DEFAULT 0, phi INTEGER, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS purchases(id INTEGER PRIMARY KEY, date TEXT NOT NULL, input_id INTEGER NOT NULL, qty REAL NOT NULL, amount INTEGER NOT NULL, opening INTEGER DEFAULT 0, party_id INTEGER, expiry TEXT, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS uses(id INTEGER PRIMARY KEY, date TEXT NOT NULL, input_id INTEGER NOT NULL, cycle_id INTEGER, type TEXT, qty REAL NOT NULL, cost INTEGER DEFAULT 0, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS use_lots(id INTEGER PRIMARY KEY, use_id INTEGER NOT NULL, purchase_id INTEGER NOT NULL, qty REAL NOT NULL, cost INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS labour(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cycle_id INTEGER, party_id INTEGER NOT NULL, activity TEXT, basis TEXT, people INTEGER, days REAL, rate INTEGER, amount INTEGER NOT NULL, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS harvests(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cycle_id INTEGER NOT NULL, qty REAL NOT NULL, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS produce_out(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cycle_id INTEGER NOT NULL, type TEXT, qty REAL NOT NULL, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS sales(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cycle_id INTEGER NOT NULL, party_id INTEGER, qty REAL NOT NULL, amount INTEGER NOT NULL, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY, date TEXT NOT NULL, cat TEXT NOT NULL, cycle_id INTEGER, amount INTEGER NOT NULL, method TEXT, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, date TEXT NOT NULL, party_id INTEGER, dir TEXT NOT NULL, amount INTEGER NOT NULL, method TEXT, ref_t TEXT, ref_id INTEGER, note TEXT, user_id INTEGER);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, ts TEXT NOT NULL, user_id INTEGER, action TEXT, detail TEXT);
CREATE INDEX IF NOT EXISTS x1 ON uses(cycle_id);
CREATE INDEX IF NOT EXISTS x2 ON uses(input_id);
CREATE INDEX IF NOT EXISTS x3 ON use_lots(purchase_id);
CREATE INDEX IF NOT EXISTS x4 ON use_lots(use_id);
CREATE INDEX IF NOT EXISTS x5 ON labour(cycle_id);
CREATE INDEX IF NOT EXISTS x6 ON harvests(cycle_id);
CREATE INDEX IF NOT EXISTS x7 ON sales(cycle_id);
CREATE INDEX IF NOT EXISTS x8 ON payments(ref_t, ref_id);
CREATE INDEX IF NOT EXISTS x9 ON payments(party_id)`;

const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const now = () => { const d = new Date(); return `${dstr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return dstr(new Date(y, m - 1, d + n)); };
const between = (a, b) => Math.round((Date.UTC(...b.split('-').map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(...a.split('-').map((x, i) => i === 1 ? x - 1 : +x))) / 864e5);
const daysTo = s => between(today(), s);
const cedis = p => (p < 0 ? '-' : '') + (Math.abs(Math.round(p || 0)) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = p => (p < 0 ? '-' : '') + 'GH₵' + cedis(Math.abs(p || 0));
const round0 = p => (p < 0 ? '-' : '') + 'GH₵' + Math.round(Math.abs(p || 0) / 100).toLocaleString('en-GB'); // headline figures
const toP = v => { const n = Number(String(v ?? '').replace(/[, ]/g, '')); return Number.isFinite(n) ? Math.round(n * 100) : 0; };
const r3 = n => Math.round(((n || 0) + Number.EPSILON) * 1000) / 1000;
const num = (n, d = 2) => (+(n || 0).toFixed(d)).toLocaleString('en-GB', { maximumFractionDigits: d });
const FIXED = /^(kg|g|ml|tonnes)$/i;
const units = (n, u) => { u = String(u || '').toLowerCase(); return `${num(n)} ${r3(n) === 1 || FIXED.test(u) || /s$/.test(u) ? u : /(ch|x|sh)$/.test(u) ? u + 'es' : u + 's'}`; };
const fail = m => { throw new Error(m); };
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');

const ROLES = {
  owner: { name: 'Owner', can: ['*'], says: 'Everything' },
  manager: { name: 'Farm manager', can: ['field', 'money', 'reports'], says: 'All records, money and reports' },
  recorder: { name: 'Field recorder', can: ['field'], says: 'Work, inputs used, harvests and notes. Sees no money' }
};
const TENURE = ['Own land', 'Family land', 'Rented', 'Abunu (half share)', 'Abusa (third share)', 'Other'];
const ACTIVITY = ['Land clearing', 'Ploughing', 'Harrowing', 'Ridging or mounding', 'Nursery', 'Planting', 'Transplanting', 'Weeding', 'Fertiliser application', 'Spraying', 'Irrigation', 'Pruning', 'Staking', 'Bird scaring', 'Harvesting', 'Shelling or threshing', 'Drying', 'Bagging', 'Loading and carrying', 'Security', 'Other'];
const NOTES = ['Germination', 'Growth', 'Pest', 'Disease', 'Weeds', 'Rain', 'Drought', 'Flooding', 'Animal damage', 'Fire', 'Theft', 'Soil', 'Extension visit', 'Other'];
const INPUT_CATS = ['Seed and planting material', 'Fertiliser', 'Manure and compost', 'Weedicide', 'Insecticide', 'Fungicide', 'Fuel', 'Sacks and packaging', 'Tools', 'Other'];
const INPUT_UNITS = ['Bag', 'kg', 'Litre', 'Bottle', 'Sachet', 'Packet', 'Bundle', 'Seedling', 'Piece', 'Roll'];
const HARVEST_UNITS = ['Bag', 'kg', 'Crate', 'Box', 'Bunch', 'Basket', 'Tuber', 'Piece', 'Tonnes'];
const CAPITAL = 'Equipment bought';
const EXPENSE = ['Land preparation', 'Land rent', 'Tractor hire', 'Equipment hire', 'Transport', 'Fuel', 'Irrigation and water', 'Repairs', 'Storage', 'Packaging', 'Food for workers', 'Phone and data', 'Market tolls and levies', 'Loan interest', CAPITAL, 'Other'];
const OUTS = { home: 'Eaten at home', share: "Landowner's share", seed: 'Kept as seed', gift: 'Given away', loss: 'Spoiled or lost' };
const METHOD = { cash: 'Cash', momo: 'Mobile money', bank: 'Bank' };
/* name, harvest unit, kg in one unit, days from planting to first harvest.
   Weights: the unit list of the Ghana national agricultural survey. Days are a rough guide. Both can be changed for each crop. */
const CROPS = [['Maize', 'Bag', 100, 120], ['Rice (paddy)', 'Bag', 84, 120], ['Sorghum', 'Bag', 109, 130], ['Millet', 'Bag', 93, 100], ['Cassava', 'Bag', 91, 365], ['Yam', 'Tuber', 2.5, 240], ['Cocoyam', 'Bag', 91, 300], ['Plantain', 'Bunch', 10, 365], ['Banana', 'Bunch', 7, 330], ['Sweet potato', 'kg', 1, 120],
  ['Cowpea', 'Bag', 109, 70], ['Soybean', 'Bag', 109, 115], ['Groundnut (shelled)', 'Bag', 82, 110], ['Tomato', 'Crate', 52, 80], ['Pepper (fresh)', 'Bag', 20, 85], ['Garden egg', 'Bag', 27, 85], ['Okra', 'kg', 1, 55], ['Onion', 'Bag', 73, 110], ['Cabbage', 'Piece', 1.5, 85], ['Watermelon', 'Piece', 3.3, 85], ['Ginger', 'Bag', 48, 250],
  ['Pineapple', 'Piece', 1.5, 450], ['Mango', 'Crate', 100, null], ['Orange', 'kg', 1, null], ['Cocoa', 'Bag', 64, null], ['Oil palm', 'kg', 1, null], ['Cashew', 'kg', 1, null], ['Coconut', 'Piece', 1.5, null], ['Rubber', 'kg', 1, null]];
const HA = 2.4710538; // acres in a hectare
const REF = { sales: 1, labour: 1, purchases: 1 }; // records that carry their own payment

const Core = {
  user: null,
  can: p => !!Core.user && (ROLES[Core.user.role].can.includes('*') || ROLES[Core.user.role].can.includes(p)),
  need(p) { if (!Core.can(p)) fail('Your role does not allow this. Ask the owner.'); },
  init() {
    SCHEMA.split(';').forEach(s => s.trim() && DB.run(s.trim()));
    if (!DB.val('SELECT COUNT(*) FROM crops')) DB.tx(() => CROPS.forEach(([name, unit, kg, days]) => DB.ins('crops', { name, unit, kg, days })));
  },
  get: (k, d = '') => { const r = DB.one('SELECT v FROM settings WHERE k=?', k); return r ? r.v : d; },
  set(k, v) { DB.run('DELETE FROM settings WHERE k=?', k); DB.ins('settings', { k, v: String(v) }); },
  log(action, detail = '') { DB.ins('audit', { ts: now(), user_id: Core.user ? Core.user.id : null, action, detail }); },

  // ---------- sign in ----------
  async hash(pin, salt) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pin), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(salt), iterations: 60000 }, k, 256);
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  },
  rnd: n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join(''),
  async saveUser(id, { name, role, pin, active }) {
    if (Core.user) Core.need('*'); else if (DB.val('SELECT COUNT(*) FROM users')) fail('Sign in first.');
    if (!name) fail('Enter a name.');
    if (!id && !pin) fail('Choose a PIN.');
    if (pin && !/^\d{4,6}$/.test(pin)) fail('The PIN must be 4 to 6 digits.');
    const o = { name, role, active: active ? 1 : 0 };
    if (pin) { o.salt = Core.rnd(16); o.hash = await Core.hash(pin, o.salt); }
    return DB.tx(() => {
      if (id && !DB.val("SELECT COUNT(*) FROM users WHERE role='owner' AND active=1 AND id<>?", id) && (role !== 'owner' || !active)) fail('There must be at least one active owner.');
      id = DB.put('users', id, o);
      Core.log(pin && Core.user ? 'User saved, PIN set' : 'User saved', `${name}, ${ROLES[role].name}${active ? '' : ', switched off'}`);
      return id;
    });
  },
  tries: 0, until: 0,
  async login(id, pin) {
    if (Date.now() < Core.until) fail(`Too many wrong PINs. Wait ${Math.ceil((Core.until - Date.now()) / 1000)} seconds.`);
    const u = DB.one('SELECT * FROM users WHERE id=? AND active=1', id);
    if (!u || await Core.hash(pin, u.salt) !== u.hash) {
      if (++Core.tries >= 5) { Core.until = Date.now() + 60000; Core.tries = 0; DB.ins('audit', { ts: now(), user_id: id, action: 'Five wrong PINs', detail: '' }); }
      fail('That PIN is not right.');
    }
    Core.tries = 0; Core.user = u; Core.log('Signed in');
  },

  // ---------- area ----------
  ha: () => Core.get('area', 'acre') === 'ha',
  areaU: () => Core.ha() ? 'hectare' : 'acre',
  toAcres: v => Core.ha() ? v * HA : v,
  fromAcres: a => Core.ha() ? a / HA : a,
  area: a => units(Core.fromAcres(a), Core.areaU()),
  perArea: x => Core.ha() ? x * HA : x, // a figure per acre, shown per the chosen unit

  // ---------- land ----------
  farms: () => DB.q('SELECT f.*, (SELECT COALESCE(SUM(area),0) FROM plots p WHERE p.farm_id=f.id AND p.active=1) area, (SELECT COUNT(*) FROM plots p WHERE p.farm_id=f.id AND p.active=1) plots FROM farms f WHERE active=1 ORDER BY id'),
  plots: () => DB.q('SELECT p.*, f.name farm FROM plots p JOIN farms f ON f.id=p.farm_id WHERE p.active=1 AND f.active=1 ORDER BY f.id, p.name COLLATE NOCASE'),
  saveFarm(id, o) { Core.need('money'); if (!o.name) fail('Enter the farm name.'); return DB.tx(() => { id = DB.put('farms', id, o); Core.log('Farm saved', o.name); return id; }); },
  savePlot(id, o) {
    Core.need('money'); if (!o.name) fail('Enter a name for the plot.'); if (!(o.area > 0)) fail('Enter the size of the plot.');
    if (DB.val('SELECT COUNT(*) FROM plots WHERE active=1 AND farm_id=? AND name=? COLLATE NOCASE AND id<>?', o.farm_id, o.name, id || 0)) fail('This farm already has a plot with that name.');
    return DB.tx(() => { id = DB.put('plots', id, o); Core.log('Plot saved', `${o.name}, ${Core.area(o.area)}`); return id; });
  },
  hide(t, id) { // farms, plots, crops, inputs and people stay in old records but leave the lists
    Core.need('money');
    const n = DB.one(`SELECT * FROM ${t} WHERE id=?`, id);
    if (t === 'plots' && DB.val('SELECT COUNT(*) FROM cycles WHERE plot_id=? AND closed IS NULL', id)) fail('A crop is still open on this plot. Close it first.');
    if (t === 'farms') { if (DB.val('SELECT COUNT(*) FROM plots WHERE farm_id=? AND active=1', id)) fail('Remove the plots on this farm first.'); if (DB.val('SELECT COUNT(*) FROM farms WHERE active=1') < 2) fail('You need at least one farm.'); }
    if (t === 'crops' && DB.val('SELECT COUNT(*) FROM cycles WHERE crop_id=? AND closed IS NULL', id)) fail('This crop is growing now. Close it first.');
    if (t === 'inputs' && Core.input(id).stock > 0) fail('There is still some in the store. Use it or record it as lost first.');
    if (t === 'parties' && Core.party(id).balance) fail('This person still has an unpaid balance. Settle it first.');
    DB.tx(() => { DB.upd(t, id, { active: 0 }); Core.log('Removed from list', n.name); });
  },
  crops: () => DB.q('SELECT * FROM crops WHERE active=1 ORDER BY name COLLATE NOCASE'),
  saveCrop(id, o) {
    Core.need('money'); if (!o.name) fail('Enter the crop name.'); if (!o.unit) fail('Choose the harvest unit.'); if (!(o.kg > 0)) fail('Enter the weight of one unit.');
    if (DB.val('SELECT COUNT(*) FROM crops WHERE active=1 AND name=? COLLATE NOCASE AND id<>?', o.name, id || 0)) fail('That crop is already on the list.');
    return DB.tx(() => { id = DB.put('crops', id, o); Core.log('Crop saved', o.name); return id; });
  },

  // ---------- crop cycles ----------
  cycSql: `SELECT c.*, r.name crop, p.name plot, p.area plot_area, p.tenure, f.name farm, f.id farm_id, EXISTS(SELECT 1 FROM harvests h WHERE h.cycle_id=c.id) cut FROM cycles c JOIN crops r ON r.id=c.crop_id JOIN plots p ON p.id=c.plot_id JOIN farms f ON f.id=p.farm_id`,
  dress(c) {
    const t = today(); c.name = `${c.crop}, ${c.plot}`; c.full = c.name + (c.season ? ` (${c.season})` : '');
    c.state = c.closed ? 'closed' : !c.planted || c.planted > t ? 'preparing' : c.cut ? 'harvesting' : 'growing';
    c.day = c.planted && c.planted <= t ? between(c.planted, c.closed || t) : null; c.span = c.planted && c.due ? Math.max(1, between(c.planted, c.due)) : null;
    c.grown = c.day === null ? 0 : c.cut || c.closed ? 1 : c.span ? Math.min(1, c.day / c.span) : .6; return c;
  },
  cycles: (where = '1', ...a) => DB.q(`${Core.cycSql} WHERE ${where} ORDER BY c.closed IS NOT NULL, c.start DESC, c.id DESC`, ...a).map(Core.dress),
  cycle: id => { const c = DB.one(`${Core.cycSql} WHERE c.id=?`, id); return c && Core.dress(c); },
  saveCycle(id, o) {
    Core.need('money');
    if (!o.crop_id) fail('Choose the crop.'); if (!o.plot_id) fail('Choose the plot.');
    const p = DB.one('SELECT * FROM plots WHERE id=?', o.plot_id);
    if (!(o.area > 0)) fail('Enter the area planted.');
    if (o.area > p.area * 1.005) fail(`${p.name} is only ${Core.area(p.area)}.`);
    if (!isDate(o.start)) fail('Enter the date work started.'); if (o.start > today()) fail('The date work started cannot be in the future.');
    if (o.planted && o.planted < o.start) fail('The planting date is before work started.');
    if (o.due && o.planted && o.due <= o.planted) fail('The harvest date must be after planting.');
    if (!o.unit) fail('Choose the harvest unit.'); if (!(o.kg > 0)) fail('Enter the weight of one unit in kg.');
    if (id) { const h = DB.val('SELECT MIN(date) FROM harvests WHERE cycle_id=?', id); if (h && (!o.planted || o.planted > h)) fail(`A harvest is recorded on ${niceDate(h)}. The planting date must be before it.`); }
    return DB.tx(() => { id = DB.put('cycles', id, o); Core.log('Crop saved', Core.cycle(id).full); return id; });
  },
  closeCycle(id, date) {
    Core.need('money'); const c = Core.cycle(id); if (!isDate(date) || date > today()) fail('Enter the date the crop finished.'); if (date < c.start) fail('That is before work started.');
    const last = DB.val('SELECT MAX(d) FROM (SELECT MAX(date) d FROM uses WHERE cycle_id=?1 UNION SELECT MAX(date) FROM labour WHERE cycle_id=?1 UNION SELECT MAX(date) FROM harvests WHERE cycle_id=?1)', id);
    if (last && last > date) fail(`Work or harvest is recorded on ${niceDate(last)}. Close the crop on or after that date.`);
    DB.tx(() => { DB.upd('cycles', id, { closed: date }); Core.log('Crop closed', c.full); });
  },
  reopen(id) { Core.need('money'); DB.tx(() => { DB.upd('cycles', id, { closed: null }); Core.log('Crop reopened', Core.cycle(id).full); }); },
  deleteCycle(id) {
    Core.need('*'); const c = Core.cycle(id);
    if (['uses', 'labour', 'harvests', 'sales', 'expenses', 'produce_out', 'diary'].some(t => DB.val(`SELECT COUNT(*) FROM ${t} WHERE cycle_id=?`, id))) fail('This crop has records. Delete them first, or close the crop to keep them.');
    DB.tx(() => { DB.run('DELETE FROM cycles WHERE id=?', id); Core.log('Crop deleted', c.full); });
  },
  when(o, cyc) { // common checks on a dated record
    if (!isDate(o.date)) fail('Enter the date.'); if (o.date > today()) fail('The date cannot be in the future.');
    if (o.cycle_id && cyc) { const c = Core.cycle(o.cycle_id); if (c.closed && o.date > c.closed) fail(`${c.name} was closed on ${niceDate(c.closed)}. Reopen it, or use an earlier date.`); }
  },

  // ---------- people ----------
  OWED: { worker: ['labour', 'out'], supplier: ['purchases', 'out'], buyer: ['sales', 'in'] },
  partySql: "SELECT p.*, CASE kind WHEN 'worker' THEN (SELECT COALESCE(SUM(amount),0) FROM labour WHERE party_id=p.id) WHEN 'supplier' THEN (SELECT COALESCE(SUM(amount),0) FROM purchases WHERE party_id=p.id AND opening=0) ELSE (SELECT COALESCE(SUM(amount),0) FROM sales WHERE party_id=p.id) END - (SELECT COALESCE(SUM(amount),0) FROM payments WHERE party_id=p.id) balance FROM parties p",
  parties: kind => DB.q(`${Core.partySql} WHERE kind=? AND active=1 ORDER BY name COLLATE NOCASE`, kind),
  party: id => DB.one(`${Core.partySql} WHERE id=?`, id),
  saveParty(id, o) {
    Core.need('money'); if (!o.name) fail('Enter a name.');
    if (DB.val('SELECT COUNT(*) FROM parties WHERE active=1 AND kind=? AND name=? COLLATE NOCASE AND id<>?', o.kind, o.name, id || 0)) fail(`${o.name} is already on the list.`);
    return DB.tx(() => { id = DB.put('parties', id, o); Core.log('Person saved', o.name); return id; });
  },
  pay(id, o) { // money to or from a person, not tied to one record
    Core.need('money'); Core.when(o); if (!(o.amount > 0)) fail('Enter the amount.');
    const p = DB.one('SELECT * FROM parties WHERE id=?', o.party_id);
    return DB.tx(() => { id = DB.put('payments', id, { ...o, dir: Core.OWED[p.kind][1], user_id: Core.user.id }); Core.log('Payment', `${p.name}, ${money(o.amount)}`); return id; });
  },
  // o.pay: '' (not yet) or a method; o.paid: part payment, or null for the whole amount
  settle(t, id, dir, { date, party_id, amount, pay, paid }) {
    DB.run('DELETE FROM payments WHERE ref_t=? AND ref_id=?', t, id);
    const a = pay ? paid ?? amount : 0; if (a > amount) fail('The amount paid is more than the total.');
    if (a < amount && !party_id) fail(dir === 'in' ? 'Choose the buyer when some of the money is still owed.' : 'Choose the supplier when some of the money is still owed.');
    if (a) DB.ins('payments', { date, party_id: party_id || null, dir, amount: a, method: pay, ref_t: t, ref_id: id, user_id: Core.user.id });
  },
  paid: (t, id) => DB.one('SELECT * FROM payments WHERE ref_t=? AND ref_id=?', t, id),

  // ---------- farm inputs: each purchase is a lot, used earliest expiry first ----------
  inputSql: 'SELECT i.*, ROUND(COALESCE((SELECT SUM(qty) FROM purchases p WHERE p.input_id=i.id),0)-COALESCE((SELECT SUM(qty) FROM uses u WHERE u.input_id=i.id),0),3) stock, COALESCE((SELECT SUM(amount) FROM purchases p WHERE p.input_id=i.id),0)-COALESCE((SELECT SUM(cost) FROM uses u WHERE u.input_id=i.id),0) value FROM inputs i',
  inputs: () => DB.q(`${Core.inputSql} WHERE active=1 ORDER BY name COLLATE NOCASE`),
  input: id => DB.one(`${Core.inputSql} WHERE i.id=?`, id),
  lots: input_id => DB.q("SELECT * FROM (SELECT p.*, ROUND(p.qty-COALESCE((SELECT SUM(qty) FROM use_lots l WHERE l.purchase_id=p.id),0),3) lft FROM purchases p WHERE input_id=?) WHERE lft>0 ORDER BY COALESCE(NULLIF(expiry,''),'9999'), date, id", input_id),
  saveInput(id, o) {
    Core.need('money'); if (!o.name) fail('Enter the name.'); if (!o.unit) fail('Choose the unit.');
    if (DB.val('SELECT COUNT(*) FROM inputs WHERE active=1 AND name=? COLLATE NOCASE AND id<>?', o.name, id || 0)) fail(`${o.name} is already on the list.`);
    return DB.tx(() => { id = DB.put('inputs', id, o); Core.log('Input saved', o.name); return id; });
  },
  recost(purchase_id) { // share the exact price paid over everything taken from this lot
    const p = DB.one('SELECT * FROM purchases WHERE id=?', purchase_id); let q = 0, c = 0;
    for (const l of DB.q('SELECT * FROM use_lots WHERE purchase_id=? ORDER BY id', purchase_id)) { q = r3(q + l.qty); const to = Math.round(p.amount * Math.min(1, q / p.qty)); if (to - c !== l.cost) DB.upd('use_lots', l.id, { cost: to - c }); c = to; }
    DB.run('UPDATE uses SET cost=(SELECT COALESCE(SUM(cost),0) FROM use_lots WHERE use_id=uses.id) WHERE id IN (SELECT use_id FROM use_lots WHERE purchase_id=?)', purchase_id);
  },
  buy(id, o) {
    Core.need('money'); Core.when(o); if (!o.input_id) fail('Choose the input.'); if (!(o.qty > 0)) fail('Enter the quantity.'); if (o.amount === null || o.amount < 0) fail('Enter what it cost.');
    if (o.expiry && !isDate(o.expiry)) fail('Check the expiry date.');
    return DB.tx(() => {
      if (id) { const b = DB.one('SELECT p.*, (SELECT COALESCE(SUM(qty),0) FROM use_lots WHERE purchase_id=p.id) used FROM purchases p WHERE id=?', id); if (b.used > 0 && b.input_id !== o.input_id) fail('Some of this has been used, so the input cannot be changed.'); if (o.qty < r3(b.used)) fail(`${num(b.used)} of this has already been used.`); }
      const { pay, paid, ...r } = o; r.party_id = r.opening ? null : r.party_id || null;
      id = DB.put('purchases', id, { ...r, qty: r3(r.qty), user_id: Core.user.id }); Core.recost(id);
      if (r.opening) DB.run("DELETE FROM payments WHERE ref_t='purchases' AND ref_id=?", id); else Core.settle('purchases', id, 'out', { ...r, pay, paid });
      const i = DB.one('SELECT * FROM inputs WHERE id=?', r.input_id); Core.log(r.opening ? 'Input already in store' : 'Inputs bought', `${i.name}, ${units(r.qty, i.unit)}, ${money(r.amount)}`); return id;
    });
  },
  undoUse(id) { const L = DB.q('SELECT DISTINCT purchase_id p FROM use_lots WHERE use_id=?', id); DB.run('DELETE FROM use_lots WHERE use_id=?', id); L.forEach(x => Core.recost(x.p)); },
  use(id, o) { // o.type: use, or loss (expired, spilt, stolen)
    Core.need('field'); Core.when(o, 1); if (!o.input_id) fail('Choose the input.'); if (!(o.qty > 0)) fail('Enter the quantity.');
    return DB.tx(() => {
      if (id) Core.undoUse(id);
      o = { ...o, type: o.type || 'use', cycle_id: o.cycle_id || null, qty: r3(o.qty), user_id: Core.user.id };
      id = DB.put('uses', id, o); let want = o.qty; const i = DB.one('SELECT * FROM inputs WHERE id=?', o.input_id), touched = [];
      for (const l of Core.lots(o.input_id)) { if (want <= 0) break; if (o.type === 'use' && l.expiry && l.expiry < o.date) continue; const t = Math.min(want, l.lft); want = r3(want - t); DB.ins('use_lots', { use_id: id, purchase_id: l.id, qty: t }); touched.push(l.id); }
      if (want > 0) { const have = r3(o.qty - want), old = o.type === 'use' && Core.lots(o.input_id).some(l => l.expiry && l.expiry < o.date); fail(`Only ${units(have, i.unit)} of ${i.name} in the store${old ? ' that has not expired' : ''}. ${old ? 'Record the expired stock as lost.' : 'Record what you bought first.'}`); }
      touched.forEach(Core.recost); Core.log(o.type === 'use' ? 'Input used' : 'Input lost', `${i.name}, ${units(o.qty, i.unit)}`); return id;
    });
  },
  // the last day of any "do not harvest yet" period from chemicals used on this crop
  waiting(cycle_id, date) { return DB.q("SELECT u.date, i.name, i.phi FROM uses u JOIN inputs i ON i.id=u.input_id WHERE u.cycle_id=? AND u.type='use' AND i.phi>0 AND u.date<=?", cycle_id, date).map(x => ({ ...x, until: addDays(x.date, x.phi) })).filter(x => x.until > date).sort((a, b) => a.until < b.until ? 1 : -1)[0] || null; },

  // ---------- labour ----------
  work(id, o) {
    Core.need('field'); Core.when(o, 1); if (!o.party_id) fail('Choose who did the work.'); if (!o.activity) fail('Choose the work done.');
    const w = DB.one('SELECT * FROM parties WHERE id=?', o.party_id), m = Core.can('money');
    if (!m) { const b = id && DB.one('SELECT * FROM labour WHERE id=?', id); if (b && b.basis === 'job') fail('This was agreed as a job price. Ask the manager to change it.'); const p = id && Core.paid('labour', id); if (p) fail('This work has been paid. Ask the manager to change it.'); o = { ...o, basis: 'day', rate: b && b.party_id === o.party_id ? b.rate : w.rate || 0 }; }
    if (o.basis === 'day') {
      if (!(o.people >= 1)) fail('Enter how many people worked.'); if (!(o.days > 0)) fail('Enter how many days they worked.');
      o.rate = o.rate || 0; o.amount = Math.round(o.people * o.days * o.rate);
    } else { if (o.amount === null || !(o.amount >= 0)) fail('Enter the agreed price.'); o.rate = null; }
    return DB.tx(() => {
      const { pay, paid, ...r } = o; id = DB.put('labour', id, { ...r, cycle_id: r.cycle_id || null, user_id: Core.user.id });
      if (m) Core.settle('labour', id, 'out', { ...r, pay, paid });
      Core.log('Work recorded', `${r.activity}, ${w.name}`); return id;
    });
  },

  // ---------- harvest and produce ----------
  produce(id, not) { // what happened to everything harvested; not = [table, id] left out while editing
    const s = (t, x = '') => r3(DB.val(`SELECT COALESCE(SUM(qty),0) FROM ${t} WHERE cycle_id=? ${not && not[0] === t ? `AND id<>${+not[1]}` : ''} ${x}`, id));
    const o = { harvested: s('harvests'), sold: s('sales'), out: s('produce_out'), lost: s('produce_out', "AND type='loss'") }; o.left = r3(o.harvested - o.sold - o.out); return o;
  },
  harvest(id, o) {
    Core.need('field'); Core.when(o, 1); if (!o.cycle_id) fail('Choose the crop.'); if (!(o.qty > 0)) fail('Enter the quantity harvested.');
    const c = Core.cycle(o.cycle_id); if (!c.planted) fail(`Enter the planting date for ${c.name} first.`); if (o.date < c.planted) fail(`${c.name} was planted on ${niceDate(c.planted)}. The harvest must be after that.`);
    return DB.tx(() => {
      const b = id && DB.one('SELECT * FROM harvests WHERE id=?', id); id = DB.put('harvests', id, { ...o, qty: r3(o.qty), user_id: Core.user.id });
      for (const x of new Set([o.cycle_id, b ? b.cycle_id : o.cycle_id])) if (Core.produce(x).left < 0) fail('More than this has already been sold or used. Correct those records first.');
      Core.log('Harvest', `${c.name}, ${units(o.qty, c.unit)}`); return id;
    });
  },
  leave(t, id, o) { const c = Core.cycle(o.cycle_id), p = Core.produce(o.cycle_id, id ? [t, id] : null); if (r3(o.qty) > p.left) fail(p.harvested ? `Only ${units(p.left, c.unit)} of ${c.name} left in store.` : `No harvest is recorded for ${c.name}. Record the harvest first.`); return c; },
  takeOut(id, o) {
    Core.need('field'); Core.when(o); if (!o.cycle_id) fail('Choose the crop.'); if (!(o.qty > 0)) fail('Enter the quantity.');
    return DB.tx(() => { const c = Core.leave('produce_out', id, o); id = DB.put('produce_out', id, { ...o, qty: r3(o.qty), user_id: Core.user.id }); Core.log('Produce used', `${OUTS[o.type]}, ${c.name}, ${units(o.qty, c.unit)}`); return id; });
  },
  sell(id, o) {
    Core.need('money'); Core.when(o); if (!o.cycle_id) fail('Choose the crop.'); if (!(o.qty > 0)) fail('Enter the quantity sold.'); if (!(o.amount > 0)) fail('Enter the price.');
    return DB.tx(() => {
      const c = Core.leave('sales', id, o), { pay, paid, ...r } = o; id = DB.put('sales', id, { ...r, party_id: r.party_id || null, qty: r3(r.qty), user_id: Core.user.id });
      Core.settle('sales', id, 'in', { ...r, pay, paid }); Core.log('Sale', `${c.name}, ${units(o.qty, c.unit)}, ${money(o.amount)}`); return id;
    });
  },
  spend(id, o) {
    Core.need('money'); Core.when(o); if (!o.cat) fail('Choose what the money was for.'); if (!(o.amount > 0)) fail('Enter the amount.');
    return DB.tx(() => { id = DB.put('expenses', id, { ...o, cycle_id: o.cat === CAPITAL ? null : o.cycle_id || null, user_id: Core.user.id }); Core.log('Expense', `${o.cat}, ${money(o.amount)}`); return id; });
  },
  note(id, o) { // field notes, and planned work when done is 0
    Core.need('field'); if (!isDate(o.date)) fail('Enter the date.'); if (o.done && o.date > today()) fail('The date cannot be in the future.'); if (!o.type) fail(o.done ? 'Choose what the note is about.' : 'Choose the work to do.');
    return DB.tx(() => { id = DB.put('diary', id, { ...o, cycle_id: o.cycle_id || null, user_id: Core.user.id }); Core.log(o.done ? 'Field note' : 'Work planned', o.type); return id; });
  },
  tasks: () => DB.q('SELECT * FROM diary WHERE done=0 ORDER BY date, id'),
  remove(t, id) {
    const r = DB.one(`SELECT * FROM ${t} WHERE id=?`, id); if (!r) return;
    Core.need(['uses', 'labour', 'harvests', 'produce_out', 'diary'].includes(t) ? 'field' : 'money');
    if (!Core.can('money') && (r.user_id !== Core.user.id || t === 'labour' && Core.paid(t, id))) fail('Ask the manager to delete this record.');
    DB.tx(() => {
      if (t === 'purchases' && DB.val('SELECT COUNT(*) FROM use_lots WHERE purchase_id=?', id)) fail('Some of this has already been used. Delete those uses first.');
      if (t === 'uses') Core.undoUse(id);
      DB.run(`DELETE FROM ${t} WHERE id=?`, id); if (REF[t]) DB.run('DELETE FROM payments WHERE ref_t=? AND ref_id=?', t, id);
      if (t === 'harvests' && Core.produce(r.cycle_id).left < 0) fail('Some of this harvest has been sold or used. Delete those records first.');
      Core.log('Record deleted', `${REC[t].name}, ${niceDate(r.date)}${r.amount ? ', ' + money(r.amount) : ''}${r.qty ? ', ' + num(r.qty) : ''}`);
    });
  },

  // ---------- one list of every record ----------
  records({ cycle, input, party, types, from = '0', to = '9999', limit = 400 } = {}) {
    const out = [], m = Core.can('money'), cy = Object.fromEntries(Core.cycles().map(c => [c.id, c])), pp = Object.fromEntries(DB.q('SELECT id, name FROM parties').map(p => [p.id, p.name])), ii = Object.fromEntries(DB.q('SELECT id, name, unit FROM inputs').map(p => [p.id, p]));
    const get = (t, key, ok = 1) => { if (!ok || types && !types.includes(t)) return []; const w = ['date BETWEEN ? AND ?'], a = [from, to]; if (cycle) { w.push('cycle_id=?'); a.push(cycle); } if (input) { w.push('input_id=?'); a.push(input); } if (party) { w.push('party_id=?'); a.push(party); } return DB.q(`SELECT * FROM ${t} WHERE ${w.join(' AND ')} ORDER BY date DESC, id DESC LIMIT ${+limit}`, ...a); };
    const add = (t, r, title, sub, right = '', sign = 0) => out.push({ t, id: r.id, date: r.date, title, sub, right, sign, r }), who = r => r.cycle_id ? cy[r.cycle_id]?.name : 'Whole farm', join = (...x) => x.filter(Boolean).join(', ');
    get('labour', 0, !input).forEach(r => add('labour', r, r.activity, join(pp[r.party_id], r.basis === 'day' ? `${r.people > 1 ? r.people + ' people, ' : ''}${units(r.days, 'day')}` : 'job price', !cycle && who(r), r.note), m ? money(r.amount) : '', -1));
    get('uses', 0, !party).forEach(r => add('uses', r, `${ii[r.input_id].name}${r.type === 'loss' ? ' lost' : ''}`, join(units(r.qty, ii[r.input_id].unit), !cycle && who(r), r.note), m ? money(r.cost) : '', -1));
    get('purchases', 0, m && !cycle).forEach(r => add('purchases', r, `${ii[r.input_id].name}${r.opening ? ', already in store' : ' bought'}`, join(units(r.qty, ii[r.input_id].unit), pp[r.party_id], r.note), money(r.amount), -1));
    get('harvests', 0, !input && !party).forEach(r => { const c = cy[r.cycle_id]; add('harvests', r, `Harvested ${units(r.qty, c.unit)}`, join(!cycle && c.name, `${num(r.qty * c.kg)} kg`, r.note)); });
    get('sales', 0, m && !input).forEach(r => { const c = cy[r.cycle_id]; add('sales', r, `Sold ${units(r.qty, c.unit)}`, join(!cycle && c.name, pp[r.party_id], r.note), money(r.amount), 1); });
    get('produce_out', 0, !input && !party).forEach(r => { const c = cy[r.cycle_id]; add('produce_out', r, OUTS[r.type], join(units(r.qty, c.unit), !cycle && c.name, r.note)); });
    get('expenses', 0, m && !input && !party).forEach(r => add('expenses', r, r.cat, join(!cycle && who(r), METHOD[r.method], r.note), money(r.amount), -1));
    get('diary', 0, !input && !party).forEach(r => add('diary', r, r.type, join(!r.done && 'To do', !cycle && who(r), r.note)));
    if (party) get('payments').filter(r => !r.ref_t).forEach(r => add('payments', r, r.dir === 'in' ? 'Payment received' : 'Payment made', join(METHOD[r.method], r.note), money(r.amount), 1));
    return out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id).slice(0, limit);
  },

  // ---------- profit ----------
  /* Costs not tied to one crop are shared, by area, among the crops open on that date. With none open they stay with the farm. */
  shared() {
    const cs = DB.q('SELECT id, start, closed, area FROM cycles ORDER BY id'), by = {}; let none = 0;
    const L = DB.q('SELECT date, amount FROM labour WHERE cycle_id IS NULL UNION ALL SELECT date, cost FROM uses WHERE cycle_id IS NULL UNION ALL SELECT date, amount FROM expenses WHERE cycle_id IS NULL AND cat<>?', CAPITAL);
    for (const x of L) {
      const on = cs.filter(c => c.start <= x.date && (!c.closed || c.closed >= x.date)), tot = on.reduce((a, c) => a + c.area, 0);
      if (!on.length) { none += x.amount; continue; }
      let left = x.amount, w = tot; for (const c of on) { const s = Math.round(left * c.area / w); by[c.id] = (by[c.id] || 0) + s; left -= s; w -= c.area; } // the last crop takes the remainder, so shares add up exactly
    }
    return { by, none };
  },
  stats(ids) {
    const g = (sql, ...a) => Object.fromEntries(DB.q(sql, ...a).map(r => [r.k, r])), sh = Core.shared();
    const S = g('SELECT cycle_id k, SUM(amount) a, SUM(qty) q FROM sales GROUP BY 1'), U = g('SELECT cycle_id k, SUM(cost) a FROM uses GROUP BY 1'), L = g("SELECT cycle_id k, SUM(amount) a, SUM(CASE basis WHEN 'day' THEN people*days ELSE 0 END) d FROM labour GROUP BY 1"), E = g('SELECT cycle_id k, SUM(amount) a FROM expenses GROUP BY 1'), H = g('SELECT cycle_id k, SUM(qty) q, MIN(date) d FROM harvests GROUP BY 1'), O = g("SELECT cycle_id k, SUM(qty) q, SUM(CASE type WHEN 'loss' THEN qty ELSE 0 END) l FROM produce_out GROUP BY 1");
    return Core.cycles().filter(c => !ids || ids.includes(c.id)).map(c => {
      const k = c.id, x = { c, rev: S[k]?.a || 0, inputs: U[k]?.a || 0, labour: L[k]?.a || 0, days: L[k]?.d || 0, other: E[k]?.a || 0, shared: sh.by[k] || 0, qty: r3(H[k]?.q), sold: r3(S[k]?.q), lost: r3(O[k]?.l) };
      x.direct = x.inputs + x.labour + x.other; x.cost = x.direct + x.shared; x.margin = x.rev - x.direct; x.net = x.rev - x.cost;
      x.kg = x.qty * c.kg; x.perAcre = x.kg / c.area; x.tha = x.perAcre * HA / 1000; x.left = r3(x.qty - x.sold - (O[k]?.q || 0)); x.leftValue = c.price ? Math.round(x.left * c.price) : null;
      x.good = r3(x.qty - x.lost); x.unitCost = x.good > 0 ? x.cost / x.good : null; // price per unit needed to cover all costs
      return x;
    });
  },
  stat: id => Core.stats([id])[0],
  pnl(a, b) {
    const v = (sql, ...p) => DB.val(sql, a, b, ...p) || 0, o = { sales: v('SELECT SUM(amount) FROM sales WHERE date BETWEEN ? AND ?'), inputs: v("SELECT SUM(cost) FROM uses WHERE date BETWEEN ? AND ? AND type='use'"), lost: v("SELECT SUM(cost) FROM uses WHERE date BETWEEN ? AND ? AND type='loss'"), labour: v('SELECT SUM(amount) FROM labour WHERE date BETWEEN ? AND ?'), cats: DB.q('SELECT cat, SUM(amount) a FROM expenses WHERE date BETWEEN ? AND ? AND cat<>? GROUP BY 1 ORDER BY 2 DESC', a, b, CAPITAL), capital: v('SELECT SUM(amount) FROM expenses WHERE date BETWEEN ? AND ? AND cat=?', CAPITAL) };
    o.other = o.cats.reduce((s, x) => s + x.a, 0); o.cost = o.inputs + o.lost + o.labour + o.other; o.net = o.sales - o.cost; return o;
  },
  owing() { const o = { buyer: 0, worker: 0, supplier: 0 }; DB.q(`SELECT kind, SUM(balance) b FROM (${Core.partySql}) WHERE balance>0 GROUP BY kind`).forEach(r => { o[r.kind] = r.b; }); return o; },

  reports: {
    crops: { name: 'Profit by crop', f() {
      const s = Core.stats(), sh = Core.shared();
      return { cols: [['Crop', 't'], ['Season', 't'], ['Area', 'q'], ['Sales', 'm'], ['Inputs', 'm'], ['Labour', 'm'], ['Other', 'm'], ['Shared', 'm'], ['Profit', 'm']], sum: 1, nosum: [2], rows: s.map(x => [x.c.name + (x.c.closed ? '' : ' (open)'), x.c.season || '', r3(Core.fromAcres(x.c.area)), x.rev, x.inputs, x.labour, x.other, x.shared, x.net]),
        note: `Area in ${Core.areaU()}s. Shared costs are divided by area among the crops open on the day of each cost.${sh.none ? ` ${money(sh.none)} was spent when no crop was open and is not in this table.` : ''}` };
    } },
    pnl: { name: 'Farm profit and loss', range: 1, f(a, b) {
      const p = Core.pnl(a, b), rows = [['Produce sold', p.sales], ['Farm inputs used', -p.inputs], ...(p.lost ? [['Farm inputs lost or expired', -p.lost]] : []), ['Labour', -p.labour], ...p.cats.map(x => [x.cat, -x.a]), ['Total costs', -p.cost], [p.net < 0 ? 'Loss' : 'Profit', p.net]], n = rows.length; if (!p.sales && !p.cost && !p.capital) return { cols: [], rows: [] };
      if (p.capital) rows.push(['Equipment bought, not counted above', -p.capital]);
      return { cols: [['Item', 't'], ['GH₵', 'm']], rows, strong: [0, n - 2, n - 1], note: 'Counts sales and work on the day they happened, even if not yet paid. Inputs count when used, not when bought.' };
    } },
    cash: { name: 'Money in and out', range: 1, f(a, b) {
      const L = [...DB.q("SELECT CASE WHEN dir='in' THEN 'Received from buyers' WHEN ref_t='labour' OR (SELECT kind FROM parties WHERE id=party_id)='worker' THEN 'Paid to workers' ELSE 'Paid for inputs' END n, method m, SUM(CASE dir WHEN 'in' THEN amount ELSE -amount END) a FROM payments WHERE date BETWEEN ? AND ? GROUP BY 1,2", a, b), ...DB.q('SELECT cat n, method m, -SUM(amount) a FROM expenses WHERE date BETWEEN ? AND ? GROUP BY 1,2', a, b)], by = {};
      L.forEach(x => { const o = by[x.n] = by[x.n] || [x.n, 0, 0, 0, 0]; o[{ cash: 1, momo: 2, bank: 3 }[x.m] || 1] += x.a; o[4] += x.a; });
      return { cols: [['', 't'], ['Cash', 'm'], ['Mobile money', 'm'], ['Bank', 'm'], ['Total', 'm']], rows: Object.values(by).sort((x, y) => y[4] - x[4]), sum: 1, note: 'Counts money on the day it was paid or received.' };
    } },
    yields: { name: 'Yields', f() { return { cols: [['Crop', 't'], ['Season', 't'], ['Area', 'q'], ['Harvested', 't'], ['kg', 'i'], [`kg per ${Core.areaU()}`, 'i'], ['Tonnes per ha', 'q'], ['Of target', 'p']], rows: Core.stats().filter(x => x.qty).map(x => [x.c.name + (x.c.closed ? '' : ' (open)'), x.c.season || '', r3(Core.fromAcres(x.c.area)), units(x.qty, x.c.unit), Math.round(x.kg), Math.round(Core.perArea(x.perAcre)), Math.round(x.tha * 100) / 100, x.c.target ? Math.round(x.qty / x.c.target * 100) : null]), note: 'Weights use the kg per unit set on each crop. Weigh a few bags or crates to keep them right. Open crops may still have more to harvest.' }; } },
    harvests: { name: 'Harvests', range: 1, f(a, b) { return { cols: [['Date', 'd'], ['Crop', 't'], ['Quantity', 't'], ['kg', 'i'], ['Note', 't']], sum: 1, rows: Core.records({ types: ['harvests'], from: a, to: b, limit: 9999 }).map(x => { const c = Core.cycle(x.r.cycle_id); return [x.date, c.full, units(x.r.qty, c.unit), Math.round(x.r.qty * c.kg), x.r.note || '']; }) }; } },
    sales: { name: 'Sales', range: 1, money: 1, f(a, b) { return { cols: [['Date', 'd'], ['Crop', 't'], ['Buyer', 't'], ['Quantity', 't'], ['Amount', 'm'], ['Paid', 'm']], sum: 1, rows: DB.q("SELECT s.*, p.name buyer, (SELECT COALESCE(SUM(amount),0) FROM payments WHERE ref_t='sales' AND ref_id=s.id) paid FROM sales s LEFT JOIN parties p ON p.id=s.party_id WHERE date BETWEEN ? AND ? ORDER BY date, s.id", a, b).map(s => { const c = Core.cycle(s.cycle_id); return [s.date, c.full, s.buyer || '', units(s.qty, c.unit), s.amount, s.paid]; }), note: 'Paid is the money received at the time of sale. Later payments are on the buyer’s page.' }; } },
    labour: { name: 'Labour', range: 1, f(a, b) { return { cols: [['Worker', 't'], ['Person-days', 'q'], ['Earned', 'm'], ['Still owed today', 'm']], sum: 1, rows: DB.q("SELECT party_id id, SUM(CASE basis WHEN 'day' THEN people*days ELSE 0 END) d, SUM(amount) a FROM labour WHERE date BETWEEN ? AND ? GROUP BY 1 ORDER BY 3 DESC", a, b).map(x => { const p = Core.party(x.id); return [p.name, r3(x.d), x.a, p.balance]; }), note: 'Work agreed at a job price has no person-days. A negative balance is money paid ahead.' }; } },
    activity: { name: 'Labour by type of work', range: 1, f(a, b) { return { cols: [['Work', 't'], ['Person-days', 'q'], ['Cost', 'm']], sum: 1, rows: DB.q("SELECT activity, SUM(CASE basis WHEN 'day' THEN people*days ELSE 0 END) d, SUM(amount) a FROM labour WHERE date BETWEEN ? AND ? GROUP BY 1 ORDER BY 3 DESC", a, b).map(x => [x.activity, r3(x.d), x.a]) }; } },
    inputs: { name: 'Inputs used', range: 1, f(a, b) { return { cols: [['Input', 't'], ['Crop', 't'], ['Quantity', 't'], ['Cost', 'm']], sum: 1, rows: DB.q("SELECT i.name, i.unit, u.cycle_id, u.type, SUM(u.qty) q, SUM(u.cost) c FROM uses u JOIN inputs i ON i.id=u.input_id WHERE date BETWEEN ? AND ? GROUP BY i.id, u.cycle_id, u.type ORDER BY i.name COLLATE NOCASE, 6 DESC", a, b).map(x => [x.name, x.type === 'loss' ? 'Lost or expired' : x.cycle_id ? Core.cycle(x.cycle_id).full : 'Whole farm', units(x.q, x.unit), x.c]) }; } },
    store: { name: 'Input store', f() { return { cols: [['Input', 't'], ['Type', 't'], ['In store', 't'], ['Value', 'm']], sum: 1, rows: Core.inputs().filter(i => i.stock > 0).map(i => [i.name, i.cat || '', units(i.stock, i.unit), i.value]) }; } },
    expenses: { name: 'Expenses', range: 1, f(a, b) { return { cols: [['Date', 'd'], ['For', 't'], ['Crop', 't'], ['Note', 't'], ['Amount', 'm']], sum: 1, rows: DB.q('SELECT * FROM expenses WHERE date BETWEEN ? AND ? ORDER BY date, id', a, b).map(x => [x.date, x.cat, x.cycle_id ? Core.cycle(x.cycle_id).full : 'Whole farm', x.note || '', x.amount]), note: 'Labour and farm inputs have their own reports.' }; } },
    owing: { name: 'Who owes whom', f() { return { cols: [['Name', 't'], ['', 't'], ['Phone', 't'], ['Amount', 'm']], rows: DB.q(`${Core.partySql} WHERE active=1`).filter(p => p.balance).sort((a, b) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : b.balance - a.balance).map(p => [p.name, p.kind === 'buyer' ? (p.balance > 0 ? 'Buyer owes you' : 'Buyer paid ahead') : p.balance > 0 ? `You owe this ${p.kind}` : `${p.kind === 'worker' ? 'Worker' : 'Supplier'} paid ahead`, p.phone || '', Math.abs(p.balance)]) }; } },
    diary: { name: 'Field diary', range: 1, f(a, b) { return { cols: [['Date', 'd'], ['Crop', 't'], ['About', 't'], ['Note', 't']], rows: DB.q('SELECT * FROM diary WHERE done=1 AND date BETWEEN ? AND ? ORDER BY date, id', a, b).map(x => [x.date, x.cycle_id ? Core.cycle(x.cycle_id).full : 'Whole farm', x.type, x.note || '']) }; } }
  },
  cycleReport(id) { // full statement for one crop
    const x = Core.stat(id), c = x.c, u = c.unit.toLowerCase(), rows = [], strong = [], head = (t, q, a) => { strong.push(rows.length); rows.push([t, q, a]); };
    head('Sales', x.sold ? units(x.sold, u) : '', x.rev);
    DB.q('SELECT i.name, i.unit, SUM(u.qty) q, SUM(u.cost) c FROM uses u JOIN inputs i ON i.id=u.input_id WHERE cycle_id=? GROUP BY i.id ORDER BY 4 DESC', id).forEach(r => rows.push([r.name, units(r.q, r.unit), -r.c]));
    DB.q("SELECT activity, SUM(CASE basis WHEN 'day' THEN people*days ELSE 0 END) d, SUM(amount) a FROM labour WHERE cycle_id=? GROUP BY 1 ORDER BY 3 DESC", id).forEach(r => rows.push([`Labour: ${r.activity.toLowerCase()}`, r.d ? units(r.d, 'person-day') : '', -r.a]));
    DB.q('SELECT cat, SUM(amount) a FROM expenses WHERE cycle_id=? GROUP BY 1 ORDER BY 2 DESC', id).forEach(r => rows.push([r.cat, '', -r.a]));
    if (x.shared) rows.push(['Share of whole-farm costs', '', -x.shared]);
    head('Total costs', '', -x.cost); head(x.net < 0 ? 'Loss' : 'Profit', '', x.net);
    head('Harvest', units(x.qty, u), null); if (x.qty) { rows.push([`Yield per ${Core.areaU()}`, `${num(Core.perArea(x.perAcre), 0)} kg`, null], ['Yield per hectare', `${num(x.tha)} tonnes`, null]); if (c.target) rows.push(['Target', `${units(c.target, u)}, ${Math.round(x.qty / c.target * 100)}% reached`, null]); if (x.unitCost) rows.push([`Cost of producing one ${u}`, '', Math.round(x.unitCost)]); if (x.left) rows.push(['Still in store', units(x.left, u), null]); }
    return { cols: [['Item', 't'], ['Quantity', 't'], ['GH₵', 'm']], rows, strong, note: `${c.farm}, ${c.plot}, ${Core.area(c.area)}.${c.variety ? ` Variety ${c.variety}.` : ''}${c.planted ? ` Planted ${niceDate(c.planted)}.` : ''}${c.closed ? ` Closed ${niceDate(c.closed)}.` : ' This crop is still open, so figures may change.'}` };
  },

  // ---------- backup ----------
  dump() {
    const o = { app: 'AgroTrack', version: SCHEMA_VERSION, made: now(), farm: Core.get('farm'), tables: {} };
    for (const t of TABLES) { const all = []; let last = 0, r; while ((r = DB.q(`SELECT * FROM ${t} WHERE id>? ORDER BY id LIMIT 3000`, last)).length) { for (const x of r) all.push(x); last = r[r.length - 1].id; } o.tables[t] = all; }
    return JSON.stringify(o);
  },
  restore(text) {
    const no = 'This is not an AgroTrack backup file.'; let o; try { o = JSON.parse(text); } catch (e) { fail(no); }
    if (o.app !== 'AgroTrack' || !o.tables || !Array.isArray(o.tables.users) || !o.tables.users.length) fail(no);
    if (o.version > SCHEMA_VERSION) fail('This backup is from a newer version. Update the app first.');
    DB.tx(() => { for (const t of TABLES) { DB.run(`DELETE FROM ${t}`); for (const r of o.tables[t] || []) { if (!Object.keys(r).every(k => /^[a-z_]+$/.test(k))) fail('The backup file is damaged.'); DB.ins(t, r); } } });
  },

  // ---------- example records, to try the app ----------
  hasRecords: () => !!DB.val('SELECT (SELECT COUNT(*) FROM plots)+(SELECT COUNT(*) FROM cycles)+(SELECT COUNT(*) FROM inputs)+(SELECT COUNT(*) FROM parties)+(SELECT COUNT(*) FROM expenses)'),
  example() {
    Core.need('*'); if (Core.hasRecords()) fail('Example records can only be added before your own.');
    const D = n => addDays(today(), -n), P = x => Math.round(x * 100), crop = n => DB.one('SELECT * FROM crops WHERE name=?', n);
    DB.tx(() => {
      const f = DB.val('SELECT MIN(id) FROM farms'), pl = (name, area, tenure) => Core.savePlot(0, { farm_id: f, name, area, tenure, note: '' });
      const A1 = pl('Block A', 5, 'Own land'), B1 = pl('Block B', 3, 'Rented'), C1 = pl('Riverside', 1.5, 'Abunu (half share)'); pl('Hill plot', 2, 'Family land');
      const cy = (n, plot_id, area, st, pt, span, season, target, price, variety) => { const c = crop(n); return Core.saveCycle(0, { crop_id: c.id, plot_id, variety, season, area, start: D(st), planted: D(pt), due: addDays(D(pt), span), unit: c.unit, kg: c.kg, target, price: P(price), note: '' }); };
      const w = (name, type, rate) => Core.saveParty(0, { kind: 'worker', name, phone: '', type, rate: P(rate), note: '' }), kofi = w('Kofi (example)', 'Permanent', 80), gang = w('By-day group (example)', 'Group', 70);
      const buyer = Core.saveParty(0, { kind: 'buyer', name: 'Market trader (example)', phone: '', note: '' }), shop = Core.saveParty(0, { kind: 'supplier', name: 'Agro shop (example)', phone: '', note: '' });
      const inp = (name, cat, unit, min, phi, n, q, amt, exp) => { const input_id = Core.saveInput(0, { name, cat, unit, min, phi }); Core.buy(0, { date: D(n), input_id, qty: q, amount: P(amt), opening: 0, party_id: shop, expiry: exp ? addDays(today(), exp) : '', note: '', pay: 'cash', paid: null }); return input_id; };
      const npk = inp('NPK fertiliser', 'Fertiliser', 'Bag', 4, null, 185, 24, 9600), urea = inp('Urea', 'Fertiliser', 'Bag', 2, null, 185, 9, 3780), seed = inp('Maize seed', 'Seed and planting material', 'kg', 0, null, 185, 90, 1620), weed = inp('Weedicide', 'Weedicide', 'Litre', 3, null, 185, 14, 1190, 300), ins = inp('Insecticide', 'Insecticide', 'Litre', 1, 7, 90, 4, 520, 420), tom = inp('Tomato seed', 'Seed and planting material', 'Sachet', 0, null, 90, 6, 540);
      const m1 = cy('Maize', A1, 5, 180, 170, 120, 'Last season', 60, 420, 'Example variety'), use = (n, i, c, q) => Core.use(0, { date: D(n), input_id: i, cycle_id: c, qty: q, note: '' }), lab = (n, c, p, a, people, days, rate, pay = 'cash') => Core.work(0, { date: D(n), cycle_id: c, party_id: p, activity: a, basis: 'day', people, days, rate: P(rate), note: '', pay, paid: null }), exp = (n, c, cat, amt, note = '') => Core.spend(0, { date: D(n), cat, cycle_id: c, amount: P(amt), method: 'momo', note });
      exp(178, m1, 'Tractor hire', 1750); use(172, weed, m1, 5); use(170, seed, m1, 45); lab(170, m1, gang, 'Planting', 6, 1, 70); use(155, npk, m1, 10); lab(155, m1, gang, 'Fertiliser application', 4, 1, 70); lab(140, m1, gang, 'Weeding', 6, 2, 70); use(130, urea, m1, 5); lab(130, m1, kofi, 'Fertiliser application', 1, 2, 80);
      Core.harvest(0, { date: D(48), cycle_id: m1, qty: 34, note: '' }); Core.harvest(0, { date: D(46), cycle_id: m1, qty: 21, note: '' }); lab(48, m1, gang, 'Harvesting', 8, 2, 70); lab(44, m1, gang, 'Shelling or threshing', 5, 2, 70); exp(42, m1, 'Transport', 660, 'To market');
      Core.sell(0, { date: D(40), cycle_id: m1, party_id: buyer, qty: 40, amount: P(16800), note: '', pay: 'momo', paid: P(12000) }); Core.takeOut(0, { date: D(38), cycle_id: m1, type: 'home', qty: 3, note: '' }); Core.takeOut(0, { date: D(35), cycle_id: m1, type: 'loss', qty: 1, note: 'Weevils' }); Core.closeCycle(m1, D(34));
      const t1 = cy('Tomato', C1, 1.5, 88, 74, 80, 'This season', 90, 380, 'Example variety'); use(82, tom, t1, 4); lab(82, t1, kofi, 'Nursery', 1, 3, 80); lab(74, t1, gang, 'Transplanting', 5, 1, 70); use(66, npk, t1, 3); use(40, ins, t1, 1); use(4, ins, t1, .5); lab(30, t1, gang, 'Staking', 4, 1, 70); exp(50, t1, 'Irrigation and water', 480);
      const m2 = cy('Maize', B1, 3, 62, 52, 120, 'This season', 36, 430, 'Example variety'); exp(60, m2, 'Tractor hire', 1080); use(54, weed, m2, 3); use(52, seed, m2, 27); lab(52, m2, gang, 'Planting', 4, 1, 70); use(36, npk, m2, 6); lab(36, m2, kofi, 'Fertiliser application', 1, 2, 80); lab(20, m2, gang, 'Weeding', 5, 2, 70, '');
      exp(100, null, 'Repairs', 350, 'Sprayer'); exp(15, null, 'Phone and data', 120); exp(25, null, 'Fuel', 400);
      Core.note(0, { date: D(9), cycle_id: m2, type: 'Pest', note: 'Holes in the leaves on the east side', done: 1 }); Core.note(0, { date: D(2), cycle_id: t1, type: 'Rain', note: 'Heavy rain overnight', done: 1 }); Core.note(0, { date: today(), cycle_id: m2, type: 'Weeding', note: 'Second weeding', done: 0 }); Core.note(0, { date: addDays(today(), 5), cycle_id: t1, type: 'Harvesting', note: 'First picking', done: 0 });
      Core.set('example', '1'); Core.log('Example records added');
    });
  },
  clearExample() {
    Core.need('*'); if (Core.get('example') !== '1') fail('There are no example records.');
    DB.tx(() => { for (const t of TABLES) if (!['settings', 'users', 'farms', 'crops', 'audit'].includes(t)) DB.run(`DELETE FROM ${t}`); Core.set('example', ''); Core.log('Example records cleared'); });
  }
};
const REC = { labour: { name: 'Work' }, uses: { name: 'Input used' }, purchases: { name: 'Inputs bought' }, harvests: { name: 'Harvest' }, sales: { name: 'Sale' }, produce_out: { name: 'Produce used' }, expenses: { name: 'Expense' }, diary: { name: 'Field note' }, payments: { name: 'Payment' } };
