// Browser gate: clicks through the whole game at 1920×1080 and 1366×768. Fails on any console error or any button outside the window.
import { serve, launch } from './pw.mjs';
import { mkdirSync } from 'node:fs';

const shots = new URL('../shots/', import.meta.url).pathname; mkdirSync(shots, { recursive: true });
const srv = await serve(), br = await launch();
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };

async function inWindow(pg, label) {
  const bad = await pg.evaluate(() => [...document.querySelectorAll('.scr.on button, .scr.on #valve.on button')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 30), r }; }).filter(({ r }) => r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).map(b => b.t));
  ok(!bad.length, `${label}: buttons outside the window: ${bad.join(', ')}`);
}
async function page(w, h) {
  const pg = await br.newPage({ viewport: { width: w, height: h } });
  const errs = []; pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push(String(e)));
  pg.errs = errs; return pg;
}
const dem = (pg, f, a) => pg.evaluate(f, a);

// ---- 1920×1080: the whole run ----
{
  const pg = await page(1920, 1080), tag = 'big';
  await pg.goto(srv.url + '?test'); await pg.waitForTimeout(600);
  await pg.screenshot({ path: shots + 'title.png' }); await inWindow(pg, 'title');
  await pg.click('#bStart'); await pg.fill('#whoName', 'Tester'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
  ok(await pg.isVisible('#sMap'), 'Who am I? goes to the level map');
  ok(await pg.isDisabled('[data-l="1"]'), 'level 2 is locked at the start');
  await inWindow(pg, 'map'); await pg.screenshot({ path: shots + 'map.png' });
  await pg.click('[data-l="0"]'); await inWindow(pg, 'intro'); await pg.click('#introGo'); await pg.waitForTimeout(500);
  ok(await dem(pg, () => window.__dem.mode === 'play'), 'level 1 starts');
  // walk a bit with the keyboard
  const before = await dem(pg, () => ({ x: window.__dem.S.p.x, z: window.__dem.S.p.z }));
  await pg.keyboard.down('KeyW'); await pg.waitForTimeout(500); await pg.keyboard.up('KeyW');
  const after = await dem(pg, () => ({ x: window.__dem.S.p.x, z: window.__dem.S.p.z }));
  ok(Math.hypot(after.x - before.x, after.z - before.z) > 0.5, 'W walks forward');
  await pg.click('#aLight'); ok(!(await dem(pg, () => window.__dem.S.light)), 'the light button turns the flashlight off'); await pg.click('#aLight');
  await inWindow(pg, 'play'); await pg.screenshot({ path: shots + 'play.png' });
  // a valve: answer it with the buttons
  await dem(pg, () => window.__dem.toValve(0));
  ok(await pg.waitForSelector('#aUse:not([disabled])', { timeout: 5000 }).then(() => true, () => false), 'Use lights up at a valve');
  await pg.click('#aUse'); ok(await pg.waitForSelector('#valve.on', { timeout: 5000 }).then(() => true, () => false), 'the valve panel opens'); await inWindow(pg, 'valve'); await pg.screenshot({ path: shots + 'valve.png' });
  const q = await dem(pg, () => ({ ans: window.__dem.S.q.ans, set: !!window.__dem.S.q.set }));
  if (q.set) { await pg.click(`#vbody .tank i[data-i="${q.ans}"]`); await pg.click('#vTurn'); }
  else await pg.click(`#vbody [data-v="${q.ans}"]`);
  await pg.waitForTimeout(100);
  ok(await dem(pg, () => window.__dem.S.m.valves.filter(v => v.done).length === 1), 'the right answer turns the valve');
  ok(!(await pg.isVisible('#valve')), 'and the panel closes');
  // a wrong answer shakes and CLANKS, then walking away closes the panel
  await dem(pg, () => window.__dem.toValve(0)); await pg.waitForSelector('#aUse:not([disabled])', { timeout: 5000 }); await pg.click('#aUse'); await pg.waitForSelector('#valve.on', { timeout: 5000 });
  await dem(pg, () => { window.__dem.S.q = { ...window.__dem.S.q, set: false }; });
  await dem(pg, () => window.__dem.C.answer(window.__dem.S, 'nope'));
  await pg.keyboard.down('KeyS'); await pg.waitForFunction(() => !window.__dem.S.q, null, { timeout: 5000 }).catch(() => { }); await pg.keyboard.up('KeyS');
  ok(!(await dem(pg, () => window.__dem.S.q)), 'walking away closes the valve');
  // caught: the jumpscare and the L
  await dem(pg, () => { const d = window.__dem, S = d.S; d.mcTo(S.p.x + 0.5, S.p.z, 'chase'); });
  await pg.waitForTimeout(250); await pg.screenshot({ path: shots + 'scare.png' });
  await pg.waitForTimeout(900); ok(await pg.isVisible('#caughtFx .L'), 'caught: he does the L'); await pg.screenshot({ path: shots + 'L.png' });
  ok(await pg.waitForFunction(() => !document.querySelector('#caughtFx').classList.contains('on'), null, { timeout: 10000 }).then(() => true, () => false), 'then back to play'); ok(await dem(pg, () => window.__dem.S.catches === 1), 'one catch counted');
  // hiding
  await dem(pg, () => { const d = window.__dem, h = d.S.m.hides[0]; d.teleport(h.x, h.z); d.S.mc.state = 'cool'; d.S.mc.t = -99; }); await pg.waitForTimeout(100);
  await pg.waitForFunction(() => window.__dem.C.hideNear(window.__dem.S), null, { timeout: 5000 }).catch(() => { });
  await pg.keyboard.press('KeyE');
  ok(await pg.waitForSelector('#pipeFx.on', { timeout: 5000 }).then(() => true, () => false) && await dem(pg, () => !!window.__dem.S.hidden), 'E hides you in a pipe'); await pg.screenshot({ path: shots + 'pipe.png' });
  await pg.keyboard.press('KeyE');
  // pause and back
  await pg.click('#pauseBtn'); ok(await pg.isVisible('#sPause'), 'pause'); await inWindow(pg, 'pause'); await pg.click('#pGo');
  // escape
  await dem(pg, () => { window.__dem.valves(); window.__dem.toExit(); });
  ok(await pg.waitForSelector('#sResult.on', { timeout: 5000 }).then(() => true, () => false), 'the ladder: result screen'); await inWindow(pg, 'result'); await pg.screenshot({ path: shots + 'result.png' });
  await pg.click('#resNext'); ok(await pg.isVisible('#sIntro'), 'Next goes to level 2');
  // every level loads
  for (let i = 1; i < 5; i++) {
    await dem(pg, i => { const s = window.__dem.save; s.made = Object.fromEntries(window.__dem.C.LEVELS.map(L => [L.id, true])); }, i);
    await pg.evaluate(() => document.querySelector('#introBack').click()); await pg.click(`[data-l="${i}"]`); await pg.click('#introGo'); await pg.waitForTimeout(400);
    ok(await dem(pg, i => window.__dem.S.idx === i, i), `level ${i + 1} starts`);
    await pg.screenshot({ path: shots + `level${i + 1}.png` });
    if (i < 4) { await pg.click('#pauseBtn'); await pg.click('#pQuit'); }
  }
  // the factory: escape and the ending
  await dem(pg, () => { window.__dem.valves(); window.__dem.toExit(); }); await pg.waitForSelector('#sResult.on', { timeout: 5000 });
  await pg.click('#resNext'); ok(await pg.isVisible('#sEnd'), 'the ending'); await inWindow(pg, 'end'); await pg.screenshot({ path: shots + 'end.png' });
  await pg.click('#endOk'); await pg.click('#bFacts'); ok(await pg.isVisible('#sFacts'), 'Facts File opens'); await inWindow(pg, 'facts'); await pg.screenshot({ path: shots + 'facts.png' });
  ok(!pg.errs.length, `${tag}: console errors: ${pg.errs.join(' | ')}`);
  await pg.close();
}

// ---- 1366×768: start, map, valve, facts fit ----
{
  const pg = await page(1366, 768);
  await pg.addInitScript(() => { localStorage.setItem('donteatme.test.players', JSON.stringify([{ id: 'x', name: 'Small' }])); localStorage.setItem('donteatme.test.last', '"x"'); localStorage.setItem('donteatme.test.v1.x', JSON.stringify({ made: { corner: 1, drip: 1, junction: 1, dark: 1, factory: 1 }, stars: { corner: 3 }, facts: ['name', 'ear', 'made', 'acts', 'likes', 'weighs', 'height', 'eats', 'rivals'], ease: {} })); });
  await pg.goto(srv.url + '?test'); await pg.waitForTimeout(500); await inWindow(pg, 'small title');
  await pg.click('#bStart'); await inWindow(pg, 'small map'); await pg.screenshot({ path: shots + 'small-map.png' });
  await pg.click('#bFacts'); await inWindow(pg, 'small facts'); await pg.screenshot({ path: shots + 'small-facts.png' }); await pg.click('#factsBack');
  await pg.click('[data-l="2"]'); await inWindow(pg, 'small intro'); await pg.click('#introGo'); await pg.waitForTimeout(400); await inWindow(pg, 'small play');
  await dem(pg, () => window.__dem.toValve(0)); await pg.waitForSelector('#aUse:not([disabled])', { timeout: 5000 }); await pg.click('#aUse'); await pg.waitForSelector('#valve.on', { timeout: 5000 }); await inWindow(pg, 'small valve'); await pg.screenshot({ path: shots + 'small-valve.png' });
  ok(!pg.errs.length, `small: console errors: ${pg.errs.join(' | ')}`);
  await pg.close();
}

await br.close(); srv.close();
if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exit(1); }
console.log('play ok');
