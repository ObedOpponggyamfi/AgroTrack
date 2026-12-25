'use strict';
/* Screens. Each view returns HTML; buttons carry data-a (action) and data-v (value). */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', crops: 'M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 8-8 7zM12 15c0-3-2.5-6-8-6 0 4 3 7 8 6z', record: 'M12 5v14M5 12h14', reports: 'M4 20V10M10 20V4M16 20v-7M21 20H3', store: 'M4 9l8-5 8 5v11H4zM8 20v-7h8v7M8 16.500h8', more: 'M4 7h16M4 12h16M4 17h16',
  back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', next: 'M9 5l7 7-7 7', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', edit: 'M4 20l1-4L16 5l3 3L8 19z', tick: 'M5 13l4 4L19 7',
  labour: 'M4 20L14 10M12 6c3-3 6-3 8-2-1 0-2 1-3 2l1 1c1-1 2-2 2-3 1 2 1 5-2 8z', uses: 'M7 9h10l1 11H6zM9 9V5h6v4M9 14h6', harvests: 'M3 11h18l-2 9H5zM7 11a5 5 0 0 1 10 0M9 14v3M15 14v3', sales: 'M12 3v18M17 8.5C16 7 14.3 6 12 6c-3.3 0-5.5 2.5-5.5 6s2.2 6 5.5 6c2.3 0 4-1 5-2.5', expenses: 'M3 7h18v11H3zM3 11h18M7 15h4', purchases: 'M3 4h2l2.4 11.200a1 1 0 0 0 1 .8h8.800a1 1 0 0 0 1-.8L20 8H6M9 20h.01M17 20h.01',
  diary: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', produce_out: 'M3 11l9-7 9 7M6 9v11h12V9M9 15c0-2 1.5-3 3-3s3 1 3 3-1.5 2.5-3 2.500S9 17 9 15z', payments: 'M3 7h14l4 4-4 4H3zM8 11h.01M12 11h.01', task: 'M5 4h14v17H5zM9 3h6v3H9zM8.5 13l2.5 2.5 4.5-5'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const btn = (a, t, { v = '', c = '', icon = '', dis = '' } = {}) => `<button class="btn ${c}" data-a="${a}" data-v="${h(v)}" ${dis ? 'disabled' : ''}>${icon ? ic(icon) : ''}${h(t)}</button>`;
const item = (a, v, t, s = '', right = '') => `<button data-a="${a}" data-v="${h(v)}"><div class="g"><div class="b">${t}</div>${s ? `<div>${s}</div>` : ''}</div>${right ? `<div class="r">${right}</div>` : ''}</button>`;
const empty = (t, s, b = '') => `<div class="empty"><b>${t}</b>${s}${b}</div>`;
const chips = (a, opts, on) => `<div class="chips">${opts.map(([v, t]) => `<button class="chip ${v === on ? 'on' : ''}" data-a="${a}" data-v="${h(v)}" ${v === on ? 'aria-current="true"' : ''}>${h(t)}</button>`).join('')}</div>`;
const kv = (a, b, c = '') => `<div class="kv ${c}"><span>${a}</span><b>${b}</b></div>`;
const PAY = [['', 'Not paid yet'], ['cash', 'Cash'], ['momo', 'Mobile money'], ['bank', 'Bank']], METHODS = PAY.slice(1);

/* A planted field. Plants are drawn at the size the crop has reached and turn gold when ready. */
const field = c => {
  const g = c ? c.grown : 0, up = c && (c.day !== null), s = up ? .22 + .78 * g : 0, ripe = c && (c.cut || g >= .97), done = c && c.closed, col = ripe ? '#FFC627' : '#86C65A';
  let o = '<rect width="640" height="96" fill="#5E4634"/>';
  for (let r = 0; r < 4; r++) {
    const y = 25 + r * 24; o += `<path d="M0 ${y}q8-5 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0V${y + 9}H0z" fill="${r % 2 ? '#4C3728' : '#513B2B'}"/>`;
    if (s) for (let x = r % 2 ? 4 : 14; x < 640; x += 20) o += `<path transform="translate(${x} ${y - 1}) scale(${(s * (.92 + ((x * 7 + r * 3) % 5) * .04)).toFixed(2)})" d="M0 0V-21M0-3C-7-5-8-12-8-15-3-13 0-9 0-5M0-6C7-8 8-15 8-18 3-16 0-12 0-8" stroke="${col}" stroke-width="2.6" stroke-linecap="round" fill="${col}" fill-opacity=".55"/>`;
  }
  return `<svg viewBox="0 0 640 96" preserveAspectRatio="xMinYMid slice" aria-hidden="true" ${done ? 'style="opacity:.75"' : ''}>${o}</svg>`;
};
const stage = c => c.state === 'closed' ? `Closed ${niceDate(c.closed)}` : c.state === 'preparing' ? (c.planted ? `Planting ${niceDate(c.planted)}` : 'Preparing the land') : c.state === 'harvesting' ? 'Harvesting' : c.span ? (c.day > c.span ? `Harvest was due ${niceDate(c.due)}` : `Day ${c.day} of ${c.span}`) : `Day ${c.day}`;

