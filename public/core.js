// Don't Eat Me: the rules. Sewer maps, the player, McCoooKee's brain, the floodgate valves, stars.
// No DOM in here, so the tests can run it directly.

export const TILE = 2, WALL_H = 3;
export const P = { r: 0.3, walk: 2.6, run: 4.3, eye: 1.3, stamina: 4, water: 0.72 };
export const MC = { r: 0.35, h: 1.16 };               // 3.8 ft tall. It says so right here.
export const COOKIE_MAX = 5, BATTERY_MAX = 100;
export const EASE_MAX = 0.5, EASE_CATCH = 0.12, EASE_FAIL = 0.15;

// His character sheet, as it was written (spelling tidied so it reads well).
export const FACTS = [
  { id: 'name', label: 'Full name', text: 'Mr. Super Mega Ultra Hyper the Cool Don\'t Eat Me McCoooKee iA59129!?' },
  { id: 'ear', label: 'Facts', text: 'The left "cookie" ear on his head got "accidentally" eaten! But… it turned out to actually be a cookie?!' },
  { id: 'made', label: 'Made in', text: '1947. How?! He\'s like, so soft?!' },
  { id: 'acts', label: 'Acts', text: 'Very rude. Throws stuff. Does the L, and stares at people!?' },
  { id: 'likes', label: 'Likes', text: 'Jazz, cookies, dancing, sitting, money, blues, music, staring.' },
  { id: 'weighs', label: 'Weighs', text: '1.2 pounds (also 1.2 lbs).' },
  { id: 'height', label: 'Height', text: '3.8 ft tall! It says so right here!' },
  { id: 'eats', label: 'Eats', text: 'Cookies. Only. Ever. Cookies… and balloons?!' },
  { id: 'rivals', label: 'Rivals', text: 'His sister "Headyyyy", almost ate cookie one. Wow!… & you.' },
];

