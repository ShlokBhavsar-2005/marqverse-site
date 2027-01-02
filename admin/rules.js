// Rules shared by the server and the dashboard, so both always agree.

// Today in India, whatever the clock of the phone or server says
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
export const thisMonth = () => today().slice(0, 7);
export const nextMonth = (m, by = 1) => {
  const [y, n] = m.split('-').map(Number), t = y * 12 + n - 1 + by;
  return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`;
};

// Monthly package charges that should exist by now but don't yet
export function missingCharges(clients, charges, now = thisMonth()) {
  const have = new Set(charges.map(c => c.id)), out = [];
  for (const c of clients) {
    if (c.status !== 'active' || !c.fee) continue;
    for (let m = c.from_month; m <= now; m = nextMonth(m)) {
      const id = `${c.id}:${m}`;
      if (!have.has(id)) out.push({ id, client_id: c.id, month: m, amount: c.fee, what: null });
    }
  }
  return out;
}

const text = max => ({ max }), money = { min: 0, int: 1e10 }, count = { min: 0, int: 1e7 };
const date = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, month = /^\d{4}-(0[1-9]|1[0-2])$/, time = /^([01]\d|2[0-3]):[0-5]\d$/, path = /^(media\/[\w/.-]+(\?v=\d+)?|\/media\/u\/[\w.-]+)$/;
const client = text(80), need = t => ({ ...(t instanceof RegExp ? { like: t } : t), need: true }), like = r => ({ like: r }), flag = { one: [0, 1] };

// Every table the dashboard may change, and what each field may hold
export const TABLES = {
  clients: { name: need(text(80)), package: text(200), fee: money, joined: like(date), status: { one: ['active', 'paused', 'ended'] }, reels: count, posts: count, phone: text(30), notes: text(2000), opening: money, from_month: need(month) },
  charges: { client_id: need(client), month: need(month), amount: need(money), what: text(120) },
  payments: { client_id: need(client), date: need(date), amount: need(money), note: text(200) },
  expenses: { client_id: client, date: need(date), amount: need(money), what: need(text(120)) },
  tasks: { client_id: client, title: need(text(200)), due: like(date), done: flag },
  content: { client_id: need(client), type: need({ one: ['reel', 'post'] }), title: text(200), status: { one: ['pending', 'scheduled', 'uploaded'] }, date: like(date), time: like(time), link: text(400) },
  shoots: { client_id: need(client), content_id: text(80), title: text(200), status: { one: ['upcoming', 'pending', 'done'] }, date: like(date), time: like(time), model: text(80), model_fee: money, model_paid_on: like(date) },
  ads: { client_id: need(client), content_id: text(80), month: need(month), name: text(120), spend: need(money), leads: count, bookings: count, revenue: money },
  media: { kind: need({ one: ['reel', 'post', 'logo', 'showreel'] }), name: need(text(80)), about: text(160), pos: count, hidden: flag, src: need(path), preview: like(path), poster: like(path), ratio: { min: 0.2, max_n: 5 }, dark: flag },
};

// Returns the clean row, or throws with a message that can be shown
export function check(table, row, isNew) {
  const out = {};
  for (const [k, r] of Object.entries(TABLES[table])) {
    let v = row[k];
    if (v === undefined) { if (isNew && r.need) throw new Error(`Missing: ${k}`); continue; }
    if (typeof v === 'string') v = v.trim();
    if (v === '' || v === null) { if (r.need) throw new Error(`Missing: ${k}`); out[k] = ['fee', 'opening'].includes(k) ? 0 : null; continue; }
    const ok = r.one ? r.one.includes(v) : r.like ? typeof v === 'string' && r.like.test(v) : r.int ? Number.isInteger(v) && v >= r.min && v <= r.int : r.max_n ? typeof v === 'number' && v >= r.min && v <= r.max_n : typeof v === 'string' && v.length <= r.max;
    if (!ok) throw new Error(`Please check: ${k}`);
    out[k] = v;
  }
  return out;
}
