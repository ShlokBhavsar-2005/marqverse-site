import '../src/style-font.css';
import './admin.css';
import { missingCharges, nextMonth, thisMonth, today } from './rules.js';
import { balance, by, call, clearDummy, contentIn, db, demo, events, hasDummy, isLate, keyFrom, load, monthMoney, newId, newSalt, of, received, remove, removeClient, save, sum } from './store.js';
import { $, $$, addDays, ask, chip, clock, closeSheet, dateLong, dateShort, dayName, empty, esc, form, icon, many, monthName, monthNav, monthShort, num, oops, rs, sheet, since, toast } from './ui.js';
import { websiteActions, websiteView } from './website.js';
import { logo } from '../src/logo.js';

const app = $('#app');
const PAGES = [['home', 'Home'], ['clients', 'Clients'], ['content', 'Content'], ['ads', 'Meta ads'], ['money', 'Money'], ['website', 'Website']];
// What is being looked at; kept while moving between pages
const see = { month: thisMonth(), client: '', tab: 'calendar', show: 'active', find: '', ads: '', adsMonth: '', web: 'reel' };
const clientName = id => esc(by('clients', id)?.name || '');
const sorted = list => [...list].sort((a, b) => a.name.localeCompare(b.name));
const clientOptions = (none, keep) => [['', none || 'Choose a client'], ...sorted(db.clients.filter(c => c.status !== 'ended' || c.id === keep)).map(c => [c.id, c.name])];
const when = (a, b) => `${a.date || '9'}${a.time || '99'}`.localeCompare(`${b.date || '9'}${b.time || '99'}`);
const KIND = { reel: 'Reel', post: 'Post' };
const CONTENT = [['pending', 'Pending'], ['scheduled', 'Scheduled'], ['uploaded', 'Uploaded']];
const SHOOT = [['upcoming', 'Upcoming'], ['pending', 'Pending'], ['done', 'Done']];
const CLIENT = [['active', 'Active'], ['paused', 'Paused'], ['ended', 'Ended']];
const pick = (attr, options, now, label) => `<select class="chip ${now}" ${attr} aria-label="${label}">${options.map(([k, l]) => `<option value="${k}"${k === now ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
const payChip = b => chip(b.kind, b.amount ? `${b.label} ${rs(b.amount)}` : b.label);

/* ---------- pages ---------- */
const views = {
  home() {
    if (!db.clients.length) return `<header class="top"><h1>Welcome</h1></header>${empty('Start with your first client', 'Add their name, package and monthly price. Payments, reels, shoots and ads are all added under a client.', `<button class="btn main" data-add="client">${icon('plus')}Add a client</button>`)}`;
    const now = thisMonth(), m = monthMoney(now), last = monthMoney(nextMonth(now, -1));
    const open = db.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    const until = addDays(today(), 7);
    const next = [...db.content.filter(c => c.status !== 'uploaded').map(c => ({ ...c, what: 'content' })), ...db.shoots.filter(s => s.status !== 'done').map(s => ({ ...s, what: 'shoots' }))].filter(r => r.date && r.date <= until).sort(when);
    const owing = db.clients.map(c => ({ c, b: balance(c) })).filter(x => x.b.kind === 'pending').sort((a, b) => b.b.amount - a.b.amount);
    const change = m.in - last.in;
    return `<header class="top"><h1>${new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date())}</h1></header>
    <div class="overview">
      <section class="panel revenue"><h2>Monthly revenue</h2>
        <div class="figures"><div><p class="label"><i class="key sales"></i>Sales</p><p class="big">${rs(m.in)}</p><p class="soft">${last.in ? `${rs(Math.abs(change))} ${change < 0 ? 'less' : 'more'} than last month so far` : 'Money received this month'}</p></div>
        <div><p class="label"><i class="key profit"></i>Profit</p><p class="big">${rs(m.profit)}</p><p class="soft">After ${rs(m.out)} spent</p></div></div>
        ${chart(now)}
      </section>
      <section class="panel counts" aria-label="Counts">
        <a href="#clients" data-show="all"><span>Total clients</span><b>${num(db.clients.length)}</b></a>
        <a href="#clients" data-show="active"><span>Active clients</span><b>${num(db.clients.filter(c => c.status === 'active').length)}</b></a>
        <a href="#home" data-to="tasks"><span>Pending tasks</span><b>${num(open.length)}</b></a>
      </section>
    </div>
    <div class="three">
      <section class="panel" id="tasks"><h2>Pending tasks</h2>
        <form class="quick" data-quick-task><input name="title" placeholder="Write a task" aria-label="New task" maxlength="200" autocomplete="off" required><button class="round main" aria-label="Add task">${icon('plus')}</button></form>
        <ul class="rows">${open.map(t => `<li><button type="button" class="box" data-done="${t.id}" aria-label="Mark done: ${esc(t.title)}">${icon('check')}</button><button type="button" class="open" data-edit="tasks:${t.id}"><b>${esc(t.title)}</b><span class="soft">${[t.due && (t.due < today() ? `<em class="late">Late, ${dateShort(t.due)}</em>` : dayName(t.due)), t.client_id && clientName(t.client_id)].filter(Boolean).join(' · ') || 'No date'}</span></button></li>`).join('') || '<li class="soft">All done.</li>'}</ul>
      </section>
      <section class="panel"><h2>Coming up</h2>
        <ul class="rows">${next.slice(0, 8).map(r => `<li><button type="button" class="open" data-edit="${r.what}:${r.id}"><span class="what">${icon(r.what === 'shoots' ? 'camera' : r.type)}</span><span><b>${clientName(r.client_id)}</b><span class="soft">${r.what === 'shoots' ? 'Shoot' : KIND[r.type]}${r.title ? `: ${esc(r.title)}` : ''}</span></span><span class="end">${r.date < today() ? `<em class="late">Late</em>` : dayName(r.date)}<span class="soft">${r.date < today() ? dateShort(r.date) : clock(r.time)}</span></span></button></li>`).join('') || '<li class="soft">Nothing in the next 7 days.</li>'}</ul>
        ${next.length > 8 ? `<a class="link" href="#content">See all ${next.length}</a>` : ''}
      </section>
      <section class="panel"><h2>Payments to collect</h2>
        <ul class="rows">${owing.slice(0, 8).map(({ c, b }) => `<li><a class="open" href="#clients/${c.id}"><b>${esc(c.name)}</b><span class="soft">${rs(b.amount)} pending</span></a><button type="button" class="btn small" data-add="payment" data-client="${c.id}" data-amount="${b.amount}">Received</button></li>`).join('') || '<li class="soft">Everyone has paid.</li>'}</ul>
      </section>
    </div>`;
  },

  clients(id) {
    if (id) return oneClient(id);
    const q = see.find.toLowerCase();
    const list = sorted(db.clients.filter(c => (see.show === 'all' || c.status === see.show) && c.name.toLowerCase().includes(q)));
    const tabs = [['active', 'Active'], ['paused', 'Paused'], ['ended', 'Ended'], ['all', 'All']];
    return `<header class="top"><h1>Clients</h1><button class="btn main" data-add="client">${icon('plus')}Add client</button></header>
    <div class="bar"><div class="tabs" role="group" aria-label="Show">${tabs.map(([k, l]) => `<button type="button" data-set="show:${k}" aria-pressed="${see.show === k}">${l} <i>${k === 'all' ? db.clients.length : db.clients.filter(c => c.status === k).length}</i></button>`).join('')}</div>${db.clients.length > 6 ? `<input class="search" type="search" data-find placeholder="Find a client" aria-label="Find a client" value="${esc(see.find)}">` : ''}</div>
    ${list.length ? `<div class="table clients" role="table"><div role="row" class="hd"><span role="columnheader">Client</span><span role="columnheader">Working for</span><span role="columnheader" class="r">Every month</span><span role="columnheader" class="r">Total till now</span><span role="columnheader">Payment</span></div>${list.map(c => `<a role="row" href="#clients/${c.id}"><span role="cell"><b>${esc(c.name)}</b><span class="soft">${esc(c.package || 'No package written')}</span></span><span role="cell" data-l="Working for">${since(c.joined) || 'No joining date'}</span><span role="cell" class="r" data-l="Every month">${c.fee ? rs(c.fee) : 'Not set'}</span><span role="cell" class="r" data-l="Total till now">${rs(received(c))}</span><span role="cell">${payChip(balance(c))}</span></a>`).join('')}</div>` : db.clients.length ? empty('No clients here', see.find ? 'Try another name.' : 'Choose another group above.') : empty('No clients yet', 'Add a client to start.')}`;
  },

  content() {
    const only = see.client, mine = list => (only ? list.filter(r => r.client_id === only) : list);
    const tabs = [['calendar', 'Calendar'], ['list', 'Reels and posts'], ['shoots', 'Shoots']];
    return `<header class="top"><h1>Content</h1><div class="acts"><button class="btn" data-add="shoot">${icon('camera')}Add shoot</button><button class="btn main" data-add="content">${icon('plus')}Add reel or post</button></div></header>
    <div class="bar">${monthNav(see.month)}<select data-see="client" aria-label="Client">${clientOptions('All clients', only).map(([k, l]) => `<option value="${k}"${k === only ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
    ${counts(mine(contentIn(see.month)), only)}
    <div class="tabs under" role="group" aria-label="View">${tabs.map(([k, l]) => `<button type="button" data-set="tab:${k}" aria-pressed="${see.tab === k}">${l}</button>`).join('')}</div>
    ${{ calendar, list: contentList, shoots: shootList }[see.tab](mine)}`;
  },

  ads() {
    if (!db.clients.length) return `<header class="top"><h1>Meta ads</h1></header>${empty('Add a client first', 'Ads are kept client by client.', '<button class="btn main" data-add="client">Add a client</button>')}`;
    if (!by('clients', see.ads)) see.ads = db.ads.at(-1)?.client_id || sorted(db.clients)[0].id;
    const all = of('ads', see.ads).sort((a, b) => b.month.localeCompare(a.month)), months = [...new Set(all.map(a => a.month))];
    if (!months.includes(see.adsMonth)) see.adsMonth = '';
    const rows = all.filter(a => !see.adsMonth || a.month === see.adsMonth);
    const has = k => rows.some(a => a[k] !== null && a[k] !== undefined), t = { spend: sum(rows, 'spend'), leads: sum(rows, 'leads'), bookings: sum(rows, 'bookings'), revenue: sum(rows, 'revenue') };
    const line = (label, value, note = '') => `<div><dt>${label}</dt><dd>${value ?? '<span class="soft none">Not added yet</span>'}${note ? `<small class="soft">${note}</small>` : ''}</dd></div>`;
    return `<header class="top"><h1>Meta ads</h1><button class="btn main" data-add="ad">${icon('plus')}Add ad result</button></header>
    <div class="bar"><select class="wide" data-see="ads" aria-label="Choose client">${clientOptions('', see.ads).slice(1).map(([k, l]) => `<option value="${k}"${k === see.ads ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${months.length > 1 ? `<select data-see="adsMonth" aria-label="Month"><option value="">All months</option>${months.map(m => `<option value="${m}"${m === see.adsMonth ? ' selected' : ''}>${monthName(m)}</option>`).join('')}</select>` : ''}</div>
    ${rows.length ? `<section class="panel"><dl class="facts five">${line('Ad spent', rs(t.spend))}${line('Leads', has('leads') ? num(t.leads) : null)}${line('Cost per lead', t.leads ? rs(Math.round(t.spend / t.leads)) : null)}${line('Confirmed bookings', has('bookings') ? num(t.bookings) : null)}${line('Revenue', has('revenue') ? rs(t.revenue) : null)}</dl></section>
    <div class="table ads" role="table"><div role="row" class="hd"><span role="columnheader">Month</span><span role="columnheader" class="r">Ad spent</span><span role="columnheader" class="r">Leads</span><span role="columnheader" class="r">Cost per lead</span><span role="columnheader" class="r">Bookings</span><span role="columnheader" class="r">Revenue</span></div>${rows.map(a => `<button type="button" role="row" data-edit="ads:${a.id}"><span role="cell"><b>${monthName(a.month)}</b><span class="soft">${esc(a.name || '')}</span></span><span role="cell" class="r" data-l="Ad spent">${rs(a.spend)}</span><span role="cell" class="r" data-l="Leads">${a.leads === null ? '–' : num(a.leads)}</span><span role="cell" class="r" data-l="Cost per lead">${a.leads ? rs(Math.round(a.spend / a.leads)) : '–'}</span><span role="cell" class="r" data-l="Bookings">${a.bookings === null ? 'Add' : num(a.bookings)}</span><span role="cell" class="r" data-l="Revenue">${a.revenue === null ? 'Add' : rs(a.revenue)}</span></button>`).join('')}</div>` : empty(`No ads added for ${clientName(see.ads)}`, 'Add how much was spent and how many leads came. Cost per lead is worked out for you.', `<button class="btn main" data-add="ad">Add ad result</button>`)}`;
  },

  money() {
    const m = monthMoney(see.month), newest = (a, b) => b.date.localeCompare(a.date);
    return `<header class="top"><h1>Money</h1><div class="acts"><button class="btn" data-add="expense">${icon('plus')}Add expense</button><button class="btn main" data-add="payment">${icon('plus')}Add payment</button></div></header>
    <div class="bar">${monthNav(see.month)}</div>
    <section class="panel"><dl class="facts three"><div><dt>Sales</dt><dd>${rs(m.in)}<small class="soft">Money received</small></dd></div><div><dt>Spent</dt><dd>${rs(m.out)}<small class="soft">Expenses and models</small></dd></div><div><dt>Profit</dt><dd>${rs(m.profit)}<small class="soft">Sales minus spent</small></dd></div></dl></section>
    <div class="two"><section class="panel"><h2>Received</h2><ul class="rows">${m.sales.sort(newest).map(p => `<li><button type="button" class="open" data-edit="payments:${p.id}"><span><b>${clientName(p.client_id)}</b><span class="soft">${dateShort(p.date)}${p.note ? ` · ${esc(p.note)}` : ''}</span></span><span class="end"><b>${rs(p.amount)}</b></span></button></li>`).join('') || '<li class="soft">No payments in this month.</li>'}</ul></section>
    <section class="panel"><h2>Spent</h2><ul class="rows">${m.spent.sort(newest).map(x => `<li><button type="button" class="open" data-edit="${x.shoot ? 'shoots' : 'expenses'}:${x.id}"><span><b>${esc(x.what)}</b><span class="soft">${dateShort(x.date)}${x.client_id ? ` · ${clientName(x.client_id)}` : ''}</span></span><span class="end"><b>${rs(x.amount)}</b></span></button></li>`).join('') || '<li class="soft">Nothing spent in this month.</li>'}</ul></section></div>`;
  },

  website: () => websiteView(see),
};

// Sales and profit, six months. One number per column sits in the hover text and in the table for screen readers
function chart(now) {
  const months = [-5, -4, -3, -2, -1, 0].map(k => { const m = nextMonth(now, k), x = monthMoney(m); return { m, sales: x.in, profit: x.profit }; });
  const top = Math.max(1, ...months.map(x => Math.max(x.sales, x.profit))), low = Math.min(0, ...months.map(x => x.profit)), span = top - low;
  const W = 600, H = 150, y = v => ((top - v) / span) * H, slot = W / 6, w = 20;
  const bar = (v, x, cls) => { if (!v) return ''; const h = Math.max(2, Math.abs(y(v) - y(0))), r = Math.min(4, h), t = v > 0 ? y(0) - h : y(0); return v > 0 ? `<path class="${cls}" d="M${x} ${t + h}V${t + r}q0-${r} ${r}-${r}h${w - 2 * r}q${r} 0 ${r} ${r}V${t + h}z"/>` : `<path class="${cls}" d="M${x} ${t}v${h - r}q0 ${r} ${r} ${r}h${w - 2 * r}q${r} 0 ${r}-${r}V${t}z"/>`; };
  if (months.filter(x => x.sales || x.profit).length < 2) return '<p class="soft chart-none">A six-month chart appears here once two months have payments.</p>';
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H + 1}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}"/></svg>
    <div class="cols">${months.map(x => `<div tabindex="0" role="img" aria-label="${monthName(x.m)}: sales ${rs(x.sales)}, profit ${rs(x.profit)}"><svg viewBox="0 0 46 ${H}" width="46" height="${H}" aria-hidden="true">${bar(x.sales, 2, 'sales')}${bar(x.profit, 24, 'profit')}</svg><span>${monthShort(x.m)}</span><p class="tip"><b>${monthName(x.m)}</b><span><i class="key sales"></i>Sales <b>${rs(x.sales)}</b></span><span><i class="key profit"></i>Profit <b>${rs(x.profit)}</b></span></p></div>`).join('')}</div></figure>`;
}

function oneClient(id) {
  const c = by('clients', id);
  if (!c) return `<header class="top"><h1>Client not found</h1></header><a class="link" href="#clients">Back to clients</a>`;
  const b = balance(c), pays = of('payments', id).sort((x, y) => y.date.localeCompare(x.date)), charges = of('charges', id).sort((x, y) => y.month.localeCompare(x.month));
  const models = of('shoots', id).filter(s => s.model || s.model_fee).sort(when), owed = sum(models.filter(s => !s.model_paid_on), 'model_fee');
  return `<a class="back" href="#clients">${icon('back')}Clients</a>
  <header class="top"><h1>${esc(c.name)}</h1><div class="acts">${pick(`data-status="clients:${id}"`, CLIENT, c.status, 'Client status')}<button class="btn" data-edit="clients:${id}">${icon('edit')}Edit</button><button class="btn main" data-add="payment" data-client="${id}"${b.kind === 'pending' ? ` data-amount="${b.amount}"` : ''}>${icon('plus')}Add payment</button></div></header>
  <section class="panel"><dl class="facts four">
    <div><dt>Package</dt><dd>${c.fee ? `${rs(c.fee)}<small class="soft">every month</small>` : '<span class="soft none">Price not set</span>'}</dd></div>
    <div><dt>Working for</dt><dd>${since(c.joined) || '<span class="soft none">No date</span>'}<small class="soft">${c.joined ? `Joined ${dateLong(c.joined)}` : ''}</small></dd></div>
    <div><dt>Total till now</dt><dd>${rs(received(c))}<small class="soft">received</small></dd></div>
    <div><dt>Payment</dt><dd>${b.amount ? rs(b.amount) : b.label}<small>${b.amount ? chip(b.kind, b.label) : ''}</small></dd></div></dl>
    ${c.package || c.notes || c.phone ? `<div class="about">${c.package ? `<p>${esc(c.package)}</p>` : ''}${c.notes ? `<p class="soft">${esc(c.notes)}</p>` : ''}${c.phone ? `<a class="link" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>` : ''}</div>` : ''}</section>
  ${counts(contentIn(thisMonth()).filter(x => x.client_id === id), id, `${monthName(thisMonth())}: reels and posts`)}
  <div class="two">
    <section class="panel"><div class="head"><h2>Payments received</h2></div><ul class="rows">${pays.map(p => `<li><button type="button" class="open" data-edit="payments:${p.id}"><span><b>${rs(p.amount)}</b><span class="soft">${esc(p.note || '')}</span></span><span class="end soft">${dateLong(p.date)}</span></button></li>`).join('')}${c.opening ? `<li><button type="button" class="open" data-edit="clients:${id}"><span><b>${rs(c.opening)}</b><span class="soft">Received before ${monthName(c.from_month)}</span></span></button></li>` : ''}${pays.length || c.opening ? '' : '<li class="soft">Nothing received yet.</li>'}</ul></section>
    <section class="panel"><div class="head"><h2>Charged to client</h2><button class="btn small" data-add="charge" data-client="${id}">Add extra</button></div><ul class="rows">${charges.map(x => `<li><button type="button" class="open" data-edit="charges:${x.id}"><span><b>${rs(x.amount)}</b><span class="soft">${esc(x.what || 'Monthly package')}</span></span><span class="end soft">${monthName(x.month)}</span></button></li>`).join('') || '<li class="soft">Monthly charges are added by themselves once a price is set.</li>'}</ul></section>
  </div>
  <section class="panel"><div class="head"><h2>Model payments</h2><span class="soft">${models.length ? (owed ? `${rs(owed)} to pay` : 'All paid') : ''}</span><button class="btn small" data-add="shoot" data-client="${id}">Add shoot</button></div>${models.length ? shootTable(models) : '<p class="soft">Add a shoot with a model name and the payment shows here.</p>'}</section>`;
}

// How many reels and posts are uploaded, scheduled and pending, client by client
function counts(list, only, title = '') {
  const clients = sorted(db.clients.filter(c => (only ? c.id === only : c.status === 'active' || list.some(x => x.client_id === c.id))));
  if (!clients.length) return '';
  const cell = (c, type) => {
    const mine = list.filter(x => x.client_id === c.id && x.type === type), n = s => mine.filter(x => x.status === s).length, goal = c[`${type}s`];
    const part = CONTENT.map(([k]) => k).reverse().map(s => `<span role="cell" class="r${n(s) ? '' : ' zero'}" data-l="${s[0].toUpperCase()}${s.slice(1)}">${n(s)}</span>`).join('');
    return `<span role="cell" class="goal" data-l="${KIND[type]}s">${goal ? `<b>${mine.length}</b> of ${goal}` : `<b>${mine.length}</b>`}</span>${part}`;
  };
  return `<section class="panel tight">${title ? `<h2>${title}</h2>` : ''}<div class="table counts-table" role="table"><div class="groups" aria-hidden="true"><span></span><span>Reels</span><span>Posts</span></div><div role="row" class="hd"><span role="columnheader">Client</span>${['reel', 'post'].map(() => '<span role="columnheader">Planned</span><span role="columnheader" class="r">Uploaded</span><span role="columnheader" class="r">Scheduled</span><span role="columnheader" class="r">Pending</span>').join('')}</div>${clients.map(c => `<div role="row"><span role="cell"><b>${esc(c.name)}</b></span>${cell(c, 'reel')}${cell(c, 'post')}</div>`).join('')}</div></section>`;
}

const statusOf = r => (r.model !== undefined ? SHOOT : CONTENT).find(([k]) => k === r.status)[1];
function calendar(mine) {
  const m = see.month, first = new Date(`${m}-01T12:00:00Z`), lead = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const all = [...mine(db.content).map(r => ({ ...r, table: 'content' })), ...mine(db.shoots).map(r => ({ ...r, table: 'shoots' }))];
  const item = r => `<button type="button" class="event ${r.status}" data-edit="${r.table}:${r.id}" aria-label="${clientName(r.client_id)}, ${r.table === 'shoots' ? 'shoot' : KIND[r.type]}, ${statusOf(r)}">${icon(r.table === 'shoots' ? 'camera' : r.type)}<span><b>${clientName(r.client_id)}</b><span class="t">${[clock(r.time), r.table === 'shoots' ? r.model && esc(r.model) : esc(r.title || '')].filter(Boolean).join(' · ')}</span></span></button>`;
  const old = (d, here) => !see.past && d < today() && m === thisMonth() && here.length && here.every(r => r.status === 'uploaded' || r.status === 'done');
  const cells = Array.from({ length: days }, (_, i) => { const d = `${m}-${String(i + 1).padStart(2, '0')}`, here = all.filter(r => r.date === d).sort(when); return `<div class="day${d === today() ? ' now' : ''}${here.length ? '' : ' bare'}${old(d, here) ? ' past' : ''}"><button type="button" class="date" data-add="content" data-date="${d}" aria-label="Add on ${dateLong(d)}"><span class="n">${i + 1}</span><span class="name">${dayName(d)}</span>${icon('plus')}</button>${here.map(item).join('')}</div>`; }).join('');
  const undated = all.filter(r => !r.date);
  return `<p class="legend">${[['pending', 'Pending'], ['scheduled', 'Scheduled or upcoming'], ['uploaded', 'Uploaded or done']].map(([k, l]) => `<span><i class="${k}"></i>${l}</span>`).join('')}</p>
  ${cells.includes(' past"') ? '<button type="button" class="link only-phone earlier" data-set="past:1">Show earlier days</button>' : ''}
  <div class="calendar"><div class="week" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}</div><div class="days" style="--lead:${lead + 1}">${cells}</div></div>
  ${all.some(r => r.date?.startsWith(m)) ? '' : `<p class="soft only-phone">Nothing in ${monthName(m)} yet.</p>`}
  ${undated.length ? `<section class="panel undated"><h2>No date yet</h2><div>${undated.map(item).join('')}</div></section>` : ''}`;
}
function contentList(mine) {
  const list = mine(contentIn(see.month)).sort(when);
  if (!list.length) return empty(`No reels or posts in ${monthName(see.month)}`, 'Add one and choose its day.', '<button class="btn main" data-add="content">Add reel or post</button>');
  return `<div class="table list" role="table"><div role="row" class="hd"><span role="columnheader">Day and time</span><span role="columnheader">Client</span><span role="columnheader">What</span><span role="columnheader">Status</span></div>${list.map(r => `<div role="row"><span role="cell">${r.date ? dayName(r.date) : 'No date yet'}<span class="soft">${clock(r.time)}</span></span><span role="cell"><b>${clientName(r.client_id)}</b></span><span role="cell"><button type="button" class="name-link" data-edit="content:${r.id}">${icon(r.type)}${esc(r.title || KIND[r.type])}</button>${r.link ? ` <a class="link" href="${esc(safe(r.link))}" target="_blank" rel="noopener noreferrer">Open</a>` : ''}</span><span role="cell">${pick(`data-status="content:${r.id}"`, CONTENT, r.status, 'Status')}${isLate(r, 'uploaded') ? '<em class="late">Late</em>' : ''}</span></div>`).join('')}</div>`;
}
const safe = l => (/^https?:\/\//i.test(l) ? l : `https://${l}`);
function shootTable(list) {
  return `<div class="table shoots" role="table"><div role="row" class="hd"><span role="columnheader">Day and time</span><span role="columnheader">Client</span><span role="columnheader">Model</span><span role="columnheader">Model payment</span><span role="columnheader">Status</span></div>${list.map(s => `<div role="row"><span role="cell">${s.date ? dayName(s.date) : 'No date yet'}<span class="soft">${clock(s.time)}</span></span><span role="cell"><button type="button" class="name-link" data-edit="shoots:${s.id}">${clientName(s.client_id)}</button><span class="soft">${esc(s.title || '')}</span></span><span role="cell" data-l="Model">${esc(s.model || '') || '<span class="soft">No model</span>'}</span><span role="cell" data-l="Payment">${s.model_fee ? `${rs(s.model_fee)} ${s.model_paid_on ? chip('done', 'Paid') : `<button type="button" class="chip pending" data-paid="${s.id}">Mark paid</button>`}` : '<span class="soft">–</span>'}</span><span role="cell">${pick(`data-status="shoots:${s.id}"`, SHOOT, s.status, 'Status')}${isLate(s, 'done') ? '<em class="late">Late</em>' : ''}</span></div>`).join('')}</div>`;
}
function shootList(mine) {
  const list = mine(db.shoots).filter(s => (s.date ? s.date.startsWith(see.month) : s.status !== 'done')).sort(when);
  return list.length ? shootTable(list) : empty(`No shoots in ${monthName(see.month)}`, 'Add a shoot with its day, time and model name.', '<button class="btn main" data-add="shoot">Add shoot</button>');
}

/* ---------- forms: each opens empty to add, or filled to change ---------- */
// Monthly charges for a new client, or one who starts again, appear at once
async function addCharges() { for (const c of missingCharges(db.clients, db.charges)) await save('charges', c); }
const undoable = (table, id, what) => async () => { const row = await remove(table, id); toast(`${what} deleted`, () => save(table, row).catch(oops)); };
const client = { name: 'client_id', label: 'Client', type: 'select', need: true };
const needClient = open => (row, set) => {
  if (!db.clients.length) { toast('Add a client first'); return forms.client(); }
  return open(row, set);
};
const forms = {
  client(row) {
    const now = thisMonth();
    form({
      title: row ? 'Edit client' : 'Add client', values: row || { joined: today() },
      fields: [
        { name: 'name', label: 'Client name', need: true, max: 80 },
        { name: 'package', label: 'Package details', hint: 'For example: 12 reels, 8 posts, Meta ads' },
        { name: 'fee', label: 'Price every month', type: 'money', half: true }, { name: 'joined', label: 'Joining date', type: 'date', half: true },
        { name: 'reels', label: 'Reels a month', type: 'count', half: true }, { name: 'posts', label: 'Posts a month', type: 'count', half: true },
        { name: 'opening', label: `Total received before ${monthName(row?.from_month || now)}`, type: 'money', hint: 'Old payments in one number. Add payments of this month separately.' },
        { name: 'phone', label: 'Phone', type: 'tel', max: 30 }, { name: 'notes', label: 'Notes', type: 'area' },
      ],
      onSave: async v => {
        v.fee ??= 0; v.opening ??= 0;
        if (!row) {
          const id = newId();
          await save('clients', { id, status: 'active', from_month: v.joined?.slice(0, 7) > now ? v.joined.slice(0, 7) : now, ...v });
          await addCharges();
          location.hash = `clients/${id}`;
        } else {
          const was = row.fee;
          // a price set for the first time counts from this month, not from the past
          if (!was && v.fee && !by('charges', `${row.id}:${row.from_month}`)) v.from_month = now > row.from_month ? now : row.from_month;
          await save('clients', { id: row.id, ...v });
          const charge = by('charges', `${row.id}:${now}`);
          if (charge && was !== v.fee && charge.amount === was) await save('charges', { id: charge.id, amount: v.fee });
          await addCharges();
        }
        toast('Saved');
      },
      deleteText: 'Delete client',
      onDelete: row && (async () => {
        setTimeout(() => ask(`Delete ${row.name}?`, `This also deletes their ${many(of('payments', row.id).length, 'payment')}, reels, posts, shoots and ads, and can’t be undone. If you only stopped working together, set them to <b>Ended</b> instead.`, 'Delete for good', async () => { await removeClient(row.id); location.hash = 'clients'; toast('Client deleted'); }));
      }),
    });
  },
  payment: needClient((row, set = {}) => form({
    title: row ? 'Edit payment' : 'Add payment', text: 'Money received from a client.', values: row || { date: today(), ...set },
    fields: [{ ...client, options: clientOptions('', row?.client_id) }, { name: 'amount', label: 'Amount', type: 'money', need: true, half: true }, { name: 'date', label: 'Received on', type: 'date', need: true, half: true }, { name: 'note', label: 'Note', hint: 'For example: UPI, cash, advance' }],
    onSave: async v => { const r = await save('payments', { id: row?.id || newId(), ...v }), b = balance(by('clients', r.client_id)); toast(`Saved. ${by('clients', r.client_id).name}: ${b.label.toLowerCase()}${b.amount ? ` ${rs(b.amount)}` : ''}`); },
    onDelete: row && undoable('payments', row.id, 'Payment'),
  })),
  charge: needClient((row, set = {}) => {
    const monthly = row && row.id === `${row.client_id}:${row.month}`;
    form({
      title: row ? 'Edit charge' : 'Add extra charge', text: monthly ? `Monthly package for ${monthName(row.month)}. Change it for a discount, or write 0 for a free month.` : 'For work outside the monthly package, such as a website, or an old balance.',
      values: row || { month: thisMonth(), ...set },
      fields: [...(monthly ? [] : [{ ...client, options: clientOptions('', row?.client_id || set.client_id) }, { name: 'what', label: 'What for', need: true, max: 120 }, { name: 'month', label: 'Month', type: 'month', need: true, half: true }]), { name: 'amount', label: 'Amount', type: 'money', need: true, half: !monthly }],
      onSave: async v => { await save('charges', { id: row?.id || newId(), ...v }); toast('Saved'); },
      onDelete: row && !monthly && undoable('charges', row.id, 'Charge'),
    });
  }),
  expense: (row, set = {}) => form({
    title: row ? 'Edit expense' : 'Add expense', text: 'Money the agency spent. Model payments are added from the shoot, so don’t repeat them here.', values: row || { date: today(), ...set },
    fields: [{ name: 'what', label: 'What for', need: true, max: 120, list: [...new Set(db.expenses.map(e => e.what))].slice(0, 20) }, { name: 'amount', label: 'Amount', type: 'money', need: true, half: true }, { name: 'date', label: 'Spent on', type: 'date', need: true, half: true }, { ...client, need: false, options: clientOptions('No client', row?.client_id) }],
    onSave: async v => { await save('expenses', { id: row?.id || newId(), ...v }); toast('Saved'); },
    onDelete: row && undoable('expenses', row.id, 'Expense'),
  }),
  task: (row, set = {}) => form({
    title: row ? 'Edit task' : 'Add task', values: row || set,
    fields: [{ name: 'title', label: 'Task', need: true }, { name: 'due', label: 'Do it by', type: 'date', half: true }, { ...client, need: false, half: true, options: clientOptions('No client', row?.client_id) }],
    onSave: async v => { await save('tasks', { id: row?.id || newId(), done: row?.done || 0, ...v }); toast('Saved'); },
    onDelete: row && undoable('tasks', row.id, 'Task'),
  }),
  content: needClient((row, set = {}) => form({
    title: row ? `Edit ${KIND[row.type].toLowerCase()}` : 'Add reel or post', values: row || { type: 'reel', status: 'pending', client_id: see.client, ...set },
    fields: [{ name: 'type', label: 'Type', type: 'choice', options: Object.entries(KIND) }, { ...client, options: clientOptions('', row?.client_id) }, { name: 'title', label: 'About' }, { name: 'status', label: 'Status', type: 'choice', options: CONTENT }, { name: 'date', label: 'Day', type: 'date', half: true }, { name: 'time', label: 'Time', type: 'time', half: true }, { name: 'link', label: 'Instagram link', max: 400 }],
    onSave: async v => { if (v.status === 'scheduled' && !v.date) throw new Error('Please choose the day it is scheduled for'); await save('content', { id: row?.id || newId(), ...v }); toast('Saved'); },
    onDelete: row && undoable('content', row.id, KIND[row.type]),
  })),
  shoot: needClient((row, set = {}) => form({
    title: row ? 'Edit shoot' : 'Add shoot', values: { ...(row || { status: 'upcoming', client_id: see.client, ...set }), paid: row?.model_paid_on ? 1 : 0 },
    fields: [{ ...client, options: clientOptions('', row?.client_id) }, { name: 'title', label: 'What or where' }, { name: 'status', label: 'Status', type: 'choice', options: SHOOT }, { name: 'date', label: 'Day', type: 'date', half: true }, { name: 'time', label: 'Time', type: 'time', half: true }, { name: 'model', label: 'Model name', half: true, max: 80, list: [...new Set(db.shoots.map(s => s.model).filter(Boolean))] }, { name: 'model_fee', label: 'Model payment', type: 'money', half: true }, { name: 'paid', label: 'Model is paid', type: 'check' }],
    onSave: async ({ paid, ...v }) => { if (v.status === 'upcoming' && !v.date) throw new Error('Please choose the day, or set it to Pending'); await save('shoots', { id: row?.id || newId(), ...v, model_paid_on: paid && v.model_fee ? row?.model_paid_on || today() : null }); toast('Saved'); },
    onDelete: row && undoable('shoots', row.id, 'Shoot'),
  })),
  ad: needClient((row, set = {}) => form({
    title: row ? 'Edit ad result' : 'Add ad result', text: 'Take the numbers from Meta Ads Manager. Cost per lead is worked out for you.', values: row || { client_id: see.ads, month: thisMonth(), ...set },
    fields: [{ ...client, options: clientOptions('', row?.client_id) }, { name: 'name', label: 'Ad name', half: true, max: 120 }, { name: 'month', label: 'Month', type: 'month', need: true, half: true }, { name: 'spend', label: 'Ad spent', type: 'money', need: true, half: true }, { name: 'leads', label: 'Leads', type: 'count', half: true }, { name: 'bookings', label: 'Confirmed bookings', type: 'count', half: true }, { name: 'revenue', label: 'Revenue from them', type: 'money', half: true }],
    onSave: async v => { await save('ads', { id: row?.id || newId(), ...v }); see.ads = v.client_id; render(); toast('Saved'); },
    onDelete: row && undoable('ads', row.id, 'Ad result'),
  })),
};
const FORM = { clients: 'client', payments: 'payment', charges: 'charge', expenses: 'expense', tasks: 'task', content: 'content', shoots: 'shoot', ads: 'ad' };

function addMenu() {
  const s = sheet(`<div><header><h2>Add</h2><button type="button" class="round" data-close aria-label="Close">${icon('close')}</button></header><div class="menu">${[['payment', 'money', 'Payment received'], ['content', 'reel', 'Reel or post'], ['shoot', 'camera', 'Shoot'], ['task', 'check', 'Task'], ['ad', 'ads', 'Ad result'], ['expense', 'money', 'Expense'], ['client', 'clients', 'Client']].map(([k, i, l]) => `<button type="button" data-add="${k}">${icon(i)}${l}</button>`).join('')}</div></div>`);
  return s;
}
function settings() {
  sheet(`<div><header><h2>Settings</h2><button type="button" class="round" data-close aria-label="Close">${icon('close')}</button></header><div class="menu"><a href="/" target="_blank" rel="noopener">${icon('out')}Open the website</a>${hasDummy() ? `<button type="button" data-do="dummy">${icon('bin')}Remove dummy data</button>` : ''}<button type="button" data-do="backup">${icon('swap')}Download a backup</button><button type="button" data-do="password">${icon('edit')}Change password</button><button type="button" data-do="logout">${icon('back')}Sign out</button></div></div>`);
}
const DO = {
  add: addMenu, settings,
  backup() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' }));
    a.download = `marqverse-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    closeSheet();
    toast('Backup downloaded. It has client payments in it, so keep it private.');
  },
  dummy() {
    form({
      title: 'Remove dummy data?', button: 'Remove dummy data',
      text: 'The sample clients go, with every payment, reel, post, shoot and ad under them. This can’t be undone. Photos and reels on the website stay.',
      fields: [{ name: 'all', label: 'Also delete everything I added while testing', type: 'check' }],
      onSave: async v => { await clearDummy(!!v.all); location.hash = 'home'; toast(db.clients.length ? 'Dummy data removed. What you added is still here.' : 'Dummy data removed. Add your first client.'); },
    });
  },
  password() {
    form({
      title: 'Change password', text: 'Every other phone and computer will be signed out.', button: 'Change password',
      fields: [{ name: 'old', label: 'Current password', type: 'password', need: true, auto: 'current-password' }, { name: 'a', label: 'New password', type: 'password', need: true, auto: 'new-password', hint: 'At least 10 characters' }, { name: 'b', label: 'New password again', type: 'password', need: true, auto: 'new-password' }],
      onSave: async v => {
        if (v.a.length < 10) throw new Error('Please use at least 10 characters');
        if (v.a !== v.b) throw new Error('The two new passwords are different');
        if (demo) return toast('Not in the sample');
        const { salt: old } = await call('state'), salt = newSalt();
        await call('password', { method: 'POST', body: { old: await keyFrom(v.old, old), key: await keyFrom(v.a, salt), salt } });
        toast('Password changed');
      },
    });
  },
  async logout() { if (!demo) await call('logout', { method: 'POST', body: {} }); location.hash = ''; location.reload(); },
};

/* ---------- drawing and clicking ---------- */
const route = () => { const [page, id] = location.hash.slice(1).split('/'); return [views[page] ? page : 'home', id]; };
function render() {
  const [page, id] = route();
  if (!$('.shell')) {
    app.innerHTML = `<div id="note"></div><div class="shell"><aside><a class="brand" href="#home" aria-label="Home">${logo()}</a><nav aria-label="Main">${PAGES.map(([k, l]) => `<a href="#${k}" data-page="${k}">${icon(k)}<span>${l}</span></a>`).join('')}</nav><button type="button" class="btn add" data-do="add">${icon('plus')}Add</button><button type="button" class="side" data-do="settings">${icon('more')}<span>Settings</span></button></aside><main tabindex="-1"></main></div><button type="button" class="fab" data-do="add" aria-label="Add">${icon('plus')}</button>`;
  }
  $$('[data-page]').forEach(a => a.toggleAttribute('aria-current', a.dataset.page === page));
  $('#note').innerHTML = hasDummy() ? `<p class="demo">${demo ? 'Dummy data. Nothing here is saved.' : 'This is dummy data to learn with.'} <button type="button" data-do="dummy">Remove dummy data</button></p>` : '';
  $('main').innerHTML = views[page](id);
  document.body.dataset.at = page;
}
// Only redraws after a change; typing in the search box keeps its place
events.addEventListener('change', render);
events.addEventListener('signedout', () => { if ($('.shell')) { $('#sheet').close(); app.innerHTML = ''; start(); } });
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

document.addEventListener('click', e => {
  const t = e.target.closest('button, a');
  if (!t) { if (e.target.id === 'sheet') closeSheet(); return; }
  const d = t.dataset;
  if ('close' in d) closeSheet();
  else if (d.do) DO[d.do]()?.catch?.(oops);
  else if (d.add) forms[d.add](null, { ...(d.client && { client_id: d.client }), ...(d.amount && { amount: Number(d.amount) }), ...(d.date && { date: d.date, status: d.date > today() ? 'scheduled' : 'pending' }) });
  else if (d.edit) { const i = d.edit.indexOf(':'), table = d.edit.slice(0, i), row = by(table, d.edit.slice(i + 1)); if (row) forms[FORM[table]](row); }
  else if (d.month) { see.month = d.month; render(); }
  else if (d.set) { const [k, v] = d.set.split(':'); see[k] = v; render(); }
  else if (d.show) { see.show = d.show; see.find = ''; }
  else if (d.to) { e.preventDefault(); $(`#${d.to}`).scrollIntoView({ behavior: 'smooth', block: 'center' }); $(`#${d.to} input`).focus({ preventScroll: true }); }
  else if (d.done) { const row = by('tasks', d.done); save('tasks', { id: row.id, done: 1 }).then(() => toast('Task done', () => save('tasks', { id: row.id, done: 0 }).catch(oops))).catch(oops); }
  else if (d.paid) save('shoots', { id: d.paid, model_paid_on: today() }).then(() => toast('Model marked as paid today', () => save('shoots', { id: d.paid, model_paid_on: null }).catch(oops))).catch(oops);
  else websiteActions(d, see, render);
});
document.addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value;
  if (d.see) { see[d.see] = v; render(); } else if (d.status) {
    const i = d.status.indexOf(':'), table = d.status.slice(0, i), id = d.status.slice(i + 1), old = by(table, id);
    const row = { id, status: v };
    if (table === 'clients' && v === 'active') row.from_month = thisMonth(); // no charges for the months in between
    const open = (table === 'content' && v === 'scheduled') || (table === 'shoots' && v === 'upcoming');
    if (open && !old.date) { render(); forms[FORM[table]]({ ...old, status: v }); return toast('Choose the day for it'); }
    save(table, row).then(() => (table === 'clients' ? addCharges() : null)).then(() => toast(`Marked ${v}`)).catch(x => { oops(x); render(); });
  }
});
document.addEventListener('input', e => {
  if (!('find' in e.target.dataset)) return;
  see.find = e.target.value;
  const at = e.target.selectionStart;
  render();
  const box = $('[data-find]');
  box?.focus(); box?.setSelectionRange(at, at);
});
document.addEventListener('submit', e => {
  if (!('quickTask' in e.target.dataset)) return;
  e.preventDefault();
  const title = new FormData(e.target).get('title').trim();
  if (title) save('tasks', { id: newId(), title, client_id: null, due: null, done: 0 }).then(() => $('#tasks input')?.focus()).catch(oops);
});

