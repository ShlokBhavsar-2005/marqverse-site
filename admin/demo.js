// Made-up data for learning the dashboard. Every id starts with "demo-", which is how "Remove dummy data" finds it.
// A new dashboard starts with it, and /admin/?demo shows it on this computer without signing in.
import { builtInMedia } from '../src/content.js';
import { missingCharges, nextMonth, thisMonth, today } from './rules.js';

// Last month's reels of two clients, each with its own ad and model cost
export function reelCosts(travels, boutique) {
  const m = nextMonth(thisMonth(), -1), reel = (id, client_id, type, title, d) => ({ id: `demo-c${id}`, client_id, type, title, status: 'uploaded', date: `${m}-${d}`, time: '18:00', link: null });
  const model = (id, client_id, c, title, d, name, fee) => ({ id: `demo-s${id}`, client_id, content_id: `demo-c${c}`, title, status: 'done', date: `${m}-${d}`, time: '11:00', model: name, model_fee: fee, model_paid_on: `${m}-${d}` });
  const ad = (id, client_id, c, spend, leads, bookings, revenue) => ({ id: `demo-a${id}`, client_id, content_id: `demo-c${c}`, month: m, name: null, spend, leads, bookings, revenue });
  return {
    content: [reel(1, travels, 'reel', 'Snow trip offer', '05'), reel(2, travels, 'reel', 'Manali bus tour', '12'), reel(3, travels, 'post', 'Year end sale', '20'), reel(4, boutique, 'reel', 'Party wear', '08'), reel(5, boutique, 'reel', 'Saree styling', '18')],
    shoots: [model(1, travels, 1, 'Snow trip', '03', 'Sample Model B', 2000), model(2, boutique, 4, 'Party wear', '06', 'Sample Model A', 2500), model(3, boutique, 5, 'Saree styling', '16', 'Sample Model A', 3000)],
    ads: [ad(1, travels, 1, 5000, 210, 12, 180000), ad(2, travels, 2, 3000, 140, 6, 90000), ad(3, boutique, 4, 2000, 85, 17, 34000)],
  };
}

export function sample() {
  let n = 0;
  const id = () => `demo-${n++}`, now = thisMonth(), m = k => nextMonth(now, k);
  const day = d => { const x = new Date(`${today()}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
  const client = (name, pack, fee, back, reels, posts, more = {}) => ({ id: id(), name, package: pack, fee, joined: `${m(-back)}-0${1 + (n % 8)}`, status: 'active', reels, posts, phone: null, notes: null, opening: Math.max(0, back - 5) * fee, from_month: m(-Math.min(back, 5)), ...more });
  const clients = [
    client('Sample Travels', '12 reels, 8 posts, Meta ads', 18000, 8, 12, 8, { phone: '+91 90000 00000', notes: 'Likes drone shots. Send captions for approval first.' }),
    client('Sample Boutique', '8 reels, 6 posts', 14000, 4, 8, 6),
    client('Sample Salon', '8 reels', 10000, 3, 8, 0),
    client('Sample Cafe', '6 reels, 10 posts', 12000, 2, 6, 10),
    client('Sample Gym', 'YouTube editing and thumbnails', 15000, 6, 0, 0, { status: 'paused' }),
  ];
  const [travels, boutique, salon, cafe] = clients, charges = missingCharges(clients, []);
  charges.push({ id: id(), client_id: cafe.id, month: now, amount: 8000, what: 'Website' });
  const payments = [];
  for (const c of charges) {
    if (c.month === now && (c.client_id === salon.id || c.client_id === cafe.id)) continue;
    payments.push({ id: id(), client_id: c.client_id, date: c.month === now ? `${now}-01` : `${c.month}-0${3 + (n % 6)}`, amount: c.amount, note: 'UPI' });
  }
  payments.push({ id: id(), client_id: boutique.id, date: `${now}-01`, amount: 14000, note: 'Paid next month early' });
  const expenses = [-5, -4, -3, -2, -1, 0].flatMap(k => [{ id: id(), client_id: null, date: `${m(k)}-01`, amount: 4500 + (k + 5) * 300, what: 'Editing software' }, ...(k ? [{ id: id(), client_id: travels.id, date: `${m(k)}-14`, amount: 6000 - k * 900, what: 'Travel for shoot' }] : [])]);
  const content = (c, type, title, status, d, time) => ({ id: id(), client_id: c.id, type, title, status, date: d === null ? null : day(d), time: time || null, link: null });
  const shoot = (c, title, status, d, time, model, fee, paid) => ({ id: id(), client_id: c.id, title, status, date: d === null ? null : day(d), time: time || null, model, model_fee: fee, model_paid_on: paid ? day(d) : null });
  const costs = reelCosts(travels.id, boutique.id);
  return {
    clients, charges, payments, expenses, media: builtInMedia().map(x => ({ hidden: 0, dark: 0, about: null, preview: null, poster: null, ratio: null, ...x })),
    tasks: [['Send January plan to Sample Travels', travels, 0], ['Collect new product photos', boutique, 2], ['Renew editing software', null, 6]].map(([title, c, d]) => ({ id: id(), title, client_id: c?.id || null, due: day(d), done: 0 })),
    content: [
      content(travels, 'reel', 'Kashmir teaser', 'uploaded', -1, '18:00'), content(travels, 'post', 'New year offer', 'uploaded', 0, '10:00'), content(travels, 'reel', 'Goa weekend', 'scheduled', 2, '19:00'), content(travels, 'post', 'Kerala package', 'pending', 5),
      content(boutique, 'reel', 'Winter collection', 'scheduled', 1, '18:30'), content(boutique, 'post', 'Fabric close-ups', 'pending', -1), content(boutique, 'reel', 'Behind the counter', 'pending', null),
      content(salon, 'reel', 'Bridal makeup', 'scheduled', 4, '17:00'), content(cafe, 'post', 'Menu board', 'scheduled', 3, '12:00'), content(cafe, 'reel', 'Hot chocolate', 'pending', 9), ...costs.content,
    ],
    shoots: [shoot(boutique, 'New arrivals', 'upcoming', 1, '11:00', 'Sample Model A', 2500), shoot(travels, 'Office tour', 'upcoming', 6, '16:00', null, null), shoot(salon, 'Bridal look', 'done', -1, '14:00', 'Sample Model B', 3000, true), shoot(cafe, 'Evening crowd', 'pending', null, null, 'Sample Model A', 2000), ...costs.shoots],
    ads: [...costs.ads, { id: id(), client_id: travels.id, month: now, name: 'Winter trips', spend: 5000, leads: 250, bookings: null, revenue: null }, { id: id(), client_id: travels.id, month: m(-1), name: 'Diwali trips', spend: 12000, leads: 480, bookings: 21, revenue: 315000 }, { id: id(), client_id: boutique.id, month: m(-1), name: 'Festive sale', spend: 4000, leads: 160, bookings: 34, revenue: 68000 }],
  };
}
