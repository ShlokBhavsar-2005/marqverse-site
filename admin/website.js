// The Website page: what marqverse.com shows. Changes are live as soon as they are saved.
import { by, db, demo, newId, remove, save, upload } from './store.js';
import { preparePhoto, prepareVideo } from './media.js';
import { $, closeSheet, empty, esc, form, icon, oops, sheet, toast } from './ui.js';

const KINDS = {
  reel: { tab: 'Reels', one: 'reel', add: 'Add reel', video: true, hint: 'Four reels fill the row best.' },
  post: { tab: 'Posts', one: 'post', add: 'Add post', hint: 'These hang on the cord.' },
  logo: { tab: 'Client logos', one: 'logo', add: 'Add logo', hint: 'PNG with a clear background looks best.' },
  showreel: { tab: 'Brand video', one: 'brand video', video: true, hint: 'The video next to About us.' },
};
const src = p => (p && !/^(\/|blob:)/.test(p) ? `/${p}` : p);
const list = kind => db.media.filter(m => m.kind === kind).sort((a, b) => a.pos - b.pos);

export function websiteView(see) {
  const k = KINDS[see.web], rows = list(see.web);
  const card = (m, i) => `<li class="${m.hidden ? 'off' : ''}"><div class="pic ${m.kind}${m.dark ? ' black' : ''}">${k.video ? `<video src="${esc(src(m.preview || m.src))}" poster="${esc(src(m.poster))}" muted loop playsinline preload="none" data-hover></video>` : `<img src="${esc(src(m.src))}" alt="" loading="lazy">`}${m.hidden ? '<span class="chip ended">Hidden</span>' : ''}</div>
    <p class="name"><b>${esc(m.name)}</b><span class="soft">${esc(m.about || '')}</span></p>
    <div class="tools"><button type="button" class="btn small" data-replace="${m.id}">${icon('swap')}Replace</button>${m.kind === 'showreel' ? '' : `<button type="button" class="round" data-media="${m.id}" aria-label="Edit ${esc(m.name)}">${icon('edit')}</button><button type="button" class="round" data-hide="${m.id}" aria-label="${m.hidden ? 'Show' : 'Hide'} ${esc(m.name)}">${icon(m.hidden ? 'hide' : 'eye')}</button><span class="move"><button type="button" class="round" data-move="${m.id}:-1" aria-label="Move ${esc(m.name)} earlier"${i ? '' : ' disabled'}>${icon('back')}</button><button type="button" class="round" data-move="${m.id}:1" aria-label="Move ${esc(m.name)} later"${i < rows.length - 1 ? '' : ' disabled'}>${icon('next')}</button></span>`}</div></li>`;
  return `<header class="top"><h1>Website</h1><div class="acts"><a class="btn" href="/" target="_blank" rel="noopener">${icon('out')}Open website</a>${k.add ? `<button class="btn main" data-new="${see.web}">${icon('plus')}${k.add}</button>` : ''}</div></header>
  <div class="tabs" role="group" aria-label="Show">${Object.entries(KINDS).map(([key, x]) => `<button type="button" data-set="web:${key}" aria-pressed="${see.web === key}">${x.tab}</button>`).join('')}</div>
  <p class="soft hint">Changes show on marqverse.com straight away. ${k.hint}</p>
  ${rows.length ? `<ul class="gallery ${see.web}">${rows.map(card).join('')}</ul>` : empty('Nothing here', 'Add one to show it on the website.')}`;
}

const choose = accept => new Promise(ok => {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = accept;
  i.onchange = () => ok(i.files[0]);
  i.oncancel = () => ok(null);
  i.click();
});

