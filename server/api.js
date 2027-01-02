// The private part of the site: login, dashboard data and file uploads. Everything except login needs a valid session.
import { TABLES, check, missingCharges } from '../admin/rules.js';
import { builtInMedia } from '../src/content.js';
import { database } from './store.js';
import { reelCosts, sample } from '../admin/demo.js';

const COOKIE = '__Host-mv', DAYS = 30;
const TYPES = { 'video/mp4': 'mp4', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const fail = (message, status = 400) => json({ error: message }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const same = async (a, b) => { const [x, y] = await Promise.all([sha(a), sha(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; };
const KEY = /^[0-9a-f]{64}$/, SALT = /^[0-9a-f]{32}$/;

const setting = (db, k) => db.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first('v');
const keep = (db, k, v) => db.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v').bind(k, v);
const tokenOf = request => (request.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-mv=([0-9a-f]{64})/)?.[1];
const cookie = (token, age) => ({ 'set-cookie': `${COOKIE}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict` });

async function signedIn(request, db) {
  const t = tokenOf(request);
  return !!t && !!(await db.prepare('SELECT 1 AS ok FROM sessions WHERE token = ? AND expires > ?').bind(await sha(t), Date.now()).first());
}
async function startSession(db) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()),
    db.prepare('INSERT INTO sessions (token, expires) VALUES (?, ?)').bind(await sha(token), Date.now() + DAYS * 864e5),
  ]);
  return json({ ok: true }, 200, cookie(token, DAYS * 86400));
}
// Five wrong tries from one place, or a hundred from everywhere, and login rests for 15 minutes
async function tooMany(db, ip) {
  const since = Date.now() - 9e5;
  await db.prepare('DELETE FROM attempts WHERE at < ?').bind(since).run();
  const r = await db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(ip = ?), 0) AS mine FROM attempts').bind(ip).first();
  return r.mine >= 5 || r.total >= 100;
}
const wrong = (db, ip) => db.prepare('INSERT INTO attempts (ip, at) VALUES (?, ?)').bind(ip, Date.now()).run();

const insert = (db, table, row) => {
  const k = Object.keys(row);
  return db.prepare(`INSERT INTO ${table} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`).bind(...Object.values(row));
};

async function everything(db) {
  if (!(await setting(db, 'seeded'))) { // first time: start from what is on the website now
    await db.batch([...builtInMedia().map(m => insert(db, 'media', m)), keep(db, 'seeded', '1')]);
  }
  const dummy = await setting(db, 'sample');
  if (dummy !== '2') { // a new, empty dashboard starts with dummy data to learn on; an older one gets the reel costs added to it
    const add = entries => entries.flatMap(([t, list]) => list.map(r => insert(db, t, r)));
    const has = async where => !!(await db.prepare(`SELECT 1 AS ok FROM clients ${where} LIMIT 1`).first());
    let rows = [];
    if (!dummy && !(await has(''))) {
      const { media, clients, ...rest } = sample(); // the website's own photos and reels are real and stay out of this
      rows = add([['clients', clients], ...Object.entries(rest)]);
    } else if (dummy && (await has("WHERE id = 'demo-0'")) && (await has("WHERE id = 'demo-1'"))) rows = add(Object.entries(reelCosts('demo-0', 'demo-1')));
    await db.batch([...rows, keep(db, 'sample', '2')]);
  }
  const names = Object.keys(TABLES);
  const found = await db.batch(names.map(t => db.prepare(`SELECT * FROM ${t}`)));
  const all = Object.fromEntries(names.map((t, i) => [t, found[i].results]));
  const due = missingCharges(all.clients, all.charges);
  if (due.length) {
    await db.batch(due.map(c => db.prepare('INSERT OR IGNORE INTO charges (id, client_id, month, amount) VALUES (?, ?, ?, ?)').bind(c.id, c.client_id, c.month, c.amount)));
    all.charges.push(...due);
  }
  return all;
}

// Removes the dummy clients with everything under them. With `all`, also whatever was added while learning. Never the website's media
const clear = (db, all) => db.batch(['expenses', 'tasks', 'ads', 'shoots', 'content', 'payments', 'charges', 'clients'].map(t =>
  db.prepare(`DELETE FROM ${t}${all ? '' : ` WHERE id LIKE 'demo-%'${t === 'clients' ? '' : " OR client_id LIKE 'demo-%'"}`}`)));

// Files nobody uses any more go a day later, so Undo always works
async function tidy(env) {
  const db = database(env);
  const { results } = await db.prepare(`SELECT key FROM files WHERE at < ? AND NOT EXISTS (SELECT 1 FROM media WHERE '/media/u/' || files.key IN (src, preview, poster)) LIMIT 20`).bind(Date.now() - 864e5).all();
  for (const { key } of results) {
    await env.FILES.delete(key);
    await db.prepare('DELETE FROM files WHERE key = ?').bind(key).run();
  }
}

