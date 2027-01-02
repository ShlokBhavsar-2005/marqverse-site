// Gets photos and videos ready on the device: even a 500 MB phone video becomes a small file before it is sent.
const LIMIT = 23e6;
const MB = () => import('mediabunny');

const canvasBlob = (canvas, type, q) => new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('This photo could not be read'))), type, q));
function draw(source, w, h, max) {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

export async function preparePhoto(file, max = 1400) {
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('This photo can’t be opened. Please use a JPG or PNG.'); }
  const c = draw(bitmap, bitmap.width, bitmap.height, max);
  let blob = await canvasBlob(c, 'image/webp', 0.86);
  if (blob.type !== 'image/webp') blob = await canvasBlob(c, 'image/png'); // some iPhones can't make webp
  return { blob, ratio: +(c.width / c.height).toFixed(4) };
}

async function convert(file, options, onPart) {
  const M = await MB();
  const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const job = await M.Conversion.init({ input, output, showWarnings: false, tracks: 'primary', ...options });
  if (!job.isValid) throw new Error('This browser can’t prepare videos. Please use Chrome on a computer.');
  job.onProgress = onPart;
  await job.execute();
  return { blob: new Blob([output.target.buffer], { type: 'video/mp4' }), lost: job.discardedTracks };
}

// Returns the full video, a short silent preview and a still picture. onStep gets 0 to 1
export async function prepareVideo(file, onStep, { preview = true } = {}) {
  const M = await MB();
  let track, length, hasSound;
  try {
    const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
    track = await input.getPrimaryVideoTrack();
    length = await input.computeDuration();
    hasSound = !!(await input.getPrimaryAudioTrack());
  } catch { /* handled below */ }
  if (!track) throw new Error('This video can’t be opened. Please use an MP4 or MOV file.');
  const wide = track.displayWidth > track.displayHeight;
  const rate = Math.min(1_500_000, Math.floor((LIMIT * 8) / length) - 140_000);
  if (rate < 450_000) throw new Error('This video is too long. Please keep it under 5 minutes.');
  const size = px => (wide ? { height: px } : { width: px });
  const full = await convert(file, { video: { ...size(720), frameRate: 30, codec: 'avc', bitrate: rate, forceTranscode: true }, audio: { codec: 'aac', bitrate: 128_000 } }, p => onStep(p * (preview ? 0.85 : 0.97)));
  if (hasSound && full.lost.some(t => t.track.type === 'audio')) throw new Error('This browser can’t keep the sound. Please use Chrome on a computer.');
  if (full.blob.size > 25e6) throw new Error('This video is still too big. Please use a shorter one.');
  const short = preview ? await convert(full.blob, { trim: { start: 0, end: Math.min(10, length) }, video: { ...size(540), codec: 'avc', bitrate: 1_200_000, forceTranscode: true }, audio: { discard: true } }, p => onStep(0.85 + p * 0.13)) : null;
  const input = new M.Input({ source: new M.BlobSource(full.blob), formats: M.ALL_FORMATS });
  const sink = new M.CanvasSink(await input.getPrimaryVideoTrack());
  let still;
  for await (const { canvas } of sink.canvases()) { still = await canvasBlob(draw(canvas, canvas.width, canvas.height, 960), 'image/jpeg', 0.84); break; }
  onStep(1);
  return { full: full.blob, short: short?.blob, still };
}