const App = {
  stack: [{ v: 'home' }], sheets: [], locked: true,
  get cur() { return App.stack[App.stack.length - 1]; },
  toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(App.tt); App.tt = setTimeout(() => e.classList.remove('on'), 3200); },
  go(v, p) { App.stack.push({ v, p }); App.render(); },
  tab(v) { App.stack = v === 'home' ? [{ v }] : [{ v: 'home' }, { v }]; App.render(); },
  back() { // also called by the Android back button
    if (App.sheets.length) { App.close(); return true; }
    if (App.locked || App.stack.length < 2) return false;
    App.stack.pop(); App.render(true); return true;
  },
  render(keep) {
    const c = App.cur, V = Views[c.v], y = keep && $('main') ? (c.y || 0) : 0, r = V.f(c);
    const tabs = [['home', 'Home'], ['crops', 'Crops'], ['record', 'Record'], Core.can('reports') ? ['reports', 'Reports'] : ['store', 'Store'], ['more', 'More']], root = (App.stack[1] || App.stack[0]).v;
    $('#app').innerHTML = `<header>${App.stack.length > 2 ? `<button class="ib" data-a="back" aria-label="Back">${ic('back')}</button>` : ''}<h1>${h(r.title)}</h1>${r.tools || ''}${App.stack.length === 1 ? `<button class="ib" data-a="lock" aria-label="Lock">${ic('lock')}</button>` : ''}</header>
      <main>${r.body}</main><nav>${tabs.map(([v, t]) => `<button data-a="tab" data-v="${v}" class="${root === v ? 'on' : ''}" ${root === v ? 'aria-current="page"' : ''}>${ic(v)}${t}</button>`).join('')}</nav>`;
    const m = $('main'); m.scrollTop = y; m.onscroll = () => { c.y = m.scrollTop; };
  },
  refresh() { App.render(true); },
  // ---- sheets ----
  open(s) { document.activeElement?.blur?.(); $('#toast').classList.remove('on'); const e = document.createElement('div'); e.className = 'sheet'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', s.title); s.el = e; App.sheets.push(s); $('#sheets').append(e); App.paint(s); return s; },
  paint(s) { s.el.innerHTML = `<header><button class="ib" data-a="close" aria-label="Close">${ic('x')}</button><h1>${h(s.title)}</h1>${s.tools || ''}</header><main><div class="er"></div>${s.body()}</main>${s.foot ? `<footer><div class="live"></div>${s.foot()}</footer>` : ''}`; App.cond(s); },
  get sheet() { return App.sheets[App.sheets.length - 1]; },
  drop(s) { const i = App.sheets.indexOf(s); if (i >= 0) App.sheets.splice(i, 1); s.el.remove(); },
  close() { const s = App.sheets.pop(); if (s) { s.onclose?.(); s.el.remove(); } },
  closeAll() { while (App.sheets.length) App.close(); },
  error(m) { const s = App.sheet, e = s && $('.er', s.el); if (e) { e.innerHTML = `<div class="err" role="alert">${h(m)}</div>`; $('main', s.el).scrollTop = 0; } else App.toast(m); },
  // fields: [name, label, type, {v, opts, hint, half, if}]
  field([n, l, t = 'text', o = {}]) {
    const at = `name="${n}"`, v = o.v ?? '', sel = (xs, on) => xs.map(([a, b]) => `<option value="${h(a)}" ${String(a) === String(on) ? 'selected' : ''}>${h(b)}</option>`).join(''), wrap = x => o.if ? `<div data-if="${o.if}">${x}</div>` : x;
    if (t === 'html') return wrap(l);
    if (t === 'check') return wrap(`<label class="ck"><input type="checkbox" ${at} ${v ? 'checked' : ''}><span>${h(l)}</span></label>`);
    const hint = o.hint ? `<small>${h(o.hint)}</small>` : '';
    if (t === 'combo') { const os = [...o.opts]; if (v && !os.includes(v)) os.unshift(v); return wrap(`<label class="f"><span>${h(l)}</span><select ${at} data-i="other"><option value="">Choose</option>${sel(os.map(x => [x, x]), v)}<option value="__other">Something else (type it)</option></select><input name="${n}__o" aria-label="${h(l)}, typed" placeholder="Type it here" autocomplete="off" hidden style="margin-top:8px">${hint}</label>`); }
    if (t === 'person') return wrap(`<label class="f"><span>${h(l)}</span><select ${at} data-i="other"><option value="">${o.none || 'Choose'}</option>${sel(o.opts, v)}${Core.can('money') ? '<option value="__other">Add someone new</option>' : ''}</select><input name="${n}__o" aria-label="Name" placeholder="Name of the person or group" autocomplete="off" hidden style="margin-top:8px">${hint}</label>`);
    const inp = t === 'select' ? `<select ${at}>${sel(o.opts, v)}</select>` : t === 'area' ? `<textarea ${at} rows="2">${h(v)}</textarea>`
      : `<input ${at} value="${h(t === 'money' && v !== '' ? (v / 100).toFixed(2) : t === 'num' && v !== '' ? r3(v) : v)}" type="${{ date: 'date', pin: 'password', tel: 'tel' }[t] || 'text'}" ${t === 'money' || t === 'num' ? 'inputmode="decimal"' : t === 'int' || t === 'pin' ? 'inputmode="numeric"' : ''} ${t === 'pin' ? 'maxlength="6"' : ''} autocomplete="off" placeholder="${h(o.ph || '')}">`;
    return wrap(`<label class="f"><span data-l="${n}">${h(l)}</span>${inp}${hint}</label>`);
  },
  fields(fs) { let o = '', two = false; for (const f of fs) { const half = f[3]?.half; if (half && !two) { o += '<div class="two">'; two = true; } if (!half && two) { o += '</div>'; two = false; } o += App.field(f); } return o + (two ? '</div>' : ''); },
  read(el, fs) {
    const o = {};
    for (const [n, l, t = 'text'] of fs) {
      if (t === 'html') continue; const i = $(`[name="${n}"]`, el); if (!i) continue; const off = i.closest('[data-if]')?.hidden, v = i.type === 'checkbox' ? i.checked : i.value.trim();
      if (off) { o[n] = 'money num int'.includes(t) ? null : t === 'check' ? false : ''; continue; }
      if (v === '__other') { const w = $(`[name="${n}__o"]`, el).value.trim(); if (t === 'person') { o[n] = null; o[n + '_new'] = w || fail('Type the name of the new person.'); } else o[n] = w; continue; }
      if (t === 'money') { if (v !== '' && !/^\d[\d, ]*(\.\d{0,2})?$/.test(v)) fail(`${l}: enter an amount such as 12.50.`); o[n] = v === '' ? null : toP(v); }
      else if (t === 'num') { const x = v.replace(/[, ]/g, ''); if (x !== '' && !/^\d*\.?\d+$|^\d+\.$/.test(x)) fail(`${l}: enter a number such as 2.5.`); o[n] = x === '' ? null : parseFloat(x); }
      else if (t === 'int') { if (v !== '' && !/^\d+$/.test(v)) fail(`${l}: enter a whole number.`); o[n] = v === '' ? null : parseInt(v, 10); }
      else if (t === 'person') o[n] = +v || null; else o[n] = v;
    }
    return o;
  },
  cond(s) { // show only the boxes that matter for what has been chosen
    if (!s.el) return; $$('[data-if]', s.el).forEach(e => { const [k, op, v] = e.dataset.if.split(/(!?=)/), i = $(`[name="${k}"]`, s.el), x = i.type === 'checkbox' ? (i.checked ? '1' : '') : i.value; e.hidden = op === '=' ? x !== v : x === v; });
    if (s.live) { let t = ''; try { t = s.live(App.read(s.el, s.fs), s.el) || ''; } catch (e) { } $('.live', s.el).textContent = t; }
  },
  form(title, fs, save, { ok = 'Save', pre = '', live, onpick, tools } = {}) {
    return App.open({ title, tools, fs, live, onpick, body: () => pre + App.fields(fs), foot: () => btn('submit', ok, { c: 'full' }), submit: async s => { const o = App.read(s.el, fs); if (o.cycle_id === '?') fail('Choose the crop, or Whole farm if it was for everything.'); const r = await save(o, s); if (r !== false) { App.drop(s); if (r) App.toast(r); if (!App.locked) App.refresh(); } } });
  },
  confirm: (t, m, ok, f, danger) => App.open({ title: t, body: () => `<p>${m}</p>`, foot: () => btn('submit', ok, { c: 'full ' + (danger ? 'danger' : '') }), submit: async s => { const r = await f(); App.drop(s); if (r) App.toast(r); if (!App.locked) App.refresh(); } }),
  onSaved(ok) { if (ok && App.saving) App.saving(); App.toast(ok ? 'File saved' : 'File not saved'); App.saving = null; },

  // ---- start ----
  start() {
    try { Core.init(); } catch (e) { $('#app').innerHTML = `<div class="wizard"><h1 style="margin-top:28px">The records could not be opened</h1><p>${h(e.message)}</p></div>`; return; }
    if (!DB.val('SELECT COUNT(*) FROM users')) return App.welcome();
    App.lock();
  },
  welcome() {
    App.locked = true;
    $('#app').innerHTML = `<div class="wizard"><div class="fieldtop">${field({ grown: .7, day: 1 })}</div><h1>Set up your farm</h1><p>The farm name appears on your reports. You can change these later.</p><div class="er"></div>${App.fields(App.W)}${btn('setup', 'Create my farm', { c: 'full' })}<div style="height:12px"></div>${btn('restoreFile', 'Restore from a backup', { c: 'alt full' })}</div>`;
  },
  W: [['farm', 'Farm name'], ['location', 'Town or district', 'text', { half: 1 }], ['area', 'Measure land in', 'select', { half: 1, opts: [['acre', 'Acres'], ['ha', 'Hectares']] }], ['name', 'Your name (owner)'], ['pin', 'Choose a PIN', 'pin', { half: 1, ph: '4 to 6 digits' }], ['pin2', 'Repeat the PIN', 'pin', { half: 1 }]],
  lock() {
    App.locked = true; Core.user = null; App.closeAll(); App.pin = '';
    const us = DB.q("SELECT id, name FROM users WHERE active=1 ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, name");
    if (!us.some(u => u.id === App.uid)) App.uid = us[0].id;
    $('#app').innerHTML = `<div class="lock"><h1>${h(Core.get('farm'))}</h1>${chips('who', us.map(u => [String(u.id), u.name]), String(App.uid))}<div class="dots" aria-hidden="true"></div><div class="pin" role="alert"></div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="key" data-v="${n}">${n}</button>`).join('')}<button class="t" data-a="key" data-v="del">Delete</button><button data-a="key" data-v="0">0</button><button class="t go" data-a="key" data-v="ok">Sign in</button></div><button data-a="forgot" style="margin:16px auto 0;padding:12px;color:#C3D0C6">Forgot the owner PIN?</button></div>`;
    App.dots();
  },
  dots(m = '') { $('.dots').innerHTML = Array.from({ length: Math.max(4, App.pin.length) }, (_, i) => `<i class="${i < App.pin.length ? 'on' : ''}"></i>`).join(''); $('.pin').textContent = m; },
  enter() {
    App.locked = false; App.stack = [{ v: 'home' }]; App.render();
    const n = `auto-${today()}.json`;
    setTimeout(() => { try { if (!JSON.parse(NB.backupList()).includes(n)) chk(NB.backupWrite(n, Core.dump())); } catch (e) { App.toast('Automatic copy failed: ' + e.message); } }, 800);
  }
};

const period = c => { const t = today(), m = t.slice(0, 7), y = t.slice(0, 4); if (c.k === 'custom') return [c.a, c.b]; const lm = addDays(m + '-01', -1); return { month: [m + '-01', t], last: [lm.slice(0, 7) + '-01', lm], year: [y + '-01-01', t], lyear: [`${y - 1}-01-01`, `${y - 1}-12-31`], all: ['0000-01-01', '9999-12-31'] }[c.k]; };
const PCH = [['month', 'This month'], ['last', 'Last month'], ['year', 'This year'], ['lyear', 'Last year'], ['all', 'All time'], ['custom', 'Choose dates']];
const inUse = b => window.WEB ? 'browser' : 'phone';

const dayList = L => { let d = '', o = ''; for (const x of L) { if (x.date !== d) { if (d) o += '</div>'; d = x.date; o += `<div class="day">${d === today() ? 'Today' : niceDate(d)}</div><div class="list">`; } o += item('rec', `${x.t}|${x.id}`, h(x.title), h(x.sub), x.right ? `${x.right}` : ''); } return o + (d ? '</div>' : ''); };
const cycRow = c => item('go', 'cycle|' + c.id, h(c.name), h([c.season, Core.area(c.area)].filter(Boolean).join(', ')), `<span class="small ${c.state === 'growing' && c.span && c.day > c.span ? 'b' : 'muted'}">${h(stage(c))}</span>`);
const taskRow = d => { const n = daysTo(d.date), c = d.cycle_id && Core.cycle(d.cycle_id); return `<div><button class="ib tk" data-a="doneTask" data-v="${d.id}" aria-label="Mark ${h(d.type)} as done">${ic('tick')}</button><button class="g" data-a="rec" data-v="diary|${d.id}"><div class="b">${h(d.type)}</div><div>${h([c ? c.name : 'Whole farm', d.note].filter(Boolean).join(', '))}</div></button><div class="r small ${n < 0 ? 'red b' : 'muted'}">${n < 0 ? `${-n} day${n === -1 ? '' : 's'} late` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : niceDate(d.date).replace(/ \d{4}$/, '')}</div></div>`; };

const Views = {
  home: { f() {
    const m = Core.can('money'), plots = Core.plots(), open = Core.cycles('c.closed IS NULL'), notes = [], tasks = Core.tasks(), soon = tasks.filter(t => daysTo(t.date) <= 7), farms = Core.farms();
    if (Core.get('example') === '1') notes.push(['', 'clearExample', '', 'These are example records', 'Tap to clear them and start your own']);
    for (const c of open) if (c.state === 'growing' && c.span && c.day >= c.span) notes.push(['', 'go', 'cycle|' + c.id, `${h(c.name)}: harvest due`, `Expected ${niceDate(c.due)}`]);
    for (const c of open) { const w = Core.waiting(c.id, today()); if (w) notes.push(['bad', 'go', 'cycle|' + c.id, `${h(c.name)}: do not harvest yet`, `${h(w.name)} used ${niceDate(w.date)}. Wait until ${niceDate(w.until)}`]); }
    const inp = Core.inputs(), low = inp.filter(i => i.min > 0 && i.stock <= i.min), old = DB.val("SELECT COUNT(*) FROM (SELECT p.expiry, p.qty-COALESCE((SELECT SUM(qty) FROM use_lots l WHERE l.purchase_id=p.id),0) lft FROM purchases p WHERE expiry<>'' AND expiry<?) WHERE lft>0.0005", today());
    if (low.length) notes.push(['', 'go', 'store', low.length === 1 ? `${h(low[0].name)} is running low` : `${low.length} inputs are running low`, low.length === 1 ? `${units(low[0].stock, low[0].unit)} left` : 'See the input store']);
    if (old) notes.push(['bad', 'go', 'store', `${old} expired input${old > 1 ? 's' : ''} in the store`, 'Record what you throw away as lost']);
    const lb = Core.get('last_backup'), bd = lb ? -daysTo(lb) : null; if (Core.can('*') && Core.get('example') !== '1' && open.length && (bd === null || bd >= 7)) notes.push(['', 'go', 'backup', bd === null ? `No backup saved outside this ${inUse()}` : `Last backup was ${bd} days ago`, window.WEB ? 'Clearing the browser data would erase your records' : 'A lost phone means lost records']);
    const y = today().slice(0, 4), p = m && Core.pnl(y + '-01-01', today()), ow = m && Core.owing();
    const land = farms.map(f => { const P = plots.filter(x => x.farm_id === f.id); return P.length ? `${farms.length > 1 ? `<h2>${h(f.name)}</h2>` : ''}<div class="land">${P.map(x => { const cs = open.filter(c => c.plot_id === x.id).reverse(), a = cs.length === 1 ? ['go', 'cycle|' + cs[0].id] : cs.length ? ['go', 'plot|' + x.id] : m ? ['startCrop', x.id] : ['go', 'plot|' + x.id]; return `<button class="plot" data-a="${a[0]}" data-v="${a[1]}"><span class="art">${(cs.length ? cs : [null]).map(field).join('')}</span><span class="t"><b>${h(x.name)}</b><span>${cs.length ? cs.map(c => `${h(c.crop)}, ${h(stage(c).replace(/^\w/, k => k.toLowerCase()))}`).join('<br>') : `No crop, ${Core.area(x.area)}`}</span></span></button>`; }).join('')}</div>` : ''; }).join('');
    return { title: Core.get('farm'), body: `${plots.length ? land : m ? empty('Start with your land', 'Add each piece of land you farm and its size. Yields and costs are worked out from it.', btn('editPlot', 'Add the first plot', { c: 'full' }) + (Core.can('*') && !Core.hasRecords() ? btn('example', 'Try it with example records', { c: 'alt full' }) : '')) : empty('No plots yet', 'The farm manager adds the plots and crops.')}
      ${notes.map(n => `<button class="notice ${n[0]}" data-a="${n[1]}" data-v="${n[2]}"><span class="g"><span class="b">${n[3]}</span><br><span class="small">${n[4]}</span></span>${ic('next')}</button>`).join('')}
      ${soon.length ? `<h2>Work to do this week</h2><div class="list">${soon.slice(0, 6).map(taskRow).join('')}</div>` : ''}
      ${p && (p.sales || p.cost) ? `<h2>This year so far</h2>${kv('Sales', money(p.sales))}${kv('Costs', money(p.cost))}${kv(p.net < 0 ? 'Loss' : 'Profit', `<span class="${p.net < 0 ? 'red' : ''}">${money(p.net)}</span>`, 'sum')}${open.length ? '<p class="muted small">Costs of crops still growing are included before their sales come in.</p>' : ''}` : ''}
      ${ow && (ow.buyer || ow.worker || ow.supplier) ? `<h2>Money still to settle</h2><div class="list">${[['buyer', 'Buyers owe you'], ['worker', 'You owe workers'], ['supplier', 'You owe suppliers']].filter(x => ow[x[0]]).map(([k, t]) => item('go', 'people|' + k, t, '', `<b>${money(ow[k])}</b>`)).join('')}</div>` : ''}` };
  } },

  crops: { f(c) {
    c.f = c.f || 'open'; const L = Core.cycles(c.f === 'open' ? 'c.closed IS NULL' : 'c.closed IS NOT NULL'), any = Core.plots().length;
    return { title: 'Crops', tools: Core.can('money') ? `<button class="ib" data-a="startCrop" aria-label="Start a new crop">${ic('record')}</button>` : '', body: `${chips('cf', [['open', 'Growing now'], ['closed', 'Finished']], c.f)}${L.length ? `<div class="list">${L.map(cycRow).join('')}</div>` : c.f === 'open' ? empty('No crop is open', 'A crop here is one planting on one plot, from land preparation to the last harvest.', Core.can('money') ? btn('startCrop', any ? 'Start a crop' : 'Add a plot first', { c: 'full' }) : '') : empty('No finished crops', 'When a crop is over, open it and tap Close this crop.')}${c.f === 'open' && L.length && Core.can('money') ? `<div class="btns">${btn('startCrop', 'Start a new crop', { c: 'alt' })}</div>` : ''}` };
  } },

  cycle: { f(v) {
    const x = Core.stat(v.p), c = x.c, m = Core.can('money'), u = c.unit, L = Core.records({ cycle: c.id }), tasks = L.filter(r => r.t === 'diary' && !r.r.done).reverse(), done = L.filter(r => !(r.t === 'diary' && !r.r.done)), w = Core.waiting(c.id, today()), parts = [['Farm inputs', x.inputs], ['Labour', x.labour], ['Other costs', x.other], ['Share of whole-farm costs', x.shared]], n = v.n || 25;
    const cover = x.net < 0 && x.left > 0 ? Math.ceil(-x.net / x.left) : 0;
    return { title: c.name, tools: m ? `<button class="ib" data-a="editCycle" data-v="${c.id}" aria-label="Edit this crop">${ic('edit')}</button>` : '', body: `<div class="fieldtop">${field(c)}</div>
      <p style="margin-top:12px"><span class="b">${h(stage(c))}</span>${c.state === 'growing' && c.due && c.day <= c.span ? `, harvest expected ${niceDate(c.due)}` : ''}</p><p class="muted">${h([c.season, c.variety, Core.area(c.area)].filter(Boolean).join(', '))}</p>
      ${w ? `<div class="notice bad"><span class="g"><span class="b">Do not harvest until ${niceDate(w.until)}</span><br><span class="small">${h(w.name)} was used on ${niceDate(w.date)} with a ${w.phi}-day wait</span></span></div>` : ''}
      ${c.closed ? '' : `<div class="btns">${btn('recordFor', 'Record something', { v: c.id, icon: 'record' })}</div>`}
      ${m ? `<h2>${x.rev ? (x.net < 0 ? 'Loss so far' : c.closed && !x.left ? 'Profit' : 'Profit so far') : 'Spent so far'}</h2><div class="fig ${x.rev && x.net < 0 ? 'red' : ''}">${money(x.rev ? Math.abs(x.net) : x.cost)}</div>
        ${x.rev ? `<p class="muted">${money(x.rev)} sales less ${money(x.cost)} costs</p>` : ''}
        ${x.cost ? `<div class="split" role="img" aria-label="Costs by type">${parts.map(([, a], i) => a > 0 ? `<i class="c${i}" style="flex:${a} 1 0"></i>` : '').join('')}</div>${parts.map(([t, a], i) => a ? kv(`<i class="sw c${i}"></i>${t}`, money(a)) : '').join('')}${kv('Total costs', money(x.cost), 'sum')}${kv(`Cost per ${Core.areaU()}`, money(Core.perArea(x.cost / c.area)))}` : ''}` : ''}
      <h2>Harvest</h2>${x.qty ? `<div class="facts"><div><b>${units(x.qty, u)}</b><span>${num(x.kg, 0)} kg harvested</span></div><div><b>${num(Core.perArea(x.perAcre), 0)} kg</b><span>per ${Core.areaU()}, or ${num(x.tha)} tonnes per hectare</span></div>${c.target ? `<div><b>${Math.round(x.qty / c.target * 100)}%</b><span>of the ${units(c.target, u)} target</span></div>` : ''}${m && x.unitCost ? `<div><b>${money(x.unitCost)}</b><span>cost of producing one ${h(u.toLowerCase())}</span></div>` : ''}<div><b>${units(x.left, u)}</b><span>still in store${m && x.left && x.leftValue ? `, worth about ${round0(x.leftValue)} at your expected price` : ''}</span></div></div>
        ${m && cover ? `<p style="margin-top:12px">Sell what is left at ${money(cover)} per ${h(u.toLowerCase())} or more to cover all costs.</p>` : ''}`
        : `<p class="muted">Nothing harvested yet.${c.target ? ` Target ${units(c.target, u)}, ${num(Core.perArea(c.target * c.kg / c.area), 0)} kg per ${Core.areaU()}.` : ''}${m && c.target && x.cost ? ` At the target, each ${h(u.toLowerCase())} has cost ${money(x.cost / c.target)} so far.` : ''}</p>`}
      ${tasks.length ? `<h2>Work to do</h2><div class="list">${tasks.map(t => taskRow(t.r)).join('')}</div>` : ''}
      <h2>Records</h2>${done.length ? dayList(done.slice(0, n)) + (done.length > n ? `<div class="btns">${btn('moreRecs', 'Show older records', { c: 'alt' })}</div>` : '') : '<p class="muted">Nothing recorded yet.</p>'}
      ${m ? `<div class="btns" style="margin-top:28px">${btn('go', 'Crop statement', { v: 'report|cycle:' + c.id, c: 'alt' })}${c.closed ? btn('reopen', 'Reopen this crop', { v: c.id, c: 'alt' }) : btn('closeCycle', 'Close this crop', { v: c.id, c: 'alt' })}</div>${Core.can('*') && !L.length ? btn('delCycle', 'Delete this crop', { v: c.id, c: 'danger full' }) : ''}` : ''}` };
  } },

  record: { f() { return { title: 'Record', body: A.recTiles('') }; } },

  store: { f(c) {
    c.t = c.t || 'inputs'; const m = Core.can('money'); let b;
    if (c.t === 'inputs') { const L = Core.inputs(); b = L.length ? `<div class="list">${L.map(i => item('go', 'input|' + i.id, h(i.name), h(i.cat || ''), `<b>${units(i.stock, i.unit)}</b>${i.min > 0 && i.stock <= i.min ? '<br><span class="tag warn">Low</span>' : ''}`)).join('')}</div>${m ? `<div class="btns">${btn('newRec', 'Record inputs bought', { v: 'purchases' })}${btn('editInput', 'Add a new input', { c: 'alt' })}</div>` : ''}` : empty('The store is empty', 'Seed, fertiliser, chemicals, sacks and fuel go here. Each use is charged to the crop it was used on.', m ? btn('editInput', 'Add the first input', { c: 'full' }) : ''); }
    else { const L = Core.cycles().map(x => ({ x, p: Core.produce(x.id) })).filter(o => o.p.left > 0); b = L.length ? `<div class="list">${L.map(({ x, p }) => item('go', 'cycle|' + x.id, h(x.name), h([x.season, `${units(p.harvested, x.unit)} harvested`].filter(Boolean).join(', ')), `<b>${units(p.left, x.unit)}</b>`)).join('')}</div><div class="btns">${m ? btn('newRec', 'Record a sale', { v: 'sales' }) : ''}${btn('newRec', 'Record produce used', { v: 'produce_out', c: 'alt' })}</div>` : empty('No produce in store', 'Harvests appear here until they are sold or used.'); }
    return { title: 'Store', body: chips('st', [['inputs', 'Farm inputs'], ['produce', 'Harvested produce']], c.t) + b };
  } },
  input: { f(c) {
    const i = Core.input(c.p), m = Core.can('money'), lots = Core.lots(i.id), L = Core.records({ input: i.id });
    return { title: i.name, tools: m ? `<button class="ib" data-a="editInput" data-v="${i.id}" aria-label="Edit">${ic('edit')}</button>` : '', body: `<div class="fig">${units(i.stock, i.unit)}</div><p class="muted">in the store${m && i.value ? `, bought for ${money(i.value)}` : ''}</p>${i.phi ? `<p style="margin-top:8px">Wait ${units(i.phi, 'day')} between using this and harvesting.</p>` : ''}
      <div class="btns">${m ? btn('newRec', 'Bought more', { v: 'purchases|input_id=' + i.id }) : ''}${btn('newRec', 'Used or lost', { v: 'uses|input_id=' + i.id, c: 'alt', dis: !i.stock })}</div>
      ${lots.some(l => l.expiry) ? `<h2>Expiry dates</h2><div class="list">${lots.filter(l => l.expiry).map(l => { const n = daysTo(l.expiry); return `<div><div class="g"><div>${units(l.lft, i.unit)}</div></div><div class="r">${niceDate(l.expiry)}${n < 0 ? ' <span class="tag bad">Expired</span>' : n <= 60 ? ' <span class="tag warn">Soon</span>' : ''}</div></div>`; }).join('')}</div>` : ''}
      <h2>Records</h2>${L.length ? dayList(L.slice(0, 100)) : '<p class="muted">Nothing recorded yet.</p>'}` };
  } },

  reports: { f() {
    const s = Core.stats().filter(x => x.rev || x.c.closed).slice(0, 8), mx = Math.max(1, ...s.map(x => Math.abs(x.net))), neg = s.some(x => x.net < 0), z = neg ? 50 : 0, k = neg ? 50 : 100;
    return { title: 'Reports', body: `${s.length ? `<h2>Profit by crop</h2>${s.map(x => `<button class="pbar" data-a="go" data-v="cycle|${x.c.id}"><span class="h"><span>${h(x.c.full)}</span><b class="${x.net < 0 ? 'red' : ''}">${money(x.net)}</b></span><span class="bar" aria-hidden="true"><i class="${x.net < 0 ? 'dn' : 'up'}" style="${x.net < 0 ? 'right' : 'left'}:${z}%;width:${Math.max(.5, Math.abs(x.net) / mx * k)}%"></i>${neg ? '<u style="left:50%"></u>' : ''}</span></button>`).join('')}<p class="muted small" style="margin-top:8px">Crops with sales, or finished. Shared farm costs are included.</p><h2>All reports</h2>` : ''}<div class="list">${Object.entries(Core.reports).map(([k, r]) => item('go', 'report|' + k, r.name, '', ic('next'))).join('')}</div>` };
  } },
  report: { f(c) {
    const cyc = /^cycle:(\d+)$/.exec(c.p), d = cyc ? { name: `Statement, ${Core.cycle(+cyc[1]).full}`, f: () => Core.cycleReport(+cyc[1]) } : Core.reports[c.p]; c.k = c.k || 'year';
    const [a, b] = d.range ? period(c) : [], r = c.r = d.f(a, b); c.title = d.name; c.sub = !d.range ? `As at ${niceDate(today())}` : c.k === 'all' ? `All records to ${niceDate(today())}` : `${niceDate(a)} to ${niceDate(b)}`;
    const t = sums(r), cl = i => 'mipq'.includes(r.cols[i][1]) ? 'n' : r.cols[i][1] === 'd' ? 'd' : '';
    return { title: cyc ? 'Crop statement' : d.name, body: `${d.range ? chips('per', PCH, c.k) : ''}<p class="muted small" style="margin-bottom:12px">${cyc ? h(Core.cycle(+cyc[1]).full) + '. ' : ''}${c.sub}${r.cols.some(x => x[1] === 'm') ? ', in GH₵' : ''}</p>${r.rows.length ? `<div class="tbl"><table><tr>${r.cols.map((x, i) => `<th class="${cl(i)}">${x[0]}</th>`).join('')}</tr>${r.rows.map((w, k) => `<tr class="${(r.strong || []).includes(k) ? 's' : ''}">${w.map((v, i) => `<td class="${cl(i)}">${h(cell(v, r.cols[i][1]))}</td>`).join('')}</tr>`).join('')}${t ? `<tr class="s">${t.map((v, i) => `<td class="${cl(i)}">${i ? h(cell(v, r.cols[i][1])) : v}</td>`).join('')}</tr>` : ''}</table></div>${r.note ? `<p class="muted small" style="margin-top:10px">${h(r.note)}</p>` : ''}<div class="btns">${btn('repPdf', 'Share PDF')}${btn('repXls', 'Share Excel', { c: 'alt' })}${btn('repPrint', 'Print', { c: 'alt' })}</div>` : empty('Nothing to report', d.range ? 'Try another period.' : 'Record some farm work first.')}` };
  } },

  more: { f() {
    const m = Core.can('money'), o = Core.can('*'), S = [['store', 'Store', 'Farm inputs and harvested produce'], ['farms', 'Farms and plots', 'Land, size and ownership'], ['log', 'All records', 'Find, correct or delete any record'], ['diary', 'Field diary and planned work', 'Notes, pests, rain, jobs to do'], ...(m ? [['people|worker', 'Workers', 'Daily rates and wages owed'], ['people|buyer', 'Buyers', 'Who still owes you'], ['people|supplier', 'Suppliers', 'What you still owe'], ['croplist', 'Crop list', 'Harvest units and weights']] : []), ...(o ? [['users', 'App users', 'PINs and what each person can see'], ['settings', 'Settings', 'Farm details, acres or hectares'], ['backup', 'Backup', 'Save or restore all records'], ['audit', 'Activity log', 'Who recorded what, and when']] : [])];
    return { title: 'More', body: `<div class="list" style="border-top:0">${S.map(([v, t, s]) => item('go', v, t, s, ic('next'))).join('')}</div><div class="btns">${btn('lock', `Lock, signed in as ${Core.user.name}`, { c: 'alt', icon: 'lock' })}</div>` };
  } },
  farms: { f() {
    const m = Core.can('money'), P = Core.plots(), F = Core.farms();
    return { title: 'Farms and plots', body: F.map(f => `<h2>${h(f.name)}</h2><p class="muted">${h([f.location, f.plots ? `${Core.area(f.area)} in ${f.plots} plot${f.plots > 1 ? 's' : ''}` : 'No plots yet'].filter(Boolean).join(', '))}</p><div class="list" style="margin-top:8px">${P.filter(p => p.farm_id === f.id).map(p => item('go', 'plot|' + p.id, h(p.name), h(p.tenure || ''), Core.area(p.area))).join('')}</div>${m ? `<div class="btns">${btn('editPlot', 'Add a plot', { v: '0|' + f.id, c: 'alt' })}${btn('editFarm', 'Edit farm', { v: f.id, c: 'alt' })}</div>` : ''}`).join('') + (m ? `<h2>Another location</h2><div class="btns">${btn('editFarm', 'Add another farm', { c: 'alt' })}</div>` : '') };
  } },
  plot: { f(c) {
    const p = DB.one('SELECT p.*, f.name farm FROM plots p JOIN farms f ON f.id=p.farm_id WHERE p.id=?', c.p), m = Core.can('money'), L = Core.cycles('c.plot_id=?', p.id), used = L.filter(x => !x.closed).reduce((a, x) => a + x.area, 0);
    return { title: p.name, tools: m ? `<button class="ib" data-a="editPlot" data-v="${p.id}" aria-label="Edit this plot">${ic('edit')}</button>` : '', body: `<div class="fieldtop">${field(L.find(x => !x.closed) || null)}</div><p class="b" style="margin-top:12px">${Core.area(p.area)}</p><p class="muted">${h([p.farm, p.tenure].filter(Boolean).join(', '))}</p>${p.note ? `<p style="margin-top:8px">${h(p.note)}</p>` : ''}${used ? `<p style="margin-top:8px">${Core.area(used)} planted now${used > p.area * 1.005 ? ', mixed on the same land' : ''}</p>` : ''}${m ? `<div class="btns">${btn('startCrop', 'Start a crop here', { v: p.id })}</div>` : ''}<h2>Crops on this plot</h2>${L.length ? `<div class="list">${L.map(cycRow).join('')}</div>` : '<p class="muted">None yet.</p>'}` };
  } },
  people: { f(c) {
    const K = { worker: ['Workers', 'Add a worker', 'No workers yet', 'Add people or groups who work for you, with their daily rate.'], buyer: ['Buyers', 'Add a buyer', 'No buyers yet', 'Add buyers who take produce on credit.'], supplier: ['Suppliers', 'Add a supplier', 'No suppliers yet', 'Add shops you buy inputs from on credit.'] }[c.p], L = Core.parties(c.p), bal = p => !p.balance ? '' : `<b>${money(Math.abs(p.balance))}</b><br><span class="small muted">${c.p === 'buyer' ? (p.balance > 0 ? 'owes you' : 'paid ahead') : p.balance > 0 ? 'you owe' : 'paid ahead'}</span>`;
    return { title: K[0], tools: `<button class="ib" data-a="editParty" data-v="0|${c.p}" aria-label="${K[1]}">${ic('record')}</button>`, body: L.length ? `<div class="list" style="border-top:0">${L.map(p => item('go', 'person|' + p.id, h(p.name), h([p.type, p.rate ? `${money(p.rate)} a day` : '', p.phone].filter(Boolean).join(', ')), bal(p))).join('')}</div>` : empty(K[2], K[3], btn('editParty', K[1], { v: '0|' + c.p, c: 'full' })) };
  } },
  person: { f(c) {
    const p = Core.party(c.p), L = Core.records({ party: p.id }), buyer = p.kind === 'buyer', b = p.balance;
    return { title: p.name, tools: `<button class="ib" data-a="editParty" data-v="${p.id}" aria-label="Edit">${ic('edit')}</button>`, body: `<p class="muted">${b === 0 ? 'Nothing owed' : buyer ? (b > 0 ? 'Owes you' : 'Paid ahead') : b > 0 ? 'You owe' : 'Paid ahead'}</p><div class="fig">${money(Math.abs(b))}</div><p class="muted" style="margin-top:6px">${h([p.type, p.rate ? `${money(p.rate)} a day` : '', p.note].filter(Boolean).join(', '))}</p>${p.phone ? `<p><a href="tel:${h(p.phone)}" style="color:var(--leaf);font-weight:650;display:inline-block;padding:10px 0">Call ${h(p.phone)}</a></p>` : ''}<div class="btns">${btn('newRec', buyer ? 'Money received' : 'Pay', { v: `payments|party_id=${p.id}` })}</div><h2>Records</h2>${L.length ? dayList(L) : '<p class="muted">Nothing recorded yet.</p>'}` };
  } },
  croplist: { f() { return { title: 'Crop list', tools: `<button class="ib" data-a="editCrop" aria-label="Add a crop">${ic('record')}</button>`, body: `<p class="muted">Weights start from the units used in Ghana's national farm survey. Bags and crates differ from place to place, so weigh a few of yours and change the figure.</p><div class="list" style="margin-top:12px">${Core.crops().map(r => item('editCrop', r.id, h(r.name), r.days ? `About ${r.days} days to harvest` : '', /^kg$/i.test(r.unit) ? 'kg' : `${h(r.unit)}, ${num(r.kg)} kg`)).join('')}</div>` }; } },
  diary: { f(c) {
    const T = Core.tasks(), L = Core.records({ types: ['diary'] }).filter(r => r.r.done);
    return { title: 'Field diary', body: `<div class="btns" style="margin-top:4px">${btn('newRec', 'Write a note', { v: 'diary' })}${btn('newRec', 'Plan work', { v: 'task', c: 'alt' })}</div>${T.length ? `<h2>Work to do</h2><div class="list">${T.map(taskRow).join('')}</div>` : ''}<h2>Notes</h2>${L.length ? dayList(L) : '<p class="muted">Write down pests, disease, rain and how the crop looks. It helps you compare seasons.</p>'}` };
  } },
  log: { f(c) {
    c.f = c.f || 'all'; c.n = c.n || 60; const m = Core.can('money'), L = Core.records({ types: c.f === 'all' ? null : [c.f], limit: c.n + 1 }).filter(r => !(r.t === 'diary' && !r.r.done));
    return { title: 'All records', body: chips('lf', [['all', 'All'], ['labour', 'Work'], ['uses', 'Inputs used'], ['harvests', 'Harvests'], ...(m ? [['sales', 'Sales'], ['expenses', 'Expenses'], ['purchases', 'Inputs bought']] : []), ['produce_out', 'Produce used'], ['diary', 'Notes']], c.f) + (L.length ? dayList(L.slice(0, c.n)) + (L.length > c.n ? `<div class="btns">${btn('moreLog', 'Show older records', { c: 'alt' })}</div>` : '') : empty('No records yet', 'Tap Record to add the first one.')) };
  } },
  users: { f() { return { title: 'App users', tools: `<button class="ib" data-a="editUser" aria-label="Add a user">${ic('record')}</button>`, body: `<div class="list" style="border-top:0">${DB.q('SELECT * FROM users ORDER BY active DESC, name').map(u => item('editUser', u.id, h(u.name), `${ROLES[u.role].name}. ${ROLES[u.role].says}`, u.active ? '' : '<span class="tag">Off</span>')).join('')}</div><div class="btns">${btn('editUser', 'Add a user', { c: 'alt' })}</div>` }; } },
  settings: { f() { return { title: 'Settings', body: `<div class="list" style="border-top:0">${item('farmDetails', '', 'Farm business name', h(Core.get('farm')), ic('next'))}${item('areaUnit', '', 'Measure land in', Core.ha() ? 'Hectares' : 'Acres', ic('next'))}${item('recovery', '', 'New recovery code', 'Resets a forgotten owner PIN', ic('next'))}${Core.get('example') === '1' ? item('clearExample', '', 'Clear the example records', 'Start with your own', ic('next')) : ''}${item('about', '', 'About AgroTrack', 'How profit is worked out, sources', ic('next'))}</div>` }; } },
  backup: { f() { const a = JSON.parse(NB.backupList()), lb = Core.get('last_backup'); return { title: 'Backup', body: `<p>All records are stored ${window.WEB ? 'only in this browser, and clearing its data erases them' : 'only on this phone'}. Save a copy to Google Drive, a computer or a memory card at least once a week.</p><div style="margin-top:12px">${kv('Last saved copy', lb ? niceDate(lb) : 'Never')}</div><div class="btns">${btn('backupSave', 'Save a backup')}${btn('backupShare', 'Send to another app', { c: 'alt' })}</div><p class="muted small">The file holds names, phone numbers and money records. Keep it private.</p><h2>Restore</h2><p class="muted">Replaces everything in the app with the records in the backup.</p><div class="btns">${btn('restoreFile', 'Choose a backup file', { c: 'alt' })}</div>${a.length ? `<h2>Daily copies on this ${inUse()}</h2><div class="list">${a.map(n => item('restoreAuto', n, niceDate(n.slice(5, 15)) + (/before/.test(n) ? ', before a restore' : ''), '', 'Restore')).join('')}</div>` : ''}` }; } },
  audit: { f(c) { c.n = c.n || 200; const L = DB.q('SELECT a.*, u.name FROM audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT ?', c.n); return { title: 'Activity log', body: `<div class="list" style="border-top:0">${L.map(a => `<div><div class="g"><div class="b">${h(a.action)}</div><div>${h([a.detail, a.name, `${niceDate(a.ts)} ${a.ts.slice(11, 16)}`].filter(Boolean).join(', '))}</div></div></div>`).join('')}</div>${L.length === c.n ? `<div class="btns">${btn('moreLog', 'Show older', { c: 'alt' })}</div>` : ''}` }; } }
};
const fname = (t, x) => `${t} ${today()}.${x}`.replace(/[^\w .-]/g, '');

