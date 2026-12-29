/* ================= PARENT PHONE ================= */
let beat = null, beatAt = 0, lost = false, alarm = null, clipKey = '', downRing = false, tested = 0;
const heard = () => link.ok && beat;

/* ---------- alarm: the server decides, this phone shows and rings ---------- */
function showAlarm(a) {
  const fresh = !alarm || alarm.id !== a.id || alarm.level !== a.level; alarm = a; const [h, p] = WORDS[a.kind] || ['Check baby', ''];
  $('a-h').textContent = h; $('a-p').textContent = `${p} ${clock(a.t * 1000)}`; $('alarm').className = a.level; if (fresh) $('a-img').hidden = true; $('alarm').hidden = false; if (fresh) { $('a-ok').focus(); ring(a.level); loadLog(); }
}
const hideAlarm = () => { alarm = null; hush(); $('alarm').hidden = true; };
async function answer(text) {
  const a = alarm; if (!a) return; hush(); if (a.id === 'down') { downRing = true; hideAlarm(); return; }
  if (!link.send('ack', { id: a.id, text })) try { await api('POST', 'ack', { id: a.id, text }); } catch {} hideAlarm(); if (text === 'Checking' && a.kind !== 'test') watchLive(true);
}
$('a-ok').onclick = () => answer('Checking'); $('a-no').onclick = () => answer('False alarm');
addEventListener('keydown', e => { if (!$('alarm').hidden && e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('a-ok') ? $('a-no') : $('a-ok')).focus(); } });

/* ---------- status ---------- */
function face() {
  let s = 'wait', h = 'Waiting', p = 'Start watching on the baby’s device';
  if (!link.ok) { s = 'lost'; h = 'No connection'; p = `This phone cannot reach the server. Last seen ${dur(now() - link.since)} ago.`; }
  else if (lost) { s = 'lost'; h = 'Lost'; p = 'The baby’s device is not answering'; }
  else if (beat) { s = beat.state; h = { quiet: 'Quiet', moving: 'Moving', loud: 'Loud', paused: 'Paused' }[s] || 'Watching'; p = `Watching for ${dur(now() - beat.since)}${beat.playing ? ' · playing sound' : ''}${typeof beat.bat === 'number' ? ` · on battery, ${beat.bat}%` : ''}`; }
  $('p-face').dataset.s = s; $('p-st').textContent = h; $('p-sub').textContent = p; const off = !heard() || lost; for (const b of ['p-hush', 'p-pause']) $(b).disabled = off; $('p-pause').textContent = beat && beat.state === 'paused' ? 'Watch again' : 'Pause 10 min'; $('l-go').disabled = !link.ok;
}
function onBeat(d) {
  if (!(d.since > 0)) return; beat = d; beatAt = now(); lost = false; const k = JSON.stringify(d.clips);
  if (k !== clipKey && Array.isArray(d.clips)) { clipKey = k; $('p-clips').textContent = ''; for (const c of d.clips.slice(0, 12)) { const b = document.createElement('button'); b.dataset.c = c.id; b.dataset.n = String(c.name).slice(0, 24); b.onclick = () => link.send('cmd', beat && beat.playing === c.id ? { do: 'hush' } : { do: 'play', id: c.id }); $('p-clips').append(b); } }
  for (const b of $('p-clips').children) { const mine = d.playing === b.dataset.c; b.textContent = (mine ? 'Stop ' : '') + b.dataset.n; b.setAttribute('aria-pressed', mine); } face();
}
async function loadLog() {
  let l; try { l = await api('GET', 'events'); } catch { return; } const ul = $('p-log'); ul.textContent = ''; $('p-none').hidden = l.length > 0;
  for (const e of l) { const li = document.createElement('li'), t = document.createElement('time'), b = document.createElement('span'), d = new Date(e.t * 1000); t.textContent = (d.toDateString() === new Date().toDateString() ? '' : d.toLocaleDateString([], { weekday: 'short' }) + ' ') + clock(d); b.textContent = (WORDS[e.kind] || [e.kind])[0] + (e.answer ? ` · ${e.answer}` : ''); b.style.flex = '1'; li.append(t, b); if (e.photo) { const g = document.createElement('button'); g.textContent = 'Photo'; g.onclick = () => { const i = new Image(); i.src = '/api/photo/' + e.id; i.alt = 'Photo at the alert'; g.replaceWith(i); }; li.append(g); } ul.append(li); }
}
function parentStart() {
  link.on('hello', d => { lost = d.lost; beat = null; if (d.beat) onBeat(d.beat); if (alarm && alarm.id === 'down') hideAlarm(); downRing = false; if (d.alarm) showAlarm(d.alarm); else if (alarm) hideAlarm(); face(); loadLog(); });
  link.on('beat', onBeat); link.on('alarm', a => { if (a.kind === 'lost') { lost = true; stopLive(); } if (a.kind === 'stopped') { beat = null; stopLive(); } showAlarm(a); face(); });
  link.on('closed', d => { if (alarm && alarm.id === d.id) hideAlarm(); loadLog(); }); link.on('event', loadLog);
  link.on('photo', d => { if (alarm && alarm.id === d.id) { $('a-img').src = '/api/photo/' + d.id; $('a-img').hidden = false; } loadLog(); }); link.on('down', () => { stopLive(); face(); }); link.on('rtc', onRtc);
  setInterval(() => { if (link.ok && beat && !lost && now() - beatAt > 20e3) link.stale(beatAt); face(); if (!link.ok && beat && now() - link.since > 15e3 && !alarm && !downRing) showAlarm({ id: 'down', kind: 'down', level: 'urgent', t: now() / 1000 }); }, 2000); face(); loadLog(); pushState(); devices();
}
WORDS.down = ['No connection', 'This phone cannot reach the server, so alarms may not arrive. Go and check on the baby.'];
$('p-go').onclick = () => { audio(); wantLock = true; awake(); $('p-pre').hidden = true; $('p-on').hidden = false; if (alarm) ring(alarm.level); };
$('p-hush').onclick = () => link.send('cmd', { do: 'hush' }); $('p-pause').onclick = () => link.send('cmd', { do: 'pause' }); $('p-test').onclick = () => link.send('test', {});