// Map legend: # wall · . floor · ~ shallow water (slow and splashy) · S start · X exit ladder · G floodgate (shut until every valve turns)
// V valve · P facts page · c cookie · b balloon · B battery · H hiding pipe · M where McCoooKee starts
export const LEVELS = [
  {
    id: 'corner', name: 'The Cookie Corner', icon: '🍪', look: 0, stage: true,
    wander: 1.4, chase: 3.0, stare: 1.7, sight: 10, sightDark: 4, hunt: 0.25, throwCd: 0, chaseMax: 9,
    facts: ['ear', 'name'],
    tip: 'This was his stage, back in 1947. Turn the two valves to open the floodgate, then climb the ladder out. Don\'t let him catch you!',
    map: [
      '#################',
      '#S..c#...#......#',
      '#.##.#.#.#.####.#',
      '#.#..H.#...#P...#',
      '#.#.####.###.##.#',
      '#...#.....V#..#.#',
      '###.#.~~~~.#.##.#',
      '#M..#.#.##.....b#',
      '#.###.#..#.###.##',
      '#..V..##.#...#..#',
      '#.###....#.#.#G##',
      '#P..c..#H..#.#X.#',
      '#################',
    ],
  },
  {
    id: 'drip', name: 'Drip Tunnels', icon: '💧', look: 1,
    wander: 1.6, chase: 3.25, stare: 1.45, sight: 11, sightDark: 4.5, hunt: 0.35, throwCd: 5, chaseMax: 8.5,
    facts: ['made', 'acts'],
    tip: 'Drip, drip. Hear the jazz? That means he\'s close. Splashing through water is loud, and so is running.',
    map: [
      '###################',
      '#S....#.....H#....#',
      '#.###.#.###.##.##.#',
      '#.#c..~~~.#....#P.#',
      '#.#.###.#.####.#..#',
      '#...#V..#...b#.##.#',
      '###.#.###.#.##..#.#',
      '#H..#...#.#....~~.#',
      '#.#####.#.####.##.#',
      '#.....#...#..V.#..#',
      '#.###.###.#.##.#.##',
      '#.#P#...c.#..#...M#',
      '#.#.#.###.##.#.#G##',
      '#...#..B#.....##X##',
      '###################',
    ],
  },
  {
    id: 'junction', name: 'Balloon Junction', icon: '🎈', look: 2,
    wander: 1.7, chase: 3.4, stare: 1.3, sight: 12, sightDark: 4.5, hunt: 0.4, throwCd: 4.5, chaseMax: 8,
    facts: ['likes', 'eats'],
    tip: 'Balloons everywhere. He eats them! Every POP tells you where he is. Drop a cookie and he HAS to stop and eat it.',
    map: [
      '#####################',
      '#S..#.....b#......#X#',
      '#.#.#.###.##.#####.G#',
      '#.#...#c#....#b...V.#',
      '#.###.#.####.#.###.##',
      '#..b#...#..H.#...#..#',
      '###.#.#.#.####.#.##.#',
      '#P..#.#..b...#.#....#',
      '#.###.#####.##.####.#',
      '#.#...~~~~#...b...#.#',
      '#.#.#####.###.###.#.#',
      '#.V.#H..#...#M..#.#.#',
      '#.###.#.###.#.#.#c#.#',
      '#..B..#.b...#.#...#P#',
      '###.###.###.#.###.#.#',
      '#c....#...V.#.....#.#',
      '#####################',
    ],
  },
  {
    id: 'dark', name: 'The Dark Drain', icon: '🔦', look: 3, dark: true,
    wander: 1.75, chase: 3.4, stare: 1.3, sight: 8, sightDark: 3.5, hunt: 0.4, throwCd: 4, chaseMax: 7.5,
    facts: ['weighs', 'height'],
    tip: 'No lights down here. Your flashlight helps you see, but it helps HIM see you too. Turn it off (F) to sneak. Grab batteries!',
    map: [
      '#####################',
      '#S.B#....H#.....#..P#',
      '#.#.#.##.##.###.#.#.#',
      '#.#...#.....#V#...#.#',
      '#.#####.###.#.#####.#',
      '#.....#.#c#.#.....#.#',
      '#####.#.#.#.#####.#.#',
      '#H..#.#...#~~~~.#.#.#',
      '#.#.#.#####.#.#.#.M.#',
      '#.#...#.V...#.#.###.#',
      '#.#####.#####.#...#.#',
      '#.....B.#.....#.#.#.#',
      '#.#######.#.###.#.#.#',
      '#.#P....#.#.#..c#.#.#',
      '#.#.###...#.#.###.#H#',
      '#c..#V....#...#B..#G#',
      '###################X#',
      '#####################',
    ],
  },
  {
    id: 'factory', name: 'The Cookie Factory', icon: '🏭', look: 3, finale: true,
    wander: 1.9, chase: 3.75, stare: 1.1, sight: 13, sightDark: 4.5, hunt: 0.5, throwCd: 3.5, chaseMax: 7,
    facts: ['rivals'],
    tip: 'His old cookie factory, right under the city. Turn three valves and the floodgate opens… and he WILL come running. Then RUN for the ladder!',
    map: [
      '#######################',
      '#S..#......b#.......c.#',
      '#.#.#.####.##.#####.#.#',
      '#.#...#..#....#..V#.#.#',
      '#.#####.##.####.###.#.#',
      '#..c..#.b#.#..#.#...#.#',
      '#####.#.##.#.##.#.###.#',
      '#H..#.#..#...#..#.#H..#',
      '#.#.#.##.#####.##.#.###',
      '#.#...#.....M#.#..#...#',
      '#.#####.###.##.#.####.#',
      '#.V...#.#B#....#.#P...#',
      '###.#.#.#.######.#.####',
      '#...#...#.~~~~~~.#....#',
      '#.#######.#####.####.##',
      '#..b...c#..V..#....#..#',
      '######G################',
      '######X################',
      '#######################',
    ],
  },
];

