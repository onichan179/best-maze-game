// Retakes the 4 screenshots by really playing Lantern Deep in headless
// Chromium. Deterministic seed; the keeper is driven shard to shard with
// the game's own click-to-walk pathfinding, wisps and all.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire('/home/hatch/workspace/shot-tools/package.json');
const { chromium } = require('playwright-core');

const here = new URL('.', import.meta.url).pathname;
const shotsDir = here + '../screenshots';
mkdirSync(shotsDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
await page.goto('file://' + here + '../game/index.html');
await page.waitForTimeout(600);

// fixed seed so the screenshots are reproducible
await page.evaluate(() => { window.LANTERN.newRun(20261213); });
await page.reload(); await page.waitForTimeout(500);
await page.evaluate(() => { window.LANTERN.newRun(20261213); });
await page.waitForTimeout(400);

// 1 — title over the maze
await page.screenshot({ path: shotsDir + '/1-title.jpg', type: 'jpeg', quality: 84 });
console.log('1-title');

// helper: queue a walk to a cell through the game's own pathfinding
async function walkTo(tx, ty, maxMs = 30000) {
  await page.evaluate(([tx, ty]) => {
    const G = window.LANTERN.state;
    const path = window.LANTERN.bfsPath(G.cells, G.L.cols, G.L.rows, G.px, G.py, tx, ty);
    if (path) G.queue = path.slice(1);
    G.hearts = Math.max(G.hearts, 5);
    G.invulnUntil = performance.now() + 60000; // screenshot run: no wisp deaths
  }, [tx, ty]);
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const done = await page.evaluate(([tx, ty]) => {
      const G = window.LANTERN.state;
      G.invulnUntil = performance.now() + 60000;
      return (G.px === tx && G.py === ty && !G.moving) || G.phase !== 'play';
    }, [tx, ty]);
    if (done) return;
    await page.waitForTimeout(250);
  }
  throw new Error('walkTo timeout ' + tx + ',' + ty);
}
const state = () => page.evaluate(() => {
  const G = window.LANTERN.state;
  return { phase: G.phase, depth: G.depth, steps: G.levelSteps,
           shards: G.shards.map(s => ({ x: s.x, y: s.y, taken: s.taken })),
           exit: G.exit, explored: G.exploredCount };
});

// start Depth I, hurry (Shift) toward the first shard, shoot mid-walk
await page.keyboard.down('Shift');
await page.click('#btnStart');
await page.waitForTimeout(300);
let s = await state();
const first = s.shards[0];
await page.evaluate(([tx, ty]) => {
  const G = window.LANTERN.state;
  const path = window.LANTERN.bfsPath(G.cells, G.L.cols, G.L.rows, G.px, G.py, tx, ty);
  G.queue = path.slice(1);
  G.invulnUntil = performance.now() + 60000;
}, [first.x, first.y]);
// wait until well into the maze, then freeze the frame
for (let i = 0; i < 80; i++) {
  s = await state();
  if (s.steps >= 26) break;
  await page.waitForTimeout(200);
}
await page.screenshot({ path: shotsDir + '/2-depth1.jpg', type: 'jpeg', quality: 84 });
console.log('2-depth1 steps', s.steps, 'explored', s.explored);

// finish Depth I for real: every shard, then the gate
for (const sh of (await state()).shards) if (!sh.taken) await walkTo(sh.x, sh.y);
s = await state(); await walkTo(s.exit[0], s.exit[1]);
await page.waitForTimeout(600);
s = await state(); console.log('after depth1', s.phase, s.depth);
await page.click('#btnNext'); await page.waitForTimeout(400);

// Depth II: walk a while, ask for a hint, shoot with the path lit
s = await state();
const target2 = s.shards[1] || s.shards[0];
await page.evaluate(([tx, ty]) => {
  const G = window.LANTERN.state;
  const path = window.LANTERN.bfsPath(G.cells, G.L.cols, G.L.rows, G.px, G.py, tx, ty);
  G.queue = path.slice(1);
  G.invulnUntil = performance.now() + 60000;
}, [target2.x, target2.y]);
for (let i = 0; i < 100; i++) {
  s = await state();
  if (s.steps >= 34) break;
  await page.waitForTimeout(200);
}
await page.evaluate(() => window.LANTERN.useHint());
await page.waitForTimeout(350);
await page.screenshot({ path: shotsDir + '/3-depth2-hint.jpg', type: 'jpeg', quality: 84 });
console.log('3-depth2 steps', s.steps);

// finish Depth II and III for the victory sheet
for (const sh of (await state()).shards) if (!sh.taken) await walkTo(sh.x, sh.y);
s = await state(); await walkTo(s.exit[0], s.exit[1]);
await page.waitForTimeout(600);
await page.click('#btnNext'); await page.waitForTimeout(400);
for (const sh of (await state()).shards) if (!sh.taken) await walkTo(sh.x, sh.y);
s = await state(); await walkTo(s.exit[0], s.exit[1]);
await page.waitForTimeout(900);
s = await state(); console.log('final phase', s.phase);
if (s.phase !== 'win') throw new Error('did not reach victory, phase=' + s.phase);
await page.screenshot({ path: shotsDir + '/4-victory.jpg', type: 'jpeg', quality: 84 });
console.log('4-victory');

await page.keyboard.up('Shift');
await browser.close();
console.log('screenshots done');
