{
const $ = i => document.getElementById(i), now = () => Date.now(), E = window.BabyEngine;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bm.' + k, JSON.stringify(v)); } catch {} } };
const clock = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
const dur = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
const WORDS = {
  sound: ['Loud sound', 'Loud for about 10 seconds. The baby may be crying.'], danger: ['Danger zone', 'Something moved in the danger zone.'],
  left: ['Check baby', 'Movement at the edge of the zone, then nothing inside.'], dark: ['Camera is dark', 'The camera is covered or the room is too dark to see.'],
  camera: ['Camera stopped', 'The picture stopped on the baby’s device.'], lost: ['Baby device lost', 'No signal from the baby’s device for 15 seconds.'],
  stopped: ['Watching stopped', 'Someone pressed Stop or closed the page on the baby’s device.'], test: ['Test alarm', 'This is only a test. The alarm works on this phone.']
};

/* ---------- link between the two devices ---------- */
const link = { send() {}, on() {}, ok: false, handlers: {} };
link.on = (k, f) => { link.handlers[k] = f; };
const hear = (k, d) => { const f = link.handlers[k]; if (f && d && typeof d === 'object') f(d); };
const TOPICS = ['beat', 'here', 'alert', 'cmd', 'photo'];
(async () => {
  let room = null; try { room = window.claude && await window.claude.use('room'); } catch {}
  if (room) {
    const mine = f => m => { if (m.isMe && !m.sameTab) f(m.data); };                          // only this account's other devices are trusted
    for (const k of TOPICS) room.on(k, mine(d => hear(k, d)), () => { link.ok = false; });
    link.send = (k, d) => { room.emit(k, d).catch(() => {}); };
    room.onConnection(c => { link.ok = c; });
  } else if (window.BroadcastChannel) {                                                       // two tabs on one computer, for testing
    const c = new BroadcastChannel('baby-monitor'); c.onmessage = e => hear(e.data.k, e.data.d); link.send = (k, d) => c.postMessage({ k, d }); link.ok = true;
  }
})();

/* ---------- sound ---------- */
let ac; const audio = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
const tone = (f, at, d, v, type = 'sine') => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05); };
let ringer; const ring = (level) => { hush(); const f = () => { audio(); for (const a of [0, .3, .6]) tone(level === 'urgent' ? 980 : 660, a, .26, .5, 'square'); try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch {} }; f(); ringer = setInterval(f, level === 'urgent' ? 1600 : 3200); };
const hush = () => { clearInterval(ringer); ringer = 0; };

/* ---------- keep the screen awake ---------- */
let lock = null, wantLock = false;
const awake = async () => { if (!wantLock || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } catch { lock = null; } };
document.addEventListener('visibilitychange', awake);
const addLog = (ul, t, text, img) => { const li = document.createElement('li'), a = document.createElement('time'), b = document.createElement('span'); a.textContent = clock(t); b.textContent = text; li.append(a, b); if (img) { const i = new Image(); i.src = img; i.alt = 'Photo at ' + clock(t); li.append(i); } ul.prepend(li); while (ul.children.length > 60) ul.lastChild.remove(); return li; };

const ses = r => { try { sessionStorage.setItem('bm.role', r); } catch {} };
const show = r => { for (const i of ['home', 'baby', 'parent']) $(i).hidden = i !== r; };
const role = r => { ses(r); show(r); scrollTo(0, 0); };
$('r-baby').onclick = () => role('baby'); $('r-parent').onclick = () => role('parent');
$('p-back').onclick = () => { ses('home'); location.reload(); };
$('b-back').onclick = () => { if (!on) { ses('home'); location.reload(); } };

/* ================= BABY DEVICE ================= */
const cfg = Object.assign({ mode: 'cot', move: 3, hear: 3, watch: { x0: .1, y0: .1, x1: .9, y1: .9 }, danger: { x0: .3, y0: .05, x1: .7, y1: .3 }, useD: false, soothe: '', vol: 4, share: false }, store.get('cfg', {}));
const save = () => { store.set('cfg', cfg); eng && eng.set({ mode: cfg.mode, move: cfg.move, hear: cfg.hear, watch: cfg.watch, danger: cfg.useD ? cfg.danger : null }); };
let eng, stream, on = false, meter, run = null, parentAt = 0, clips = [], playing = null, bat = null, mic = false, lastFrame = 0, vTime = -1, vAt = 0, state = 'quiet';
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
    err(e.name === 'NotAllowedError' ? 'The camera or microphone was not allowed. If you just allowed it, tap the button again. In the Claude app this cannot work: open this page in Safari or Chrome, signed in to claude.ai.' : e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'The camera could not start. Close other apps that use it, then try again.');
    return;
  }
  const v = $('v'); v.srcObject = stream; try { await v.play(); } catch {}
  mic = stream.getAudioTracks().length > 0; if (!mic) err('No microphone was found, so sound alerts will not work on this device.');
  if (mic && ac) { const s = ac.createMediaStreamSource(new MediaStream(stream.getAudioTracks())); meter = ac.createAnalyser(); meter.fftSize = 2048; s.connect(meter); }
  for (const t of stream.getTracks()) t.onended = () => { if (on) raise({ kind: 'camera', level: 'urgent', t: now() }); };
  eng = new E.Engine({ onAlert: raise }); save();
  $('cam').hidden = true; $('view').hidden = $('meters').hidden = $('setup').hidden = false; $('b-st').textContent = 'Set the zones'; $('b-sub').textContent = 'Drag the corners, then start.'; zones(); vAt = now();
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

