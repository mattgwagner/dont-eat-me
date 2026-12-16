// A careful kid, scripted: walks to each valve (takes a few seconds per question, sometimes gets one wrong),
// drops a cookie when McCoooKee comes for it, hides in a pipe when one is close, otherwise runs.
// Prints the difficulty curve and fails if it's off.
import * as C from '../public/core.js';

const T = C.TILE, DT = 1 / 30;
export function play(idx, seed, { wrong = 0.2, think = 3, cookies = true, hide = true, light = true, log = null } = {}) {
  let prev = '';
  const s = C.makeLevel(idx, { seed });
  const r = C.rng(seed * 7 + 3);
  let qT = 0, hideT = 0;
  if (!light) C.toggleLight(s);
  while (!s.over && s.t < 600) {
    const mc = s.mc, d = Math.hypot(mc.x - s.p.x, mc.z - s.p.z);
    const danger = ['stare', 'chase', 'frenzy'].includes(mc.state) && d < 12;
    const inp = { fwd: 0, side: 0, yaw: s.p.yaw, run: false };
    if (s.hidden) {
      hideT += DT;
      if (!['chase', 'peek', 'frenzy', 'stare'].includes(mc.state) && d > 6 && hideT > 2) C.toggleHide(s);
      C.step(s, inp, DT); continue;
    }
    if (danger && cookies && s.cookies > 0 && mc.state !== 'eat') C.dropCookie(s);
    if (s.q) {
      if (danger) C.closeValve(s);
      else { qT += DT; if (qT > think) { qT = 0; C.answer(s, r() < wrong ? '__nope' : s.q.ans); } C.step(s, inp, DT); continue; }
    }
    let goal = null;
    if (danger && mc.state !== 'eat' && hide) {
      const h = s.m.hides.find(h => tileDist(s, s.p, h) <= 3);
      if (h) goal = h;
      if (h && Math.hypot(h.x - s.p.x, h.z - s.p.z) < 1) { C.toggleHide(s); hideT = 0; C.step(s, inp, DT); continue; }
    }
    if (!goal) {
      const near = s.m.cookies.find(c => !c.got && tileDist(s, s.p, c) <= 3);
      const v = s.m.valves.filter(v => !v.done).sort((a, b) => tileDist(s, s.p, a) - tileDist(s, s.p, b))[0];
      goal = near || v || s.m.exit;
      if (v && !near && Math.hypot(v.x - s.p.x, v.z - s.p.z) < 1.2 && !danger) { C.useValve(s); qT = 0; C.step(s, inp, DT); continue; }
    }
    const aim = nextAim(s, goal);
    inp.yaw = Math.atan2(aim.z - s.p.z, aim.x - s.p.x); inp.fwd = 1; inp.run = danger;
    C.step(s, inp, DT);
    if (log) for (const e of s.events) if (e.e === 'caught') log.push(`${s.t.toFixed(0)}s valves ${s.m.valves.filter(v=>v.done).length} open ${s.open} prev ${prev}`);
    prev = mc.state;
  }
  return { escaped: s.over === 'escaped', t: s.t, catches: s.catches };
}
function tileDist(s, a, b) { const [bx, bz] = C.tileOf(b), [ax, az] = C.tileOf(a), d = C.distField(s, bx, bz)[ax + az * s.m.W]; return d < 0 ? 999 : d; }
function nextAim(s, goal) {
  if (C.los(s.m, s.p, goal, s.open) && Math.hypot(goal.x - s.p.x, goal.z - s.p.z) < 2.2) return goal;
  const [gx, gz] = C.tileOf(goal), f = C.distField(s, gx, gz), [x, z] = C.tileOf(s.p);
  let best = [x, z], bd = f[x + z * s.m.W];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = f[(x + dx) + (z + dz) * s.m.W]; if (v >= 0 && v < bd) { bd = v; best = [x + dx, z + dz]; } }
  const cx = (x + 0.5) * T, cz = (z + 0.5) * T;
  if (best[0] !== x && Math.abs(s.p.z - cz) > 0.3) return { x: s.p.x, z: cz };
  if (best[1] !== z && Math.abs(s.p.x - cx) > 0.3) return { x: cx, z: s.p.z };
  return { x: (best[0] + 0.5) * T, z: (best[1] + 0.5) * T };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const N = 24, fails = [];
  const rows = C.LEVELS.map((L, i) => {
    const runs = Array.from({ length: N }, (_, k) => play(i, k + 1)), bare = Array.from({ length: N }, (_, k) => play(i, k + 1, { cookies: false, hide: false }));
    const esc = runs.filter(r => r.escaped).length, avg = runs.reduce((a, r) => a + r.catches, 0) / N, t = runs.reduce((a, r) => a + r.t, 0) / N;
    const bareAvg = bare.reduce((a, r) => a + r.catches, 0) / N;
    console.log(`${i + 1} ${L.name.padEnd(20)} escaped ${esc}/${N}  catches avg ${avg.toFixed(2)} (no tricks ${bareAvg.toFixed(2)})  clean ${runs.filter(r => r.escaped && !r.catches).length}/${N}  time ${t.toFixed(0)}s`);
    return { esc, avg, bareAvg };
  });
  rows.forEach((r, i) => { if (r.esc < N * 0.9) fails.push(`level ${i + 1}: a careful kid escapes only ${r.esc}/${N}`); });
  if (rows[0].avg > 0.6) fails.push(`level 1 catches too much (${rows[0].avg.toFixed(2)})`);
  if (rows[4].avg < rows[0].avg) fails.push('the factory is easier than the Cookie Corner');
  if (rows.slice(1).every(r => r.bareAvg <= r.avg)) fails.push('cookies and pipes never help');
  if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('bot ok');
}