/* ---------- entry forms, one for each kind of record; r is the record being corrected ---------- */
const crops4 = (r, all) => { const L = Core.cycles('c.closed IS NULL OR c.id=?', r.cycle_id || 0).map(c => [c.id, c.full]); return [...(all && !r.id && !r.cycle_id && L.length > 1 ? [['?', 'Choose']] : []), ...(all ? [['', 'Whole farm (shared by all crops)']] : L.length > 1 && !r.cycle_id ? [['', 'Choose']] : []), ...L]; };
const cycDefault = r => { if (r.cycle_id || r.id) return r.cycle_id || ''; const L = Core.cycles('c.closed IS NULL'); return L.length === 1 ? L[0].id : L.length ? '?' : ''; };
const payOf = (t, r) => { const p = r.id && Core.paid(t, r.id); return { pay: r.id ? p?.method || '' : 'cash', paid: p && p.amount !== r.amount ? p.amount : '' }; };
const payFields = (t, r, label) => { const p = payOf(t, r); return [['pay', label, 'select', { half: 1, opts: PAY, v: p.pay }], ['paid', 'If only part, how much', 'money', { half: 1, v: p.paid, if: 'pay!=', ph: 'Leave empty if all' }]]; };
const person = (kind, r, o, extra = {}) => { if (o.party_id_new) o.party_id = Core.saveParty(0, { kind, name: o.party_id_new, ...extra }); delete o.party_id_new; return o; };
const people = (kind, r) => { const L = Core.parties(kind).map(p => [p.id, p.name]); if (r.party_id && !L.some(x => x[0] === r.party_id)) L.push([r.party_id, Core.party(r.party_id).name]); return L; };
const put = (t, fn) => (o, s) => DB.tx(() => fn(o, s));
const dateF = r => ['date', 'Date', 'date', { v: r.date || today() }], noteF = r => ['note', 'Note', 'text', { v: r.note }];