// ---------- map ----------
export function parseLevel(idx) {
  const L = LEVELS[idx], rows = L.map, W = Math.max(...rows.map(r => r.length)), H = rows.length;
  const g = [], items = { valves: [], pages: [], cookies: [], balloons: [], batteries: [], hides: [], gates: [] };
  let start = null, exit = null, mspawn = null, pi = 0;
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = rows[z][x] || '#', c = { x: (x + 0.5) * TILE, z: (z + 0.5) * TILE, tx: x, tz: z };
    let t = ch === '#' ? '#' : ch === '~' ? '~' : ch === 'G' ? 'G' : '.';
    if (ch === 'S') start = c; if (ch === 'X') exit = c; if (ch === 'M') mspawn = c;
    if (ch === 'V') items.valves.push({ ...c, done: false });
    if (ch === 'P') items.pages.push({ ...c, fact: L.facts[pi++] || null, got: false });
    if (ch === 'c') items.cookies.push({ ...c, got: false });
    if (ch === 'b') items.balloons.push({ ...c, popped: false });
    if (ch === 'B') items.batteries.push({ ...c, got: false });
    if (ch === 'H') items.hides.push(c);
    if (ch === 'G') items.gates.push(c);
    g.push(t);
  }
  items.pages = items.pages.filter(p => p.fact);
  return { W, H, g, start, exit, mspawn, ...items };
}
export const tileOf = v => [Math.floor(v.x / TILE), Math.floor(v.z / TILE)];
export function tileAt(m, tx, tz) { return tx < 0 || tz < 0 || tx >= m.W || tz >= m.H ? '#' : m.g[tx + tz * m.W]; }
export function solid(m, tx, tz, open) { const t = tileAt(m, tx, tz); return t === '#' || (t === 'G' && !open); }

// BFS distance field over tiles (4-way), from a target tile.
export function field(m, tx, tz, open) {
  const d = new Int16Array(m.W * m.H).fill(-1); if (solid(m, tx, tz, open)) return d;
  const q = [tx + tz * m.W]; d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % m.W, z = (i / m.W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz; if (solid(m, nx, nz, open)) continue;
      const j = nx + nz * m.W; if (d[j] >= 0) continue; d[j] = d[i] + 1; q.push(j);
    }
  }
  return d;
}
function fieldFor(s, tx, tz) {
  const k = tx + ',' + tz + (s.open ? 'o' : '');
  let f = s.fields.get(k); if (!f) { f = field(s.m, tx, tz, s.open); s.fields.set(k, f); } return f;
}
export const distField = (s, tx, tz) => fieldFor(s, tx, tz);
const tdist = (s, a, b) => { const [ax, az] = tileOf(a), [bx, bz] = tileOf(b), d = fieldFor(s, bx, bz)[ax + az * s.m.W]; return d < 0 ? 999 : d; };

// Line of sight: sample the segment against wall tiles.
export function los(m, a, b, open) {
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 0.25);
  for (let i = 1; i < n; i++) { const x = a.x + dx * i / n, z = a.z + dz * i / n; if (solid(m, Math.floor(x / TILE), Math.floor(z / TILE), open)) return false; }
  return true;
}

// Circle-vs-tiles slide.
export function move(m, o, dx, dz, r, open) {
  const hit = (x, z) => {
    const x0 = Math.floor((x - r) / TILE), x1 = Math.floor((x + r) / TILE), z0 = Math.floor((z - r) / TILE), z1 = Math.floor((z + r) / TILE);
    for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) {
      if (!solid(m, tx, tz, open)) continue;
      const cx = Math.max(tx * TILE, Math.min(x, (tx + 1) * TILE)), cz = Math.max(tz * TILE, Math.min(z, (tz + 1) * TILE));
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
    }
    return false;
  };
  if (!hit(o.x + dx, o.z)) o.x += dx;
  if (!hit(o.x, o.z + dz)) o.z += dz;
}

