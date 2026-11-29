// Cấp tướng: nội tại mở theo cấp, quyền rèn theo cấp, chỉ số cộng đúng, giữ qua bản lưu và co-op.
import { Game } from '../game.js';
import * as FG from '../forge.js';
import { rollMinor } from '../upgrades.js';
import { rollRelics } from '../relics.js';
import { heroPerks, levelCost, MAX_LEVEL, FORGE_LEVEL, INNATE_LV, TRACK, revealed, isKeystone, REVEAL_AHEAD } from '../heroes.js';
import { snapshotRun, restoreRun } from '../runsave.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const mk = (cls, lv, extra = {}) => { const g = new Game(5, cls, { element: 'FIRE', heroLevel: lv, ...extra }); g.enemies = []; g.spawnQ = []; g.sigils = []; return g; };

ok(TRACK.length === MAX_LEVEL && TRACK.every((t, i) => t.lv === i + 1), 'one reward per level');
const total = Array.from({ length: MAX_LEVEL - 1 }, (_, i) => levelCost(i + 1)).reduce((a, b) => a + b, 0);
ok(total >= 1800 && total <= 2600, 'maxing a hero costs about 27 wins (' + total + ' gems)');

ok(revealed(1, 1 + REVEAL_AHEAD) && !revealed(1, 2 + REVEAL_AHEAD) && revealed(15, 15), 'the path shows only the next ' + REVEAL_AHEAD + ' levels');
ok(TRACK.filter(isKeystone).map(t => t.lv).join() === '1,3,6,10,15', 'keystones: recruit, forging tiers and the signature ability');

// chỉ số
{ const a = mk('MAGE', 1), b = mk('MAGE', MAX_LEVEL), free = mk('MAGE');
  ok(a.p.max === free.p.max && Math.abs(b.p.max / a.p.max - 1.12) < 0.02 && Math.abs(b.p.mods.dmgAdd - 0.12) < 1e-9, 'max level adds 12% HP and damage (' + a.p.max + ' -> ' + b.p.max + ')');
  ok(a.p.potions.hp === 0 && b.p.potions.hp === 1 && b.rerolls === a.rerolls + 1, 'starting potion and extra reroll unlock'); }

// nội tại
const knightWave = lv => { const g = mk('KNIGHT', lv); g.p.aim = 0; g.events = []; g.basicAttack(1); return g.events.some(e => e.ev === 'knightWave'); };
ok(!knightWave(INNATE_LV - 1) && knightWave(INNATE_LV) && knightWave(undefined), 'Knight: the shockwave unlocks at level ' + INNATE_LV);
const focus = lv => { const g = mk('RANGER', lv); let slow = false; for (let i = 0; i < 90; i++) { g.step(1 / 60, { fireHeld: true, ax: g.p.x + 200, ay: g.p.y }); slow = slow || !!g.p.slowmo; } return slow; };
ok(!focus(1) && focus(INNATE_LV), 'Ranger: slow motion unlocks at level ' + INNATE_LV);
const orb = lv => { const g = mk('MAGE', lv); g.basicAttack(1); const s = g.shots.at(-1); return [s.chain, s.energy]; };
{ const lo = orb(1), hi = orb(INNATE_LV); ok(!lo[0] && lo[1] < 1 && hi[0] > 0 && hi[1] > 5, 'Mage: chain lightning and energy refill unlock at level ' + INNATE_LV); }
{ let seen = false; for (let k = 0; k < 200; k++) { const g = mk('MAGE', 1); for (let i = 0; i < k; i++) g.rand(); seen = seen || rollMinor(g).some(c => c.id === 'arcmastery'); } ok(!seen, 'upgrades that need the signature ability are not offered while it is locked'); }
{ let seen = false; for (let k = 0; k < 200; k++) { const g = mk('RANGER', 1); for (let i = 0; i < k; i++) g.rand(); rollRelics(g); seen = seen || g.relicOffer.includes('gambit'); } ok(!seen, 'relics that need the signature ability are not sold while it is locked'); }

// rèn theo cấp
const forge = (lv, core) => { const g = mk('KNIGHT', lv); g.p.cores[0] = core; g.skillCache.clear(); g.p.gold = 1e6; g.p.shards = 3; g.stats.bossKills = 5; g.p.castN = { [g.coreSkill(core).key]: 99 }; return FG.canForge(g, core); };
for (const [t, core] of [['el', { type: 'el', el: 'FIRE' }], ['duo', { type: 'duo', els: ['FIRE', 'WATER'] }], ['tri', { type: 'tri', els: ['FIRE', 'WATER', 'WIND'] }]]) {
  const need = FORGE_LEVEL[t]; ok(/hero level/.test(forge(need - 1, core).error || '') && forge(need, core).ok, 'forging ' + t + ' needs hero level ' + need); }

// lưu lượt + co-op
{ const g = mk('KNIGHT', 4); const s = snapshotRun(g, 3), r = restoreRun(s, { heroLevel: MAX_LEVEL }); ok(r.p.perks.level === 4 && r.p.max === g.p.max, 'a saved run keeps the hero level it started with'); }
{ const g = Game.coop(9, [{ cls: 'KNIGHT', element: 'FIRE', level: 2 }, { cls: 'MAGE', element: 'WATER', level: 15 }]); ok(g.players[0].perks.level === 2 && g.players[1].perks.level === 15, 'co-op players bring their own hero level'); }
ok(heroPerks(99).level === MAX_LEVEL && heroPerks(0).level === 1, 'levels are clamped');
// hồ sơ: mua cấp bằng gem, quà một lần, mốc stage, khoá Test Lab
{ const PR = await import('../profile.js'); PR.reset(); ok(PR.heroLevel('KNIGHT') === 1 && !PR.labUnlocked(), 'a new player starts at level 1 with the Test Lab locked');
  PR.P.gems = levelCost(1) - 1; ok(!PR.buyLevel('KNIGHT') && PR.heroLevel('KNIGHT') === 1, 'not enough gems: no level');
  PR.P.gems = levelCost(1) + 5; ok(PR.buyLevel('KNIGHT') && PR.heroLevel('KNIGHT') === 2 && PR.P.gems === 5 && PR.heroLevel('MAGE') === 1, 'a level costs gems and only raises that hero');
  const old = { gems: 10, stats: { runs: 9, wins: 4, winsBy: {}, bossFirst: {}, best: 25 } }; PR.replace(old); ok(PR.P.gems === 10 + 4 * PR.ECON.heroGiftPerWin && PR.heroLevel('KNIGHT') === 1 && PR.labUnlocked(), 'veterans restart at level 1 with a gem gift and keep the Test Lab');
  const g0 = PR.P.gems; PR.replace(JSON.parse(JSON.stringify(PR.P))); ok(PR.P.gems === g0, 'the gift is given once');
  PR.reset(); const a = PR.runEnded(10, false, 'MAGE'), b = PR.runEnded(10, false, 'MAGE'); ok(a.gems === 10 + 2 * PR.ECON.milestone && b.gems === 10, 'one gem per stage, milestone rewards only the first time (' + a.gems + ' then ' + b.gems + ')'); }
if (fail) { console.log(fail + ' failed'); process.exit(1); } else console.log('all passed');
