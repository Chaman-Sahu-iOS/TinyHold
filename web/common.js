/* Shared by both devices: server link, sound, screen lock, pairing. */
const $ = i => document.getElementById(i), now = () => Date.now(), E = window.BabyEngine;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bm.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bm.' + k, JSON.stringify(v)); } catch {} } };
const clock = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dur = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
const WORDS = {
  sound: ['Loud sound', 'Loud for about 10 seconds. The baby may be crying.'], danger: ['Danger zone', 'Something moved in the danger zone.'],
  left: ['Check baby', 'Movement at the edge of the zone, then nothing inside.'], dark: ['Camera is dark', 'The camera is covered or the room is too dark to see.'],
  camera: ['Camera stopped', 'The picture stopped on the baby’s device.'], lost: ['Baby device lost', 'No signal from the baby’s device for 15 seconds.'],
  stopped: ['Watching stopped', 'Someone pressed Stop or closed the page on the baby’s device.'], test: ['Test alarm', 'This is only a test. The alarm works on this phone.']
};


/* ---------- server ---------- */
const api = async (method, path, body) => {
  const raw = body instanceof Blob, r = await fetch('/api/' + path, { method, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), headers: body === undefined || raw ? {} : { 'Content-Type': 'application/json' } });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(typeof d.detail === 'string' ? d.detail : 'Something went wrong'), { status: r.status }); return d;
};
const link = { ok: false, handlers: {}, since: now(), sock: null, tries: 0,
  on(k, f) { this.handlers[k] = f; }, send(k, d, to) { if (this.sock && this.sock.readyState === 1) { this.sock.send(JSON.stringify({ k, d, to })); return true; } return false; },
  open() {
    clearTimeout(this.t); if (this.sock) { const o = this.sock; this.sock = null; o.close(); } const s = this.sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    s.onmessage = e => { const m = JSON.parse(e.data); if (m.k === 'hello') { this.ok = true; this.tries = 0; this.since = now(); } const f = this.handlers[m.k]; if (f) f(m.d, m.from); };
    s.onclose = e => { if (this.sock !== s) return; if (this.ok) this.since = now(); this.ok = false; const f = this.handlers.down; f && f(); if (e.code === 4401) { api('GET', 'me').catch(x => { if (x.status === 401) location.reload(); }); }
      this.t = setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.tries++)); };
  },
  /* the phone may think a dead connection is fine; if nothing was heard for a while, start again */
  stale(from) { this.ok = false; this.since = from; this.open(); const f = this.handlers.down; f && f(); } };
addEventListener('online', () => { link.tries = 0; link.open(); });

/* ---------- sound ---------- */
let ac; const audio = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
const tone = (f, at, d, v, type = 'sine') => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .05); };
let ringer; const ring = (level) => { hush(); const f = () => { audio(); for (const a of [0, .3, .6]) tone(level === 'urgent' ? 980 : 660, a, .26, .5, 'square'); try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch {} }; f(); ringer = setInterval(f, level === 'urgent' ? 1600 : 3200); };
const hush = () => { clearInterval(ringer); ringer = 0; };

/* ---------- keep the screen awake ---------- */
let lock = null, wantLock = false;
const awake = async () => { if (!wantLock || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } catch { lock = null; } };
document.addEventListener('visibilitychange', () => { awake(); if (!document.hidden && !link.ok && me) { link.tries = 0; link.open(); } });
const addLog = (ul, t, text, img) => { const li = document.createElement('li'), a = document.createElement('time'), b = document.createElement('span'); a.textContent = clock(t); b.textContent = text; li.append(a, b); if (img) { const i = new Image(); i.src = img; i.alt = 'Photo at ' + clock(t); li.append(i); } ul.prepend(li); while (ul.children.length > 60) ul.lastChild.remove(); return li; };

const show = r => { for (const i of ['pairing', 'baby', 'parent']) $(i).hidden = i !== r; scrollTo(0, 0); };
let me = null;
