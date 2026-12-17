// Don't Eat Me: the 3D sewers, McCoooKee himself, the screens, saves and synth sound (jazz included).
// Rules and his brain live in core.js.
import * as THREE from './three.min.js';
import * as C from './core.js';

const qs = new URLSearchParams(location.search), TEST = qs.has('test'), DEBUG = TEST || qs.has('debug');
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = C.TILE;

// ---------- saves ----------
const PFX = TEST ? 'donteatme.test.' : 'donteatme.';
const store = {
  get(k, d) { try { const v = localStorage.getItem(PFX + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch { } },
  del(k) { try { localStorage.removeItem(PFX + k); } catch { } },
};
let players = store.get('players', []), me = null, save = null;
const blank = () => ({ made: {}, stars: {}, facts: [], ease: {}, ending: false });
const persist = () => { if (me) store.set('v1.' + me.id, save); };
function pickPlayer(p) { me = p; save = { ...blank(), ...store.get('v1.' + p.id, {}) }; store.set('last', p.id); }
const levelOpen = i => i === 0 || !!save.made[C.LEVELS[i - 1].id];
let soundOn = store.get('sound', true);

// ---------- sound: all synth, no files ----------
const BASS = [[87.31, 110, 130.81, 155.56], [58.27, 73.42, 87.31, 103.83], [87.31, 110, 130.81, 116.54], [65.41, 82.41, 98, 116.54]];
const AU = {
  ctx: null, out: null, jazz: null, shaper: null, pan: null, next: 0, beat: 0, lvl: 0, wob: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC();
      this.out = this.ctx.createGain(); this.out.gain.value = soundOn ? 0.55 : 0; this.out.connect(this.ctx.destination);
      this.jazz = this.ctx.createGain(); this.jazz.gain.value = 0;
      this.shaper = this.ctx.createWaveShaper(); this.setDrive(0);
      this.pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.ctx.createGain();
      this.jazz.connect(this.shaper); this.shaper.connect(this.pan); this.pan.connect(this.out);
      this.next = this.ctx.currentTime + 0.1;
    } catch { this.ctx = null; }
  },
  set(on) { soundOn = on; store.set('sound', on); if (this.out) this.out.gain.value = on ? 0.55 : 0; },
  setDrive(k) { const n = 256, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } this.shaper.curve = c; },
  tone(f, dur, type = 'sine', vol = 0.3, f2 = null, at = 0, dest = null) {
    if (!this.ctx) return; const t = Math.max(this.ctx.currentTime, at || this.ctx.currentTime), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + dur + 0.03);
  },
  blip(f, dur = 0.1, type = 'sine', vol = 0.3, f2 = null, delay = 0) { if (this.ctx) this.tone(f, dur, type, vol, f2, this.ctx.currentTime + delay); },
  noise(dur = 0.2, vol = 0.3, freq = 800, delay = 0, type = 'lowpass', dest = null, pan = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay, n = Math.max(1, Math.floor(this.ctx.sampleRate * dur)), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = buf; f.type = type; f.frequency.value = freq; g.gain.value = vol; src.connect(f); f.connect(g);
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest || this.out); } else g.connect(dest || this.out);
    src.start(t);
  },
  // the jazz: walking bass, ride cymbal, little piano stabs. Louder the closer he is; it bends and growls when he's after you.
  jazzTick(level, pan, chase, rogue) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime, target = soundOn ? level : 0;
    this.jazz.gain.setTargetAtTime(target * 0.9, now, 0.25);
    if (this.pan.pan) this.pan.pan.setTargetAtTime(clamp(pan, -0.85, 0.85), now, 0.1);
    if (chase !== this.lastChase) { this.setDrive(chase ? 5 : rogue ? 2 : 0); this.lastChase = chase; }
    const spb = 60 / (chase ? 172 : 128);
    if (this.next < now - 0.5) this.next = now + 0.05;
    while (this.next < now + 0.2) {
      const t = this.next, b = this.beat++, bar = Math.floor(b / 4) % 4, q = b % 4;
      if (level > 0.01) {
        const wob = rogue ? 1 + (Math.random() - 0.5) * 0.06 : 1;
        this.tone(BASS[bar][q] * wob, spb * 0.9, 'triangle', 0.5, null, t, this.jazz);
        this.noiseAt(t, 0.12, 0.09, 7000);
        if (q === 1 || q === 3) { this.noiseAt(t + spb * 0.66, 0.06, 0.06, 7500); const ch = BASS[bar].map(f => f * 4 * wob); ch.slice(1).forEach(f => this.tone(f, 0.16, 'sine', 0.07, null, t + spb * 0.66, this.jazz)); }
        if (chase && q === 0) this.tone(BASS[bar][0] * 8, spb * 0.5, 'square', 0.05, BASS[bar][0] * 7.6, t, this.jazz);
      }
      this.next += spb;
    }
  },
  noiseAt(t, dur, vol, freq) {
    const n = Math.floor(this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = buf; f.type = 'highpass'; f.frequency.value = freq; g.gain.value = vol; src.connect(f); f.connect(g); g.connect(this.jazz); src.start(t);
  },
  pick() { this.blip(700, 0.08, 'triangle', 0.25, 1100); this.blip(1100, 0.1, 'triangle', 0.2, 1500, 0.07); },
  page() { [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.16, 'triangle', 0.22, null, i * 0.08)); },
  battery() { this.blip(400, 0.2, 'square', 0.1, 1200); },
  sting() { this.blip(1480, 0.9, 'sawtooth', 0.09, 1400); this.blip(1568, 0.9, 'sawtooth', 0.09, 1500); this.blip(98, 0.8, 'sine', 0.4, 70); },
  softSting() { this.blip(1240, 0.7, 'sine', 0.06, 1180); this.blip(1318, 0.7, 'sine', 0.06, 1250); },
  screech() { this.noise(0.6, 0.35, 2600, 0, 'bandpass'); this.blip(900, 0.5, 'sawtooth', 0.15, 300); this.blip(950, 0.5, 'square', 0.08, 320); },
  honk() { this.blip(180, 0.35, 'square', 0.22, 120); this.blip(240, 0.35, 'square', 0.14, 160); this.noise(0.15, 0.15, 900); },
  horn() { [349, 440, 523].forEach(f => this.blip(f, 0.35, 'sawtooth', 0.07, f * 0.94)); },
  scream() { this.noise(0.9, 0.7, 1800, 0, 'bandpass'); this.blip(1200, 0.8, 'sawtooth', 0.3, 160); this.blip(1260, 0.8, 'square', 0.18, 140); this.blip(60, 0.8, 'sine', 0.6, 30); },
  wahwah() { [392, 370, 349, 330].forEach((f, i) => this.blip(f, i === 3 ? 0.8 : 0.32, 'sawtooth', 0.1, i === 3 ? 300 : null, i * 0.34)); },
  heard() { this.blip(180, 0.25, 'square', 0.12, 260); this.blip(260, 0.2, 'square', 0.1, 200, 0.2); },
  thunk() { this.noise(0.4, 0.6, 200); this.blip(60, 0.5, 'sine', 0.5, 35); },
  creak() { this.blip(140, 0.6, 'sawtooth', 0.1, 90); this.noise(0.5, 0.15, 400, 0.1); this.blip(660, 0.12, 'triangle', 0.18, null, 0.6); this.blip(990, 0.18, 'triangle', 0.18, null, 0.72); },
  clank(vol = 0.3, pan = 0) { this.noise(0.15, vol, 3200, 0, 'bandpass', null, pan); this.blip(1900, 0.12, 'square', vol * 0.25, 1500); },
  rumble() { this.noise(2.2, 0.5, 120); this.blip(45, 2, 'sine', 0.5, 30); },
  pop(vol, pan) { this.noise(0.09, vol, 5000, 0, 'highpass', null, pan); this.noise(0.15, vol * 0.6, 900, 0, 'lowpass', null, pan); },
  munch(vol, pan) { for (let i = 0; i < 4; i++) this.noise(0.08, vol, 700, i * 0.18, 'lowpass', null, pan); },
  drop() { this.blip(300, 0.1, 'triangle', 0.15, 200); },
  whoosh() { this.noise(0.35, 0.25, 1400, 0, 'bandpass'); },
  bonk() { this.clank(0.5); this.blip(220, 0.3, 'triangle', 0.3, 110); },
  step(wet) { this.noise(wet ? 0.18 : 0.07, wet ? 0.12 : 0.05, wet ? 900 : 300); },
  hisStep(vol, pan) { this.noise(0.09, vol, 500, 0, 'lowpass', null, pan); this.blip(110, 0.06, 'square', vol * 0.25); },
  drip(vol) { this.blip(1800 + Math.random() * 900, 0.06, 'sine', vol, 900); },
  heart(vol) { this.blip(55, 0.12, 'sine', vol, 40); this.blip(50, 0.12, 'sine', vol * 0.7, 38, 0.17); },
  light() { this.blip(2200, 0.03, 'square', 0.08); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.blip(f, 0.2, 'triangle', 0.22, null, i * 0.11)); },
};

