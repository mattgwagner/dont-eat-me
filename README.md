# Don't Eat Me

McCoooKee is a chocolate-chip animatronic from 1947. He's very rude, he throws stuff, he does the L, and he stares at people. His stage at the Cookie Corner has been empty for a long time, because he's down in the sewers now. Get through five levels of tunnels, turn the floodgate valves, and climb the ladder out before he catches you.

The character, his name and every fact in his Facts File come from a kid's character sheet and drawings. This game is built around them.

## Run it

- `npm start` serves it on http://localhost:4883. It has to be served: the page loads ES modules.
- `npm run check` runs the three gates (see Tests).
- Deploy: `npx -y wrangler@4 deploy`, then compare `sha256sum public/game.js` with `curl -s https://dont-eat-me.mattgwagner.workers.dev/game.js | sha256sum`.

## How to play

- **W A S D** walk, **Shift** runs (you run out of breath), the mouse looks around (click the screen first; arrow keys turn too).
- **F** flashlight. You see more with it on, but so does he: with it off he only spots you up close. The battery runs down; grab spare batteries.
- **E** turns a valve or hides you in a big pipe. Valves ask a question about a tank in tenths, or about his height (3.8 ft) and weight (1.2 lbs). A wrong answer makes a loud CLANK that he can hear. Walking away closes the valve.
- **C** drops a cookie. Cookies are all he eats, so he has to stop and munch it.
- **M** map. It fills in as you explore.

How he hunts:

- **Jazz** gets louder the closer he is (the 🎷 bar shows it too). When he's chasing, it speeds up and growls.
- When he spots you, he **stares** first. That's your moment to get out of sight.
- He **hears** running and splashing nearby.
- On Balloon Junction he wanders off to **eat balloons**: every POP tells you where he is.
- He **throws** cookie tins when he's after you. A hit slows you down.
- If he sees you go into a pipe, he walks up and stares at it… then gives up. He never catches you in a pipe.
- He **likes sitting**. After a long chase, he sits down for a few seconds.
- Caught: a jumpscare, he does the L at you, and you go back to the last valve you turned.

Levels: The Cookie Corner (he starts on his stage and just stares, until you turn a valve), Drip Tunnels, Balloon Junction, The Dark Drain (no lights at all), The Cookie Factory (turn the last valve and he comes running; get to the ladder).

Stars per level: escape, never get caught, find every Facts File page. Nine pages fill in his Facts File.

## How it's built

Three files in `public/`, plus a vendored three.js. No image or audio files.

- `core.js`: the rules. The maps (ASCII, 2 m tiles), movement and collision, line of sight, tile distance fields for his paths, his states (stage, wander, stare, chase, search, eat, peek, sit, cool, frenzy), the valve questions, stars. No DOM, so the tests run it directly.
- `game.js`: everything you see and hear. The sewers, McCoooKee built from primitives in four looks (fresh, scuffed, cracked with a red eye and wires, and the rogue form with the saw hand, candy-cane hook and crooked hat), the jumpscare and the L, synth jazz and sound, the screens and saves.
- `index.html`: markup and CSS. Sizes are in `rem` and the root size follows the window, so 1920×1080 and 1366×768 both fit.
- `three.min.js`: three.js 0.186.1, MIT, licence in `three.LICENSE`.

Difficulty: each catch quietly slows him down a little (`ease`, up to a 30% slower chase and a longer stare); giving up on a level does too. It isn't shown, and escaping resets it.

Saves: each player on **Who am I?** has their own save in `localStorage` (`donteatme.players`, `donteatme.v1.<id>`). `?test` uses `donteatme.test.*`. `?debug` or `?test` exposes `window.__dem`.

## Tests

- `node e2e/core.mjs`: every map is solvable and the ladder stays shut until the floodgate opens; every valve question has its answer among the choices; he sees down corridors but not through walls, behind him, in the dark or into a pipe; he stares before he chases; catches send you back; a cookie stops a chase; pipes are safe; he stays on his stage in level 1; running and wrong answers are heard; he sits after a long chase; the finale; the battery.
- `node e2e/bot.mjs`: a scripted careful kid plays each level 24 times. Fails if a careful kid can't escape, if level 1 catches too often, if the factory is easier than level 1, or if cookies and pipes never help.
- `node e2e/play.mjs` (a minute or two on SwiftShader): clicks through the title, Who am I?, a valve, a catch, a pipe, pause, every level, the ending and the Facts File at 1920×1080, then the map, Facts File and a valve at 1366×768. Fails on any console error or any button outside the window. Screenshots go to `shots/`.

## Licence

MIT. See `LICENSE`.