/* ---------- opening: sign in, or choose the password the first time ---------- */
async function start() {
  try {
    const state = demo ? { in: true } : await call('state');
    if (!state.in) return door(state);
    await load();
    render();
  } catch (e) {
    app.innerHTML = `<div class="door"><div>${logo()}</div><h1>Can’t open the dashboard</h1><p class="soft">${esc(e.message)}</p><button class="btn main" type="button">Try again</button></div>`;
    $('button', app).onclick = () => location.reload();
  }
}
function door({ setup, salt }) {
  app.innerHTML = `<form class="door" novalidate><div>${logo()}</div><h1>${setup ? 'Choose a password' : 'Sign in'}</h1>${setup ? '<p class="soft">You do this only once. Use at least 10 characters and don’t use it anywhere else.</p>' : ''}
  <input type="text" name="user" autocomplete="username" value="Marqverse dashboard" hidden>
  ${setup ? '<div class="field"><label for="code">Setup code</label><input id="code" name="code" autocomplete="off" required></div>' : ''}
  <div class="field"><label for="pass">Password</label><input id="pass" name="pass" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}" required></div>
  ${setup ? '<div class="field"><label for="again">Password again</label><input id="again" name="again" type="password" autocomplete="new-password" required></div>' : ''}
  <p class="error" role="alert"></p><button class="btn main">${setup ? 'Save and open' : 'Sign in'}</button></form>`;
  const f = $('.door'), error = $('.error', f), b = $('button', f);
  f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    error.textContent = !v.pass ? 'Please type the password' : setup && v.pass.length < 10 ? 'Please use at least 10 characters' : setup && v.pass !== v.again ? 'The two passwords are different' : '';
    if (error.textContent) return;
    b.disabled = true; b.textContent = 'One moment';
    try {
      const s = setup ? newSalt() : salt;
      await call(setup ? 'setup' : 'login', { method: 'POST', body: { code: v.code, salt: s, key: await keyFrom(v.pass, s) } });
      await load();
      render();
    } catch (x) { error.textContent = x.message; b.disabled = false; b.textContent = setup ? 'Save and open' : 'Sign in'; }
  };
  $('input:not([hidden])', f).focus();
}
start();