// Makes the file small on this device, sends it, and returns the fields to save
async function send(kind, file) {
  const k = KINDS[kind];
  sheet(`<div class="busy"><h2>Preparing your ${k.one}</h2><p class="soft">${k.video ? 'A long video can take a few minutes. Please keep this page open.' : 'This takes a moment.'}</p><progress max="1" value="0"></progress><p class="step" role="status">Making it smaller</p></div>`).oncancel = e => e.preventDefault();
  const bar = $('#sheet progress'), step = $('#sheet .step');
  const awake = await navigator.wakeLock?.request('screen').catch(() => null); // a phone going to sleep would stop the video
  try {
    if (!k.video) {
      const { blob, ratio } = await preparePhoto(file, kind === 'logo' ? 700 : 1400);
      step.textContent = 'Sending'; bar.value = 0.7;
      return { src: await upload(blob), ratio: kind === 'post' ? ratio : null };
    }
    const v = await prepareVideo(file, p => { bar.value = p * 0.85; step.textContent = `Making it smaller, ${Math.round(p * 100)}%`; }, { preview: kind === 'reel' });
    step.textContent = 'Sending'; bar.value = 0.88;
    const full = await upload(v.full);
    bar.value = 0.95;
    return { src: full, preview: v.short ? await upload(v.short) : null, poster: await upload(v.still) };
  } finally { awake?.release(); $('#sheet').oncancel = null; closeSheet(); }
}
const details = (kind, row, onSave) => form({
  title: row.id ? `Edit ${KINDS[kind].one}` : KINDS[kind].add, values: row, button: row.id ? 'Save' : 'Put on website',
  fields: [{ name: 'name', label: 'Client name', need: true, max: 80, list: [...new Set([...db.clients, ...db.media].map(c => c.name))] }, ...(kind === 'post' ? [{ name: 'about', label: 'What it shows', max: 160, hint: 'For Google, for example: Kedarnath tour package' }] : []), ...(kind === 'logo' ? [{ name: 'dark', label: 'This logo needs a black background', type: 'check' }] : [])],
  onSave,
  onDelete: row.id && (async () => {
    if (list(kind).filter(m => !m.hidden && m.id !== row.id).length < 1) throw new Error(`Keep at least one ${KINDS[kind].one} on the website`);
    const gone = await remove('media', row.id);
    toast('Taken off the website', () => save('media', gone).catch(oops));
  }),
});

export function websiteActions(d, see, render) {
  const run = {
    async new() {
      const kind = d.new, file = await choose(KINDS[kind].video ? 'video/*' : 'image/*');
      if (!file) return;
      const made = await send(kind, file);
      details(kind, {}, async v => {
        await save('media', { id: newId(), kind, hidden: 0, dark: 0, about: null, preview: null, poster: null, ratio: null, pos: Math.max(-1, ...list(kind).map(m => m.pos)) + 1, ...made, ...v });
        toast(demo ? 'Added to the sample' : 'It’s on the website');
      });
    },
    async replace() {
      const row = by('media', d.replace), file = await choose(KINDS[row.kind].video ? 'video/*' : 'image/*');
      if (!file) return;
      const old = { src: row.src, preview: row.preview, poster: row.poster, ratio: row.ratio }, made = await send(row.kind, file);
      await save('media', { id: row.id, ...made });
      toast('Replaced on the website', () => save('media', { id: row.id, ...old }).catch(oops));
    },
    async media() { const row = by('media', d.media); details(row.kind, row, async v => { await save('media', { id: row.id, ...v }); toast('Saved'); }); },
    async hide() {
      const row = by('media', d.hide);
      if (!row.hidden && list(row.kind).filter(m => !m.hidden).length < 2) throw new Error(`Keep at least one ${KINDS[row.kind].one} on the website`);
      await save('media', { id: row.id, hidden: row.hidden ? 0 : 1 });
      toast(row.hidden ? 'Hidden from the website' : 'Showing on the website');
    },
    async move() {
      const [id, by1] = [d.move.slice(0, d.move.lastIndexOf(':')), Number(d.move.slice(d.move.lastIndexOf(':') + 1))], rows = list(see.web), i = rows.findIndex(m => m.id === id), other = rows[i + by1];
      if (!other) return;
      const a = rows[i].pos, b = other.pos;
      await save('media', { id, pos: b });
      await save('media', { id: other.id, pos: a });
    },
  };
  const key = Object.keys(run).find(k => d[k] !== undefined);
  if (key) run[key]().catch(e => { closeSheet(); oops(e); render(); });
}
document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.matches?.('video[data-hover]')) e.target.play().catch(() => {}); });
document.addEventListener('click', e => { if (e.target.matches?.('video[data-hover]') && !matchMedia('(hover: hover)').matches) e.target.paused ? e.target.play().catch(() => {}) : e.target.pause(); });
document.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.matches?.('video[data-hover]')) { e.target.pause(); } });