/* photos: small JPEGs cut into pieces that fit the link */
const snap = (w = 320, q = .5) => { const v = $('v'); if (!v.videoWidth) return ''; const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
const sendPhoto = (why, img) => { if (!cfg.share) { link.send('photo', { id: now(), off: true, why }); return; } const s = (img || snap(280, .42)).split(',')[1] || '', id = now(), n = Math.ceil(s.length / 3000); if (n > 20) return; for (let i = 0; i < n; i++) setTimeout(() => link.send('photo', { id, i, n, why, d: s.slice(i * 3000, i * 3000 + 3000) }), i * 40); };

const note = (t, img) => addLog($('b-log'), now(), t, img);
let localRing = 0;
function raise(a) {
  if (!on) return; const id = now(), img = a.kind === 'camera' || a.kind === 'dark' ? '' : snap();
  link.send('alert', { id, kind: a.kind, level: a.level }); note(WORDS[a.kind][0], img); run.alerts++;
  if (img) sendPhoto(id, cfg.share ? snap(280, .42) : '');
  if (now() - parentAt > 12e3) { ring(a.level); clearTimeout(localRing); localRing = setTimeout(hush, 12e3); note('No parent phone was connected, so this device sounded the alarm'); }
  if (a.kind === 'sound' && cfg.soothe && !active()) setTimeout(() => { if (on && !active()) play(cfg.soothe); }, 4000);
}

/* main loop */
function tick() {
  if (!stream || !eng) return; const t = now(), v = $('v');
  if (v.currentTime !== vTime) { vTime = v.currentTime; vAt = t; } else if (on && t - vAt > 5000) eng.alert('camera', t);
  if (active()) eng.muteUntil = t + 1500;
  if (t - lastFrame >= 240 && v.videoWidth) {
    if (run && lastFrame && t - lastFrame > 5000) { run.gaps++; run.worst = Math.max(run.worst, t - lastFrame); note(`Stopped checking for ${dur(t - lastFrame)}. Was the screen locked or another app open?`); }
    lastFrame = t; sg.drawImage(v, 0, 0, E.W, E.H); const d = sg.getImageData(0, 0, E.W, E.H).data; for (let i = 0; i < grey.length; i++) grey[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; state = eng.frame(grey, t);
  }
  if (meter) { const b = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; state = eng.sound(20 * Math.log10(Math.sqrt(s / b.length) + 1e-6), t); }
  if (!document.hidden && $('night').hidden) { $('mm').style.width = eng.motion * 100 + '%'; $('ms').style.width = eng.level * 100 + '%'; }
  if (on) { const w = { quiet: 'Quiet', moving: 'Moving', loud: 'Loud', paused: 'Paused' }[state]; $('b-st').textContent = w; $('n-st').textContent = state === 'paused' ? 'Paused' : 'Watching'; }
}
loadClips(); setInterval(tick, 125);
function sendBeat() { if (!on) return; link.send('beat', { t: now(), state, since: run.start, share: cfg.share, clips: allClips().slice(-12).map(c => ({ id: c.id, name: c.name })), playing: active() ? playing.id : '', bat: bat && !bat.charging ? Math.round(bat.level * 100) : null }); }
try { navigator.getBattery && navigator.getBattery().then(b => { bat = b; }).catch(() => {}); } catch {}
setInterval(() => {
  if (!stream) return; const t = now(), near = t - parentAt < 12e3; $('b-link').textContent = 'Parent phone: ' + (near ? 'connected' : 'not connected');
  if (!on) return; sendBeat();
  $('run-t').textContent = `${dur(t - run.start)} so far, since ${clock(run.start)}`; $('run-g').textContent = `${run.gaps ? `${run.gaps} gap${run.gaps > 1 ? 's' : ''}, longest ${dur(run.worst)}` : 'No gaps'} · ${run.alerts} alert${run.alerts === 1 ? '' : 's'} · Screen kept awake: ${lock ? 'yes' : 'no, turn off auto-lock'}`; store.set('run', { ...run, end: t });
}, 3000);
let nightT; const night = v => { $('night').hidden = !v; clearTimeout(nightT); if (!v && on) nightT = setTimeout(() => night(true), 60e3); };
$('night').onclick = () => night(false); $('b-dark').onclick = () => night(true);
$('start').onclick = () => { on = true; audio(); run = { start: now(), gaps: 0, worst: 0, alerts: 0 }; lastFrame = 0; vAt = now(); eng.resume(); wantLock = true; awake(); $('setup').hidden = $('b-back').hidden = true; $('running').hidden = $('b-run').hidden = $('b-logw').hidden = false; $('b-sub').textContent = cfg.mode === 'cot' ? 'Watching the cot' : 'Watching the play area'; $('run-t').textContent = 'Just started'; zones(); note('Started watching'); night(false); scrollTo(0, 0); };
$('b-stop').onclick = () => { on = false; link.send('alert', { id: now(), kind: 'stopped', level: 'attention' }); hush(); stopPlay(); wantLock = false; lock && lock.release(); clearTimeout(nightT); note('Stopped after ' + dur(now() - run.start)); $('running').hidden = true; $('setup').hidden = $('b-back').hidden = false; $('b-st').textContent = 'Stopped'; $('b-sub').textContent = 'Not watching now.'; zones(); };
const pause = () => { if (!on) return; const p = now() < eng.pausedUntil; p ? eng.resume() : eng.pause(now(), 600e3); note(p ? 'Watching again' : 'Paused for 10 minutes'); $('b-pause').textContent = p ? 'Pause 10 min' : 'Watch again'; if (!p) setTimeout(() => { if (on && now() >= eng.pausedUntil) { $('b-pause').textContent = 'Pause 10 min'; note('Watching again'); } }, 601e3); };
$('b-pause').onclick = pause; addEventListener('pagehide', () => { if (on) link.send('alert', { id: now(), kind: 'stopped', level: 'attention' }); });
link.on('here', () => { if (stream) parentAt = now(); });
link.on('cmd', d => { if (!on) return; if (d.do === 'photo') sendPhoto('look'); if (d.do === 'play') play(String(d.id)); if (d.do === 'hush') { stopPlay(); hush(); } if (d.do === 'pause') pause(); });

/* ================= PARENT PHONE ================= */
let listening = false, beat = null, beatAt = 0, lostSaid = false, alarmId = null, lives = 0, offline = 0; const bits = new Map();
$('p-go').onclick = () => { audio(); listening = true; $('p-go').hidden = $('p-pre').hidden = true; $('p-on').hidden = false; wantLock = true; awake(); link.send('here', { t: now() }); face(); };
function alarm(kind, level, id) { const [h, p] = WORDS[kind]; alarmId = id; $('a-h').textContent = h; $('a-p').textContent = `${p} ${clock(now())}`; $('alarm').className = level; $('a-img').hidden = true; $('alarm').hidden = false; $('a-ok').focus(); ring(level); if (kind !== 'test') { const li = addLog($('p-log'), now(), h); li.dataset.id = id; } }
const shut = t => { hush(); $('alarm').hidden = true; if (t) addLog($('p-log'), now(), t); };
$('a-ok').onclick = () => shut($('a-h').textContent === 'Test alarm' ? '' : 'You are checking'); $('a-no').onclick = () => shut($('a-h').textContent === 'Test alarm' ? '' : 'False alarm');
addEventListener('keydown', e => { if (!$('alarm').hidden && e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('a-ok') ? $('a-no') : $('a-ok')).focus(); } });
function face() {
  const age = now() - beatAt, lost = beat && age > 15e3; let s = 'wait', h = 'Waiting', p = 'Start watching on the baby’s device';
  if (offline) { s = 'lost'; h = 'No connection'; p = 'This phone is offline. Alarms cannot reach you.'; }
  else if (lost) { s = 'lost'; h = 'Lost'; p = `Last heard ${dur(age)} ago`; }
  else if (beat) { s = beat.state; h = { quiet: 'Quiet', moving: 'Moving', loud: 'Loud', paused: 'Paused' }[s] || 'Watching'; p = `Watching for ${dur(now() - beat.since)}${beat.playing ? ' · playing sound' : ''}${typeof beat.bat === 'number' ? ` · on battery, ${beat.bat}%` : ''}`; }
  $('p-face').dataset.s = s; $('p-st').textContent = h; $('p-sub').textContent = p; for (const b of ['p-look', 'p-live', 'p-hush', 'p-pause']) $(b).disabled = !beat || lost; $('p-pause').textContent = beat && beat.state === 'paused' ? 'Watch again' : 'Pause 10 min';
}
let clipKey = '';
link.on('beat', d => {
  if (!listening || !(d.since > 0)) return; if (lostSaid) { lostSaid = false; addLog($('p-log'), now(), 'Baby device is back'); if (alarmId === 'lost') shut(''); } beat = d; beatAt = now(); face();
  const k = JSON.stringify(d.clips); if (k !== clipKey && Array.isArray(d.clips)) { clipKey = k; $('p-clips').textContent = ''; for (const c of d.clips.slice(0, 12)) { const b = document.createElement('button'); b.textContent = String(c.name).slice(0, 24); b.dataset.c = c.id; b.dataset.n = b.textContent; b.onclick = () => { const stop = beat && beat.playing === c.id; link.send('cmd', stop ? { do: 'hush' } : { do: 'play', id: c.id }); }; $('p-clips').append(b); } }
  for (const b of $('p-clips').children) { const me = d.playing === b.dataset.c; b.textContent = (me ? 'Stop ' : '') + b.dataset.n; b.setAttribute('aria-pressed', me); }
});
link.on('alert', d => { if (!listening || !WORDS[d.kind]) return; if (d.kind === 'stopped') { beat = null; setLive(false); face(); } alarm(d.kind, d.level === 'urgent' ? 'urgent' : 'attention', d.id); });
link.on('photo', d => {
  if (!listening) return; if (d.off) { $('p-ph').hidden = false; $('p-ph').textContent = 'Photos are off. Turn them on in the baby device’s settings.'; setLive(false); return; }
  if (!(d.n > 0 && d.n <= 20 && d.i >= 0 && d.i < d.n) || typeof d.d !== 'string') return; const b = bits.get(d.id) || []; b[d.i] = d.d; bits.set(d.id, b); while (bits.size > 6) bits.delete(bits.keys().next().value);
  if (b.filter(Boolean).length < d.n) return; bits.delete(d.id); const s = b.join(''); if (!/^[A-Za-z0-9+/=]+$/.test(s)) return; const src = 'data:image/jpeg;base64,' + s;
  $('p-photo').src = src; $('p-photo').hidden = $('p-ph').hidden = false; $('p-ph').textContent = 'Photo from ' + clock(now());
  if (d.why === alarmId && !$('alarm').hidden) { $('a-img').src = src; $('a-img').hidden = false; } const li = [...$('p-log').children].find(x => x.dataset.id === String(d.why)); if (li && !li.querySelector('img')) { const i = new Image(); i.src = src; i.alt = 'Photo at the alert'; li.append(i); }
});
const every = () => +$('p-every').value || 3, everyText = () => $('p-every').selectedOptions[0].textContent.replace(' seconds', ' s').replace(/ minutes?/, ' min');
const setLive = v => { clearInterval(lives); lives = v ? setInterval(() => link.send('cmd', { do: 'photo' }), every() * 1000) : 0; $('p-live').setAttribute('aria-pressed', !!v); $('p-live').textContent = v ? 'Stop photos' : 'New photo every ' + everyText(); if (v) link.send('cmd', { do: 'photo' }); };
$('p-every').value = String(store.get('every', 3)); if (!$('p-every').value) $('p-every').value = '3'; setLive(false);
$('p-every').onchange = () => { store.set('every', every()); setLive(!!lives); };
$('p-look').onclick = () => { $('p-ph').hidden = false; $('p-ph').textContent = 'Asking for a photo…'; link.send('cmd', { do: 'photo' }); }; $('p-live').onclick = () => setLive(!lives);
$('p-hush').onclick = () => link.send('cmd', { do: 'hush' }); $('p-pause').onclick = () => link.send('cmd', { do: 'pause' }); $('p-test').onclick = () => alarm('test', 'attention', 'test');
let downAt = 0; setInterval(() => {
  if (!listening) return; link.send('here', { t: now() });
  if (link.ok) downAt = 0; else downAt = downAt || now(); const off = downAt && now() - downAt > 8000; if (off && !offline && beat) addLog($('p-log'), now(), 'This phone lost its connection'); offline = off ? 1 : 0;
  if (beat && now() - beatAt > 15e3 && !lostSaid) { lostSaid = true; setLive(false); alarm('lost', 'urgent', 'lost'); } face();
}, 3000);

let r0 = 'home'; try { r0 = sessionStorage.getItem('bm.role') || 'home'; } catch {} show(['baby', 'parent'].includes(r0) ? r0 : 'home');
const last = store.get('run', null); if (r0 === 'baby' && last && last.end) $('b-sub').textContent = `Last run: ${dur(last.end - last.start)}, ${last.gaps ? `${last.gaps} gaps, longest ${dur(last.worst)}` : 'no gaps'}. Point the camera at the whole cot or play area.`;
}
