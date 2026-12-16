// Rules tests: no browser. Maps, valve questions, his eyes and ears, cookies, pipes, catches, stars.
import * as C from '../public/core.js';

let fails = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fails++; console.error('FAIL ' + msg); } };
const DT = 1 / 60;
const idle = { fwd: 0, side: 0, run: false };
const run = (s, secs, inp = idle) => { const evs = []; for (let i = 0; i < secs / DT && !s.over; i++) { C.step(s, inp, DT); evs.push(...s.events); } return evs; };
const at = (x, z) => ({ x: (x + 0.5) * C.TILE, z: (z + 0.5) * C.TILE });
const put = (o, x, z) => { const p = at(x, z); o.x = p.x; o.z = p.z; };
// a straight open run of floor tiles in a level, for sight tests
function corridor(s, len) {
  const m = s.m;
  for (let z = 0; z < m.H; z++) for (let x = 0; x + len < m.W; x++) { let good = true; for (let k = 0; k <= len; k++) if (C.tileAt(m, x + k, z) !== '.') good = false; if (good) return [x, z]; }
  throw new Error('no corridor');
}

// maps
C.LEVELS.forEach((L, i) => {
  const m = C.parseLevel(i), [sx, sz] = C.tileOf(m.start), shut = C.field(m, sx, sz, false), open = C.field(m, sx, sz, true);
  const idx = o => { const [x, z] = C.tileOf(o); return x + z * m.W; };
  ok(new Set(L.map.map(r => r.length)).size === 1, `${L.id}: rows all the same width`);
  ok(m.start && m.exit && m.mspawn && m.gates.length, `${L.id}: has start, exit, gate and McCoooKee`);
  for (const k of ['valves', 'pages', 'cookies', 'balloons', 'batteries', 'hides']) for (const o of m[k]) ok(shut[idx(o)] >= 0, `${L.id}: ${k} at ${C.tileOf(o)} reachable with the gate shut`);
  ok(shut[idx(m.exit)] < 0, `${L.id}: the ladder can't be reached before the floodgate opens`);
  ok(open[idx(m.exit)] >= 0, `${L.id}: the ladder can be reached once it opens`);
  ok(m.pages.length === L.facts.length, `${L.id}: one page per fact`);
  ok(m.valves.length >= 2 && m.hides.length >= 2, `${L.id}: at least two valves and two hiding pipes`);
});
ok(new Set(C.LEVELS.flatMap(L => L.facts)).size === C.FACTS.length && C.LEVELS.flatMap(L => L.facts).length === C.FACTS.length, 'every fact is on exactly one page');

// valve questions
{
  const r = C.rng(42);
  for (let lvl = 0; lvl < 5; lvl++) for (const kind of C.QKINDS[lvl]) for (let i = 0; i < 150; i++) {
    const q = C.makeQuestion(lvl, r, kind);
    if (q.set) { ok(+q.ans >= 1 && +q.ans <= 9, `${kind}: fill-to answer is 1..9`); continue; }
    ok(q.choices.includes(q.ans), `${kind}: the answer is one of the choices (${q.ans} in ${q.choices})`);
    ok(new Set(q.choices).size === q.choices.length && q.choices.length >= 2, `${kind}: choices are different`);
    ok(!q.choices.some(c => /^0\.0|NaN|-/.test(c)), `${kind}: no 0.0, NaN or negatives (${q.choices})`);
    ok(!/math|decimal|fraction/i.test(q.text), `${kind}: no worksheet words in the question`);
  }
  const room = C.makeQuestion(3, C.rng(5), 'room'); ok(/3\.8 ft/.test(room.text), 'room questions use his 3.8 ft');
  const dbl = C.makeQuestion(3, C.rng(5), 'double'); ok(/1\.2 lbs/.test(dbl.text), 'weight questions use his 1.2 lbs');
}

// he sees down a corridor, not through walls, not into a pipe
{
  const s = C.makeLevel(1, { seed: 3 }); const [cx, cz] = corridor(s, 4);
  put(s.mc, cx, cz); s.mc.face = 0; s.mc.state = 'wander'; put(s.p, cx + 4, cz);
  ok(C.sees(s), 'sees you down a straight corridor');
  s.mc.face = Math.PI; ok(!C.sees(s), 'doesn\'t see you behind his back');
  s.mc.face = 0; s.light = false; ok(!C.sees(s), 'with the flashlight off he can\'t see you 8 m away');
  s.light = true; s.hidden = s.m.hides[0]; ok(!C.sees(s), 'never sees you in a pipe');
}

// stare first, then chase, then catch: back to the checkpoint, and it gets a little easier
{
  const s = C.makeLevel(1, { seed: 4 }); const [cx, cz] = corridor(s, 4);
  put(s.mc, cx, cz); s.mc.face = 0; s.mc.state = 'wander'; s.mc.goal = at(cx, cz); put(s.p, cx + 4, cz);
  const evs = run(s, 0.3);
  ok(evs.some(e => e.e === 'stare') && s.mc.state === 'stare', 'he stares before he chases');
  const evs2 = run(s, 8);
  ok(evs2.some(e => e.e === 'chase'), 'then he chases');
  ok(evs2.some(e => e.e === 'caught') && s.catches === 1, 'a kid who stands still gets caught');
  ok(Math.hypot(s.p.x - s.checkpoint.x, s.p.z - s.checkpoint.z) < 0.01, 'caught: back to the last checkpoint');
  ok(s.ease > 0, 'caught: he quietly gets a bit slower');
  ok(Math.hypot(s.mc.x - s.p.x, s.mc.z - s.p.z) > 8, 'caught: he goes away somewhere far');
}