// ---------- random ----------
export function rng(seed = 1) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- valve questions (tenths, with his own numbers) ----------
const dec = n => (n / 10).toFixed(1);
function choices(r, right, wrong) {
  const set = [right]; for (const w of wrong) if (!set.includes(w) && set.length < 4) set.push(w);
  for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
  return set;
}
const near = (r, n, lo, hi) => { const out = []; for (const d of [1, -1, 2, -2, 3, -3]) { const v = n + d; if (v >= lo && v <= hi) out.push(v); } return out.sort(() => r() - 0.5); };
export const QKINDS = [['read', 'set'], ['read', 'set', 'frac', 'tofrac'], ['add', 'compare', 'frac', 'set'], ['room', 'compare', 'double', 'add'], ['read', 'frac', 'add', 'room', 'double', 'compare']];
export function makeQuestion(lvl, r, kind) {
  kind = kind || pick(r, QKINDS[lvl] || QKINDS[4]);
  const n = 1 + Math.floor(r() * 9);
  if (kind === 'read') return { kind, text: 'How full is this tank?', tank: n, choices: choices(r, dec(n), near(r, n, 1, 9).map(dec)), ans: dec(n) };
  if (kind === 'set') return { kind, text: `Fill the tank to <b>${dec(n)}</b>.`, set: true, ans: String(n) };
  if (kind === 'frac') return { kind, text: `Fill the tank to <b>${n}/10</b>.`, set: true, ans: String(n) };
  if (kind === 'tofrac') return { kind, text: `The gauge says <b>${dec(n)}</b>. That's the same as…`, tank: n, choices: choices(r, `${n}/10`, [`${n}/100`, `1/${n}`, ...near(r, n, 1, 9).map(v => `${v}/10`)]), ans: `${n}/10` };
  if (kind === 'add') { const a = 1 + Math.floor(r() * 7), b = 1 + Math.floor(r() * (8 - a)); return { kind, text: `This pipe has <b>${dec(a)}</b>. Pour in <b>${dec(b)}</b> more. How full is it now?`, tank: a, choices: choices(r, dec(a + b), [dec(a + b + 1), dec(a + b - 1), `0.${a}${b}`, dec(Math.abs(a - b))].filter(v => v !== '0.0')), ans: dec(a + b) }; }
  if (kind === 'compare') {
    let a = 5 + Math.floor(r() * 20), b = 5 + Math.floor(r() * 20); while (b === a) b = 5 + Math.floor(r() * 20);
    const big = a > b ? 'A' : 'B';
    return { kind, text: `Open the pipe that holds MORE. <b>Pipe A: ${dec(a)}</b> or <b>Pipe B: ${dec(b)}</b>?`, tanks: [a, b], choices: ['Pipe A', 'Pipe B'], ans: 'Pipe ' + big };
  }
  if (kind === 'room') { const p = 39 + Math.floor(r() * 7), d = p - 38; return { kind, text: `McCoooKee is <b>3.8 ft</b> tall. This pipe is <b>${dec(p)} ft</b> tall. How much room is over his hat?`, choices: choices(r, dec(d) + ' ft', near(r, d, 1, 9).map(v => dec(v) + ' ft')), ans: dec(d) + ' ft' }; }
  if (kind === 'double') { const k = 2 + Math.floor(r() * 3), w = 12 * k; return { kind, text: `McCoooKee weighs <b>1.2 lbs</b>. How much would <b>${k}</b> of him weigh?`, choices: choices(r, dec(w) + ' lbs', [dec(w - 1), dec(w + 1), dec(w + 10), `${k}.2`].map(v => v.endsWith('lbs') ? v : v + ' lbs')), ans: dec(w) + ' lbs' }; }
  return makeQuestion(lvl, r, 'read');
}