/* ---------- live video and hold to talk ---------- */
let pc = null, mine = null, sender = null, liveT = 0, iceWait = [], hearing = true;
const liveSay = t => { $('l-say').textContent = t; $('l-say').hidden = !t; };
function stopLive(text = '') { clearTimeout(liveT); if (pc) { link.send('rtc', { type: 'bye' }); pc.close(); } pc = null; sender = null; iceWait = []; if (mine) mine.stop(); mine = null; $('l-v').srcObject = null; $('l-box').hidden = true; $('l-go').textContent = 'Watch live'; liveSay(text); }
function watchLive(v) {
  if (!v) return stopLive(); stopLive('Connecting…'); $('l-go').textContent = 'Stop live'; pc = new RTCPeerConnection({ iceServers: me.ice }); const p = pc;
  p.onicecandidate = e => link.send('rtc', { type: 'ice', c: e.candidate && e.candidate.toJSON() });
  p.ontrack = e => { const el = $('l-v'); el.srcObject = e.streams[0] || el.srcObject; el.muted = !hearing; el.play().catch(() => { el.muted = true; hearing = false; hearPaint(); el.play().catch(() => {}); }); };
  p.onconnectionstatechange = () => { if (p !== pc) return; if (p.connectionState === 'connected') { clearTimeout(liveT); $('l-box').hidden = false; liveSay(''); $('l-box').closest('.card').scrollIntoView({ block: 'start', behavior: 'smooth' }); } if (p.connectionState === 'failed') stopLive('The live picture was lost. Tap Watch live to try again. Alarms still work.'); };
  liveT = setTimeout(() => { if (p === pc) stopLive('The live picture could not connect. Check that the camera is on, and that both devices are on the same Wi-Fi or on Tailscale. Alarms still work.'); }, 15e3); link.send('rtc', { type: 'want' });
}
async function onRtc(d) {
  if (d.type === 'no') return stopLive('The camera is off on the baby’s device, or three phones are already watching.'); const p = pc; if (!p) return;
  if (d.type === 'offer') { await p.setRemoteDescription({ type: 'offer', sdp: d.sdp }); for (const c of iceWait.splice(0)) p.addIceCandidate(c).catch(() => {}); const t = p.getTransceivers().find(x => x.receiver.track.kind === 'audio'); if (t) { t.direction = t.direction === 'inactive' ? 'sendonly' : 'sendrecv'; sender = t.sender; } await p.setLocalDescription(await p.createAnswer()); link.send('rtc', { type: 'answer', sdp: p.localDescription.sdp }); }
  if (d.type === 'ice' && d.c) p.remoteDescription ? p.addIceCandidate(d.c).catch(() => {}) : iceWait.push(d.c);
}
const hearPaint = () => { $('l-hear').textContent = hearing ? 'Mute baby' : 'Hear baby'; $('l-hear').setAttribute('aria-pressed', !hearing); };
$('l-go').onclick = () => watchLive(!pc); $('l-hear').onclick = () => { hearing = !hearing; $('l-v').muted = !hearing; hearPaint(); };
let holding = false;
async function talk(v) {
  if (v === holding) return; holding = v; const b = $('l-talk');
  if (v) {
    if (!sender) { holding = false; return; } b.textContent = 'Wait…';
    try { if (!mine) { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); mine = s.getAudioTracks()[0]; await sender.replaceTrack(mine); } } catch { holding = false; b.textContent = 'Hold to talk'; liveSay('The microphone was not allowed on this phone.'); return; }
    if (!holding) { mine.enabled = false; b.textContent = 'Hold to talk'; return; } mine.enabled = true; $('l-v').muted = true; link.send('rtc', { type: 'talk', on: true }); b.textContent = 'Talking to baby'; b.setAttribute('aria-pressed', true);
  } else { if (mine) mine.enabled = false; $('l-v').muted = !hearing; link.send('rtc', { type: 'talk', on: false }); b.textContent = 'Hold to talk'; b.setAttribute('aria-pressed', false); }
}
{ const b = $('l-talk'); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); talk(true); }; b.onpointerup = b.onpointercancel = b.onblur = () => talk(false); b.oncontextmenu = e => e.preventDefault(); b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); talk(true); } }; b.onkeyup = () => talk(false); }

