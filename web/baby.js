/* ================= BABY DEVICE ================= */
const cfg = Object.assign({ mode: 'cot', move: 3, hear: 3, watch: { x0: .1, y0: .1, x1: .9, y1: .9 }, danger: { x0: .3, y0: .05, x1: .7, y1: .3 }, useD: false, soothe: '', vol: 4, share: true }, store.get('cfg', {}));
const save = () => { store.set('cfg', cfg); eng && eng.set({ mode: cfg.mode, move: cfg.move, hear: cfg.hear, watch: cfg.watch, danger: cfg.useD ? cfg.danger : null }); };
let eng, stream, on = false, meter, run = null, clips = [], playing = null, bat = null, mic = false, lastFrame = 0, vTime = -1, vAt = 0, state = 'quiet';
const small = document.createElement('canvas'); small.width = E.W; small.height = E.H; const sg = small.getContext('2d', { willReadFrequently: true }), grey = new Uint8Array(E.W * E.H);
const err = t => { $('b-err').textContent = t || ''; $('b-err').hidden = !t; };

$('cam').onclick = async () => {
  audio(); err('');
  const vid = { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } }, aud = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  try {
    if (!navigator.mediaDevices) throw Object.assign(new Error(), { name: 'NotAllowedError' });
    try { stream = await navigator.mediaDevices.getUserMedia({ video: vid, audio: aud }); }
    catch (e) { if (e.name !== 'NotFoundError') throw e; stream = await navigator.mediaDevices.getUserMedia({ video: vid }); }
  } catch (e) {
    err(e.name === 'NotAllowedError' ? 'The camera or microphone was not allowed. Allow it for this site in the browser settings, then try again. The address must start with https, or be localhost.' : e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not start. Close other apps that use it, then try again.');
    return;
  }
  const v = $('v'); v.srcObject = stream; try { await v.play(); } catch {}
  mic = stream.getAudioTracks().length > 0; if (!mic) err('No microphone was found, so sound alerts will not work on this device.');
  if (mic && ac) { const s = ac.createMediaStreamSource(new MediaStream(stream.getAudioTracks())); meter = ac.createAnalyser(); meter.fftSize = 2048; s.connect(meter); }
  for (const t of stream.getTracks()) t.onended = () => { if (on) raise({ kind: 'camera', level: 'urgent', t: now() }); };
  eng = new E.Engine({ onAlert: raise }); save();
  $('cam').hidden = $('b-brand').hidden = true; $('view').hidden = $('meters').hidden = $('setup').hidden = false; $('b-st').textContent = 'Set the zones'; $('b-sub').textContent = 'Drag the corners, then start.'; zones(); vAt = now();
};

/* zones */
function zones() { for (const [el, z] of [['zw', cfg.watch], ['zd', cfg.danger]]) { const s = $(el).style; s.left = z.x0 * 100 + '%'; s.top = z.y0 * 100 + '%'; s.width = (z.x1 - z.x0) * 100 + '%'; s.height = (z.y1 - z.y0) * 100 + '%'; for (const h of $(el).querySelectorAll('i')) { h.style.left = h.dataset.c[0] * 100 + '%'; h.style.top = h.dataset.c[1] * 100 + '%'; h.hidden = on; } } $('zd').hidden = !cfg.useD; }
for (const [el, key] of [['zw', 'watch'], ['zd', 'danger']]) for (const h of $(el).querySelectorAll('i')) {
  h.onpointerdown = e => { e.preventDefault(); h.setPointerCapture(e.pointerId); h.onpointermove = m => {
    const r = $('view').getBoundingClientRect(), z = cfg[key], cl = (v, a, b) => Math.min(b, Math.max(a, v)), x = (m.clientX - r.left) / r.width, y = (m.clientY - r.top) / r.height, c = h.dataset.c;
    c[0] === '0' ? z.x0 = cl(x, 0, z.x1 - .12) : z.x1 = cl(x, z.x0 + .12, 1); c[1] === '0' ? z.y0 = cl(y, 0, z.y1 - .12) : z.y1 = cl(y, z.y0 + .12, 1); zones(); }; };
  h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; save(); };
}
const setMode = m => { cfg.mode = m; $('md-cot').setAttribute('aria-pressed', m === 'cot'); $('md-play').setAttribute('aria-pressed', m === 'play'); $('md-t').textContent = m === 'cot' ? 'No “out of view” alert, so a baby who falls asleep does not set it off. Draw the danger zone along the top rail to catch standing up.' : 'Adds an alert when movement reaches the edge of the zone and then stops inside.'; save(); };
$('md-cot').onclick = () => setMode('cot'); $('md-play').onclick = () => setMode('play'); setMode(cfg.mode);
$('use-d').checked = cfg.useD; $('use-d').onchange = e => { cfg.useD = e.target.checked; save(); zones(); };
$('share').checked = cfg.share; $('share').onchange = e => { cfg.share = e.target.checked; save(); };
for (const [i, k] of [['s-move', 'move'], ['s-hear', 'hear'], ['vol', 'vol']]) { $(i).value = cfg[k]; $(i).oninput = e => { cfg[k] = +e.target.value; save(); if (playing && playing.el) playing.el.volume = cfg.vol / 10; }; }
for (const c of document.querySelectorAll('.must')) c.onchange = () => { $('start').disabled = ![...document.querySelectorAll('.must')].every(x => x.checked); };

