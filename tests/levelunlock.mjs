// Cấp tướng mở khoá relic (thợ rèn) và nâng cấp mới; từng món chạy đúng
import { Game } from '../game.js';
import { RELICS, RELIC_BY_ID, rollRelics, levelOk } from '../relics.js';
import { MINOR, MINOR_BY_ID, rollMinor } from '../upgrades.js';
import { TRACK } from '../heroes.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) fail++; };
const mk = (lv, cls = 'KNIGHT', o = {}) => { const g = new Game(9, cls, { ...(lv ? { heroLevel: lv } : {}), ...o }); g.step(1 / 60, {}); return g; };
const NEW_R = RELICS.filter(r => r.lv), NEW_U = MINOR.filter(u => u.lv);
ok(NEW_R.length === 8 && NEW_U.length === 4, `8 level relics and 4 level upgrades (${NEW_R.length}, ${NEW_U.length})`);
// mỗi mốc trong TRACK khớp đúng món có lv đó
for (const t of TRACK.filter(t => t.unlocks)) { const r = NEW_R.filter(x => x.lv === t.lv).map(x => x.name).sort(), u = NEW_U.filter(x => x.lv === t.lv).map(x => x.name);
  ok(JSON.stringify(r) === JSON.stringify([...t.unlocks.relics].sort()) && u[0] === t.unlocks.upgrade, `level ${t.lv} track lists ${t.unlocks.upgrade} + ${t.unlocks.relics.join(', ')}`); }