// ---------- renderer ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 80);
let scene = new THREE.Scene();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const matCache = new Map();
const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color: c, ...o })); return matCache.get(k); };
const B = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
function canvasTex(w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const sprite = (tex, w, h, o = {}) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, ...o })); s.scale.set(w, h, 1); return s; };
const seeded = C.rng(7);

const TEX = {};
function textures() {
  if (TEX.brick) return TEX;
  TEX.brick = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1c1a14'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 4; col++) {
      const x = col * 64 + (row % 2 ? 32 : 0), y = row * 32, v = 40 + seeded() * 30;
      g.fillStyle = `rgb(${v + 30},${v + 18},${v})`; g.fillRect(x + 2, y + 2, 60, 28); g.fillRect(x - 256 + 2, y + 2, 60, 28);
    }
    for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(60,110,50,${seeded() * 0.35})`; g.fillRect(seeded() * w, h * 0.55 + seeded() * h * 0.45, 6 + seeded() * 20, 3 + seeded() * 10); }
    const gr = g.createLinearGradient(0, h, 0, h * 0.5); gr.addColorStop(0, 'rgba(40,70,30,.75)'); gr.addColorStop(1, 'rgba(40,70,30,0)'); g.fillStyle = gr; g.fillRect(0, h * 0.5, w, h * 0.5);
    for (let i = 0; i < 10; i++) { const x = seeded() * w; g.fillStyle = 'rgba(20,30,15,.35)'; g.fillRect(x, 0, 2 + seeded() * 3, h * (0.3 + seeded() * 0.6)); }
  }, [1, 1.5]);
  TEX.floor = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#26281f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = 25 + seeded() * 35; g.fillStyle = `rgba(${v},${v + 4},${v - 4},.5)`; g.fillRect(seeded() * w, seeded() * h, 3, 3); }
    g.strokeStyle = '#15160f'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(50,90,40,.25)'; g.beginPath(); g.ellipse(seeded() * w, seeded() * h, 10 + seeded() * 30, 6 + seeded() * 14, seeded() * 3, 0, 7); g.fill(); }
  });
  TEX.water = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#16371f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(120,255,150,${0.08 + seeded() * 0.15})`; g.lineWidth = 2; g.beginPath(); const x = seeded() * w, y = seeded() * h; g.arc(x, y, 4 + seeded() * 12, 0, Math.PI * (0.5 + seeded())); g.stroke(); }
  }, [1, 1]);
  TEX.page = canvasTex(128, 160, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(4, 4, w - 8, h - 8); g.strokeStyle = '#9ab'; g.lineWidth = 2;
    for (let y = 30; y < h - 10; y += 16) { g.beginPath(); g.moveTo(12, y); g.lineTo(w - 12, y); g.stroke(); }
    g.fillStyle = '#5a3a1a'; g.font = 'bold 22px Comic Sans MS, sans-serif'; g.fillText('Facts:', 14, 26);
    g.fillStyle = '#3a2012'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + i * 18, 60 + (i % 2) * 40, 6, 0, 7); g.fill(); }
    g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(w - 30, h); g.lineTo(w, h - 26); g.lineTo(w, h); g.fill();
  });
  TEX.sign = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#d9c39a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a3a1a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#7a1a10'; g.font = 'bold 54px Comic Sans MS, sans-serif'; g.textAlign = 'center'; g.fillText("DON'T", w / 2, 56); g.fillText('EAT ME', w / 2, 112);
  });
  TEX.plaque = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#5a3418'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0b870'; g.font = 'bold 40px Georgia, serif'; g.textAlign = 'center'; g.fillText('THE COOKIE', w / 2, 46);
  });
  TEX.glow = canvasTex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  return TEX;
}

// ---------- McCoooKee, built from the drawings ----------
// look 0: fresh off the stage · 1: scuffed · 2: cracked, one red eye, wires · 3: the rogue: saw hand, candy-cane hook, crooked hat, teeth
const COOKIE = 0xb57a43, CHIP = 0x2e1a0e, DARKCHIP = 0x1a0e07, METAL = 0x6c6f72;
const BALLOONS = [0xff7ab8, 0xff9a3a, 0x7ad66b, 0x4a7aff, 0xff4848, 0x5ad6d0];
function chips(group, n, place, r0 = 0.018, r1 = 0.034, skip = 0) {
  const geo = new THREE.SphereGeometry(1, 7, 5);
  for (let i = 0; i < n; i++) { if (seeded() < skip) continue; const p = place(); const r = r0 + seeded() * (r1 - r0); const m = mesh(geo, M(i % 3 ? CHIP : DARKCHIP), p.x, p.y, p.z); m.scale.set(r, r * 0.7, r); group.add(m); }
}
function makeMc(look = 0) {
  const g = new THREE.Group(), u = g.userData;
  const skin = M(COOKIE), metal = M(METAL), dark = M(0x111111);
  const rogue = look >= 3, cracked = look >= 2;
  const body = new THREE.Group(); body.position.y = 0.4; g.add(body); u.body = body;
  // torso: soft and round, a lighter belly patch, chips all over
  const torso = mesh(new THREE.CapsuleGeometry(0.19, 0.2, 6, 14), skin, 0, 0.21, 0); torso.scale.set(1, 1, 0.82); body.add(torso);
  body.add(mesh(new THREE.SphereGeometry(0.13, 14, 10), M(0xd9a868), 0, 0.2, 0.1).translateZ(0.02)).children.at(-1).scale.set(1, 1.1, 0.5);
  chips(body, 34, () => { const a = seeded() * Math.PI * 2, y = seeded() * 0.4 + 0.02; return { x: Math.cos(a) * 0.19, y, z: Math.sin(a) * 0.16 }; }, 0.018, 0.034, cracked ? 0.25 : 0);
  if (cracked) {
    // cracks show the frame inside, and wires hang out
    body.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 6), metal, 0.1, 0.22, 0.13));
    for (let i = 0; i < (rogue ? 7 : 3); i++) { const w = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12 + seeded() * 0.18, 4), M([0xd03030, 0x3050d0, 0xe0c030, 0x222222][i % 4]), -0.12 + seeded() * 0.24, 0.0 - seeded() * 0.06, 0.12 + seeded() * 0.04); w.rotation.z = (seeded() - 0.5) * 0.8; body.add(w); }
    body.add(mesh(new THREE.BoxGeometry(0.1, 0.07, 0.03), dark, 0.07, 0.3, 0.15));
  }
  // head: round, a snout, big round eyes, cookie ears (the left one bitten), a little top hat
  const head = new THREE.Group(); head.position.set(0, 0.55, 0); body.add(head); u.head = head;
  head.add(mesh(new THREE.SphereGeometry(0.17, 18, 14), skin));
  chips(head, 16, () => { const a = seeded() * Math.PI * 2, b = (seeded() - 0.3) * 1.2; return { x: Math.cos(a) * Math.cos(b) * 0.17, y: Math.sin(b) * 0.17, z: Math.sin(a) * Math.cos(b) * 0.17 }; }, 0.014, 0.026, cracked ? 0.3 : 0);
  const snout = mesh(new THREE.SphereGeometry(0.085, 14, 10), M(0xcf9a5c), 0, -0.05, 0.14); snout.scale.set(1.15, 0.8, 0.9); head.add(snout);
  head.add(mesh(new THREE.SphereGeometry(0.028, 10, 8), dark, 0, -0.02, 0.215));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.06); head.add(jaw); u.jaw = jaw;
  const jm = mesh(new THREE.BoxGeometry(0.16, 0.035, 0.14), M(cracked ? 0x5a2a1a : 0xa86c38), 0, -0.02, 0.06); jaw.add(jm);
  if (cracked) for (let i = 0; i < 6; i++) { const t = mesh(new THREE.ConeGeometry(0.012, 0.04, 4), M(0xf0ead8), -0.06 + i * 0.024, 0.01, 0.12); jaw.add(t); }
  u.eyes = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * 0.07, 0.04, 0.135); head.add(e);
    e.add(mesh(new THREE.SphereGeometry(0.045, 14, 10), M(0xf4efe6)));
    const red = cracked && sx === 1;
    const pupil = mesh(new THREE.SphereGeometry(0.02, 10, 8), B(red ? 0xff2020 : 0x111111), 0, 0, 0.034); e.add(pupil);
    const glint = mesh(new THREE.SphereGeometry(0.008, 6, 4), B(red ? 0xffb0b0 : 0xffffff), 0.006, 0.006, 0.052); e.add(glint);
    const glow = sprite(TEX.glow, 0.12, 0.12, { color: red ? 0xff3030 : 0xfff6d0, blending: THREE.AdditiveBlending, opacity: 0.0 }); glow.position.z = 0.05; e.add(glow);
    u.eyes.push({ g: e, pupil, glow, red });
  }
  for (const sx of [-1, 1]) {
    const bitten = sx === -1; // his left ear: "accidentally" eaten
    const ear = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18, 1, false, bitten ? 0.9 : 0, bitten ? Math.PI * 1.45 : Math.PI * 2), skin, sx * 0.13, 0.15, -0.01);
    ear.rotation.x = Math.PI / 2; ear.rotation.z = sx * 0.3; head.add(ear);
    chips(ear, 4, () => ({ x: (seeded() - 0.5) * 0.08, y: 0.017, z: (seeded() - 0.5) * 0.08 }), 0.01, 0.016);
  }
  const hat = new THREE.Group(); hat.position.set(0.01, 0.16, 0); head.add(hat); u.hat = hat;
  hat.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 18), dark));
  hat.add(mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.11, 18), dark, 0, 0.06, 0));
  hat.add(mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 18), M(0x7a1a1a), 0, 0.02, 0));
  if (rogue) { hat.rotation.z = 0.45; hat.position.x = 0.05; }
  // arms: chunky segments with chips, like the drawing
  u.arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.23, 0.36, 0); body.add(sh);
    const up = mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.18, 10), rogue && sx === 1 ? metal : skin, 0, -0.09, 0); sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.18; sh.add(el);
    chips(sh, 5, () => ({ x: (seeded() - 0.5) * 0.09, y: -0.03 - seeded() * 0.13, z: 0.045 }), 0.012, 0.02);
    if (rogue && sx === 1) {
      // the candy cane turned into a hook
      el.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), metal, 0, -0.1, 0));
      for (let i = 0; i < 8; i++) { const seg = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 4, Math.PI / 8), M(i % 2 ? 0xf2f2f2 : 0xd82020), 0, -0.2, 0); seg.rotation.z = Math.PI + i * Math.PI / 8; seg.position.x = -0.07; el.add(seg); }
    } else {
      el.add(mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.17, 10), cracked && sx === -1 ? metal : skin, 0, -0.085, 0));
      chips(el, 4, () => ({ x: (seeded() - 0.5) * 0.08, y: -0.03 - seeded() * 0.12, z: 0.042 }), 0.012, 0.02);
      if (rogue && sx === -1) {
        // a saw-blade hand
        const saw = new THREE.Group(); saw.position.y = -0.22; el.add(saw); u.saw = saw;
        saw.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 20), metal)); saw.rotation.x = Math.PI / 2;
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, t = mesh(new THREE.ConeGeometry(0.016, 0.04, 4), M(0xb8bcc0), Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08); t.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); t.rotation.order = 'YXZ'; t.lookAt(Math.cos(a) * 2, 0, Math.sin(a) * 2); t.rotateX(Math.PI / 2); saw.add(t); }
      } else {
        const hand = mesh(new THREE.SphereGeometry(0.05, 10, 8), skin, 0, -0.2, 0); el.add(hand);
        for (let f = 0; f < 4; f++) el.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 5), skin, -0.03 + f * 0.02, -0.25, 0.01));
      }
    }
    u.arms.push({ sh, el, sx });
  }
  // balloons tied to his right wrist
  const bal = new THREE.Group(); u.arms[1].el.add(bal); bal.position.y = -0.2; u.balloons = [];
  const nb = rogue ? 4 : 6;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2, len = 0.45 + (i % 3) * 0.08, b = new THREE.Group(); bal.add(b);
    b.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, len, 3), M(0xdddddd), 0, len / 2, 0));
    const ball = mesh(new THREE.SphereGeometry(0.06, 12, 10), M(BALLOONS[i], { emissive: BALLOONS[i], emissiveIntensity: 0.15 }), 0, len + 0.05, 0); ball.scale.y = 1.2; b.add(ball);
    b.rotation.z = Math.cos(a) * 0.35; b.rotation.x = Math.sin(a) * 0.35; u.balloons.push(b);
  }
  // legs: two segments each, chips, round feet
  u.legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sx * 0.1, 0.4, 0); g.add(hip);
    hip.add(mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.2, 10), skin, 0, -0.1, 0));
    const knee = new THREE.Group(); knee.position.y = -0.2; hip.add(knee);
    knee.add(mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.17, 10), cracked && sx === 1 ? metal : skin, 0, -0.085, 0));
    const foot = mesh(new THREE.SphereGeometry(0.075, 12, 8), skin, 0, -0.18, 0.03); foot.scale.set(1, 0.55, 1.35); knee.add(foot);
    chips(hip, 6, () => ({ x: (seeded() - 0.5) * 0.1, y: -0.03 - seeded() * 0.15, z: 0.06 }), 0.013, 0.022);
    chips(knee, 4, () => ({ x: (seeded() - 0.5) * 0.09, y: -0.03 - seeded() * 0.12, z: 0.055 }), 0.012, 0.02);
    u.legs.push({ hip, knee });
  }
  if (cracked) { const l = new THREE.PointLight(0xff2020, 1.5, 2.5, 1.5); l.position.set(0.07, 0.95, 0.3); g.add(l); u.redLight = l; }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
