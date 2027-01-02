// Small building blocks: text, dates, money, icons, the form sheet and the message at the bottom.
import { nextMonth, thisMonth, today } from './rules.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const rs = n => `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN')}`;
export const num = n => (n ?? 0).toLocaleString('en-IN');
export const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
export const dayLong = d => F({ weekday: 'long', day: 'numeric', month: 'long' }).format(D(d));
const D = d => new Date(`${d}T12:00:00Z`), F = o => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...o });
const short = F({ day: 'numeric', month: 'short' }), long = F({ day: 'numeric', month: 'short', year: 'numeric' }), week = F({ weekday: 'short', day: 'numeric', month: 'short' }), mon = F({ month: 'long', year: 'numeric' }), mon3 = F({ month: 'short' });
export const addDays = (d, n) => { const x = D(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const dateLong = d => (d ? long.format(D(d)) : '');
export const dateShort = d => (d ? short.format(D(d)) : '');
export const dayName = d => (d === today() ? 'Today' : d === addDays(today(), 1) ? 'Tomorrow' : d === addDays(today(), -1) ? 'Yesterday' : week.format(D(d)));
export const monthName = m => mon.format(D(`${m}-01`));
export const monthShort = m => mon3.format(D(`${m}-01`));
export const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
export const since = joined => {
  if (!joined) return '';
  const [y, m, d] = joined.split('-').map(Number), [Y, M, DD] = today().split('-').map(Number);
  const n = (Y - y) * 12 + M - m - (DD < d ? 1 : 0);
  return n < 0 ? 'Not started' : n < 1 ? 'Less than a month' : n < 12 ? many(n, 'month') : `${many(Math.floor(n / 12), 'year')}${n % 12 ? ` ${many(n % 12, 'month')}` : ''}`;
};

const P = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', clients: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.700 3.500 5.500',
  content: 'M5 5.500h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1zM4 10h16M8.500 3v4M15.500 3v4', ads: 'M4 10v4h3l8 4.500v-13L7 10zM18.500 9.500a4 4 0 0 1 0 5M7.500 14l1 5.500h2.500l-.8-4',
  money: 'M7 5h10M7 9h10M7 5h3.500a4 4 0 0 1 0 8H7l7 7', website: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 15.500l5-4.500 4 3.500 3-2.500 6 5M15.500 9.200h.01',
  plus: 'M12 5v14M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7.500', edit: 'M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4', bin: 'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7',
  reel: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM10 9v6l5-3z', post: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM4 16l5-5 5 5 2.500-2.500L20 17', camera: 'M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', hide: 'M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3 3.700M6 7.700A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 3.800-.8', more: 'M5 12h.01M12 12h.01M19 12h.01', out: 'M7 17L17 7M8 7h9v9', swap: 'M4 8h14l-3.500-3.500M20 16H6l3.500 3.500',
};
export const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export const chip = (kind, label) => `<span class="chip ${kind}">${label}</span>`;
export const empty = (title, text, button = '') => `<div class="empty"><p><b>${title}</b></p><p>${text}</p>${button}</div>`;
export const monthNav = (m, { future = true } = {}) => `<div class="month"><button type="button" class="round" data-month="${nextMonth(m, -1)}" aria-label="Previous month">${icon('back')}</button><b>${monthName(m)}</b><button type="button" class="round" data-month="${nextMonth(m)}" aria-label="Next month"${!future && m >= thisMonth() ? ' disabled' : ''}>${icon('next')}</button>${m === thisMonth() ? '' : `<button type="button" class="link" data-month="${thisMonth()}">This month</button>`}</div>`;

/* ---------- message at the bottom, with Undo ---------- */
let timer;
const T = $('#toast');
export function toast(text, undo, bad = false) {
  const t = T, s = $('#sheet');
  (s.open ? s : document.body).append(t); // stays on top of an open card
  clearTimeout(timer);
  t.className = `on${bad ? ' bad' : ''}`;
  t.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  if (undo) $('button', t).onclick = () => { t.className = ''; undo(); };
  timer = setTimeout(() => { t.className = ''; }, undo ? 8000 : bad ? 6000 : 2600);
}
export const oops = e => toast(e.message || 'Something went wrong', null, true);

/* ---------- one sheet for every form ---------- */
const field = (f, v) => {
  const id = `f-${f.name}`, val = esc(v ?? ''), a = `id="${id}" name="${f.name}"${f.need ? ' required' : ''}${f.hint ? ` aria-describedby="${id}-hint"` : ''}`;
  let input;
  if (f.type === 'select') input = `<select ${a}>${f.options.map(([k, l]) => `<option value="${esc(k)}"${String(v ?? '') === String(k) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  else if (f.type === 'choice') return `<fieldset class="field choice"><legend>${f.label}</legend><div>${f.options.map(([k, l]) => `<label><input type="radio" name="${f.name}" value="${esc(k)}"${v === k ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>`;
  else if (f.type === 'check') return `<label class="field tick"><input type="checkbox" name="${f.name}"${v ? ' checked' : ''}><span>${f.label}</span></label>`;
  else if (f.type === 'area') input = `<textarea ${a} rows="3">${val}</textarea>`;
  else if (f.type === 'money' || f.type === 'count') input = `<span class="${f.type === 'money' ? 'rupee' : 'count'}"><input ${a} inputmode="numeric" autocomplete="off" pattern="[0-9,]*" title="Numbers only" value="${v === null || v === undefined ? '' : num(v)}"></span>`;
  else input = `<input ${a} type="${f.type || 'text'}" value="${val}" maxlength="${f.max || 200}"${f.auto ? ` autocomplete="${f.auto}"` : ' autocomplete="off"'}${f.list ? ` list="${id}-list"` : ''}>${f.list ? `<datalist id="${id}-list">${f.list.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : ''}`;
  return `<div class="field${f.half ? ' half' : ''}"><label for="${id}">${f.label}${f.need ? '' : ' <i>optional</i>'}</label>${input}${f.hint ? `<small id="${id}-hint">${f.hint}</small>` : ''}</div>`;
};
let cards = [];
export const closeSheet = () => { cards = []; $('#sheet').close(); };
$('#sheet').addEventListener('close', e => { if (e.target.open) return; cards = []; document.body.append(T); e.target.innerHTML = ''; });
export function drawCard() {
  const html = cards.at(-1)?.(), on = document.activeElement?.dataset?.status;
  if (html) { sheet(`<div class="card">${html}</div>`); if (on) $(`#sheet [data-status="${on}"]`)?.focus(); return; }
  cards.pop(); // what it showed was deleted
  if (cards.length) drawCard(); else closeSheet();
}
export const card = draw => { cards.push(draw); drawCard(); $('#sheet').scrollTop = 0; };
export const refreshCard = () => { if ($('#sheet[open] .card')) drawCard(); };
export const back = () => { if ($('#sheet .card')) cards.pop(); drawCard(); };
export const cardTop = title => `<header>${cards.length > 1 ? `<button type="button" class="round" data-back aria-label="Back">${icon('back')}</button>` : ''}<h2>${title}</h2><button type="button" class="round" data-close aria-label="Close">${icon('close')}</button></header>`;
export function sheet(html) {
  const s = $('#sheet');
  s.innerHTML = html;
  if (T.classList.contains('on')) s.append(T);
  if (!s.open) s.showModal();
  return s;
}
// onSave gets the values: numbers as numbers, blanks as null
export function form({ title, text = '', fields, values = {}, button = 'Save', onSave, onDelete, deleteText = 'Delete', onOpen }) {
  const s = sheet(`<form method="dialog" novalidate><header>${cards.length ? `<button type="button" class="round" data-back aria-label="Back">${icon('back')}</button>` : ''}<h2>${esc(title)}</h2><button type="button" class="round" data-close aria-label="Close">${icon('close')}</button></header>${text ? `<p class="soft">${text}</p>` : ''}<div class="fields">${fields.map(f => field(f, values[f.name])).join('')}</div><p class="error" role="alert"></p><footer>${onDelete ? `<button type="button" class="btn quiet danger" data-delete>${deleteText}</button>` : ''}<button class="btn main">${button}</button></footer></form>`);
  const el = $('form', s), error = $('.error', s);
  const busy = async run => {
    $$('button', el).forEach(b => { b.disabled = true; });
    try { await run(); if (cards.length) drawCard(); else s.close(); } catch (e) { error.textContent = e.message; $$('button', el).forEach(b => { b.disabled = false; }); }
  };
  el.onsubmit = e => {
    e.preventDefault();
    error.textContent = '';
    const bad = $$('input, select, textarea', el).find(i => !i.checkValidity());
    if (bad) { error.textContent = bad.validity.valueMissing ? `Please fill in: ${$(`label[for="${bad.id}"]`, el)?.firstChild.textContent.trim()}` : bad.validity.patternMismatch ? 'Please use numbers only' : bad.validationMessage; bad.focus(); return; }
    const data = new FormData(el), out = {};
    for (const f of fields) {
      const v = data.get(f.name);
      out[f.name] = f.type === 'check' ? (v ? 1 : 0) : v === null || v.trim() === '' ? null : f.type === 'money' || f.type === 'count' ? Number(v.replaceAll(',', '')) : v.trim();
    }
    busy(() => onSave(out));
  };
  if (onDelete) $('[data-delete]', s).onclick = () => busy(onDelete);
  $$('.rupee input', s).forEach(i => { i.oninput = () => { const n = i.value.replace(/\D/g, ''); i.value = n ? num(Number(n)) : ''; }; });
  onOpen?.(el);
  if (matchMedia('(pointer: fine)').matches) $('input:not([type=radio]), select', $('.fields', s))?.focus();
  return s;
}
export const ask = (title, text, button, run) => form({ title, text, fields: [], button, onSave: run });