// ---------- a level in play ----------
export function makeLevel(idx, { ease = 0, seed = 1 } = {}) {
  const L = LEVELS[idx], m = parseLevel(idx);
  const s = {
    idx, L, m, t: 0, ease, r: rng(seed), fields: new Map(), events: [], over: null, open: false,
    p: { x: m.start.x, z: m.start.z, yaw: startYaw(m), stamina: P.stamina, tired: false, speed: 0, stun: 0, wet: false },
    light: true, battery: BATTERY_MAX, cookies: 0, hidden: null, catches: 0, checkpoint: { x: m.start.x, z: m.start.z },
    tins: [], dropped: [], q: null, valveAt: null, noiseT: 0,
    mc: { x: m.mspawn.x, z: m.mspawn.z, face: Math.PI / 2, state: L.stage ? 'stage' : 'wander', t: 0, goal: null, seenAgo: 99, lost: 0, last: null, ignore: 0, throwT: 3, target: null, speed: 0, look: 0, path: 0, peekAt: null },
  };
  return s;
}
function startYaw(m) {
  const [x, z] = tileOf(m.start);
  for (const [dx, dz, yaw] of [[1, 0, 0], [0, 1, Math.PI / 2], [-1, 0, Math.PI], [0, -1, -Math.PI / 2]]) if (!solid(m, x + dx, z + dz, false)) return yaw;
  return 0;
}
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const turnTo = (o, want, rate, dt) => { const d = angDiff(o.face, want); o.face += Math.sign(d) * Math.min(Math.abs(d), rate * dt); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ev = (s, e, o = {}) => s.events.push({ e, ...o });
const mul = s => 1 - 0.3 * s.ease;
export const allValves = s => s.m.valves.every(v => v.done);

export function sees(s) {
  if (s.hidden || s.mc.ignore > 0) return false;
  const mc = s.mc, p = s.p, d = dist(mc, p);
  const range = (s.light && s.battery > 0 ? s.L.sight : s.L.sightDark) * (1 - 0.25 * s.ease);
  if (d > range) return false;
  if (d > 2.2 && Math.abs(angDiff(mc.face, Math.atan2(p.z - mc.z, p.x - mc.x))) > 1.05) return false;
  return los(s.m, mc, p, s.open);
}

// actions the page calls (buttons and keys)
export function toggleLight(s) { if (s.hidden || s.over) return; if (s.battery <= 0) { s.light = false; ev(s, 'flat'); return; } s.light = !s.light; ev(s, 'light', { on: s.light }); }
export function dropCookie(s) {
  if (s.over || s.hidden || s.cookies <= 0) return false;
  s.cookies--; const c = { x: s.p.x + Math.cos(s.p.yaw) * 0.5, z: s.p.z + Math.sin(s.p.yaw) * 0.5, eaten: false };
  if (solid(s.m, ...tileOf(c), s.open)) { c.x = s.p.x; c.z = s.p.z; }
  s.dropped.push(c); ev(s, 'drop', { c });
  const mc = s.mc;
  if (mc.state !== 'stage' && mc.state !== 'eat' && tdist(s, mc, c) <= 16) { mc.state = 'eat'; mc.target = c; mc.t = 0; ev(s, 'wants', { c }); }
  return true;
}
export const hideNear = s => s.m.hides.find(h => dist(h, s.p) < 1.1);
export const valveNear = s => s.m.valves.find(v => !v.done && dist(v, s.p) < 1.5);
export function toggleHide(s) {
  if (s.over) return false;
  if (s.hidden) { s.hidden = null; ev(s, 'unhide'); return true; }
  const h = hideNear(s); if (!h) return false;
  s.hidden = h; s.p.x = h.x; s.p.z = h.z; s.q = null; ev(s, 'hide');
  const mc = s.mc;
  if ((mc.state === 'chase' || mc.state === 'stare') && mc.seenAgo < 1) { mc.state = 'peek'; mc.peekAt = h; mc.t = 0; ev(s, 'peek'); }
  else if (mc.state === 'chase' || mc.state === 'stare') { mc.state = 'search'; mc.t = 0; }
  return true;
}
export function useValve(s) {
  if (s.over || s.hidden) return null;
  const v = valveNear(s); if (!v) return null;
  s.valveAt = v; s.q = makeQuestion(s.idx, s.r); ev(s, 'valve'); return s.q;
}
export function closeValve(s) { s.q = null; s.valveAt = null; }
export function answer(s, val) {
  if (!s.q || !s.valveAt) return null;
  const ok = String(val) === s.q.ans;
  if (ok) {
    const v = s.valveAt; v.done = true; s.q = null; s.valveAt = null; s.checkpoint = { x: v.x, z: v.z };
    ev(s, 'turned', { v });
    if (s.mc.state === 'stage') { s.mc.state = 'wander'; s.mc.t = 0; s.mc.goal = null; ev(s, 'awake'); }
    if (allValves(s)) { s.open = true; ev(s, 'gates'); if (s.L.finale) { s.mc.state = 'frenzy'; s.mc.ignore = 0; ev(s, 'frenzy'); } }
  } else { noise(s, s.p, 7, 'clank'); s.q = makeQuestion(s.idx, s.r); ev(s, 'wrong'); }
  return ok;
}
function noise(s, at, radius, kind) {
  ev(s, 'noise', { kind });
  const mc = s.mc;
  if (mc.ignore > 0 || !['wander', 'search'].includes(mc.state)) return;
  if (tdist(s, mc, at) > radius) return;
  mc.state = 'search'; mc.last = { x: at.x, z: at.z }; mc.t = 0; mc.look = 0; ev(s, 'heard');
}

// ---------- one step ----------
// inp: { fwd: -1..1, side: -1..1, yaw, run }
export function step(s, inp, dt) {
  s.events = [];
  if (s.over) return;
  s.t += dt;
  const p = s.p, m = s.m;
  // the player
  if (inp.yaw !== undefined) p.yaw = inp.yaw;
  const [ptx, ptz] = tileOf(p), wet = tileAt(m, ptx, ptz) === '~';
  let speed = 0;
  if (s.q && (Math.abs(inp.fwd || 0) > 0.01 || Math.abs(inp.side || 0) > 0.01)) closeValve(s); // bolt from the valve
  if (!s.hidden && !s.q) {
    let fx = Math.cos(p.yaw) * (inp.fwd || 0) - Math.sin(p.yaw) * (inp.side || 0), fz = Math.sin(p.yaw) * (inp.fwd || 0) + Math.cos(p.yaw) * (inp.side || 0);
    const len = Math.hypot(fx, fz);
    if (len > 0.01) {
      fx /= Math.max(1, len); fz /= Math.max(1, len);
      const running = inp.run && !p.tired;
      speed = (running ? P.run : P.walk) * (wet ? P.water : 1) * (p.stun > 0 ? 0.35 : 1);
      if (running) { p.stamina -= dt; if (p.stamina <= 0) { p.stamina = 0; p.tired = true; ev(s, 'tired'); } }
      move(m, p, fx * speed * dt, fz * speed * dt, P.r, s.open);
    }
  }
  p.speed = speed;
  if (!(inp.run && speed > 0)) { p.stamina = Math.min(P.stamina, p.stamina + dt * 0.6); if (p.tired && p.stamina > 1.2) p.tired = false; }
  if (p.stun > 0) p.stun -= dt;
  p.wet = wet && speed > 0;
  // noise: running and splashing
  s.noiseT -= dt;
  if (s.noiseT <= 0 && speed > 0) {
    if (speed > P.walk * 1.05) { noise(s, p, 5, 'run'); s.noiseT = 0.4; }
    else if (wet) { noise(s, p, 3, 'splash'); s.noiseT = 0.6; }
  }
  // the flashlight
  if (s.light && !s.hidden) { s.battery -= dt * (s.L.dark ? 0.75 : 0.45); if (s.battery <= 0) { s.battery = 0; s.light = false; ev(s, 'flat'); } }
  // pickups
  if (!s.hidden) {
    for (const c of m.cookies) if (!c.got && dist(c, p) < 0.9 && s.cookies < COOKIE_MAX) { c.got = true; s.cookies++; ev(s, 'cookie'); }
    for (const b of m.batteries) if (!b.got && dist(b, p) < 0.9) { b.got = true; s.battery = Math.min(BATTERY_MAX, s.battery + 45); ev(s, 'battery'); }
    for (const pg of m.pages) if (!pg.got && dist(pg, p) < 0.9) { pg.got = true; ev(s, 'page', { fact: pg.fact }); }
  }
  // tins he threw
  for (const t of s.tins) {
    t.x += t.vx * dt; t.z += t.vz * dt; t.life -= dt;
    if (solid(m, ...tileOf(t), s.open)) { t.life = 0; ev(s, 'clank', { t }); }
    else if (!s.hidden && dist(t, p) < 0.55) { t.life = 0; p.stun = 1.1; ev(s, 'bonk'); }
  }
  s.tins = s.tins.filter(t => t.life > 0);
  stepMc(s, dt);
  // out
  if (s.open && dist(p, m.exit) < 1.1) { s.over = 'escaped'; ev(s, 'escaped'); }
}

function goToward(s, mc, target, speed, dt) {
  // walk straight when the way is clear, else follow the tile field
  const d = dist(mc, target); if (d < 0.05) return true;
  let aim = target;
  if (d > 1.2 && !los(s.m, mc, target, s.open)) {
    const [tx, tz] = tileOf(target), f = fieldFor(s, tx, tz), [mx, mz] = tileOf(mc), here = f[mx + mz * s.m.W];
    let best = null, bd = here < 0 ? 9999 : here;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f[(mx + dx) + (mz + dz) * s.m.W]; if (mx + dx >= 0 && mx + dx < s.m.W && v >= 0 && v < bd) { bd = v; best = [mx + dx, mz + dz]; } }
    if (best) aim = { x: (best[0] + 0.5) * TILE, z: (best[1] + 0.5) * TILE };
    // stay off the corners: from off-centre, first slide to this tile's centre line
    const cx = (mx + 0.5) * TILE, cz = (mz + 0.5) * TILE;
    if (best && best[0] !== mx && Math.abs(mc.z - cz) > 0.35) aim = { x: mc.x, z: cz };
    if (best && best[1] !== mz && Math.abs(mc.x - cx) > 0.35) aim = { x: cx, z: mc.z };
  }
  const a = Math.atan2(aim.z - mc.z, aim.x - mc.x); turnTo(mc, a, 7, dt);
  const stepLen = Math.min(speed * dt, dist(mc, aim));
  const bx = mc.x, bz = mc.z;
  move(s.m, mc, Math.cos(a) * stepLen, Math.sin(a) * stepLen, MC.r, s.open);
  mc.speed = Math.hypot(mc.x - bx, mc.z - bz) / dt;
  return dist(mc, target) < 0.3;
}
function wanderGoal(s) {
  const m = s.m, r = s.r, p = s.p, [ptx, ptz] = tileOf(p);
  const fromP = fieldFor(s, ptx, ptz);
  const open = []; for (let i = 0; i < m.g.length; i++) if (fromP[i] >= 0) open.push(i);
  let pool = open;
  if (r() < s.L.hunt) { const near = open.filter(i => fromP[i] <= 6 && fromP[i] >= 2); if (near.length) pool = near; }
  // a balloon nearby? he can't help himself
  const [mx, mz] = tileOf(s.mc);
  const bal = m.balloons.filter(b => !b.popped && tdist(s, s.mc, b) <= 7);
  if (bal.length && r() < 0.7) { const b = pick(r, bal); return { x: b.x, z: b.z, balloon: b }; }
  const i = pick(r, pool); return { x: (i % m.W + 0.5) * TILE, z: (((i / m.W) | 0) + 0.5) * TILE };
}

