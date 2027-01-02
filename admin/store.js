// Data: loads everything once, keeps it in `db`, and sends each change to the server.
import { TABLES, today } from './rules.js';

export const demo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');
export const db = Object.fromEntries(Object.keys(TABLES).map(t => [t, []]));
export const newId = () => crypto.randomUUID();
export const by = (table, id) => db[table].find(r => r.id === id);
export const events = new EventTarget();
const changed = () => events.dispatchEvent(new Event('change'));

export async function call(path, { method = 'GET', body, headers } = {}) {
  let r;
  try {
    r = await fetch(`/api/${path}`, { method, body: body instanceof Blob || body === undefined ? body : JSON.stringify(body), headers: { ...(body && !(body instanceof Blob) && { 'content-type': 'application/json' }), ...headers } });
  } catch { throw new Error('No internet. Nothing was saved.'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) events.dispatchEvent(new Event('signedout'));
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

export async function load() {
  const all = demo ? (await import('./demo.js')).sample() : await call('all');
  for (const t of Object.keys(db)) db[t] = all[t] || [];
}

// Adds a row, or changes only the given fields of one that exists
export async function save(table, row) {
  const old = by(table, row.id);
  if (!demo) await call(`${table}/${encodeURIComponent(row.id)}`, { method: 'PUT', body: old ? row : { ...row } });
  if (old) Object.assign(old, row); else db[table].push(row);
  changed();
  return row;
}
export async function remove(table, id) {
  const row = by(table, id);
  if (!demo) await call(`${table}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  db[table] = db[table].filter(r => r.id !== id);
  if (table === 'content') for (const t of ['ads', 'shoots']) db[t].forEach(r => { if (r.content_id === id) r.content_id = null; });
  changed();
  return row;
}
// A client takes everything of theirs along; the server does the same
export async function removeClient(id) {
  if (!demo) await call(`clients/${encodeURIComponent(id)}`, { method: 'DELETE' });
  db.clients = db.clients.filter(c => c.id !== id);
  for (const t of ['charges', 'payments', 'content', 'shoots', 'ads']) db[t] = db[t].filter(r => r.client_id !== id);
  for (const t of ['tasks', 'expenses']) db[t].forEach(r => { if (r.client_id === id) r.client_id = null; });
  changed();
}
export const hasDummy = () => [db.clients, db.tasks, db.expenses].some(list => list.some(r => r.id.startsWith('demo-')));
export async function clearDummy(all) {
  if (!demo) { await call('clear-dummy', { method: 'POST', body: { all } }); await load(); } else {
    const made = id => id?.startsWith('demo-');
    for (const t of Object.keys(db)) if (t !== 'media') db[t] = all ? [] : db[t].filter(r => !made(r.id) && !made(r.client_id));
  }
  changed();
}
export async function upload(blob) {
  if (demo) return URL.createObjectURL(blob);
  return (await call('upload', { method: 'POST', body: blob, headers: { 'content-type': blob.type } })).path;
}

// The password never leaves the device: it is turned into a key here (slowly, on purpose) and only the key is sent
export async function keyFrom(password, salt) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(salt.match(/../g), h => parseInt(h, 16)), iterations: 600000 }, raw, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const newSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- sums ---------- */
const sum = (rows, k = 'amount') => rows.reduce((n, r) => n + (r[k] || 0), 0);
export { sum };
export const of = (table, client) => db[table].filter(r => r.client_id === client);

// Pending, done or advance: what was charged so far against what came in
export function balance(client) {
  const due = sum(of('charges', client.id)) - sum(of('payments', client.id));
  if (!of('charges', client.id).length && due === 0) return { kind: 'none', amount: 0, label: 'No charges yet' };
  return due > 0 ? { kind: 'pending', amount: due, label: 'Pending' } : due < 0 ? { kind: 'advance', amount: -due, label: 'Advance' } : { kind: 'done', amount: 0, label: 'Done' };
}
export const received = client => (client.opening || 0) + sum(of('payments', client.id));

// Money in and out of one month. Model payments count on the day they were paid
export function monthMoney(month) {
  const inMonth = d => d?.startsWith(month);
  const sales = db.payments.filter(p => inMonth(p.date));
  const spent = [
    ...db.expenses.filter(e => inMonth(e.date)),
    ...db.shoots.filter(s => inMonth(s.model_paid_on) && s.model_fee).map(s => ({ id: s.id, shoot: true, client_id: s.client_id, date: s.model_paid_on, amount: s.model_fee, what: `Model payment${s.model ? `: ${s.model}` : ''}` })),
  ];
  return { sales, spent, in: sum(sales), out: sum(spent), profit: sum(sales) - sum(spent) };
}
// Reels and posts without a date belong to the month we are in
export const contentMonth = c => (c.date || today()).slice(0, 7);
export const contentIn = month => db.content.filter(c => contentMonth(c) === month);
// An ad or a model counts in the month of its reel, or in its own month when it isn't for one reel
const reelMonth = (r, own) => { const c = r.content_id && by('content', r.content_id); return c ? contentMonth(c) : own; };
export const costsIn = (client, month) => ({
  ads: of('ads', client).filter(a => !month || reelMonth(a, a.month) === month),
  models: of('shoots', client).filter(s => s.model_fee && (!month || reelMonth(s, (s.date || today()).slice(0, 7)) === month)),
});
export const isLate = (r, doneAs) => !!r.date && r.date < today() && r.status !== doneAs;
