/* Baby monitor detection engine. No AI, no DOM: give it small grey frames and sound levels, it calls onAlert.
   Times are milliseconds. Zones are {x0,y0,x1,y1} as fractions of the picture. */
(function (root) {
  const W = 96, H = 72;
  const RULES = {
    danger: { level: 'urgent', cool: 45e3 }, left: { level: 'urgent', cool: 45e3 }, camera: { level: 'urgent', cool: 60e3 },
    sound: { level: 'attention', cool: 60e3 }, dark: { level: 'attention', cool: 300e3 }
  };
  const inside = (z, x, y) => x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1;

  class Engine {
    constructor(opts = {}) {
      this.o = Object.assign({ mode: 'cot', move: 3, hear: 3, watch: { x0: .1, y0: .1, x1: .9, y1: .9 }, danger: null, onAlert() {} }, opts);
      this.hit = new Uint8Array(W * H); this.prev = null; this.last = {}; this.floor = null; this.sounds = []; this.dang = [];
      this.tCore = this.tEdge = this.tLoud = -1e9; this.armed = false; this.darkFrom = 0; this.pausedUntil = 0; this.muteUntil = 0; this.level = 0; this.motion = 0;
      this.maps();
    }
    set(o) { Object.assign(this.o, o); this.maps(); this.armed = false; }
    /* one byte per pixel: 1 = middle of the watch zone, 2 = its edge, 4 = danger zone */
    maps() {
      const m = this.map = new Uint8Array(W * H), a = this.o.watch, d = this.o.danger, ex = (a.x1 - a.x0) * .16, ey = (a.y1 - a.y0) * .16;
      const core = { x0: a.x0 + ex, x1: a.x1 - ex, y0: a.y0 + ey, y1: a.y1 - ey };
      this.nWatch = 0; this.nDanger = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = (x + .5) / W, v = (y + .5) / H; let k = 0;
        if (inside(a, u, v)) { k = inside(core, u, v) ? 1 : 2; this.nWatch++; }
        if (d && inside(d, u, v)) { k |= 4; this.nDanger++; }
        m[y * W + x] = k;
      }
    }
    alert(kind, t) {
      if (t < this.pausedUntil || t - (this.last[kind] ?? -1e9) < RULES[kind].cool) return false;
      this.last[kind] = t; this.o.onAlert({ kind, level: RULES[kind].level, t }); return true;
    }
    pause(t, ms) { this.pausedUntil = t + ms; this.armed = false; this.sounds = []; this.dang = []; }
    resume() { this.pausedUntil = 0; this.last = {}; }

    frame(g, t) {
      let sum = 0; for (let i = 0; i < g.length; i++) sum += g[i];
      const mean = sum / g.length; let dev = 0; for (let i = 0; i < g.length; i += 3) dev += Math.abs(g[i] - mean); dev /= g.length / 3;
      if (mean < 12 || dev < 3) { if (!this.darkFrom) this.darkFrom = t; if (t - this.darkFrom > 5000) this.alert('dark', t); } else this.darkFrom = 0;
      const p = this.prev; this.prev = Uint8Array.from(g); if (!p) return this.status(t);
      let shift = 0; for (let i = 0; i < g.length; i++) shift += g[i] - p[i]; shift /= g.length;   // a lamp or cloud changes everything equally
      const thr = 26 - this.o.move * 3; let core = 0, edge = 0, dan = 0, all = 0; const hit = this.hit;
      for (let i = 0; i < g.length; i++) {
        const d = g[i] - p[i] - shift; if (d < thr && d > -thr) { hit[i] = 0; continue; }
        const v = hit[i] = d > 0 ? 1 : 2; all++;
        if (!(i % W && hit[i - 1] === v) && !(i >= W && hit[i - W] === v)) continue;              // camera grain is lone specks; bodies are patches
        const k = this.map[i]; if (k & 1) core++; else if (k & 2) edge++; if (k & 4) dan++;
      }
      if (all > g.length * .6) return this.status(t);                                             // light switched or camera knocked
      const need = [.03, .02, .012, .008, .005][this.o.move - 1];
      this.motion = Math.min(1, (core + edge) / this.nWatch / .15);
      if (core > this.nWatch * need * .6) { this.tCore = t; this.armed = true; }
      if (edge > this.nWatch * need * .5) this.tEdge = t;
      if (this.nDanger) {
        this.dang.push(dan > Math.max(3, this.nDanger * need * .9)); if (this.dang.length > 5) this.dang.shift();
        if (this.dang.filter(Boolean).length >= 3 && this.alert('danger', t)) this.dang = [];
      }
      if (this.o.mode === 'play' && this.armed && this.tEdge >= this.tCore - 500 && t - Math.max(this.tEdge, this.tCore) >= 10e3) { this.armed = false; this.alert('left', t); }
      return this.status(t);
    }

    sound(db, t) {
      if (t < this.muteUntil) { this.sounds = []; return this.status(t); }
      if (this.floor === null) this.floor = Math.min(db, -45);
      const loud = db > this.floor + (20 - this.o.hear * 3) && db > -30 - this.o.hear * 4;
      this.floor += db < this.floor ? (db - this.floor) * .2 : loud ? .002 : Math.min(.05, (db - this.floor) * .02);
      this.level = Math.max(0, Math.min(1, (db + 70) / 60)); if (loud) this.tLoud = t;
      this.sounds.push([t, loud]); while (this.sounds.length && t - this.sounds[0][0] > 10e3) this.sounds.shift();
      const n = this.sounds.length, hits = this.sounds.reduce((a, s) => a + s[1], 0);             // crying has breaths, so half the time is enough
      if (n > 20 && t - this.sounds[0][0] > 9e3 && hits / n >= .5 && this.alert('sound', t)) this.sounds = [];
      return this.status(t);
    }
    status(t) {
      if (t < this.pausedUntil) return 'paused';
      if (t - this.tLoud < 3000) return 'loud';
      return t - Math.max(this.tCore, this.tEdge) < 4000 ? 'moving' : 'quiet';
    }
  }
  const api = { Engine, W, H, RULES };
  if (typeof module !== 'undefined') module.exports = api; else root.BabyEngine = api;
})(typeof self !== 'undefined' ? self : this);