function animMc(m, st, t, dt, toward) {
  const u = m.userData, walking = st.speed > 0.05;
  u.phase = (u.phase || 0) + dt * (walking ? 2.6 + st.speed * 2.2 : 0);
  // animatronic: steps are a little jerky
  const ph = Math.round(u.phase * 4) / 4, sw = walking ? Math.sin(ph) * 0.55 : 0;
  u.legs[0].hip.rotation.x = sw; u.legs[1].hip.rotation.x = -sw;
  u.legs.forEach(l => l.knee.rotation.x = walking ? Math.max(0, Math.sin(ph + 1)) * 0.5 : 0);
  u.body.position.y = 0.4 + (walking ? Math.abs(Math.sin(ph)) * 0.03 : 0);
  const state = st.state;
  // arms
  const reach = !st.scare && (state === 'chase' || state === 'frenzy');
  u.arms.forEach((a, i) => {
    a.sh.rotation.x = reach ? -1.35 + Math.sin(t * 9 + i) * 0.1 : walking ? -sw * (i ? 1 : -1) * 0.6 : 0;
    a.sh.rotation.z = a.sx * (reach ? 0.15 : 0.08);
    a.el.rotation.x = reach ? -0.2 : 0;
  });
  if (state === 'eat') { u.arms[0].sh.rotation.x = -2.2 + Math.sin(t * 12) * 0.2; u.arms[0].el.rotation.x = -1.2; u.body.rotation.z = Math.sin(t * 6) * 0.15; } // munch… and a little dance
  else u.body.rotation.z = 0;
  if (st.scare) { u.arms[0].sh.rotation.x = -2.7; u.arms[0].sh.rotation.z = -0.5; u.arms[0].el.rotation.x = -0.9; u.body.rotation.z = Math.sin(t * 10) * 0.06; } // the L, on his forehead, while he laughs
  // sitting: he likes sitting
  const sit = state === 'sit';
  if (sit) { u.legs.forEach(l => { l.hip.rotation.x = -1.5; l.knee.rotation.x = 0.1; }); }
  m.position.y = (m.userData.baseY || 0) - (sit ? 0.36 : 0);
  // jaw
  const chomp = state === 'eat' ? (Math.sin(t * 14) > 0 ? 0.5 : 0.05) : st.scare ? 0.15 + Math.abs(Math.sin(t * 16)) * 0.25 : reach ? 0.25 + Math.sin(t * 20) * 0.15 : 0.05;
  u.jaw.rotation.x = chomp;
  // the stare: head locks on, eyes light up
  const staring = state === 'stare' || state === 'stage' || state === 'peek' || st.scare;
  if (toward !== undefined && staring) { u.head.rotation.y = clamp(toward, -1.3, 1.3); u.head.rotation.z = Math.sin(t * 31) * 0.02; }
  else { u.head.rotation.y *= 0.9; u.head.rotation.z = 0; }
  u.head.rotation.x = state === 'sit' ? 0.25 : 0;
  const glow = staring || reach ? 0.85 + Math.sin(t * 30) * 0.15 : 0.35;
  u.eyes.forEach(e => { e.glow.material.opacity = glow; e.pupil.scale.setScalar(staring ? 0.6 : 1); });
  if (u.redLight) u.redLight.intensity = 1 + glow * 1.5;
  if (u.saw) u.saw.rotation.y += dt * (reach ? 30 : 4);
  u.balloons.forEach((b, i) => { b.rotation.z += Math.sin(t * 1.3 + i) * 0.002; b.rotation.x += Math.cos(t * 1.1 + i * 2) * 0.002; });
}

