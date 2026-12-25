// Android needs exactly as many values as placeholders.
const bc = (s, p) => { const t = s.replace(/'[^']*'/g, ''), n = [...t.matchAll(/\?(\d*)/g)], want = n.some(m => m[1]) ? Math.max(...n.map(m => +m[1])) : n.length, got = JSON.parse(p).length; if (want !== got) throw new Error(`BIND ${want} placeholders, ${got} values: ${s.slice(0, 120)}`); };
// Stand-in for the Android bridge: same calls, real SQLite (compiled to WebAssembly), numbers bound as numbers.
window.mkNative = db => { const T = window.__out = { files: [], text: [], print: [] }, B = {}; const w = f => { try { return JSON.stringify(f()); } catch (e) { return JSON.stringify({ error: e.message }); } };
  window.__db = db; return {
  query: (s, p) => w(() => { /*BINDCHECK*/ bc(s, p); const st = db.prepare(s); try { st.bind(JSON.parse(p)); const rows = []; while (st.step()) rows.push(st.getAsObject()); return { rows }; } finally { st.free(); } }),
  run: (s, p) => w(() => { bc(s, p); db.run(s, JSON.parse(p)); return /^\s*insert/i.test(s) ? { id: db.exec('SELECT last_insert_rowid()')[0].values[0][0] } : {}; }),
  begin: () => w(() => { db.run('BEGIN'); return {}; }), end: ok => w(() => { db.run(ok ? 'COMMIT' : 'ROLLBACK'); return {}; }),
  backupWrite: (n, t) => { B[n] = t; return '{}'; }, backupList: () => JSON.stringify(Object.keys(B).sort().reverse()), backupRead: n => B[n] || '',
  saveFile: (n, b) => { T.files.push([n, b]); setTimeout(() => App.onSaved(true), 10); }, shareFile: (n, b) => { T.files.push([n, b]); return '{}'; }, shareText: t => T.text.push(t), printPdf: (n, b) => T.print.push([n, b]) }; };