function stepMc(s, dt) {
  const mc = s.mc, p = s.p, L = s.L, k = mul(s);
  mc.t += dt; mc.speed = 0;
  if (mc.ignore > 0) mc.ignore -= dt;
  mc.throwT -= dt;
  const see = mc.state !== 'stage' && mc.state !== 'cool' && sees(s);
  mc.seenAgo = see ? 0 : mc.seenAgo + dt;
  if (see) mc.last = { x: p.x, z: p.z };
  const face = () => turnTo(mc, Math.atan2(p.z - mc.z, p.x - mc.x), 6, dt);
  switch (mc.state) {
    case 'stage': {
      // on his stage: he doesn't walk. He just turns his head and stares.
      mc.look = Math.atan2(p.z - mc.z, p.x - mc.x);
      turnTo(mc, mc.look, 0.7, dt); // his whole body creaks round to follow you
      const near = dist(mc, p) < 4.5 && los(s.m, mc, p, s.open);
      if (near && !mc.staredOnStage) { mc.staredOnStage = true; ev(s, 'stageStare'); }
      if (!near) mc.staredOnStage = false;
      break;
    }
    case 'wander': {
      if (see) { mc.state = 'stare'; mc.t = 0; ev(s, 'stare'); break; }
      if (!mc.goal || mc.t > 14) { mc.goal = wanderGoal(s); mc.t = 0; }
      if (goToward(s, mc, mc.goal, L.wander * k, dt)) {
        if (mc.goal.balloon && !mc.goal.balloon.popped) { mc.goal.balloon.popped = true; mc.state = 'eat'; mc.target = null; mc.t = 0; ev(s, 'pop', { b: mc.goal.balloon }); }
        mc.goal = null;
      }
      break;
    }
    case 'stare': {
      face();
      const need = L.stare + 0.8 * s.ease;
      if (!see && mc.seenAgo > 0.5) { mc.state = 'search'; mc.t = 0; mc.look = 0; break; }
      if (mc.t >= need) { mc.state = 'chase'; mc.t = 0; mc.lost = 0; ev(s, 'chase'); }
      break;
    }
    case 'chase': {
      if (see) mc.lost = 0; else mc.lost += dt;
      if (mc.lost > 3) { mc.state = 'search'; mc.t = 0; mc.look = 0; ev(s, 'lost'); break; }
      if (mc.t > L.chaseMax) { sitDown(s); break; }
      goToward(s, mc, see ? p : mc.last, L.chase * k, dt);
      const d = dist(mc, p);
      if (see && L.throwCd && d > 3.5 && d < 11 && mc.throwT <= 0) {
        mc.throwT = L.throwCd + 1.5 * s.ease;
        const a = Math.atan2(p.z - mc.z, p.x - mc.x), v = 8;
        s.tins.push({ x: mc.x + Math.cos(a) * 0.5, z: mc.z + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vz: Math.sin(a) * v, life: 1.8, y0: 1 }); ev(s, 'throw');
      }
      if (d < 0.85) caught(s);
      break;
    }
    case 'frenzy': {
      // the floodgate's open and he knows exactly where you are
      if (s.hidden) { mc.state = 'peek'; mc.peekAt = s.hidden; mc.t = 0; break; }
      goToward(s, mc, p, L.chase * k, dt);
      if (mc.t > L.chaseMax + 2) { sitDown(s); break; }
      if (dist(mc, p) < 0.85) caught(s);
      break;
    }
    case 'search': {
      if (see) { mc.state = 'stare'; mc.t = L.stare * 0.6; ev(s, 'stare'); break; }
      const at = mc.last || p;
      if (goToward(s, mc, at, L.wander * 1.6 * k, dt) || mc.t > 10) {
        mc.look += dt; mc.face += dt * 1.8;
        if (mc.look > 3) { mc.state = 'wander'; mc.goal = null; mc.t = 0; mc.last = null; }
      }
      break;
    }
    case 'eat': {
      const c = mc.target;
      if (c && !c.eaten) { if (goToward(s, mc, c, L.chase * 0.95, dt) || dist(mc, c) < 0.7) { c.eaten = true; mc.t = 0; ev(s, 'munch'); } else break; }
      // munching: 4.5 s for a cookie, 2 for a balloon
      if (mc.t > (c ? 4.5 : 2)) { mc.state = s.open && L.finale ? 'frenzy' : 'wander'; mc.goal = null; mc.target = null; mc.t = 0; mc.ignore = 1.5; }
      break;
    }
    case 'peek': {
      // he saw you go in. He walks up and STARES at the pipe… then gives up.
      const h = mc.peekAt, spot = { x: h.x, z: h.z };
      if (dist(mc, spot) > 1.4) goToward(s, mc, spot, L.wander * 1.5 * k, dt);
      else turnTo(mc, Math.atan2(h.z - mc.z, h.x - mc.x), 6, dt);
      if (mc.t > 4.5) { mc.state = s.open && L.finale ? 'search' : 'wander'; mc.goal = null; mc.t = 0; mc.ignore = 4; mc.last = null; ev(s, 'gaveUp'); }
      if (!s.hidden && mc.t > 0.3) { mc.state = 'chase'; mc.lost = 0; mc.t = 0; ev(s, 'chase'); }
      break;
    }
    case 'sit': {
      // he likes sitting. A long chase and he just… plops down.
      if (mc.t > 3.2 + s.ease * 2) { mc.state = s.open && L.finale ? 'frenzy' : 'wander'; mc.t = 0; mc.goal = null; mc.ignore = s.open && L.finale ? 0 : 2; ev(s, 'standUp'); }
      break;
    }
    case 'cool': {
      if (mc.t > 3) { mc.state = s.open && L.finale ? 'frenzy' : 'wander'; mc.t = 0; mc.goal = null; }
      break;
    }
  }
}