// ---------- the sewer ----------
let world = null; // { root, mc, gates, items views }
function wallMesh(m) {
  const tx = textures(), list = [];
  for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) {
    if (C.tileAt(m, x, z) !== '#') continue;
    let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (C.tileAt(m, x + dx, z + dz) !== '#') edge = true;
    if (edge) list.push([x, z]);
  }
  const geo = new THREE.BoxGeometry(T, C.WALL_H, T), im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: tx.brick }), list.length), o = new THREE.Object3D();
  list.forEach(([x, z], i) => { o.position.set((x + 0.5) * T, C.WALL_H / 2, (z + 0.5) * T); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  return im;
}
function wallSide(m, tx, tz) { for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) if (C.tileAt(m, tx + dx, tz + dz) === '#') return [dx, dz]; return [0, -1]; }
function buildLevel(s) {
  const tx = textures(), m = s.m, root = new THREE.Group(), L = s.L, dark = !!L.dark;
  if (world?.flash) { camera.remove(world.flash); camera.remove(world.flash.target); }
  scene = new THREE.Scene(); scene.add(root);
  scene.background = new THREE.Color(0x020403);
  scene.fog = new THREE.FogExp2(0x030604, dark ? 0.13 : 0.08);
  root.add(new THREE.AmbientLight(0x9fd0a8, dark ? 0.1 : 0.24));
  root.add(new THREE.HemisphereLight(0x6a8a70, 0x101008, dark ? 0.1 : 0.3));
  root.add(wallMesh(m));
  const fw = m.W * T, fh = m.H * T;
  tx.floor.wrapS = tx.floor.wrapT = THREE.RepeatWrapping; tx.floor.repeat.set(m.W, m.H);
  const floor = mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshLambertMaterial({ map: tx.floor }), fw / 2, 0, fh / 2); floor.rotation.x = -Math.PI / 2; root.add(floor);
  const ceil = mesh(new THREE.PlaneGeometry(fw, fh), M(0x14140f), fw / 2, C.WALL_H, fh / 2); ceil.rotation.x = Math.PI / 2; root.add(ceil);
  // water channels
  const wmat = new THREE.MeshLambertMaterial({ map: tx.water, emissive: 0x0d3a18, transparent: true, opacity: 0.92 });
  for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (C.tileAt(m, x, z) === '~') { const w = mesh(new THREE.PlaneGeometry(T, T), wmat, (x + 0.5) * T, 0.04, (z + 0.5) * T); w.rotation.x = -Math.PI / 2; root.add(w); }
  world = { root, wmat, gates: [], valves: [], pickups: [], balloons: [], pages: [], dropped: new Map(), tins: new Map(), drips: [], lamps: [] };
  // pipes along the walls, and drips
  const pipeMat = M(0x4a3a2a), pipeGeo = new THREE.CylinderGeometry(0.11, 0.11, T, 8);
  for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) {
    if (C.solid(m, x, z, true)) continue;
    const r = seeded();
    if (r < 0.35) {
      const [dx, dz] = wallSide(m, x, z), p = mesh(pipeGeo, pipeMat, (x + 0.5) * T + dx * 0.85, 2.3 + seeded() * 0.4, (z + 0.5) * T + dz * 0.85);
      if (dx) p.rotation.x = Math.PI / 2; else p.rotation.z = Math.PI / 2; root.add(p);
    }
    if (r > 0.8) world.drips.push({ x: (x + 0.2 + seeded() * 0.6) * T, z: (z + 0.2 + seeded() * 0.6) * T, t: seeded() * 3 });
  }
  const dripGeo = new THREE.SphereGeometry(0.025, 5, 4), dripMat = B(0x9fe8b0, { transparent: true, opacity: 0.7 });
  world.drips.forEach(d => { d.m = mesh(dripGeo, dripMat, d.x, C.WALL_H, d.z); d.m.scale.y = 2; root.add(d.m); });
  // emergency lamps: a few, flickering
  if (!dark) {
    const spots = []; for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (!C.solid(m, x, z, true) && seeded() < 0.06) spots.push([x, z]);
    spots.slice(0, 5).forEach(([x, z]) => {
      const l = new THREE.PointLight(0x9affb0, 3, 7, 1.4); l.position.set((x + 0.5) * T, 2.6, (z + 0.5) * T); root.add(l);
      root.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), B(0xc8ffd0), (x + 0.5) * T, 2.75, (z + 0.5) * T));
      world.lamps.push({ l, base: 3, f: seeded() * 10 });
    });
  }
  // valves: a red wheel on the wall with a lamp
  for (const v of m.valves) {
    const [tx_, tz_] = C.tileOf(v), [dx, dz] = wallSide(m, tx_, tz_), g = new THREE.Group();
    g.position.set(v.x + dx * 0.88, 0, v.z + dz * 0.88); g.rotation.y = Math.atan2(dx, dz); root.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 8), M(0x5a4a3a), 0, 0.6, 0));
    const wheel = new THREE.Group(); wheel.position.set(0, 1.1, -0.18); g.add(wheel);
    wheel.add(mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), M(0xc02020)));
    for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.BoxGeometry(0.56, 0.035, 0.035), M(0xa01818)); sp.rotation.z = i * Math.PI / 3; wheel.add(sp); }
    const bulb = mesh(new THREE.SphereGeometry(0.07, 8, 6), B(0xff3030), 0, 1.65, -0.1); g.add(bulb);
    const l = new THREE.PointLight(0xff3030, 2, 4, 1.5); l.position.set(0, 1.6, -0.4); g.add(l);
    world.valves.push({ v, wheel, bulb, l, spin: 0 });
  }
  // hiding pipes: a big pipe mouth low on the wall
  for (const h of m.hides) {
    const [tx_, tz_] = C.tileOf(h), [dx, dz] = wallSide(m, tx_, tz_), g = new THREE.Group();
    g.position.set(h.x + dx * 0.95, 0.62, h.z + dz * 0.95); g.rotation.y = Math.atan2(dx, dz); root.add(g);
    g.add(mesh(new THREE.TorusGeometry(0.6, 0.1, 8, 24), M(0x5a6a5e)));
    g.add(mesh(new THREE.CircleGeometry(0.6, 24), B(0x000000), 0, 0, 0.02));
  }
  // floodgates: bars across the way to the ladder (wall checks alone turn a gate at a junction edge-on: level 3)
  for (const gt of m.gates) {
    const ns = Math.abs(m.exit.z - gt.z) >= Math.abs(m.exit.x - gt.x), g = new THREE.Group();
    g.position.set(gt.x, 0, gt.z); g.rotation.y = ns ? 0 : Math.PI / 2; root.add(g);
    for (let i = 0; i < 9; i++) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, C.WALL_H, 6), M(0x7a7f70), -0.9 + i * 0.225, C.WALL_H / 2, 0));
    for (const y of [0.4, 1.5, 2.6]) g.add(mesh(new THREE.BoxGeometry(2, 0.08, 0.08), M(0x5a5f50), 0, y, 0));
    world.gates.push({ g, y: 0 });
  }
  // the ladder out, with moonlight coming down
  {
    const ex = m.exit, [tx_, tz_] = C.tileOf(ex), [dx, dz] = wallSide(m, tx_, tz_), g = new THREE.Group();
    g.position.set(ex.x + dx * 0.85, 0, ex.z + dz * 0.85); g.rotation.y = Math.atan2(dx, dz); root.add(g);
    for (const sx of [-0.3, 0.3]) g.add(mesh(new THREE.BoxGeometry(0.05, C.WALL_H, 0.05), M(0x8a8f90), sx, C.WALL_H / 2, 0));
    for (let y = 0.3; y < C.WALL_H; y += 0.35) g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), M(0x9aa0a0), 0, y, 0)).children.at(-1).rotation.z = Math.PI / 2;
    const shaft = mesh(new THREE.CylinderGeometry(0.6, 0.9, C.WALL_H, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x8ab4ff, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), ex.x, C.WALL_H / 2, ex.z); root.add(shaft);
    const moon = new THREE.PointLight(0x9ab8ff, 4, 9, 1.2); moon.position.set(ex.x, C.WALL_H - 0.2, ex.z); root.add(moon);
    world.exit = { shaft, moon };
  }
  // pickups
  const cookieGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16);
  const cookieMesh = () => { const g = new THREE.Group(); g.add(mesh(cookieGeo, M(0xc9904f, { emissive: 0x3a2008 }))); chips(g, 7, () => ({ x: (seeded() - 0.5) * 0.22, y: 0.022, z: (seeded() - 0.5) * 0.22 }), 0.018, 0.026); return g; };
  world.cookieMesh = cookieMesh;
  for (const c of m.cookies) { const g = cookieMesh(); g.position.set(c.x, 0.7, c.z); g.rotation.x = 1.2; root.add(g); const gl = sprite(tx.glow, 0.8, 0.8, { color: 0xffb060, opacity: 0.35, blending: THREE.AdditiveBlending }); gl.position.copy(g.position); root.add(gl); world.pickups.push({ o: c, g, gl, k: 'cookie' }); }
  for (const b of m.batteries) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 10), M(0xe0c020, { emissive: 0x403000 }))); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), M(0xcccccc), 0, 0.125, 0)); g.position.set(b.x, 0.6, b.z); root.add(g); const gl = sprite(tx.glow, 0.6, 0.6, { color: 0xffe060, opacity: 0.35, blending: THREE.AdditiveBlending }); gl.position.copy(g.position); root.add(gl); world.pickups.push({ o: b, g, gl, k: 'battery' }); }
  for (const p of m.pages) { const g = sprite(tx.page, 0.42, 0.52); g.position.set(p.x, 1.0, p.z); root.add(g); const gl = sprite(tx.glow, 1.2, 1.2, { color: 0xfff0c0, opacity: 0.4, blending: THREE.AdditiveBlending }); gl.position.copy(g.position); root.add(gl); world.pickups.push({ o: p, g, gl, k: 'page' }); }
  for (const b of m.balloons) {
    const g = new THREE.Group(), col = BALLOONS[Math.floor(seeded() * BALLOONS.length)]; g.position.set(b.x + (seeded() - 0.5) * 0.6, 0, b.z + (seeded() - 0.5) * 0.6); root.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.5, 3), M(0xcccccc), 0, 0.75, 0));
    const ball = mesh(new THREE.SphereGeometry(0.2, 14, 10), M(col, { emissive: col, emissiveIntensity: 0.25 }), 0, 1.65, 0); ball.scale.y = 1.2; g.add(ball);
    world.balloons.push({ o: b, g, ph: seeded() * 6 });
  }
  // his stage on level 1 (and the sign)
  const mc = makeMc(L.look); mc.userData.baseY = 0; root.add(mc); world.mc = mc;
  if (L.stage) {
    const sx = m.mspawn.x, sz = m.mspawn.z;
    root.add(mesh(new THREE.BoxGeometry(1.8, 0.3, 1.8), M(0x4a2a14), sx, 0.15, sz));
    const sign = mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshLambertMaterial({ map: tx.sign }), sx + 0.6, 0.75, sz + 0.75); sign.rotation.y = -0.3; root.add(sign);
    root.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), M(0x4a2a14), sx + 0.6, 0.45, sz + 0.75));
    const pl = mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshLambertMaterial({ map: tx.plaque }), sx, 0.16, sz + 0.91); root.add(pl);
    const sp = new THREE.SpotLight(0xffd8a0, 30, 6, 0.5, 0.5, 1.3); sp.position.set(sx, C.WALL_H - 0.1, sz + 0.3); sp.target.position.set(sx, 0, sz); root.add(sp); root.add(sp.target); world.stageLight = sp;
    mc.userData.baseY = 0.3;
  }
  // the flashlight
  const fl = new THREE.SpotLight(0xfff1d6, dark ? 55 : 45, dark ? 15 : 20, 0.5, 0.55, 1.15); camera.add(fl); fl.position.set(0.15, -0.15, 0); fl.target.position.set(0, -0.15, -1); camera.add(fl.target); scene.add(camera);
  world.flash = fl;
}

