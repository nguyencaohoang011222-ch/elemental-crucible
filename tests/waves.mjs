// Stage thường: đợt nhỏ 4–6 con, thành phần cố định (không đợt toàn tanker), đợt sau chờ đợt trước gần hết
import { Game, WAVES } from '../game.js';
import { ENEMIES } from '../sim.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const mk = n => { const g = new Game(7, 'KNIGHT', {}); g.step(1 / 60, {}); g.startStage(n); return g; };
for (const [n, tot] of [[3, 8], [8, 15], [13, 18], [23, 18]]) { const g = mk(n); ok(g.stageTotal === tot, `stage ${n}: ${g.stageTotal} enemies (expected ${tot})`); }
{ const g = mk(13), heavy = g.spawnQ.slice(0, 6).filter(t => t === 'SENTINEL').length; ok(heavy === 2, `a frost wave of 6 has 2 Glacial Sentinels, not a wall of tanks (${heavy})`); }
{ const g = new Game(7, 'KNIGHT', { difficulty: 'HARD' }); g.step(1 / 60, {}); g.startStage(13); ok(g.stageTotal === 24, 'Brutal: waves of 8 (' + g.stageTotal + ')'); }
// đợt 2 không ra khi đợt 1 còn đông, dù đã quá thời gian cũ (9 s)
{ const g = mk(13); g.p.inv = 999; g.infHp = true; const step = s => { for (let i = 0; i < s * 60; i++) { g.p.hp = g.p.max; g.step(1 / 60, {}); } };
  step(2); const alive = () => g.enemies.filter(e => !e.boss && e.type !== 'DUMMY').length;
  step(10); ok(g.waveN === 1 && alive() >= 3, `wave 2 waits while wave 1 is alive (wave ${g.waveN}, ${alive()} alive after 12 s)`);
  for (const e of g.enemies.slice(1)) if (!e.boss) e.hp = 0, e.dead = true; g.enemies = g.enemies.filter(e => !e.dead); step(0.2);
  ok(g.waveN === 2, 'wave 2 comes once only one enemy is left'); }
ok(WAVES.hpStep === 0.10, 'enemy health grows 10% per stage');
if (fail) { console.log(fail + ' failed'); process.exit(1); } else console.log('all passed');