const Forms = {
  labour(r) {
    const m = Core.can('money'), wage = Object.fromEntries(Core.parties('worker').map(p => [p.id, p]));
    if (!m && !Object.keys(wage).length) return App.toast('Ask the manager to add the workers first');
    const fs = [dateF(r), ['cycle_id', 'Crop', 'select', { opts: crops4(r, 1), v: cycDefault(r) }], ['activity', 'Work done', 'combo', { opts: ACTIVITY, v: r.activity }], ['party_id', 'Who did it', 'person', { opts: people('worker', r), v: r.party_id }],
      ...(m ? [['basis', 'How they are paid', 'select', { opts: [['day', 'By the day'], ['job', 'One price for the job']], v: r.basis || 'day' }]] : []),
      ['people', 'People', 'int', { half: 1, v: r.people || 1, if: m ? 'basis=day' : '' }], ['days', 'Days each', 'num', { half: 1, v: r.days || 1, if: m ? 'basis=day' : '' }],
      ...(m ? [['rate', 'Pay per person per day', 'money', { v: r.rate, if: 'basis=day', hint: 'Leave empty for unpaid family work' }], ['amount', 'Agreed price', 'money', { v: r.basis === 'job' ? r.amount : '', if: 'basis=job' }], ...payFields('labour', r, 'Payment')] : []), noteF(r)];
    return App.form(r.id ? 'Correct work done' : 'Work done', fs, put('labour', o => { if (m) person('worker', r, o, { type: o.people > 1 ? 'Group' : 'Casual', rate: o.rate || 0 }); Core.work(r.id, { ...o, cycle_id: +o.cycle_id || null }); return 'Work saved'; }), {
      live: o => m && o.basis === 'day' && o.rate && o.people && o.days ? `Total ${money(o.people * o.days * o.rate)}` : '',
      onpick: (n, v, el) => { if (n === 'party_id' && m && wage[v]?.rate) $('[name=rate]', el).value = (wage[v].rate / 100).toFixed(2); }
    });
  },
  uses(r) {
    const L = Core.inputs().filter(i => i.stock > 0 || i.id === r.input_id); if (r.input_id && !L.some(i => i.id === r.input_id)) L.push(Core.input(r.input_id));
    if (!L.length) { App.toast(Core.can('money') ? 'The store is empty. Add what you bought first' : 'The store is empty. Ask the manager to add stock'); return Core.can('money') ? (Core.inputs().length ? Forms.purchases({}) : A.editInput('')) : null; }
    return App.form(r.id ? 'Correct input used' : 'Input used', [dateF(r), ['input_id', 'Input', 'select', { opts: [...(L.length > 1 && !r.input_id ? [['', 'Choose']] : []), ...L.map(i => [i.id, `${i.name} (${units(i.stock, i.unit)} in store)`])], v: r.input_id }], ['qty', 'Quantity', 'num', { v: r.qty }], ['type', 'What happened', 'select', { opts: [['use', 'Used on the farm'], ['loss', 'Lost, expired or spilt']], v: r.type || 'use' }], ['cycle_id', 'Crop', 'select', { opts: crops4(r, 1), v: cycDefault(r) }], noteF(r)],
      o => { Core.use(r.id, { ...o, input_id: +o.input_id, cycle_id: +o.cycle_id || null }); return 'Input saved'; }, { live: o => { const i = L.find(x => x.id === +o.input_id); return i && o.qty ? `${units(o.qty, i.unit)} of ${i.name}` : ''; } });
  },
  purchases(r) {
    const L = Core.inputs(); if (r.input_id && !L.some(i => i.id === r.input_id)) L.push(Core.input(r.input_id)); if (!L.length) return A.editInput('');
    return App.form(r.id ? 'Correct inputs bought' : 'Inputs bought', [dateF(r), ['input_id', 'Input', 'select', { opts: [...(L.length > 1 && !r.input_id ? [['', 'Choose']] : []), ...L.map(i => [i.id, `${i.name} (${i.unit.toLowerCase()})`])], v: r.input_id }], ...(r.id ? [] : [['x', `<div style="margin:-6px 0 16px">${btn('newInput', 'Not listed? Add a new input', { c: 'alt full' })}</div>`, 'html']]),
      ['qty', 'Quantity', 'num', { half: 1, v: r.qty }], ['amount', 'Total cost', 'money', { half: 1, v: r.amount }], ['opening', 'I already had this before using AgroTrack', 'check', { v: r.opening }],
      ['party_id', 'Supplier', 'person', { opts: people('supplier', r), v: r.party_id, none: 'No name needed', if: 'opening=' }], ['x2', '<div class="two" style="align-items:start">' + payFields('purchases', r, 'Payment').map(App.field).join('') + '</div>', 'html', { if: 'opening=' }], ['expiry', 'Expiry date, if any', 'date', { v: r.expiry }], noteF(r)],
      put('purchases', (o, s) => { const e = App.read(s.el, payFields('purchases', r, 'Payment')); person('supplier', r, o); Core.buy(r.id, { ...o, ...(o.opening ? { pay: '', paid: null } : e), input_id: +o.input_id, opening: o.opening ? 1 : 0 }); return 'Inputs saved'; }),
      { live: o => { const i = L.find(x => x.id === +o.input_id); return i && o.qty && o.amount ? `${money(o.amount / o.qty)} per ${i.unit.toLowerCase()}` : ''; } });
  },
  harvests(r) {
    const O = crops4(r); if (!O.length) return App.toast('Start a crop first'); let sure = false; const lab = (v, el) => { const c = +v && Core.cycle(+v); $('[data-l=qty]', el).textContent = c ? `Quantity (${units(2, c.unit).replace(/^2 /, '')})` : 'Quantity'; };
    const s = App.form(r.id ? 'Correct harvest' : 'Harvest', [dateF(r), ['cycle_id', 'Crop', 'select', { opts: O, v: cycDefault(r) }], ['qty', 'Quantity', 'num', { v: r.qty }], noteF(r)], (o, s) => {
      o.cycle_id = +o.cycle_id; const w = o.cycle_id && Core.waiting(o.cycle_id, o.date);
      if (w && !sure) { sure = true; $('footer .btn', s.el).textContent = 'Save anyway'; fail(`${w.name} was used on ${niceDate(w.date)}. Its wait period ends on ${niceDate(w.until)}, so produce picked before then may not be safe to eat or sell.`); }
      Core.harvest(r.id, o); if (w) Core.log('Harvest inside the chemical wait period', `${Core.cycle(o.cycle_id).name}, ${w.name}`); return 'Harvest saved';
    }, { live: o => { const c = +o.cycle_id && Core.cycle(+o.cycle_id); return c && o.qty ? `${units(o.qty, c.unit)}, about ${num(o.qty * c.kg, 0)} kg` : ''; }, onpick: (n, v, el) => n === 'cycle_id' && lab(v, el) }); lab($('[name=cycle_id]', s.el).value, s.el); return s;
  },
  stocked(r, t) { return Core.cycles().map(c => ({ c, p: Core.produce(c.id, r.id ? [t, r.id] : null) })).filter(x => x.p.left > 0 || x.c.id === r.cycle_id); },
  sales(r) {
    const L = Forms.stocked(r, 'sales'); if (!L.length) return App.toast('No harvested produce in store. Record the harvest first'); const by = v => L.find(x => x.c.id === +v);
    const lab = (v, el) => { const x = by(v); $('[data-l=qty]', el).textContent = x ? `Quantity (${num(x.p.left)} in store)` : 'Quantity'; $('[data-l=price]', el).textContent = x ? `Price for one ${x.c.unit.toLowerCase()}` : 'Price for one'; };
    const s = App.form(r.id ? 'Correct sale' : 'Sale', [dateF(r), ['cycle_id', 'Crop', 'select', { opts: [...(L.length > 1 && !r.cycle_id ? [['', 'Choose']] : []), ...L.map(({ c }) => [c.id, c.full])], v: r.cycle_id }], ['how', 'Price agreed', 'select', { opts: [['each', 'Per bag, crate or kg'], ['all', 'One price for everything']], v: r.id ? 'all' : 'each' }], ['qty', 'Quantity', 'num', { half: 1, v: r.qty }], ['price', 'Price for one', 'money', { half: 1, if: 'how=each' }], ['total', 'Total price', 'money', { half: 1, v: r.amount, if: 'how=all' }],
      ['party_id', 'Buyer', 'person', { opts: people('buyer', r), v: r.party_id, none: 'No name needed' }], ...payFields('sales', r, 'Payment'), noteF(r)],
      put('sales', o => { const { how, price, total, ...x } = o; person('buyer', r, x); Core.sell(r.id, { ...x, cycle_id: +x.cycle_id, amount: how === 'all' ? total : Math.round((o.qty || 0) * (price || 0)) }); return 'Sale saved'; }),
      { live: o => o.how === 'each' && o.qty && o.price ? `Total ${money(o.qty * o.price)}` : '', onpick: (n, v, el) => n === 'cycle_id' && lab(v, el) }); lab($('[name=cycle_id]', s.el).value, s.el); return s;
  },
  produce_out(r) {
    const L = Forms.stocked(r, 'produce_out'); if (!L.length) return App.toast('No harvested produce in store');
    return App.form(r.id ? 'Correct produce used' : 'Produce used or lost', [dateF(r), ['cycle_id', 'Crop', 'select', { opts: [...(L.length > 1 && !r.cycle_id ? [['', 'Choose']] : []), ...L.map(({ c, p }) => [c.id, `${c.full}, ${units(p.left, c.unit)}`])], v: r.cycle_id }], ['type', 'What happened to it', 'select', { opts: Object.entries(OUTS), v: r.type }], ['qty', 'Quantity', 'num', { v: r.qty }], noteF(r)], o => { Core.takeOut(r.id, { ...o, cycle_id: +o.cycle_id }); return 'Saved'; });
  },
  expenses: r => App.form(r.id ? 'Correct expense' : 'Expense', [dateF(r), ['cat', 'What for', 'combo', { opts: EXPENSE, v: r.cat, hint: 'Record wages under Work done, and seed or chemicals under Inputs bought.' }], ['amount', 'Amount', 'money', { half: 1, v: r.amount }], ['method', 'Paid by', 'select', { half: 1, opts: METHODS, v: r.method || 'cash' }], ['cycle_id', 'Crop', 'select', { opts: crops4(r, 1), v: cycDefault(r), hint: 'Whole-farm costs are shared among the open crops by area.' }], noteF(r)], o => { Core.spend(r.id, { ...o, cycle_id: +o.cycle_id || null }); return 'Expense saved'; }, { live: o => o.cat === CAPITAL ? 'Equipment lasts for years, so it is kept out of crop profit.' : '' }),
  diary: r => r.id && !r.done ? Forms.task(r) : App.form(r.id ? 'Correct note' : 'Field note', [dateF(r), ['cycle_id', 'Crop', 'select', { opts: crops4(r, 1), v: cycDefault(r) }], ['type', 'About', 'combo', { opts: NOTES, v: r.type }], ['note', 'What you saw', 'area', { v: r.note }]], o => { Core.note(r.id, { ...o, cycle_id: +o.cycle_id || null, done: 1 }); return 'Note saved'; }),
  task: r => App.form(r.id ? 'Change planned work' : 'Plan work', [['date', 'Day to do it', 'date', { v: r.date || addDays(today(), 1) }], ['cycle_id', 'Crop', 'select', { opts: crops4(r, 1), v: cycDefault(r) }], ['type', 'Work to do', 'combo', { opts: ACTIVITY, v: r.type }], ['note', 'Details', 'area', { v: r.note }]], o => { Core.note(r.id, { ...o, cycle_id: +o.cycle_id || null, done: 0 }); return 'Work planned'; }),
  payments(r) {
    const p = Core.party(+r.party_id), b = p.balance;
    return App.form(p.kind === 'buyer' ? 'Money received' : `Pay ${p.name}`, [dateF(r), ['amount', 'Amount', 'money', { half: 1, v: r.amount ?? (b > 0 ? b : '') }], ['method', 'Paid by', 'select', { half: 1, opts: METHODS, v: r.method || 'cash' }], noteF(r)], o => { Core.pay(r.id, { ...o, party_id: p.id }); return 'Payment saved'; }, { pre: `<p class="muted" style="margin-bottom:14px">${b > 0 ? `${p.kind === 'buyer' ? `${h(p.name)} owes you` : 'You owe'} ${money(b)}.` : 'Nothing is owed now. This will count as paid ahead.'}</p>` });
  }
};