// ---------- game state ----------
let mode = 'title', S = null, lvlIdx = 0;
const look = { yaw: 0, pitch: 0 };
const keys = new Set();
let explored = null, catchFx = null, stepT = 0, hisStepT = 0, dripT = 0, heartT = 0, mapOn = store.get('map', true), toastT = 0;
function toast(msg, secs = 1.6) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); toastT = secs; }

function startLevel(i) {
  lvlIdx = i; AU.init();
  const L = C.LEVELS[i];
  S = C.makeLevel(i, { ease: save.ease[L.id] || 0, seed: (Date.now() & 0xffff) + 1 });
  buildLevel(S);
  look.yaw = S.p.yaw; look.pitch = 0;
  explored = new Uint8Array(S.m.W * S.m.H);
  catchFx = null; mode = 'play';
  $('#map').classList.toggle('off', !mapOn);
  show('sPlay'); updateHud(true);
  if (!TEST) try { canvas.requestPointerLock(); } catch { }
  canvas.focus();
  toast(`${L.icon} ${L.name}`, 2.2);
}

// ---------- input ----------
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') addPlayer(); return; }
  keys.add(e.code);
  if (mode !== 'play' || !S || S.over || catchFx) return;
  if (cur === 'sPlay') {
    if (e.code === 'KeyF') { C.toggleLight(S); flushEvents(); }
    if (e.code === 'KeyC' || e.code === 'KeyQ') { C.dropCookie(S); flushEvents(); }
    if (e.code === 'KeyE' || e.code === 'Space') { use(); e.preventDefault(); }
    if (e.code === 'KeyM') { mapOn = !mapOn; store.set('map', mapOn); $('#map').classList.toggle('off', !mapOn); }
    if (e.code === 'Escape' || e.code === 'KeyP') pause();
    if (S.q && /^Digit[1-4]$/.test(e.code)) { const b = document.querySelectorAll('#vbody .ch button')[+e.code.slice(5) - 1]; if (b) b.click(); }
  } else if (cur === 'sPause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null;
canvas.addEventListener('mousedown', e => {
  AU.init();
  if (mode !== 'play' || cur !== 'sPlay') return;
  if (!document.pointerLockElement && !S?.q) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch { } }
  drag = { x: e.clientX, y: e.clientY };
});
addEventListener('mouseup', () => drag = null);
addEventListener('mousemove', e => {
  if (mode !== 'play' || cur !== 'sPlay' || catchFx) { if (mode === 'title') look.mx = e.clientX / innerWidth - 0.5; return; }
  let dx = 0, dy = 0;
  if (document.pointerLockElement === canvas) { dx = e.movementX; dy = e.movementY; }
  else if (drag) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; }
  look.yaw += dx * 0.0026; look.pitch = clamp(look.pitch - dy * 0.0022, -1.1, 1.1);
});
document.addEventListener('pointerlockchange', () => { $('#lockHint').style.display = document.pointerLockElement || S?.q ? 'none' : ''; });
function readInput(dt) {
  const k = c => keys.has(c);
  if (k('ArrowLeft')) look.yaw -= 2.2 * dt; if (k('ArrowRight')) look.yaw += 2.2 * dt;
  return { fwd: (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0), side: (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), yaw: look.yaw, run: k('ShiftLeft') || k('ShiftRight') };
}
function use() {
  if (!S || S.over || catchFx) return;
  if (S.hidden || C.hideNear(S) && !C.valveNear(S)) { C.toggleHide(S); flushEvents(); return; }
  if (C.valveNear(S) && !S.q) { C.useValve(S); flushEvents(); return; }
  if (C.hideNear(S)) { C.toggleHide(S); flushEvents(); }
}
$('#aLight').onclick = () => { if (S) { C.toggleLight(S); flushEvents(); } canvas.focus(); };
$('#aCookie').onclick = () => { if (S) { C.dropCookie(S); flushEvents(); } canvas.focus(); };
$('#aUse').onclick = () => { use(); canvas.focus(); };
$('#pauseBtn').onclick = () => pause();
$('#vClose').onclick = () => { if (S) C.closeValve(S); renderValve(); canvas.focus(); };