export async function api(request, env, ctx, url) {
  const db = database(env), method = request.method, [, , name, id] = url.pathname.split('/').map(decodeURIComponent);
  if (method !== 'GET' && request.headers.get('origin') !== url.origin) return fail('Not allowed', 403);
  const ip = request.headers.get('cf-connecting-ip') || 'local';

  if (method === 'GET' && name === 'state') {
    const salt = await setting(db, 'salt');
    return json({ setup: !salt, salt, in: await signedIn(request, db) });
  }
  if (method === 'POST' && (name === 'setup' || name === 'login')) {
    if (await tooMany(db, ip)) return fail('Too many wrong tries. Please wait 15 minutes.', 429);
    const body = await request.json().catch(() => ({}));
    if (!KEY.test(body.key)) return fail('Please type the password');
    const verifier = await setting(db, 'verifier');
    if (name === 'setup') {
      if (verifier) return fail('A password is already set. Please sign in.', 409);
      if (!env.SETUP_CODE || !(await same(String(body.code || '').trim(), env.SETUP_CODE))) { await wrong(db, ip); return fail('That setup code is not right', 403); }
      if (!SALT.test(body.salt)) return fail('Please try again');
      await db.batch([keep(db, 'salt', body.salt), keep(db, 'verifier', await sha(body.key))]);
      return startSession(db);
    }
    if (!verifier || !(await same(await sha(body.key), verifier))) { await wrong(db, ip); return fail('Wrong password', 403); }
    return startSession(db);
  }

  if (!(await signedIn(request, db))) return fail('Please sign in', 401);

  if (method === 'POST' && name === 'logout') {
    await db.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha(tokenOf(request))).run();
    return json({ ok: true }, 200, cookie('', 0));
  }
  if (method === 'POST' && name === 'password') {
    if (await tooMany(db, ip)) return fail('Too many wrong tries. Please wait 15 minutes.', 429);
    const b = await request.json().catch(() => ({}));
    if (!KEY.test(b.old) || !KEY.test(b.key) || !SALT.test(b.salt)) return fail('Please fill in both passwords');
    if (!(await same(await sha(b.old), await setting(db, 'verifier')))) { await wrong(db, ip); return fail('The current password is wrong', 403); }
    await db.batch([keep(db, 'salt', b.salt), keep(db, 'verifier', await sha(b.key)), db.prepare('DELETE FROM sessions')]); // signs out every device
    return startSession(db);
  }
  if (method === 'GET' && name === 'all') return json(await everything(db));

  if (method === 'POST' && name === 'clear-dummy') {
    const b = await request.json().catch(() => ({}));
    await clear(db, b.all === true);
    return json({ ok: true });
  }

  if (method === 'POST' && name === 'upload') {
    const type = request.headers.get('content-type'), ext = TYPES[type];
    if (!ext) return fail('This kind of file can’t be used');
    if (+request.headers.get('content-length') > 25e6) return fail('This file is too big', 413);
    const data = await request.arrayBuffer();
    if (!data.byteLength || data.byteLength > 25e6) return fail('This file is too big', 413);
    const key = `${hex(crypto.getRandomValues(new Uint8Array(12)))}.${ext}`;
    await env.FILES.put(key, data);
    await db.prepare('INSERT INTO files (key, size, at) VALUES (?, ?, ?)').bind(key, data.byteLength, Date.now()).run();
    ctx.waitUntil(tidy(env).catch(() => {}));
    return json({ path: `/media/u/${key}` });
  }

  if (!Object.hasOwn(TABLES, name) || !/^[\w:-]{1,80}$/.test(id || '')) return fail('Not found', 404);
  if (method === 'DELETE') {
    await db.prepare(`DELETE FROM ${name} WHERE id = ?`).bind(id).run();
    return json({ ok: true });
  }
  if (method === 'PUT') {
    const row = await request.json().catch(() => null);
    if (!row || typeof row !== 'object') return fail('Please try again');
    const old = await db.prepare(`SELECT * FROM ${name} WHERE id = ?`).bind(id).first();
    let clean;
    try { clean = check(name, row, !old); } catch (e) { return fail(e.message); }
    const keys = Object.keys(clean);
    if (!old) await insert(db, name, { id, ...clean }).run();
    else if (keys.length) await db.prepare(`UPDATE ${name} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...Object.values(clean), id).run();
    return json({ ok: true });
  }
  return fail('Not found', 404);
}

// What the public home page shows. Null means: use what is built in
export async function siteMedia(env) {
  const { results } = await database(env).prepare('SELECT kind, name, about, src, preview, poster, ratio, dark FROM media WHERE hidden = 0 ORDER BY pos, id').all();
  return results.length ? results : null;
}