const A = {
  back: () => App.back(), close: () => App.close(), tab: v => App.tab(v), lock: () => App.lock(),
  go: v => { const [n, p] = v.split('|'); App.go(n, p === undefined ? undefined : /^\d+$/.test(p) ? +p : p); },
  submit: () => App.sheet.submit(App.sheet),
  who(v) { App.uid = +v; App.lock(); },
  async key(v) { if (App.busy) return; if (v === 'del') App.pin = App.pin.slice(0, -1); else if (v !== 'ok') { if (App.pin.length < 6) App.pin += v; } else { App.busy = true; try { await Core.login(App.uid, App.pin); App.enter(); } catch (e) { App.pin = ''; App.dots(e.message); } finally { App.busy = false; } return; } App.dots(); },
  async setup() {
    try {
      const o = App.read($('.wizard'), App.W); if (!o.farm) fail('Enter the farm name.'); if (o.pin !== o.pin2) fail('The two PINs are different.');
      const id = await Core.saveUser(0, { name: o.name, role: 'owner', pin: o.pin, active: true });
      Core.set('farm', o.farm); Core.set('area', o.area); DB.ins('farms', { name: o.farm, location: o.location });
      await Core.login(id, o.pin); await A.code(() => App.enter());
    } catch (e) { $('.wizard .er').innerHTML = `<div class="err" role="alert">${h(e.message)}</div>`; $('.wizard .er').scrollIntoView({ block: 'center' }); }
  },
  async code(done) {
    const c = Core.rnd(4) + '-' + Core.rnd(4) + '-' + Core.rnd(4), salt = Core.rnd(16); Core.set('rec_salt', salt); Core.set('rec_hash', await Core.hash(c, salt)); Core.log('New recovery code');
    App.open({ title: 'Recovery code', body: () => `<p>Write this down and keep it somewhere safe, away from the phone. It is the only way to reset a forgotten owner PIN.</p><div class="code">${c}</div>`, foot: () => btn('submit', 'I have written it down', { c: 'full' }), submit: () => App.close(), onclose: () => done && done() });
  },
  recovery: () => App.confirm('New recovery code', 'The old code will stop working.', 'Make a new code', async () => { setTimeout(() => A.code(), 0); }),
  forgot: () => App.form('Reset owner PIN', [['code', 'Recovery code', 'text', { ph: 'XXXX-XXXX-XXXX' }], ['pin', 'New PIN', 'pin', { hint: '4 to 6 digits' }]], async o => {
    if (Date.now() < Core.until) fail('Too many wrong tries. Wait a minute.');
    if (await Core.hash(o.code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/(.{4})(?=.)/g, '$1-'), Core.get('rec_salt')) !== Core.get('rec_hash')) { if (++Core.tries >= 5) { Core.tries = 0; Core.until = Date.now() + 60000; } fail('That recovery code is not right.'); }
    const u = DB.one("SELECT * FROM users WHERE role='owner' AND active=1 ORDER BY id LIMIT 1"); Core.user = u;
    try { await Core.saveUser(u.id, { ...u, pin: o.pin, active: true }); } finally { Core.user = null; }
    App.uid = u.id; setTimeout(() => App.lock(), 0); return `PIN changed for ${u.name}`;
  }, { ok: 'Reset PIN' }),

  // recording
  recTiles(p) {
    const m = Core.can('money'), T = [['labour', 'Work done'], ['uses', 'Input used'], ['harvests', 'Harvest'], ...(m ? [['sales', 'Sale'], ['expenses', 'Expense'], ...(p ? [] : [['purchases', 'Inputs bought']])] : []), ['diary', 'Field note'], ['task', 'Plan work'], ['produce_out', 'Produce used or lost']];
    return `<div class="rec">${T.map(([k, t]) => `<button data-a="newRec" data-v="${k}${p ? '|cycle_id=' + p : ''}">${ic(k)}<span>${t}</span></button>`).join('')}${!p && m ? `<button data-a="pickPay">${ic('payments')}<span>Pay or receive a debt</span></button>` : ''}</div>`;
  },
  recordFor: v => App.open({ title: 'Record', body: () => `<p class="muted" style="margin-bottom:12px">${h(Core.cycle(+v).full)}</p>` + A.recTiles(v) }),
  newRec(v) { const [k, x] = v.split('|'), r = {}; if (x) { const [a, b] = x.split('='); r[a] = +b; } const s = App.sheet; if (s && s.title === 'Record') App.drop(s); return Forms[k](r); },
  pickPay() {
    const L = ['worker', 'supplier', 'buyer'].flatMap(k => Core.parties(k)).filter(p => p.balance > 0);
    App.open({ title: 'Pay or receive', body: () => L.length ? `<div class="list" style="border-top:0">${L.map(p => item('payPerson', p.id, h(p.name), p.kind === 'buyer' ? 'Owes you' : 'You owe', `<b>${money(p.balance)}</b>`)).join('')}</div>` : empty('Nothing is owed', 'To pay someone ahead, open them under More, Workers or Suppliers.') });
  },
  payPerson(v) { App.close(); Forms.payments({ party_id: +v }); },
  rec(v) {
    const [t, id] = v.split('|'), r = DB.one(`SELECT * FROM ${t} WHERE id=?`, +id), m = Core.can('money'), c = r.cycle_id && Core.cycle(r.cycle_id), i = r.input_id && Core.input(r.input_id), who = r.party_id && Core.party(r.party_id), by = r.user_id && DB.val('SELECT name FROM users WHERE id=?', r.user_id), pd = REF[t] && Core.paid(t, r.id), task = t === 'diary' && !r.done;
    const K = [['Date', niceDate(r.date)], i && ['Input', i.name], 'cycle_id' in r && ['Crop', c ? c.full : 'Whole farm'], r.activity && ['Work', r.activity], who && [{ worker: 'Worker', buyer: 'Buyer', supplier: 'Supplier' }[who.kind], who.name], r.cat && ['For', r.cat], t === 'diary' && ['About', r.type], t === 'uses' && ['What happened', r.type === 'loss' ? 'Lost, expired or spilt' : 'Used on the farm'], t === 'produce_out' && ['What happened', OUTS[r.type]], r.basis === 'day' && ['Time', `${units(r.people, 'person').replace('persons', 'people')}, ${units(r.days, 'day')} each`],
      r.qty && ['Quantity', units(r.qty, i ? i.unit : c.unit)], t === 'harvests' && ['Weight', `${num(r.qty * c.kg)} kg`], m && r.rate && ['Pay per day', money(r.rate)], m && t === 'sales' && ['Price for one', money(r.amount / r.qty)], m && r.amount != null && ['Amount', money(r.amount)], m && t === 'uses' && ['Cost', money(r.cost)], m && REF[t] && !r.opening && ['Paid that day', pd ? `${money(pd.amount)}, ${METHOD[pd.method].toLowerCase()}` : 'Not paid'], r.method && ['Paid by', METHOD[r.method]], r.expiry && ['Expires', niceDate(r.expiry)], r.note && ['Note', r.note], by && ['Recorded by', by]].filter(Boolean);
    App.open({ title: task ? 'Planned work' : REC[t].name, body: () => K.map(([a, b]) => kv(h(a), h(b))).join('') + `<div class="btns" style="margin-top:24px">${task ? btn('doneTask', 'Mark as done', { v: r.id }) : ''}${btn('editRec', 'Correct', { v, c: task ? 'alt' : '' })}${btn('delRec', 'Delete', { v, c: 'danger' })}</div>` });
  },
  editRec(v) { const [t, id] = v.split('|'); App.close(); return Forms[t](DB.one(`SELECT * FROM ${t} WHERE id=?`, +id)); },
  delRec(v) { const [t, id] = v.split('|'); App.confirm('Delete this record?', `This cannot be undone.${REF[t] && Core.paid(t, +id) ? ' The payment recorded with it is deleted too.' : ''}`, 'Delete', () => { Core.remove(t, +id); App.closeAll(); return 'Record deleted'; }, 1); },
  doneTask(v) { const r = DB.one('SELECT * FROM diary WHERE id=?', +v); App.closeAll(); Core.note(r.id, { date: today(), cycle_id: r.cycle_id, type: r.type, note: r.note, done: 1 }); App.toast(`${r.type} marked as done. Record the workers under Work done`); App.refresh(); },

  // land and crops
  editFarm(v) { const f = v ? DB.one('SELECT * FROM farms WHERE id=?', +v) : {}; App.form(v ? 'Edit farm' : 'Add a farm', [['name', 'Farm name', 'text', { v: f.name }], ['location', 'Town or district', 'text', { v: f.location }], ['note', 'Note', 'text', { v: f.note }]], o => { Core.saveFarm(f.id, o); return 'Farm saved'; }, { tools: v ? A.hideBtn('farms', v) : '' }); },
  editPlot(v) {
    const [id, fid] = String(v || '0').split('|').map(Number), p = id ? DB.one('SELECT * FROM plots WHERE id=?', id) : {}, F = Core.farms();
    App.form(id ? 'Edit plot' : 'Add a plot', [['name', 'Name of the plot', 'text', { v: p.name, ph: 'Block A, Riverside' }], ...(F.length > 1 ? [['farm_id', 'Farm', 'select', { opts: F.map(f => [f.id, f.name]), v: p.farm_id || fid }]] : []), ['area', `Size in ${Core.areaU()}s`, 'num', { half: 1, v: p.area ? Core.fromAcres(p.area) : '' }], ['tenure', 'Whose land', 'select', { half: 1, opts: TENURE.map(x => [x, x]), v: p.tenure }], ['note', 'Soil, water or directions', 'text', { v: p.note }]],
      o => { const same = p.area && o.area === r3(Core.fromAcres(p.area)); Core.savePlot(id, { ...o, farm_id: +o.farm_id || p.farm_id || F[0].id, area: same ? p.area : Core.toAcres(o.area || 0) }); return 'Plot saved'; }, { tools: id ? A.hideBtn('plots', id) : '' });
  },
  hideBtn: (t, id) => `<button class="ib red" data-a="hide" data-v="${t}|${id}" aria-label="Remove from list"><svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button>`,
  hide(v) { const [t, id] = v.split('|'); App.confirm('Remove from the list?', 'It will not appear in new records. Old records stay as they are.', 'Remove', () => { Core.hide(t, +id); App.closeAll(); const c = App.cur; if (['plot', 'input', 'person'].includes(c.v)) App.stack.pop(); return 'Removed'; }, 1); },
  startCrop(v) { if (!Core.plots().length) return A.editPlot(''); A.cycleForm({ plot_id: +v || undefined }); },
  editCycle: v => A.cycleForm(DB.one('SELECT * FROM cycles WHERE id=?', +v)),
  cycleForm(r) {
    const R = Core.crops(), P = Core.plots(), F = Core.farms(), crop = v => DB.one('SELECT * FROM crops WHERE id=?', +v), A2 = a => r3(Core.fromAcres(a)); if (r.crop_id && !R.some(x => x.id === r.crop_id)) R.push(crop(r.crop_id)); if (r.id && !P.some(x => x.id === r.plot_id)) P.push(DB.one('SELECT p.*, f.name farm FROM plots p JOIN farms f ON f.id=p.farm_id WHERE p.id=?', r.plot_id));
    const pid = r.plot_id || (P.length === 1 ? P[0].id : ''), due = el => { const c = crop($('[name=crop_id]', el).value), p = $('[name=planted]', el).value, d = $('[name=due]', el); if (c?.days && isDate(p) && (!d.value || d.dataset.auto)) { d.value = addDays(p, c.days); d.dataset.auto = 1; } };
    App.form(r.id ? 'Edit crop' : 'Start a crop', [['crop_id', 'Crop', 'select', { opts: [...(r.crop_id ? [] : [['', 'Choose']]), ...R.map(x => [x.id, x.name])], v: r.crop_id }], ...(r.id ? [] : [['x', `<div style="margin:-6px 0 16px">${btn('newCrop', 'Not listed? Add a new crop', { c: 'alt full' })}</div>`, 'html']]), ['variety', 'Variety', 'text', { half: 1, v: r.variety }], ['season', 'Season', 'text', { half: 1, v: r.season, ph: `Major ${today().slice(0, 4)}` }],
      ['plot_id', 'Plot', 'select', { half: 1, opts: [...(pid ? [] : [['', 'Choose']]), ...P.map(p => [p.id, F.length > 1 ? `${p.name}, ${p.farm}` : p.name])], v: pid }], ['area', `Area in ${Core.areaU()}s`, 'num', { half: 1, v: r.area ? A2(r.area) : pid ? A2(P.find(p => p.id === pid).area) : '' }],
      ['start', 'Work started', 'date', { half: 1, v: r.start || today() }], ['planted', 'Planting date', 'date', { half: 1, v: r.planted }], ['due', 'First harvest expected', 'date', { v: r.due, hint: 'Filled in from the crop list as a rough guide. Change it to suit your variety.' }],
      ['unit', 'Harvest measured in', 'combo', { half: 1, opts: HARVEST_UNITS, v: r.unit }], ['kg', 'kg in one', 'num', { half: 1, v: r.kg }], ['target', 'Harvest you aim for', 'num', { half: 1, v: r.target }], ['price', 'Price you expect for one', 'money', { half: 1, v: r.price }], ['note', 'Note', 'text', { v: r.note }]],
      o => { const same = r.area && o.area === A2(r.area), pl = P.find(p => p.id === +o.plot_id), full = pl && o.area === A2(pl.area); const id = Core.saveCycle(r.id, { ...o, crop_id: +o.crop_id, plot_id: +o.plot_id, planted: o.planted || null, due: o.due || null, area: same ? r.area : full ? pl.area : Core.toAcres(o.area || 0) }); if (!r.id) setTimeout(() => App.go('cycle', id), 0); return 'Crop saved'; },
      { onpick: (n, v, el) => { if (n === 'crop_id') { const c = crop(v); if (c) { const u = $('[name=unit]', el); if (![...u.options].some(x => x.value === c.unit)) u.add(new Option(c.unit, c.unit), 1); u.value = c.unit; $('[name=unit__o]', el).hidden = true; $('[name=kg]', el).value = c.kg; } due(el); } if (n === 'planted') due(el); if (n === 'due') delete $('[name=due]', el).dataset.auto; if (n === 'plot_id') { const p = P.find(x => x.id === +v); if (p) $('[name=area]', el).value = A2(p.area); } if (n === 'unit' && /^kg$/i.test(v)) $('[name=kg]', el).value = 1; if (n === 'unit' && /^tonnes$/i.test(v)) $('[name=kg]', el).value = 1000; } });
  },
  closeCycle(v) { const p = Core.produce(+v), c = Core.cycle(+v); App.form('Close this crop', [['date', 'Date it finished', 'date', { v: today() }]], o => { Core.closeCycle(+v, o.date); return 'Crop closed'; }, { ok: 'Close this crop', pre: `<p style="margin-bottom:14px">No more work or harvests can be added after this date, and it stops sharing whole-farm costs.${p.left > 0 ? ` The ${units(p.left, c.unit)} still in store can be sold later.` : ''}</p>` }); },
  reopen(v) { Core.reopen(+v); App.toast('Crop reopened'); App.refresh(); },
  delCycle: v => App.confirm('Delete this crop?', 'It has no records. This cannot be undone.', 'Delete', () => { Core.deleteCycle(+v); App.stack.pop(); return 'Crop deleted'; }, 1),
  editCrop(v, then) {
    const r = v ? DB.one('SELECT * FROM crops WHERE id=?', +v) : {};
    App.form(v ? 'Edit crop' : 'Add a crop', [['name', 'Crop', 'text', { v: r.name }], ['unit', 'Harvest measured in', 'combo', { half: 1, opts: HARVEST_UNITS, v: r.unit }], ['kg', 'kg in one', 'num', { half: 1, v: r.kg }], ['days', 'Days from planting to harvest', 'int', { v: r.days, hint: 'Leave empty for tree crops' }]], o => { const id = Core.saveCrop(r.id, o); if (then) setTimeout(() => then(id), 0); return 'Crop saved'; }, { pre: v ? '<p class="muted" style="margin-bottom:14px">Changes apply to crops you start from now on.</p>' : '', tools: v ? A.hideBtn('crops', v) : '' });
  },
  newCrop() { const s = App.sheet; A.editCrop('', id => { const c = DB.one('SELECT * FROM crops WHERE id=?', id), e = $('[name=crop_id]', s.el); e.add(new Option(c.name, c.id)); e.value = c.id; s.onpick('crop_id', c.id, s.el); }); },
  editInput(v, then) {
    const r = v ? DB.one('SELECT * FROM inputs WHERE id=?', +v) : {};
    App.form(v ? 'Edit input' : 'Add a new input', [['name', 'Name', 'text', { v: r.name, ph: 'As written on the label' }], ['cat', 'Type', 'select', { half: 1, opts: INPUT_CATS.map(x => [x, x]), v: r.cat }], ['unit', 'Counted in', 'combo', { half: 1, opts: INPUT_UNITS, v: r.unit }], ['min', 'Warn me when only this much is left', 'num', { v: r.min || '' }], ['phi', 'Days to wait before harvest', 'int', { v: r.phi, hint: 'For chemicals. Copy it from the label, where it may be called the pre-harvest interval.' }]],
      o => { const id = Core.saveInput(r.id, { ...o, min: o.min || 0 }); if (then) setTimeout(() => then(id), 0); else if (!v) setTimeout(() => Forms.purchases({ input_id: id }), 0); return 'Input saved'; }, { ok: v || then ? 'Save' : 'Save, then enter the quantity', tools: v ? A.hideBtn('inputs', v) : '' });
  },
  newInput() { const s = App.sheet; A.editInput('', id => { const i = Core.input(id), was = s; App.drop(was); Forms.purchases({ input_id: i.id }); }); },
  editParty(v) {
    const [id, k] = v.split('|'), r = +id ? DB.one('SELECT * FROM parties WHERE id=?', +id) : { kind: k }, w = r.kind === 'worker', N = { worker: 'worker', buyer: 'buyer', supplier: 'supplier' }[r.kind];
    App.form(+id ? `Edit ${N}` : `Add a ${N}`, [['name', w ? 'Name of the person or group' : 'Name', 'text', { v: r.name }], ['phone', 'Phone', 'tel', { v: r.phone }], ...(w ? [['type', 'Kind of worker', 'select', { half: 1, opts: ['Casual', 'Permanent', 'Group', 'Family'].map(x => [x, x]), v: r.type }], ['rate', 'Pay per day', 'money', { half: 1, v: r.rate }]] : []), ['note', 'Note', 'text', { v: r.note }]], o => { Core.saveParty(+id, { ...o, kind: r.kind }); return 'Saved'; }, { tools: +id ? A.hideBtn('parties', id) : '' });
  },
  editUser(v) {
    const u = v ? DB.one('SELECT * FROM users WHERE id=?', +v) : { active: 1, role: 'recorder' };
    App.form(v ? 'Edit user' : 'Add a user', [['name', 'Name', 'text', { v: u.name }], ['role', 'Role', 'select', { v: u.role, opts: Object.entries(ROLES).map(([k, r]) => [k, r.name]), hint: 'Field recorders add work, inputs used, harvests and notes, and see no money. Managers see everything except users, settings and backup.' }], ['pin', v ? 'New PIN' : 'PIN', 'pin', { hint: v ? 'Leave empty to keep the present PIN' : '4 to 6 digits' }], ...(v ? [['active', 'Can sign in', 'check', { v: u.active }]] : [])], async o => { await Core.saveUser(+v, { ...o, active: v ? o.active : true }); if (+v === Core.user.id) Core.user = DB.one('SELECT * FROM users WHERE id=?', +v); return 'User saved'; });
  },

  // lists
  cf(v) { App.cur.f = v; App.render(); }, st(v) { App.cur.t = v; App.render(); }, lf(v) { App.cur.f = v; App.cur.n = 60; App.render(); }, moreLog() { App.cur.n += 200; App.refresh(); }, moreRecs() { App.cur.n = (App.cur.n || 25) + 100; App.refresh(); },
  per(v) { const c = App.cur; if (v !== 'custom') { c.k = v; return App.render(); } const [a, b] = c.k === 'all' ? [today().slice(0, 4) + '-01-01', today()] : period(c); App.form('Choose dates', [['a', 'From', 'date', { v: a }], ['b', 'To', 'date', { v: b }]], o => { if (!isDate(o.a) || !isDate(o.b)) fail('Enter both dates.'); if (o.a > o.b) [o.a, o.b] = [o.b, o.a]; Object.assign(c, { k: 'custom', ...o }); }, { ok: 'Show report' }); },
  async repPdf() { const c = App.cur; App.toast('Making the PDF'); chk(NB.shareFile(fname(c.title, 'pdf'), await Files.report(c.r, c.title, c.sub))); },
  repXls() { const c = App.cur; chk(NB.shareFile(fname(c.title, 'xlsx'), Files.xlsx(c.r, c.title, c.sub))); },
  async repPrint() { const c = App.cur; NB.printPdf(c.title, await Files.report(c.r, c.title, c.sub)); },

  // settings and backup
  farmDetails: () => App.form('Farm business name', [['farm', 'Name on reports', 'text', { v: Core.get('farm') }]], o => { if (!o.farm) fail('Enter the farm name.'); Core.set('farm', o.farm); Core.log('Farm name changed', o.farm); return 'Name saved'; }),
  areaUnit: () => App.form('Measure land in', [['area', 'Unit', 'select', { opts: [['acre', 'Acres'], ['ha', 'Hectares']], v: Core.get('area', 'acre'), hint: 'Sizes already entered are converted for you.' }]], o => { Core.set('area', o.area); return 'Unit saved'; }),
  about: () => App.open({ title: 'About AgroTrack', body: () => `<p>AgroTrack 1.0.0</p><h2>How profit is worked out</h2><p>Profit is produce sold, less farm inputs used, labour and other costs. Work counts on the day it was done and inputs on the day they were used, even if not yet paid.</p><p style="margin-top:10px">Costs entered for the whole farm are divided by area among the crops open on that date. Equipment bought is listed apart and is not taken from profit.</p><p style="margin-top:10px">Produce eaten, given away or shared with a landowner counts in the yield but not as sales. Unsold produce is not counted as profit.</p><h2>Starting figures</h2><p>Weights of bags, crates and bunches come from the unit list of Ghana's national agricultural survey. Weights for sweet potato, okra, cabbage, pineapple, orange, oil palm, cashew, coconut and rubber, and all days to harvest, are rough guides. Set your own under More, Crop list.</p>` }),
  example() { Core.example(); App.toast('Example records added'); App.refresh(); },
  clearExample: () => App.confirm('Clear the example records?', 'This deletes every plot, crop, person and record in the app now, including any you added yourself. Your farm name, users and PINs stay.', 'Clear and start my own', () => { Core.clearExample(); App.stack = [{ v: 'home' }]; return 'Ready for your own records'; }, 1),
  backupSave() { App.saving = () => { Core.set('last_backup', today()); Core.log('Backup saved'); App.refresh(); }; NB.saveFile(`AgroTrack backup ${today()}.json`, b64text(Core.dump())); },
  backupShare() { chk(NB.shareFile(`AgroTrack backup ${today()}.json`, b64text(Core.dump()))); Core.set('last_backup', today()); Core.log('Backup shared'); App.refresh(); },
  restoreFile: () => pick(t => A.doRestore(t)), restoreAuto: v => A.doRestore(NB.backupRead(v)),
  doRestore(t) {
    let o; try { o = JSON.parse(t); } catch (e) { } if (!o || o.app !== 'AgroTrack') return App.toast('This is not an AgroTrack backup file');
    App.open({ title: 'Restore this backup?', body: () => `<p>${h(o.farm)}, saved ${niceDate(o.made)} ${h(String(o.made).slice(11, 16))}.</p><p style="margin-top:10px">Everything now in the app will be replaced, including PINs.</p>`, foot: () => btn('submit', 'Restore', { c: 'full danger' }), submit: () => { if (Core.user) chk(NB.backupWrite(`auto-${today()}-before-restore.json`, Core.dump())); Core.restore(t); App.closeAll(); App.lock(); App.toast('Backup restored. Sign in'); } });
  }
};
function pick(f) { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { if (!i.files[0]) return; try { f(await i.files[0].text()); } catch (e) { App.error(e.message); } }; i.click(); }

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const sub = b.dataset.a === 'submit' || b.dataset.a === 'setup'; if (sub) { if (App.busy) return; App.busy = true; }
  try { await A[b.dataset.a](b.dataset.v); } catch (x) { App.error(x.message); } finally { if (sub) App.busy = false; }
});
document.addEventListener('input', () => { if (App.sheet) App.cond(App.sheet); });
document.addEventListener('change', e => {
  const t = e.target, s = App.sheet; if (!s || !t.name) return;
  if (t.dataset.i === 'other') { const x = $(`[name="${t.name}__o"]`, s.el); x.hidden = t.value !== '__other'; if (!x.hidden) x.focus(); }
  s.onpick?.(t.name, t.value, s.el); App.cond(s);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && App.sheet) { e.preventDefault(); App.close(); } else if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) App.away = Date.now(); else if (!App.locked && App.away && Date.now() - App.away > 600000) App.lock(); });
window.App = App;
App.start();