// ---------- valve panel ----------
let vShown = null, setPick = 0;
function tankHtml(n, cls = '', label = '') { let h = `<div class="tankw"><div class="tank ${cls}">`; for (let i = 0; i < 10; i++) h += `<i class="${i < n ? 'f' : ''}" data-i="${i + 1}"></i>`; return h + `</div>${label}</div>`; }
function renderValve() {
  const q = S?.q, el = $('#valve');
  if (q === vShown) return; vShown = q;
  if (!q) { el.classList.remove('on'); $('#lockHint').style.display = document.pointerLockElement || catchFx ? 'none' : ''; return; }
  if (document.pointerLockElement) document.exitPointerLock();
  el.classList.add('on'); $('#lockHint').style.display = 'none';
  $('#vq').innerHTML = q.text;
  let body = '';
  if (q.set) { setPick = 0; body = tankHtml(0, 'set', 'Click to fill') + `<div class="ch" style="grid-template-columns:1fr"><button class="go" id="vTurn">🔧 Turn it!</button></div>`; }
  else {
    if (q.tank) body += tankHtml(q.tank);
    body += `<div class="ch">${q.choices.map((c, i) => `<button data-v="${esc(c)}">${esc(c)}<kbd style="font-size:1rem;opacity:.6;margin-left:.4rem">${i + 1}</kbd></button>`).join('')}</div>`;
  }
  $('#vbody').innerHTML = body;
}
$('#vbody').addEventListener('click', e => {
  if (!S?.q) return;
  const seg = e.target.closest('.tank.set i');
  if (seg) { setPick = +seg.dataset.i; document.querySelectorAll('#vbody .tank i').forEach((t, i) => t.classList.toggle('f', i < setPick)); AU.blip(300 + setPick * 60, 0.06, 'sine', 0.12); return; }
  const v = e.target.closest('[data-v]')?.dataset.v ?? (e.target.closest('#vTurn') ? String(setPick) : null);
  if (v === null) return;
  const ok = C.answer(S, v); flushEvents();
  if (!ok) { const el = $('#valve'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  renderValve();
});

// ---------- events ----------
const LINES = ['L! Don\'t. Eat. Me.', 'Rude? YOU\'RE rude.', 'Nobody eats McCoooKee!', 'Back to the start, crumb!', 'Made in 1947. Still faster than you.', 'That\'s an L for you!', 'I was SITTING there!', 'Mmm… no. You\'re not a cookie.'];
function rel(o) {
  const dx = o.x - S.p.x, dz = o.z - S.p.z, d = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx) - look.yaw, pan = Math.sin(a); // right of you is +
  return { d, pan, vol: clamp(1 - d / 22, 0, 1) };
}
function flushEvents() { if (!S) return; for (const e of S.events) onEvent(e); S.events = []; }
function onEvent(e) {
  const L = S.L;
  switch (e.e) {
    case 'cookie': AU.pick(); toast(`🍪 Cookie! (${S.cookies}) Drop one when he comes`, 1.6); break;
    case 'battery': AU.battery(); toast('🔋 Fresh battery!', 1.2); break;
    case 'page': {
      AU.page(); const f = C.FACTS.find(f => f.id === e.fact);
      if (!save.facts.includes(e.fact)) { save.facts.push(e.fact); persist(); }
      toast(`📄 Facts File page! <b>${esc(f.label)}</b>`, 2.2); break;
    }
    case 'stageStare': AU.softSting(); toast('👀 …he\'s staring at you.', 1.8); break;
    case 'awake': AU.thunk(); toast('🎷 Wait. The stage is <b>empty</b>.', 2.6); flicker = 1.2; break;
    case 'stare': AU.softSting(); break;
    case 'chase': AU.horn(); toast('🏃 RUN!', 1); break;
    case 'lost': toast('😮‍💨 He lost you…', 1.4); break;
    case 'throw': AU.whoosh(); break;
    case 'bonk': AU.bonk(); toast('🥫 BONK! He threw a cookie tin!', 1.4); shake = 0.4; break;
    case 'clank': { const r = rel(e.t); AU.clank(0.25 * r.vol + 0.05, r.pan); break; }
    case 'drop': AU.drop(); break;
    case 'wants': toast('🍪 He smells the cookie…', 1.4); break;
    case 'munch': { const r = rel(S.mc); AU.munch(0.4 * r.vol + 0.05, r.pan); break; }
    case 'pop': { const r = rel(e.b); AU.pop(0.6 * r.vol + 0.08, r.pan); toast(`🎈 POP! <small>(${r.pan > 0.35 ? 'to your right' : r.pan < -0.35 ? 'to your left' : Math.cos(Math.atan2(e.b.z - S.p.z, e.b.x - S.p.x) - look.yaw) > 0 ? 'up ahead' : 'behind you'})</small>`, 1.4); break; }
    case 'heard': AU.heard(); toast('👂 He heard that!', 1.2); break;
    case 'peek': toast('🫥 He saw you go in… stay still…', 2.2); break;
    case 'gaveUp': toast('😤 He gave up!', 1.4); break;
    case 'sit': toast('🪑 He sat down. He <b>likes</b> sitting.', 1.8); break;
    case 'valve': AU.blip(500, 0.08, 'triangle', 0.15); break;
    case 'turned': { AU.creak(); const done = S.m.valves.filter(v => v.done).length; toast(`🔧 Valve turned! ${done}/${S.m.valves.length}`, 1.6); break; }
    case 'wrong': AU.clank(0.45); toast('💥 CLANK! Wrong one… and that was LOUD.', 1.4); break;
    case 'gates': AU.rumble(); toast(L.finale ? '🌊 The floodgate is open!' : '🌊 The floodgate is open! Get to the ladder!', 2.2); shake = 0.8; break;
    case 'frenzy': setTimeout(() => { AU.horn(); toast('🎷🎷 HE KNOWS WHERE YOU ARE. <b>RUN FOR THE LADDER!</b>', 2.6); }, 900); break;
    case 'tired': toast('😮‍💨 Out of breath!', 1.1); break;
    case 'flat': toast('🔦 The battery\'s dead!', 1.6); break;
    case 'light': AU.light(); break;
    case 'hide': AU.blip(200, 0.2, 'sine', 0.15, 140); break;
    case 'caught': startCatch(e.at); break;
    case 'escaped': finishLevel(); break;
  }
}
let flicker = 0, shake = 0;

// ---------- the catch: a jumpscare, then the L ----------
function startCatch(at) {
  $('#lockHint').style.display = 'none';
  catchFx = { t: 0, at, yaw: look.yaw, line: LINES[Math.floor(Math.random() * LINES.length)], stage: 0 };
  if (document.pointerLockElement) document.exitPointerLock();
  vShown = undefined; renderValve(); $('#lockHint').style.display = 'none';
  AU.honk();
  $('#stareFx').classList.remove('on');
}
function stepCatch(dt) {
  const c = catchFx; c.t += dt;
  const mc = world.mc, fx = $('#caughtFx');
  if (c.t < 0.85) {
    // right in your face
    const fwd = { x: Math.cos(c.yaw), z: Math.sin(c.yaw) }, k = 1, lunge = clamp(c.t / 0.25, 0, 1), d = 2.1 - lunge * 0.3;
    mc.scale.setScalar(k); mc.position.set(c.at.x + fwd.x * d, 0, c.at.z + fwd.z * d);
    mc.userData.baseY = 0; mc.rotation.y = Math.PI / 2 - Math.atan2(-fwd.z, -fwd.x);
    animMc(mc, { state: 'chase', speed: 0, scare: true }, performance.now() / 1000, dt, 0);
    if (mc.userData.redLight) mc.userData.redLight.intensity = 0.5;
    camera.position.set(c.at.x, C.P.eye, c.at.z);
    camera.rotation.set(0, 0, 0); camera.lookAt(c.at.x + fwd.x, C.P.eye - 0.35, c.at.z + fwd.z);
  } else if (c.stage === 0) {
    c.stage = 1; fx.classList.add('on'); $('#caughtSay').textContent = `“${c.line}”`; AU.wahwah();
    fx.querySelector('.black').style.opacity = 0.4;
  }
  if (c.t > 2.6) fx.querySelector('.black').style.opacity = Math.min(1, 0.4 + (c.t - 2.6) * 1.5);
  if (c.t > 3) {
    fx.classList.remove('on'); fx.querySelector('.black').style.opacity = 0;
    mc.scale.setScalar(1); mc.userData.baseY = 0; catchFx = null;
    look.yaw = S.p.yaw; toast('Back to your last valve…', 1.6); $('#lockHint').style.display = document.pointerLockElement ? 'none' : '';
  }
}

// ---------- the loop ----------
let last = performance.now(), acc = 0, Tm = 0, mapTick = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tick(dt);
  renderer.render(scene, camera);
}
const STEP = 1 / 60;
function tick(dt) {
  Tm += dt;
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').classList.remove('on'); }
  if (mode === 'title') { titleTick(dt); return; }
  if (mode !== 'play' || !S) return;
  const live = cur === 'sPlay' && !S.over;
  if (live && catchFx) { world.flash.intensity = 6; stepCatch(dt); AU.jazzTick(0.9, 0, true, S.L.look >= 2); return; }
  if (live) {
    acc += dt; let n = 0;
    while (acc >= STEP && n < 6) {
      C.step(S, readInput(STEP), STEP); flushEvents(); acc -= STEP; n++;
      if (catchFx || S.over) break;
    }
    if (catchFx) return;
  } else acc = 0;
  renderValve();
  // the player's eyes
  const p = S.p, hid = !!S.hidden, walking = p.speed > 0.1;
  stepT += dt * p.speed; if (walking && stepT > 1.15) { stepT = 0; AU.step(p.wet); }
  const bob = walking ? Math.sin(Tm * (p.speed > 3 ? 13 : 8.5)) * (p.speed > 3 ? 0.05 : 0.03) : 0;
  const eye = hid ? 0.7 : C.P.eye + bob;
  shake = Math.max(0, shake - dt);
  const sh = shake > 0 ? (Math.random() - 0.5) * shake * 0.15 : 0;
  camera.position.set(p.x + sh, eye + sh, p.z);
  camera.rotation.order = 'YXZ'; camera.rotation.set(look.pitch, -look.yaw - Math.PI / 2, 0);
  const staring = ['stare', 'peek'].includes(S.mc.state);
  const fov = staring ? 60 : 70; if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  // flashlight
  flicker = Math.max(0, flicker - dt);
  const on = S.light && S.battery > 0 && !hid, low = S.battery < 15;
  world.flash.intensity = on ? (S.L.dark ? 55 : 45) * (low && Math.sin(Tm * 23) > 0.6 ? 0.3 : 1) * (flicker > 0 && Math.sin(Tm * 40) > 0 ? 0.1 : 1) : 0;
  // McCoooKee
  const mc = world.mc, st = S.mc;
  mc.position.set(st.x, 0, st.z); mc.rotation.y = Math.PI / 2 - st.face;
  if (st.state !== 'stage') mc.userData.baseY = 0;
  const toward = Math.atan2(p.z - st.z, p.x - st.x);
  let headTurn = -(toward - st.face); while (headTurn > Math.PI) headTurn -= 2 * Math.PI; while (headTurn < -Math.PI) headTurn += 2 * Math.PI;
  animMc(mc, st, Tm, live ? dt : 0, headTurn);
  // his footsteps: heavy, clunky
  const r = rel(st);
  if (st.speed > 0.1 && live) { hisStepT += dt * st.speed; if (hisStepT > 0.9) { hisStepT = 0; if (r.d < 16) AU.hisStep(0.35 * clamp(1 - r.d / 16, 0, 1), r.pan); } }
  // jazz by path distance
  const [ptx, ptz] = C.tileOf(p), [mx, mz] = C.tileOf(st), pd = C.distField(S, ptx, ptz)[mx + mz * S.m.W];
  const near = pd < 0 ? 0 : clamp(1 - pd / 8, 0, 1) ** 1.4, chase = ['chase', 'frenzy'].includes(st.state);
  const jazz = st.state === 'stage' ? 0.15 + near * 0.3 : st.state === 'sit' ? near * 0.4 : near;
  if (live) AU.jazzTick(jazz, r.pan, chase, S.L.look >= 2); else AU.jazzTick(0, 0, false, false);
  $('#stareFx').classList.toggle('on', live && (st.state === 'stare' || chase && r.d < 7));
  heartT -= dt; if (live && (chase || st.state === 'stare') && heartT <= 0) { heartT = chase ? 0.6 : 0.9; AU.heart(0.15); }
  // the world
  for (const v of world.valves) { if (v.v.done) { v.spin = Math.min(Math.PI * 4, v.spin + dt * 8); v.wheel.rotation.z = v.spin; v.bulb.material.color.setHex(0x30ff60); v.l.color.setHex(0x30ff60); } else v.bulb.material.color.setHex(Math.sin(Tm * 4) > 0 ? 0xff3030 : 0x801010); }
  for (const g of world.gates) { if (S.open && g.y < C.WALL_H - 0.2) { g.y += dt * 1.2; g.g.position.y = g.y; } }
  world.exit.shaft.material.opacity = S.open ? 0.14 + Math.sin(Tm * 3) * 0.05 : 0.05;
  for (const k of world.pickups) { const taken = k.o.got; k.g.visible = k.gl.visible = !taken; if (!taken) { k.g.position.y = (k.k === 'page' ? 1 : 0.65) + Math.sin(Tm * 2 + k.o.x) * 0.06; if (k.k !== 'page') k.g.rotation.y += dt * 1.5; k.gl.position.y = k.g.position.y; } }
  for (const b of world.balloons) { b.g.visible = !b.o.popped; b.g.rotation.z = Math.sin(Tm * 0.8 + b.ph) * 0.06; }
  for (const c of S.dropped) {
    let g = world.dropped.get(c); if (!g) { g = world.cookieMesh(); g.position.set(c.x, 0.03, c.z); world.root.add(g); world.dropped.set(c, g); }
    g.visible = !c.eaten;
  }
  const tinsNow = new Set(S.tins);
  for (const t of S.tins) { let g = world.tins.get(t); if (!g) { g = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), M(0x3a5aa0)); world.root.add(g); world.tins.set(t, g); } const life = 1.8 - t.life; g.position.set(t.x, 1 + life * 1.2 - life * life * 2.4, t.z); g.rotation.x += dt * 12; }
  for (const [t, g] of world.tins) if (!tinsNow.has(t)) { g.removeFromParent(); world.tins.delete(t); }
  world.wmat.map.offset.x = Tm * 0.05; world.wmat.map.offset.y = Tm * 0.02;
  for (const d of world.drips) { d.t += dt; const y = C.WALL_H - Math.max(0, d.t - 1.2) ** 2 * 9.8 / 2; d.m.position.y = y; if (y < 0) { d.t = 0; const rr = rel(d); if (rr.d < 6 && Math.random() < 0.6) AU.drip(0.06 * (1 - rr.d / 6)); } }
  for (const l of world.lamps) l.l.intensity = l.base * (Math.sin(Tm * 17 + l.f) > 0.93 || flicker > 0 ? 0.15 : 1);
  if (world.stageLight) world.stageLight.intensity = st.state === 'stage' ? 30 * (Math.sin(Tm * 9) > 0.97 ? 0.2 : 1) : 4;
  $('#pipeFx').classList.toggle('on', hid);
  // explore the minimap
  if ((mapTick = (mapTick + 1) % 4) === 0) { reveal(); updateHud(); if (mapOn) drawMap(); }
}
function reveal() {
  const [px, pz] = C.tileOf(S.p);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const x = px + dx, z = pz + dz; if (x < 0 || z < 0 || x >= S.m.W || z >= S.m.H) continue;
    if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) { explored[x + z * S.m.W] = 1; continue; }
    if (C.los(S.m, S.p, { x: (x + 0.5) * T, z: (z + 0.5) * T }, S.open) || C.tileAt(S.m, x, z) === '#') {
      // walls show once you've seen the floor beside them
      if (C.tileAt(S.m, x, z) !== '#' || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => explored[(x + a) + (z + b) * S.m.W] && C.tileAt(S.m, x + a, z + b) !== '#')) explored[x + z * S.m.W] = 1;
    }
  }
}

