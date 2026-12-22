const $ = (id) => document.getElementById(id);
const say = (t) => { $('status').textContent = t; };
const COLS = ['Full Name', 'Christmas Message', 'Award Title', 'Award Citation', 'Additional Remarks'];
const KEYS = ['name', 'message', 'title', 'citation', 'remarks'];
const norm = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase();
let db, list = [], ready = [];

const el = (tag, text, onclick) => {
  const n = document.createElement(tag);
  n.textContent = text;
  if (onclick) { n.type = 'button'; n.onclick = onclick; }
  return n;
};
const flat = (m) => ({
  id: m.id, name: m.full_name, status: m.status, created: m.created_at,
  message: m.christmas_messages?.body ?? '', remarks: m.christmas_messages?.remarks ?? '',
  title: m.recognition_awards?.title ?? '', citation: m.recognition_awards?.citation ?? '',
  token: [m.access_tokens].flat()[0]?.token
});

async function load() {
  const { data, error } = await db.from('mentees')
    .select('id,full_name,status,created_at,christmas_messages(body,remarks),recognition_awards(title,citation),access_tokens(token)');
  if (error) return say(`Records could not be loaded: ${error.message}`);
  list = data.map(flat);
  const n = (s) => list.filter((m) => m.status === s).length;
  const done = list.filter((m) => m.message.trim() && m.title.trim() && m.citation.trim()).length;
  $('stats').replaceChildren(...[['Mentees', list.length], ['Prepared', done], ['Draft', n('draft')], ['Published', n('published')], ['Sent', n('sent')]]
    .map(([label, value]) => { const d = el('div', label); d.prepend(el('b', value)); return d; }));
  draw();
}

async function call(fn, args, done) {
  const { data, error } = await db.rpc(fn, args);
  if (error) say(error.message); else { say(done); await load(); }
  return error ? null : data ?? true;
}
const save = (p) => db.rpc('save_present', {
  p_id: p.id || null, p_name: p.name.trim(), p_message: p.message, p_remarks: p.remarks, p_title: p.title, p_citation: p.citation
});
const preview = (p) => {
  sessionStorage.setItem('mc-preview', JSON.stringify({ name: p.name, message: p.message, remarks: p.remarks, award: p.title, citation: p.citation }));
  open('/?preview');
};
const link = (m) => `${location.origin}/p/${m.token}`;

function actions(m) {
  const out = [
    el('button', 'Edit', () => { const f = $('present'); for (const k of ['id', ...KEYS]) f.elements[k].value = m[k]; f.scrollIntoView(); }),
    el('button', 'Preview', () => preview(m))
  ];
  const to = (label, status) => el('button', label, () => call('set_status', { p_id: m.id, p_status: status }, `${m.name}: ${status}.`));
  if (m.status === 'draft' || m.status === 'revoked') out.push(to('Publish', 'published'));
  else {
    if (m.token) out.push(
      el('button', 'Copy link', () => navigator.clipboard.writeText(link(m)).then(() => say('Link copied.'), () => say(link(m)))),
      el('button', 'Open link', () => open(link(m), '_blank', 'noopener')),
      el('button', 'WhatsApp', () => {
        $('wa').value = `Hello ${m.name}!\n\nMayorcity has prepared something special for you this Christmas.\n\nYour personalised Christmas present and end-of-year recognition are ready.\n\nOpen your personal envelope here:\n\n${link(m)}\n\nMerry Christmas!\n\n— Mayorcity`;
        $('share').showModal();
      }));
    if (m.status === 'published') out.push(to('Mark sent', 'sent'));
    out.push(to('Unpublish', 'draft'), to('Revoke', 'revoked'));
  }
  out.push(
    el('button', 'New link', () => confirm(`Replace the link for ${m.name}? The old one stops working.`) && call('new_link', { p_id: m.id }, 'New link created.')),
    el('button', 'Delete', async () => {
      if (!confirm(`Delete ${m.name} permanently?`)) return;
      const { error } = await db.from('mentees').delete().eq('id', m.id);
      say(error ? error.message : 'Deleted.'); await load();
    }));
  return out;
}