/* recordings, kept in this browser */
const db = new Promise(ok => { try { const r = indexedDB.open('baby-monitor', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const tx = async (m, f) => { const d = await db; if (!d) return null; return new Promise(ok => { const r = f(d.transaction('clips', m).objectStore('clips')); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };
const allClips = () => [{ id: 'lori', name: 'Soft lori' }, ...clips];
async function loadClips() {
  clips = (await tx('readonly', s => s.getAll())) || clips; if (playing && !allClips().some(c => c.id === playing.id)) stopPlay(); const ul = $('c-list'); ul.textContent = '';
  for (const c of allClips()) {
    const li = document.createElement('li'), n = document.createElement('span'), p = document.createElement('button'), z = document.createElement('button'), x = document.createElement('button');
    n.textContent = c.name; n.style.flex = '1 1 100%'; p.dataset.play = z.dataset.stop = c.id; z.textContent = 'Stop'; x.textContent = 'Delete'; x.dataset.del = c.id;
    p.onclick = () => toggle(c.id); z.onclick = stopPlay; x.onclick = async () => { if (playing && playing.id === c.id) stopPlay(); await tx('readwrite', s => s.delete(c.id)); clips = clips.filter(k => k.id !== c.id); loadClips(); };
    li.append(n, p, z); if (c.id !== 'lori') li.append(x); ul.append(li);
  }
  paintPlay();
  const s = $('soothe'); s.textContent = ''; for (const c of [{ id: '', name: 'Nothing' }, ...allClips()]) { const o = new Option(c.name, c.id); s.add(o); } s.value = allClips().some(c => c.id === cfg.soothe) ? cfg.soothe : ''; cfg.soothe = s.value;
}
$('soothe').onchange = e => { cfg.soothe = e.target.value; save(); };
let rec; $('c-rec').onclick = () => {
  if (rec) { rec.stop(); return; } if (!mic || !window.MediaRecorder) { err('Recording needs the microphone.'); return; }
  const parts = [], r = rec = new MediaRecorder(new MediaStream(stream.getAudioTracks())); r.ondataavailable = e => parts.push(e.data);
  r.onstop = async () => { rec = null; $('c-rec').textContent = 'Record'; const c = { id: 'c' + now(), name: $('c-name').value.trim() || 'Recording ' + (clips.length + 1), blob: new Blob(parts, { type: r.mimeType }) }; clips.push(c); $('c-name').value = ''; await tx('readwrite', s => s.put(c)); loadClips(); };
  r.start(); $('c-rec').textContent = 'Stop recording'; setTimeout(() => { if (rec === r) r.stop(); }, 120e3);
};
/* play, pause, resume, stop: every button shows what is happening now */
const active = () => playing && !playing.paused;
function paintPlay() {
  for (const b of document.querySelectorAll('[data-play]')) { const me = playing && playing.id === b.dataset.play; b.textContent = !me ? 'Play' : playing.paused ? 'Resume' : 'Pause'; b.setAttribute('aria-label', b.textContent + ' ' + (allClips().find(c => c.id === b.dataset.play) || {}).name); }
  for (const b of document.querySelectorAll('[data-stop]')) b.hidden = !(playing && playing.id === b.dataset.stop);
  $('b-sound').hidden = !playing; if (playing) $('b-sound').textContent = 'Stop sound'; sendBeat();
}
const quietAfter = () => { if (eng) eng.muteUntil = now() + 1500; };                          // do not mistake our own sound for the baby
function stopPlay() { if (!playing) return; const p = playing; playing = null; clearInterval(p.i); if (p.el) { p.el.onended = null; p.el.pause(); URL.revokeObjectURL(p.el.src); } quietAfter(); paintPlay(); }
const LORI = [392, 330, 294, 262, 294, 330, 294, 0, 392, 440, 392, 330, 294, 262, 262, 0];
const loriRun = p => { const f = () => { if (p.at >= LORI.length * 4) return stopPlay(); if (LORI[p.at % 16]) tone(LORI[p.at % 16], 0, 1.3, cfg.vol / 22); p.at++; }; f(); p.i = setInterval(f, 620); };
function play(id) {
  stopPlay(); audio(); const c = clips.find(k => k.id === id);
  if (c) { const el = new Audio(URL.createObjectURL(c.blob)), p = { id, el }; el.volume = cfg.vol / 10; playing = p; el.onended = stopPlay; el.play().catch(() => { if (playing === p) { stopPlay(); note('The sound could not play'); } }); }
  else if (id === 'lori') { playing = { id, at: 0 }; loriRun(playing); }
  paintPlay();
}
function toggle(id) {
  if (!playing || playing.id !== id) return play(id); const p = playing; p.paused = !p.paused;
  if (p.paused) { clearInterval(p.i); if (p.el) p.el.pause(); quietAfter(); } else { audio(); p.el ? p.el.play().catch(stopPlay) : loriRun(p); }
  paintPlay();
}
$('b-sound').onclick = stopPlay;

/* photo at an alert: goes only to the family server */
const snap = (w = 640, q = .7) => new Promise(ok => { const v = $('v'); if (!v.videoWidth) return ok(null); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(ok, 'image/jpeg', q); });
const waiting = new Map(); link.on('saved', d => { const p = waiting.get(d.ref); waiting.delete(d.ref); if (p) p.then(x => x && api('PUT', 'photo/' + d.id, x).catch(() => {})); });

const note = (t, img) => addLog($('b-log'), now(), t, img);
let localRing = 0;
let unsent = [];
function raise(a) {
  if (!on) return; const id = now(), pic = cfg.share && !['camera', 'dark'].includes(a.kind) ? snap() : Promise.resolve(null); run.alerts++; waiting.set(id, pic);
  pic.then(x => note(WORDS[a.kind][0], x ? URL.createObjectURL(x) : ''));
  if (!link.send('alert', { id, kind: a.kind, level: a.level })) { unsent.push({ id, kind: a.kind, level: a.level }); ring(a.level); clearTimeout(localRing); localRing = setTimeout(hush, 20e3); note('No connection to the server, so this device sounded the alarm'); }
  if (a.kind === 'sound' && cfg.soothe && !active()) setTimeout(() => { if (on && !active() && !talkers.size) play(cfg.soothe); }, 4000);
}
let okAt = 0; link.on('ok', () => { okAt = now(); }); link.on('hello', () => { okAt = now(); for (const a of unsent.splice(0)) link.send('alert', a); sendBeat(); });

/* main loop */
function tick() {
  if (!stream || !eng) return; const t = now(), v = $('v');
  if (v.currentTime !== vTime) { vTime = v.currentTime; vAt = t; } else if (on && t - vAt > 5000) eng.alert('camera', t);
  if (active() || talkers.size) eng.muteUntil = t + 1500;
  if (t - lastFrame >= 240 && v.videoWidth) {
    if (run && lastFrame && t - lastFrame > 5000) { run.gaps++; run.worst = Math.max(run.worst, t - lastFrame); note(`Stopped checking for ${dur(t - lastFrame)}. Was the screen locked or another app open?`); }
    lastFrame = t; sg.drawImage(v, 0, 0, E.W, E.H); const d = sg.getImageData(0, 0, E.W, E.H).data; for (let i = 0; i < grey.length; i++) grey[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; state = eng.frame(grey, t);
  }
  if (meter) { const b = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; state = eng.sound(20 * Math.log10(Math.sqrt(s / b.length) + 1e-6), t); }
  if (!document.hidden && $('night').hidden) { $('mm').style.width = eng.motion * 100 + '%'; $('ms').style.width = eng.level * 100 + '%'; }
  if (on) { const w = { quiet: 'Quiet', moving: 'Moving', loud: 'Loud', paused: 'Paused' }[state]; $('b-st').textContent = w; if (link.ok) $('n-st').textContent = state === 'paused' ? 'Paused' : 'Watching'; }
}
loadClips(); setInterval(tick, 125);
function sendBeat() { if (!on) return; link.send('beat', { t: now(), state, since: run.start, share: cfg.share, clips: allClips().slice(-12).map(c => ({ id: c.id, name: c.name })), playing: active() ? playing.id : '', bat: bat && !bat.charging ? Math.round(bat.level * 100) : null }); }
try { navigator.getBattery && navigator.getBattery().then(b => { bat = b; }).catch(() => {}); } catch {}
setInterval(() => {
  if (!stream) return; const t = now(); $('b-link').textContent = link.ok ? 'Server: connected' : `Server: no connection for ${dur(t - link.since)}`; $('n-st').style.color = link.ok ? '' : '#ff8c6e'; if (!link.ok && on) $('n-st').textContent = 'No connection';
  if (!on) return; if (link.ok && t - okAt > 12e3) link.stale(okAt); sendBeat();
  $('run-t').textContent = `${dur(t - run.start)} so far, since ${clock(run.start)}`; $('run-g').textContent = `${run.gaps ? `${run.gaps} gap${run.gaps > 1 ? 's' : ''}, longest ${dur(run.worst)}` : 'No gaps'} · ${run.alerts} alert${run.alerts === 1 ? '' : 's'} · Screen kept awake: ${lock ? 'yes' : 'no, turn off auto-lock'}`; store.set('run', { ...run, end: t });
}, 3000);
let nightT; const night = v => { $('night').hidden = !v; clearTimeout(nightT); if (!v && on) nightT = setTimeout(() => night(true), 60e3); };
$('night').onclick = () => night(false); $('b-dark').onclick = () => night(true);
$('start').onclick = () => { on = true; audio(); run = { start: now(), gaps: 0, worst: 0, alerts: 0 }; lastFrame = 0; vAt = now(); eng.resume(); wantLock = true; awake(); $('setup').hidden = $('b-back').hidden = true; $('running').hidden = $('b-run').hidden = $('b-logw').hidden = false; $('b-sub').textContent = cfg.mode === 'cot' ? 'Watching the cot' : 'Watching the play area'; $('run-t').textContent = 'Just started'; zones(); note('Started watching'); night(false); scrollTo(0, 0); };
$('b-stop').onclick = () => { on = false; link.send('alert', { id: now(), kind: 'stopped', level: 'attention' }); hush(); stopPlay(); wantLock = false; lock && lock.release(); clearTimeout(nightT); note('Stopped after ' + dur(now() - run.start)); $('running').hidden = true; $('setup').hidden = $('b-back').hidden = false; $('b-st').textContent = 'Stopped'; $('b-sub').textContent = 'Not watching now.'; zones(); };
const pause = () => { if (!on) return; const p = now() < eng.pausedUntil; p ? eng.resume() : eng.pause(now(), 600e3); note(p ? 'Watching again' : 'Paused for 10 minutes'); $('b-pause').textContent = p ? 'Pause 10 min' : 'Watch again'; if (!p) setTimeout(() => { if (on && now() >= eng.pausedUntil) { $('b-pause').textContent = 'Pause 10 min'; note('Watching again'); } }, 601e3); };
$('b-pause').onclick = pause; 
link.on('cmd', d => { if (!on) return; if (d.do === 'play') play(String(d.id)); if (d.do === 'hush') { stopPlay(); hush(); } if (d.do === 'pause') pause(); });

/* ---------- live video to a parent, and the parent's voice back ---------- */
const viewers = new Map(), talkers = new Set();
const viewPaint = () => { const n = [...viewers.values()].map(v => v.name); $('b-view').hidden = !n.length; $('b-view').textContent = `${n.join(' and ')} ${n.length > 1 ? 'are' : 'is'} watching live`; };
const dropViewer = id => { const v = viewers.get(id); if (!v) return; viewers.delete(id); talkers.delete(id); v.pc.close(); v.au.srcObject = null; viewPaint(); };
link.on('rtc', async (d, from) => {
  const id = from && from.conn; if (!id) return;
  if (d.type === 'bye') return dropViewer(id);
  if (d.type === 'want') {
    if (!stream || viewers.size >= 3) { link.send('rtc', { type: 'no' }, id); return; } dropViewer(id);
    const pc = new RTCPeerConnection({ iceServers: me.ice }), au = new Audio(), v = { pc, au, name: from.name, ice: [] }; viewers.set(id, v); viewPaint();
    for (const t of stream.getTracks()) pc.addTrack(t, stream); if (!mic) pc.addTransceiver('audio', { direction: 'recvonly' });
    pc.onicecandidate = e => link.send('rtc', { type: 'ice', c: e.candidate && e.candidate.toJSON() }, id);
    pc.ontrack = e => { au.srcObject = new MediaStream([e.track]); au.play().catch(() => {}); };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) dropViewer(id); };
    await pc.setLocalDescription(await pc.createOffer()); link.send('rtc', { type: 'offer', sdp: pc.localDescription.sdp }, id); return;
  }
  const v = viewers.get(id); if (!v) return;
  if (d.type === 'answer') { await v.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); for (const c of v.ice.splice(0)) v.pc.addIceCandidate(c).catch(() => {}); }
  if (d.type === 'ice' && d.c) v.pc.remoteDescription ? v.pc.addIceCandidate(d.c).catch(() => {}) : v.ice.push(d.c);
  if (d.type === 'talk') { if (d.on) { talkers.add(id); if (active()) toggle(playing.id); } else { talkers.delete(id); eng && (eng.muteUntil = now() + 1500); } }
});