// ---------- HUD and map ----------
let hudLast = '';
function updateHud(force) {
  const s = S, m = s.m, done = m.valves.filter(v => v.done).length, pg = m.pages.filter(p => p.got).length;
  const top = `<div class="pill">${s.L.icon} ${esc(s.L.name)}</div><div class="pill">🔧 ${done}/${m.valves.length}</div><div class="pill">📄 ${pg}/${m.pages.length}</div><div class="pill">🍪 ${s.cookies}</div>${s.open ? '<div class="pill" style="color:#7dff9a">🪜 Ladder open!</div>' : ''}`;
  if (top !== hudLast || force) { $('#hudTop').innerHTML = top; hudLast = top; }
  $('#barLight .fill').style.width = s.battery + '%'; $('#barLight .fill').style.background = s.battery < 20 ? '#ff4848' : s.light ? '#ffe07a' : '#6a6a50';
  $('#barRun .fill').style.width = (s.p.stamina / C.P.stamina * 100) + '%'; $('#barRun .fill').style.background = s.p.tired ? '#ff4848' : '#7dff9a';
  const [ptx, ptz] = C.tileOf(s.p), [mx, mz] = C.tileOf(s.mc), pd = C.distField(s, ptx, ptz)[mx + mz * m.W];
  $('#barJazz .fill').style.width = (pd < 0 ? 0 : clamp(1 - pd / 8, 0, 1) * 100) + '%';
  $('#aLight').innerHTML = `🔦 ${s.light ? 'Light off' : 'Light on'}<kbd>F</kbd>`;
  $('#aCookie').innerHTML = `🍪 Drop cookie (${s.cookies})<kbd>C</kbd>`; $('#aCookie').disabled = !s.cookies || !!s.hidden;
  const vn = C.valveNear(s), hn = C.hideNear(s), u = $('#aUse');
  u.innerHTML = s.hidden ? '🚪 Come out<kbd>E</kbd>' : vn && !s.q ? '🔧 Turn valve<kbd>E</kbd>' : hn ? '🫥 Hide in pipe<kbd>E</kbd>' : '✋ Use<kbd>E</kbd>';
  u.disabled = !(s.hidden || (vn && !s.q) || hn); u.classList.toggle('hot', !u.disabled);
}
function drawMap() {
  const cv = $('#map'), g = cv.getContext('2d'), m = S.m, w = cv.width, cell = Math.min(w / m.W, w / m.H), ox = (w - cell * m.W) / 2, oz = (w - cell * m.H) / 2;
  g.clearRect(0, 0, w, w);
  for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) {
    if (!explored[x + z * m.W]) continue; const t = C.tileAt(m, x, z);
    g.fillStyle = t === '#' ? '#2a3a2c' : t === '~' ? '#1d5a34' : t === 'G' ? (S.open ? '#4a6a4c' : '#8a8f70') : '#55604f';
    g.fillRect(ox + x * cell, oz + z * cell, cell + 0.5, cell + 0.5);
  }
  const dot = (o, c, r = 0.3) => { const [x, z] = C.tileOf(o); if (!explored[x + z * m.W]) return; g.fillStyle = c; g.beginPath(); g.arc(ox + o.x / T * cell, oz + o.z / T * cell, cell * r, 0, 7); g.fill(); };
  m.valves.forEach(v => dot(v, v.done ? '#30ff60' : '#ff3030', 0.35));
  m.hides.forEach(h => dot(h, '#5aa0ff', 0.28));
  m.cookies.forEach(c => !c.got && dot(c, '#e0a85a', 0.22));
  m.pages.forEach(p => !p.got && dot(p, '#fff', 0.22));
  m.batteries.forEach(b => !b.got && dot(b, '#ffe060', 0.2));
  dot(m.exit, S.open ? (Math.sin(Tm * 6) > 0 ? '#7dff9a' : '#2a6a3a') : '#8ab4ff', 0.38);
  // you
  const px = ox + S.p.x / T * cell, pz = oz + S.p.z / T * cell;
  g.save(); g.translate(px, pz); g.rotate(look.yaw); g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(cell * 0.55, 0); g.lineTo(-cell * 0.35, cell * 0.32); g.lineTo(-cell * 0.35, -cell * 0.32); g.fill(); g.restore();
}

// ---------- screens ----------
let cur = null;
function show(id) { cur = id; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id)); }
function pause() { if (mode !== 'play' || !S || S.over || catchFx) return; if (document.pointerLockElement) document.exitPointerLock(); show('sPause'); }
function resume() { show('sPlay'); last = performance.now(); canvas.focus(); }

function renderWho() {
  $('#whoList').innerHTML = players.map(p => `<div class="row"><button class="name" data-id="${p.id}">🍪 ${esc(p.name)}</button><button class="del" data-del="${p.id}" title="Remove">✖</button></div>`).join('') || '<p style="grid-column:1/-1;font-size:1.3rem;color:#b9a78c">Nobody yet. Type your name to start.</p>';
}
$('#whoList').addEventListener('click', e => {
  const id = e.target.closest('[data-id]')?.dataset.id, del = e.target.closest('[data-del]')?.dataset.del;
  if (id) { pickPlayer(players.find(p => p.id === id)); openMap(); }
  if (del) {
    const b = e.target.closest('[data-del]');
    if (b.dataset.sure) { players = players.filter(p => p.id !== del); store.set('players', players); store.del('v1.' + del); renderWho(); }
    else { b.dataset.sure = '1'; b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = '✖'; } }, 2500); }
  }
});
function addPlayer() { const n = $('#whoName').value.trim(); if (!n) return; const p = { id: Date.now().toString(36), name: n }; players.push(p); store.set('players', players); $('#whoName').value = ''; pickPlayer(p); openMap(); }
$('#whoGo').onclick = addPlayer;