function sitDown(s) { const mc = s.mc; mc.state = 'sit'; mc.t = 0; ev(s, 'sit'); }
function caught(s) {
  const mc = s.mc, m = s.m;
  s.catches++; s.ease = Math.min(EASE_MAX, s.ease + EASE_CATCH);
  ev(s, 'caught', { at: { x: s.p.x, z: s.p.z } });
  s.p.x = s.checkpoint.x; s.p.z = s.checkpoint.z; s.p.stun = 0; s.hidden = null; s.q = null; s.valveAt = null; s.tins = [];
  s.p.stamina = P.stamina; s.p.tired = false;
  // he goes back to somewhere far from you
  const [cx, cz] = tileOf(s.checkpoint), f = fieldFor(s, cx, cz), far = [];
  let maxd = 0; for (let i = 0; i < f.length; i++) if (f[i] > maxd) maxd = f[i];
  for (let i = 0; i < f.length; i++) if (f[i] >= Math.min(9, maxd * 0.7)) far.push(i);
  const i = pick(s.r, far); mc.x = (i % m.W + 0.5) * TILE; mc.z = (((i / m.W) | 0) + 0.5) * TILE;
  mc.state = 'cool'; mc.t = 0; mc.goal = null; mc.target = null; mc.last = null; mc.ignore = 0;
}

export function starsFor(s) {
  return { escaped: s.over === 'escaped', clean: s.over === 'escaped' && s.catches === 0, pages: s.m.pages.every(p => p.got) };
}
export const starCount = st => (st.escaped ? 1 : 0) + (st.clean ? 1 : 0) + (st.pages ? 1 : 0);