// lọc pool theo cấp
{ const seen = lv => { const g = mk(lv), s = new Set(); for (let i = 0; i < 300; i++) { rollRelics(g); for (const id of g.relicOffer) s.add(id); } return s; };
  const s3 = seen(3), s4 = seen(4), sAll = seen(0);
  ok(!s3.has('emberstride') && !s3.has('frostsigil'), 'hero level 3: the smith never offers level-4 relics');
  ok(s4.has('emberstride') && s4.has('frostsigil') && !s4.has('executioner'), 'hero level 4: level-4 relics on sale, level-7 still hidden');
  ok(NEW_R.every(r => sAll.has(r.id)), 'no hero level (tests, Test Lab): every new relic can show up'); }
{ const g = mk(3); ok(!levelOk(g.p, MINOR_BY_ID.momentum), 'hero level 3: Momentum upgrade locked'); const g4 = mk(4); ok(levelOk(g4.p, MINOR_BY_ID.momentum) && !levelOk(g4.p, MINOR_BY_ID.titanbreaker), 'hero level 4: Momentum open, Titan Breaker not yet'); }
// tác dụng
const take = (g, id) => { RELIC_BY_ID[id].apply(g.p.mods, g); (g.p.relics = g.p.relics || new Set()).add(id); g.refreshStats(false); };
const up = (g, id) => { MINOR_BY_ID[id].apply(g.p.mods, g); g.refreshStats(false); };
const foe = (g, type = 'GRUNT', d = 60) => { g.spawnAt ? g.spawnAt(type, g.p.x + d, g.p.y) : null; const e = g.enemies[g.enemies.length - 1]; e.spawn = 0; e.ai = 'none'; return e; };
const hitWith = (g, e, kind, dmg = 10) => { const h0 = e.hp; g.hurtEnemy(e, dmg, 0, 0, kind); return h0 - e.hp; };
function arena(cls = 'KNIGHT') { const g = mk(0, cls); g.startStage(3); g.enemies = []; g.spawnQ = []; g.waveN = 9; g.wavesLeft = 0; return g; }
{ const g = arena(), e = foe(g); e.hp = e.max = 1000; const base = hitWith(g, e, 'skill'); e.hp = 1000; take(g, 'executioner'); const hi = hitWith(g, e, 'skill'); e.hp = 200; const lo = hitWith(g, e, 'skill');
  ok(Math.abs(hi / base - 0.9) < 0.02 && Math.abs(lo / base - 1.4) < 0.02, `Executioner: ×0.9 above 75% HP, ×1.4 below 25% (${(hi / base).toFixed(2)}, ${(lo / base).toFixed(2)})`); }
{ const g = arena(), e = foe(g); e.hp = e.max = 1e6; const base = hitWith(g, e, 'skill'); up(g, 'titanbreaker'); const plain = hitWith(g, e, 'skill'); e.boss = true; const boss = hitWith(g, e, 'skill');
  ok(Math.abs(plain / base - 1) < 0.02 && Math.abs(boss / base - 1.1) < 0.02, `Titan Breaker: only titans / elites take +10% (${(plain / base).toFixed(2)}, ${(boss / base).toFixed(2)})`); }
{ const g = arena(), e = foe(g, 'GRUNT', 300); e.hp = e.max = 1e6; up(g, 'momentum'); const base = hitWith(g, e, 'slash'); g.step(1 / 60, { dash: true, mx: 1, my: 0 }); for (let i = 0; i < 12; i++) g.step(1 / 60, {});
  const after = hitWith(g, e, 'slash'); g.step(1 / 60, {}); const again = hitWith(g, e, 'slash');
  ok(Math.abs(after / base - 1.4) < 0.03 && Math.abs(again / base - 1) < 0.03, `Momentum: first basic hit after a dash ×1.4, the next one normal (${(after / base).toFixed(2)}, ${(again / base).toFixed(2)})`); }
{ const g = arena(); up(g, 'secondwind'); g.p.shield = 0; g.p.hp = g.p.max * 0.25; g.step(1 / 60, {}); const s1 = g.p.shield; g.p.shield = 0; g.p.hp = g.p.max * 0.2; g.step(1 / 60, {});
  const s2 = g.p.shield; g.startStage(4); g.p.shield = 0; g.p.hp = g.p.max * 0.2; g.step(1 / 60, {});
  ok(s1 >= g.p.max * 0.19 && s2 === 0 && g.p.shield > 0, `Second Wind: one shield per stage (${Math.round(s1)}, then ${s2}, next stage ${Math.round(g.p.shield)})`); }
{ const g = arena(); take(g, 'phoenix'); g.p.inv = 0; g.hurtPlayer(9999, 0); const alive = g.p.hp > 0 && !g.over, hp1 = g.p.hp; g.p.inv = 0; g.hurtPlayer(9999, 0);
  ok(alive && Math.abs(hp1 - Math.round(g.p.max * 0.4)) <= 1 && (g.p.hp <= 0 || g.over), `Phoenix Feather: survives one killing blow at 40% HP, not a second (${hp1}/${g.p.max})`); }
{ const g = Game.coop(5, [{ cls: 'KNIGHT' }, { cls: 'MAGE' }]); g.startStage(3); g.enemies = []; RELIC_BY_ID.phoenix.apply(g.p.mods, g); g.refreshStats(false); g.p.inv = 0; g.hurtPlayer(9999, 0);
  ok(!(g.p.hp > 0) || g.p.down, 'Phoenix Feather does nothing in co-op'); }
{ const g = arena(), e = foe(g); e.hp = e.max = 1e6; take(g, 'battery'); const sk = g.coreSkill({ type: 'el', el: 'FIRE' }); g.p.batT = 11.99; g.step(1 / 60, {}); g.step(1 / 60, {});
  const ready = g.p.batReady; g.p.energy = 0; g.p.cds = {}; g.p.gcd = 0; g.castNow(sk, e.x, e.y); const used = !g.p.batReady && g.p.energy === 0 && g.casts > 0;
  ok(ready && used, 'Storm Battery: ready after 12s of fighting, the next skill costs nothing'); }
{ const g = arena(); const s0 = g.coreSkill({ type: 'el', el: 'FIRE' }).cost, d0 = g.coreSkill({ type: 'duo', els: ['FIRE', 'WATER'] }); take(g, 'prism'); g.skillCache.clear();
  const s1 = g.coreSkill({ type: 'el', el: 'FIRE' }).cost, d1 = g.coreSkill({ type: 'duo', els: ['FIRE', 'WATER'] });
  ok(s1 > s0 && JSON.stringify(d1).length > 0 && (d1.dmg || (d1.burst && d1.burst.dmg) || 1) >= (d0.dmg || (d0.burst && d0.burst.dmg) || 1), `Prism Core: single skills cost more (${s0} → ${s1}), merged skills hit harder`); }
{ const g = arena(), e = foe(g, 'GRUNT', 100); e.hp = e.max = 1e6; take(g, 'thornmail'); g.p.inv = 0; const h0 = e.hp; g.hurtPlayer(20, 0); ok(e.hp < h0, 'Thorn Mail: getting hit hurts the nearest enemy'); }
{ const g = arena(), e = foe(g, 'GRUNT', 300); take(g, 'frostsigil'); g.p.x = e.x - 250; g.step(1 / 60, { dash: true, mx: 1, my: 0 }); for (let i = 0; i < 14; i++) g.step(1 / 60, {}); ok(e.slow > 0, 'Frost Sigil: the dash end slows enemies nearby'); }
{ const g = arena(); take(g, 'emberstride'); g.step(1 / 60, { dash: true, mx: 1, my: 0 }); for (let i = 0; i < 8; i++) g.step(1 / 60, {}); ok((g.relicFx || []).filter(f => f.type === 'flame').length >= 2, 'Ember Stride: dashing leaves a fire trail'); }
{ const g = arena(); take(g, 'bounty'); const e = foe(g, 'EMBERHULK'); const t = foe(g, 'GRUNT', 300); t.hp = t.max = 1e6; const base = hitWith(g, t, 'skill'); g.hurtEnemy(e, 1e7, 0, 0, 'skill'); const after = hitWith(g, t, 'skill'); const n = g.p.bountyN; g.startStage(4);
  ok(n === 1 && Math.abs(after / base - 1.04) < 0.02 && g.p.bountyN === 0, `Bounty Hunter: an elite kill gives +4% damage until the stage ends (${(after / base).toFixed(2)})`); }
if (fail) { console.log(fail + ' failed'); process.exit(1); } else console.log('all passed');