/* ---------- notifications that reach a locked phone ---------- */
const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const nSay = (t, btn) => { $('n-say').textContent = t; $('n-go').hidden = !btn; $('n-go').textContent = btn || ''; };
async function pushState() {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; $('n-test').hidden = true;
  if (!can) return nSay(iphone && !installed ? 'On iPhone, first add this app to the Home Screen: tap Share, then Add to Home Screen. Open it from there and come back to this card.' : 'This browser cannot get alarms while the phone is locked. Use Chrome on Android, or Safari on iPhone from the Home Screen.');
  if (Notification.permission === 'denied') return nSay('Notifications are blocked for this app. Turn them on in the phone’s settings, then reopen it.');
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub && Notification.permission === 'granted') { try { await api('POST', 'push', sub.toJSON()); } catch (e) { return nSay(e.message, 'Try again'); } nSay('On. Alarms also arrive when this phone is locked. Silent mode and Focus can still hide the sound, so allow this app in Focus.'); $('n-test').hidden = false; } else nSay('Off. If you lock this phone now, you will not get alarms.', 'Turn on alarms for a locked phone');
}
$('n-go').onclick = async () => {
  try { if (await Notification.requestPermission() !== 'granted') return pushState(); const k = Uint8Array.from(atob(me.push_key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), reg = await navigator.serviceWorker.ready; await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); }
  catch { return nSay('The phone could not register for alarms. Check its internet connection.', 'Try again'); } pushState();
};
$('n-test').onclick = async () => { const n = $('n-test'); n.disabled = true; n.textContent = 'Lock the phone now…'; try { const r = await api('POST', 'push/test?wait=6'); n.textContent = r.sent ? 'Sent. Did it ring?' : 'It did not go through'; } catch (e) { n.textContent = e.status ? 'It did not go through' : 'Did it ring?'; } n.disabled = false; setTimeout(() => { n.textContent = 'Test in 6 seconds'; }, 8000); };

/* ---------- family devices ---------- */
async function devices() {
  let l; try { l = await api('GET', 'devices'); } catch { return; } const ul = $('d-list'); ul.textContent = '';
  for (const d of l) { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('button'); a.style.flex = '1'; a.textContent = `${d.name} · ${d.role === 'baby' ? 'watches the baby' : 'parent'}${d.me ? ' · this phone' : d.open ? ' · open now' : ''}${d.role === 'parent' ? (d.push ? ' · locked alarms on' : ' · locked alarms off') : ''}`; b.textContent = 'Remove'; b.onclick = () => { if (b.dataset.sure) api('DELETE', 'devices/' + d.id).then(() => d.me ? location.reload() : devices()); else { b.dataset.sure = 1; b.textContent = 'Tap again to remove'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Remove'; }, 4000); } }; li.append(a, b); ul.append(li); }
}
$('d-add').onclick = async () => { const r = await api('POST', 'code'); $('d-qr').src = 'data:image/svg+xml,' + encodeURIComponent(r.svg); $('d-code').textContent = `${r.code.slice(0, 5)}-${r.code.slice(5)}`; $('d-new').hidden = false; const t = setInterval(() => { if ($('d-new').hidden) clearInterval(t); devices(); }, 5000); setTimeout(() => { $('d-new').hidden = true; }, r.minutes * 6e4); };