function draw() {
  const q = norm($('search').value), s = $('filter').value, dir = $('sort').value === 'new' ? -1 : 1;
  const shown = list.filter((m) => norm(m.name).includes(q) && (!s || m.status === s)).sort((a, b) => dir * a.created.localeCompare(b.created));
  $('rows').replaceChildren(...shown.map((m) => {
    const tr = document.createElement('tr'), act = el('td', '');
    act.append(...actions(m));
    const st = el('td', ''); st.append(Object.assign(el('span', m.status), { className: `chip ${m.status}` }));
    tr.append(el('td', m.name), st, act);
    return tr;
  }));
}

async function readFile(file) {
  const X = window.XLSX;
  const book = /\.csv$/i.test(file.name)
    ? X.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string', raw: true })
    : X.read(await file.arrayBuffer());
  const rows = X.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '', raw: false });
  if (!rows.length || !COLS.slice(0, 4).every((c) => c in rows[0])) throw new Error('Use the template’s column headings and add at least one row.');
  const seen = new Set(list.map((m) => norm(m.name)));
  ready = [];
  const notes = rows.map((row, i) => {
    const p = Object.fromEntries(KEYS.map((k, j) => [k, String(row[COLS[j]] ?? '')]));
    const missing = COLS.slice(0, 4).filter((c, j) => !p[KEYS[j]].trim());
    let note = 'ready';
    if (missing.length) note = `missing ${missing.join(', ')}`;
    else if (seen.has(norm(p.name))) note = 'skipped: this name already exists';
    else { ready.push(p); seen.add(norm(p.name)); }
    return el('p', `Row ${i + 2}, ${p.name || '(no name)'}: ${note}`);
  });
  $('report').replaceChildren(el('p', `${ready.length} of ${rows.length} rows ready.`), ...notes);
  $('confirm').hidden = !ready.length;
}

const loadSheets = () => window.XLSX ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  s.onload = ok; s.onerror = () => { s.remove(); no(new Error('The spreadsheet reader did not load.')); };
  document.head.append(s);
});

export function initDashboard(client) {
  if (db) return;
  db = client;
  db.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') location.reload(); });
  $('present').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, p = Object.fromEntries(new FormData(f)), publish = e.submitter.value === 'publish';
    if (!p.name.trim()) return say('Enter the mentee’s name.');
    if (publish && !(p.message.trim() && p.title.trim() && p.citation.trim())) return say('Add the message, award title and citation before publishing.');
    if (!p.id && list.some((m) => norm(m.name) === norm(p.name)) && !confirm('This name already exists. Add another record?')) return;
    e.submitter.disabled = true;
    const { data, error } = await save(p);
    e.submitter.disabled = false;
    if (error) return say(error.message);
    f.elements.id.value = data;
    if (publish) await call('set_status', { p_id: data, p_status: 'published' }, 'Published.');
    else { say('Saved.'); await load(); }
  };
  $('present').onreset = (e) => { e.target.elements.id.value = ''; };
  $('preview').onclick = () => preview(Object.fromEntries(new FormData($('present'))));
  $('search').oninput = $('filter').onchange = $('sort').onchange = draw;
  $('wa-go').onclick = () => { open(`https://wa.me/?text=${encodeURIComponent($('wa').value)}`, '_blank', 'noopener'); $('share').close(); };
  $('wa-close').onclick = () => $('share').close();
  $('template').onclick = async () => {
    try {
      await loadSheets();
      const X = window.XLSX, book = X.utils.book_new();
      X.utils.book_append_sheet(book, X.utils.aoa_to_sheet([COLS]), 'Mentees');
      X.writeFile(book, 'mayorcity-template.xlsx');
    } catch (err) { say(err.message); }
  };
  $('file').onchange = async (e) => {
    ready = []; $('confirm').hidden = true; $('report').replaceChildren();
    try { await loadSheets(); if (e.target.files[0]) await readFile(e.target.files[0]); }
    catch (err) { say(err.message); }
    e.target.value = '';
  };
  $('confirm').onclick = async () => {
    $('confirm').hidden = true;
    const failed = [];
    for (const p of ready) { say(`Importing ${p.name}…`); if ((await save(p)).error) failed.push(p.name); }
    $('report').replaceChildren(el('p', `${ready.length - failed.length} saved as drafts.${failed.length ? ` Failed: ${failed.join(', ')}. Upload the file again to retry.` : ''}`));
    ready = []; say(''); await load();
  };
  load();
}