// a dropped cookie stops a chase
{
  const s = C.makeLevel(1, { seed: 5 }); const [cx, cz] = corridor(s, 4);
  put(s.mc, cx, cz); s.mc.state = 'chase'; s.mc.face = 0; put(s.p, cx + 3, cz); s.cookies = 1;
  ok(C.dropCookie(s) && s.mc.state === 'eat', 'a dropped cookie: he HAS to eat it');
  const evs = run(s, 2.5); ok(evs.some(e => e.e === 'munch') && !evs.some(e => e.e === 'caught'), 'he munches and doesn\'t catch you');
  ok(!C.dropCookie(s), 'no cookies left, nothing to drop');
}

// hiding: he saw you go in, stares at the pipe, gives up, never catches you in there
{
  const s = C.makeLevel(1, { seed: 6 }); const h = s.m.hides[0];
  s.p.x = h.x; s.p.z = h.z; s.mc.x = h.x; s.mc.z = h.z; C.move(s.m, s.mc, 0, 0, 0.35, false);
  const [hx, hz] = C.tileOf(h); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!C.solid(s.m, hx + dx, hz + dz, false)) { put(s.mc, hx + dx, hz + dz); break; }
  s.mc.state = 'chase'; s.mc.seenAgo = 0;
  ok(C.toggleHide(s) && s.mc.state === 'peek', 'hiding while he watches: he comes and stares at the pipe');
  const evs = run(s, 6);
  ok(!evs.some(e => e.e === 'caught'), 'never caught in a pipe');
  ok(evs.some(e => e.e === 'gaveUp'), 'then he gives up');
  ok(C.toggleHide(s) && !s.hidden, 'and you can come out');
}

// his stage: on level 1 he stays up there and stares until you turn a valve
{
  const s = C.makeLevel(0, { seed: 7 }), sp = { x: s.mc.x, z: s.mc.z };
  s.p.x = sp.x + 2; s.p.z = sp.z; C.move(s.m, s.p, 0, 0, 0.3, false);
  const evs = run(s, 5);
  ok(s.mc.state === 'stage' && Math.hypot(s.mc.x - sp.x, s.mc.z - sp.z) < 0.01, 'level 1: he stays on his stage');
  const v = s.m.valves[0]; s.p.x = v.x; s.p.z = v.z; const q = C.useValve(s);
  ok(q && C.answer(s, q.ans), 'the right answer turns the valve');
  ok(s.mc.state === 'wander', '…and the stage is empty');
}

// noise: running nearby gets heard; a wrong valve answer CLANKS
{
  const s = C.makeLevel(1, { seed: 8 }); const [cx, cz] = corridor(s, 4);
  put(s.mc, cx, cz); s.mc.face = Math.PI; s.mc.state = 'wander'; s.mc.goal = at(cx, cz); s.mc.ignore = 0; put(s.p, cx + 3, cz);
  const evs = run(s, 0.5, { fwd: 1, side: 0, run: true, yaw: 0 });
  ok(evs.some(e => e.e === 'heard'), 'running close by: he hears you');
  const s2 = C.makeLevel(1, { seed: 9 }), v = s2.m.valves[0]; s2.p.x = v.x; s2.p.z = v.z; s2.mc.state = 'wander';
  const [vx, vz] = C.tileOf(v); s2.mc.x = v.x; s2.mc.z = v.z; s2.mc.ignore = 0; // he's right there
  C.useValve(s2); C.answer(s2, 'nope'); ok(s2.events.some(e => e.e === 'wrong') && s2.q, 'a wrong answer: CLANK, and a new question');
  ok(s2.mc.state === 'search', 'he comes to see what the clank was');
}

// he likes sitting: a long chase and he plops down
{
  const s = C.makeLevel(0, { seed: 10 }); s.mc.state = 'chase'; s.mc.t = 0; s.mc.last = { x: s.mc.x + 50, z: s.mc.z };
  s.mc.lost = -99; // pretend he can still see you somewhere
  const evs = run(s, s.L.chaseMax + 0.5); ok(evs.some(e => e.e === 'sit'), 'after a long chase he sits down');
}

// every valve opens the floodgate; the ladder ends the level; stars
{
  const s = C.makeLevel(1, { seed: 11 }); s.mc.state = 'cool'; s.mc.t = -999;
  for (const v of s.m.valves) { s.p.x = v.x; s.p.z = v.z; const q = C.useValve(s); C.answer(s, q.ans); }
  ok(s.open && C.allValves(s), 'all valves: the floodgate opens');
  s.p.x = s.m.exit.x; s.p.z = s.m.exit.z; run(s, 0.1);
  ok(s.over === 'escaped', 'the ladder gets you out');
  const st = C.starsFor(s); ok(st.escaped && st.clean && !st.pages && C.starCount(st) === 2, 'stars: escaped + never caught, pages still out there');
}

// the finale: open the gate and he comes running
{
  const s = C.makeLevel(4, { seed: 12 }); for (const v of s.m.valves) { s.p.x = v.x; s.p.z = v.z; const q = C.useValve(s); C.answer(s, q.ans); }
  ok(s.mc.state === 'frenzy', 'the factory floodgate sets him off');
}

// the flashlight runs down
{
  const s = C.makeLevel(3, { seed: 13 }); s.mc.state = 'cool'; s.mc.t = -999; s.battery = 1; const evs = run(s, 3);
  ok(evs.some(e => e.e === 'flat') && !s.light, 'the battery dies and the light goes out');
}

console.log(`${n - fails}/${n} core checks passed`);
if (fails) process.exit(1);