function openMap() {
  mode = 'title'; S = null; if (!scene.userData.title) titleScene();
  $('#mapWho').textContent = `Playing as ${me.name}`;
  $('#levels').innerHTML = C.LEVELS.map((L, i) => {
    const open = levelOpen(i), st = save.stars[L.id] || 0;
    return `<button class="lvl ${open ? '' : 'locked'} ${save.made[L.id] ? 'done' : ''}" data-l="${i}" ${open ? '' : 'disabled'}><span class="ico">${open ? L.icon : '🔒'}</span><span><div class="t">${i + 1}. ${esc(L.name)}</div><div class="s">${open ? `${L.facts.length} page${L.facts.length > 1 ? 's' : ''} to find · ${C.parseLevel(i).valves.length} valves` : 'Escape the one before to open it'}</div></span><span class="r">${[0, 1, 2].map(k => k < st ? '<b>★</b>' : '★').join('')}</span></button>`;
  }).join('');
  $('#factCount').textContent = `(${save.facts.length}/${C.FACTS.length})`;
  $('#bSound').textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off';
  show('sMap');
}
$('#levels').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b && !b.disabled) openIntro(+b.dataset.l); });
$('#bWho').onclick = () => { renderWho(); show('sWho'); };
$('#bSound').onclick = () => { AU.init(); AU.set(!soundOn); $('#bSound').textContent = soundOn ? '🔊 Sound on' : '🔇 Sound off'; };
$('#bFacts').onclick = () => {
  $('#factList').innerHTML = C.FACTS.map(f => { const got = save.facts.includes(f.id); return `<div class="fact ${got ? '' : 'lock'} ${f.id === 'name' || f.id === 'ear' ? 'wide' : ''}"><div class="k">${esc(f.label)}</div><div class="v">${got ? esc(f.text) : '??? (a page is still lost in the sewers)'}</div></div>`; }).join('');
  show('sFacts');
};
$('#factsBack').onclick = () => openMap();
function openIntro(i) { lvlIdx = i; const L = C.LEVELS[i]; $('#introName').textContent = `${L.icon} ${i + 1}. ${L.name}`; $('#introTip').textContent = L.tip; show('sIntro'); }
$('#introBack').onclick = () => openMap();
$('#introGo').onclick = () => startLevel(lvlIdx);
$('#pGo').onclick = () => resume();
$('#pSound').onclick = () => { AU.set(!soundOn); $('#pSound').textContent = soundOn ? '🔊' : '🔇'; };
$('#pQuit').onclick = () => { const L = C.LEVELS[lvlIdx]; save.ease[L.id] = Math.min(C.EASE_MAX, (save.ease[L.id] || 0) + C.EASE_FAIL); persist(); AU.jazzTick(0, 0, false, false); S = null; openMap(); };

function finishLevel() {
  const L = S.L, st = C.starsFor(S), n = C.starCount(st);
  const first = !save.made[L.id];
  save.made[L.id] = true; save.stars[L.id] = Math.max(save.stars[L.id] || 0, n); save.ease[L.id] = 0; persist();
  if (document.pointerLockElement) document.exitPointerLock();
  AU.win(); AU.jazzTick(0, 0, false, false);
  $('#resTitle').textContent = L.finale ? '🪜 You got out!' : '🪜 You escaped!';
  $('#resStars').innerHTML = [0, 1, 2].map(k => k < n ? '<b>★</b>' : '★').join('');
  $('#resRow').innerHTML = `<span class="${st.escaped ? 'ok' : ''}">★ Escaped</span><span class="${st.clean ? 'ok' : ''}">★ Never caught${S.catches ? ` (caught ${S.catches}×)` : ''}</span><span class="${st.pages ? 'ok' : ''}">★ Every page (${S.m.pages.filter(p => p.got).length}/${S.m.pages.length})</span>`;
  const newOnes = S.m.pages.filter(p => p.got).map(p => C.FACTS.find(f => f.id === p.fact).label);
  $('#resFact').textContent = newOnes.length ? `📄 Facts File: ${newOnes.join(', ')}` : '';
  const last = lvlIdx === C.LEVELS.length - 1;
  $('#resNext').textContent = last ? 'Finish ➜' : 'Next ➜';
  $('#resNext').onclick = () => { if (last) { if (!save.ending) { save.ending = true; persist(); } show('sEnd'); } else openIntro(lvlIdx + 1); };
  if (first && last) { save.ending = true; persist(); }
  show('sResult');
}
$('#resMap').onclick = () => openMap();
$('#resAgain').onclick = () => startLevel(lvlIdx);
$('#endOk').onclick = () => openMap();

// ---------- title: his stage, and he's watching you ----------
let titleMc = null;
function titleScene() {
  textures(); scene = new THREE.Scene(); scene.userData.title = true;
  scene.background = new THREE.Color(0x030403); scene.fog = new THREE.FogExp2(0x030403, 0.12);
  scene.add(new THREE.AmbientLight(0xa0c0a8, 0.08));
  scene.add(mesh(new THREE.BoxGeometry(4, 0.4, 2.4), M(0x4a2a14), 0, 0.2, 0));
  const curtain = mesh(new THREE.PlaneGeometry(6, 4), M(0x5a0f12), 0, 2, -1.3); scene.add(curtain);
  for (let i = 0; i < 14; i++) scene.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), M(0x6a1418), -3 + i * 0.46, 2, -1.2));
  const floor = mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshLambertMaterial({ map: TEX.floor }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  titleMc = makeMc(0); titleMc.position.set(0, 0.4, 0); titleMc.userData.baseY = 0.4; scene.add(titleMc);
  const sign = mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshLambertMaterial({ map: TEX.sign }), 0.75, 1.05, 0.5); sign.rotation.y = -0.25; scene.add(sign);
  scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), M(0x4a2a14), 0.75, 0.7, 0.5));
  const pl = mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshLambertMaterial({ map: TEX.plaque }), 0, 0.2, 1.21); scene.add(pl);
  const sp = new THREE.SpotLight(0xffd8a0, 40, 9, 0.42, 0.5, 1.2); sp.position.set(0.5, 4, 2.5); sp.target.position.set(0, 0.8, 0); scene.add(sp); scene.add(sp.target); scene.userData.sp = sp;
  // a candy cane leaning on the stand, like the drawing
  const cane = new THREE.Group(); cane.position.set(-0.55, 0.4, 0.3); cane.rotation.z = 0.25; scene.add(cane);
  for (let i = 0; i < 6; i++) cane.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8), M(i % 2 ? 0xf2f2f2 : 0xd82020), 0, 0.05 + i * 0.1, 0));
  for (let i = 0; i < 6; i++) { const seg = mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 4, Math.PI / 6), M(i % 2 ? 0xf2f2f2 : 0xd82020), -0.07, 0.6, 0); seg.rotation.z = i * Math.PI / 6; cane.add(seg); }
  look.mx = 0;
}
function titleTick(dt) {
  if (!titleMc) return;
  const t = Tm;
  camera.position.set(Math.sin(t * 0.12) * 0.8, 1.25, 3.2 + Math.cos(t * 0.1) * 0.25); camera.rotation.set(0, 0, 0); camera.lookAt(0, 0.95, 0);
  if (Math.abs(camera.fov - 55) > 0.1) { camera.fov = 55; camera.updateProjectionMatrix(); }
  // his head follows your mouse
  animMc(titleMc, { state: 'stage', speed: 0 }, t, dt, (look.mx || 0) * 1.6 - Math.sin(t * 0.12) * 0.25);
  scene.userData.sp.intensity = Math.sin(t * 7) > 0.985 ? 6 : 40;
}

$('#bStart').onclick = () => { AU.init(); const lastId = store.get('last', null), p = players.find(p => p.id === lastId); renderWho(); if (p) { pickPlayer(p); openMap(); } else show('sWho'); };

// ---------- test hooks ----------
if (DEBUG) window.__dem = {
  get S() { return S; }, get mode() { return mode; }, get cur() { return cur; }, C,
  teleport(x, z) { S.p.x = x; S.p.z = z; }, valves() { for (const v of S.m.valves) { v.done = true; } S.open = true; },
  toExit() { S.p.x = S.m.exit.x; S.p.z = S.m.exit.z; }, toValve(i = 0) { const v = S.m.valves.filter(v => !v.done)[i]; S.p.x = v.x; S.p.z = v.z; },
  mcTo(x, z, state = 'chase') { S.mc.x = x; S.mc.z = z; S.mc.state = state; S.mc.t = 0; S.mc.ignore = 0; },
  look(yaw, pitch = 0) { look.yaw = yaw; look.pitch = pitch; }, get save() { return save; },
};

titleScene(); show('sTitle');
requestAnimationFrame(frame);
