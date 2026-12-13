// Logic tests for Lantern Deep. The pure maze functions are lifted straight
// out of game/index.html so the tests always exercise the shipped code.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1].split('// ---------- levels ----------')[0];
const { mulberry32, generateMaze, openNeighbours, bfsPath, bfsDistances } =
  new Function(script + '; return { mulberry32, generateMaze, openNeighbours, bfsPath, bfsDistances };')();

let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

for (const [cols, rows] of [[21,15],[25,17],[29,19]]){
  check(`maze ${cols}x${rows} is fully connected and walls agree`, () => {
    const cells = generateMaze(cols, rows, mulberry32(12345));
    const dist = bfsDistances(cells, cols, rows, 0, rows-1);
    for (let y=0;y<rows;y++) for (let x=0;x<cols;x++){
      assert.ok(dist[y][x] >= 0, `cell ${x},${y} unreachable`);
      // border walls stay shut
      if (y===0) assert.ok(cells[y][x]&1); if (y===rows-1) assert.ok(cells[y][x]&4);
      if (x===0) assert.ok(cells[y][x]&8); if (x===cols-1) assert.ok(cells[y][x]&2);
      // a wall seen from one side is a wall from the other
      if (x+1<cols) assert.equal(!!(cells[y][x]&2), !!(cells[y][x+1]&8));
      if (y+1<rows) assert.equal(!!(cells[y][x]&4), !!(cells[y+1][x]&1));
    }
  });
}

check('same seed builds the same maze, different seed differs', () => {
  const a = generateMaze(21,15,mulberry32(7)), b = generateMaze(21,15,mulberry32(7));
  const c = generateMaze(21,15,mulberry32(8));
  assert.deepEqual(a,b); assert.notDeepEqual(a,c);
});

check('bfsPath walks only through open walls and ends at the target', () => {
  const cells = generateMaze(25,17,mulberry32(99));
  const path = bfsPath(cells,25,17,0,16,24,0);
  assert.ok(path.length > 20);
  assert.deepEqual(path[0],[0,16]); assert.deepEqual(path[path.length-1],[24,0]);
  for (let i=1;i<path.length;i++){
    const [x,y]=path[i-1], [nx,ny]=path[i];
    assert.equal(Math.abs(nx-x)+Math.abs(ny-y),1);
    assert.ok(openNeighbours(cells,25,17,x,y).some(([a,b])=>a===nx&&b===ny));
  }
});

check('braiding creates loops (more open passages than a perfect maze)', () => {
  const cells = generateMaze(29,19,mulberry32(2026));
  let open = 0;
  for (let y=0;y<19;y++) for (let x=0;x<29;x++)
    open += openNeighbours(cells,29,19,x,y).length;
  assert.ok(open/2 > 29*19-1, `open passages ${open/2}`);
});

check('game page is self-contained: no external requests', () => {
  assert.ok(!/https?:\/\//.test(html), 'external URL found');
  assert.ok(!/<script[^>]+src=/.test(html) && !/<link/.test(html));
  for (const word of ['LANTERN DEEP','STEPS','TIME','YOUR MAP','EXIT','sun shard'])
    assert.ok(html.includes(word), 'missing: '+word);
});

console.log(`\n${passed} tests passed`);
