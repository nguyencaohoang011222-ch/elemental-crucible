// Hệ số sức mạnh cuối ván của "bộ đồ tối đa" (kiểu dồn hết cho một chiêu đôi Lửa): so sát thương và giá mana của chiêu
// với chính chiêu đó lúc đầu ván. Đo trên code thật (applyMods), kèm dòng "cách cũ" tính tay để so (mọi thứ nhân chồng, không trần).
// CLI: node tools/tune/powercurve.mjs [--json]
import { Game } from '../../game.js';
import { MINOR_BY_ID, POWER, costMul } from '../../upgrades.js';
import { STAT_DROPS } from '../../game.js';
import { buyStat } from '../../forge.js';
import { RELICS } from '../../relics.js';

const BUILD = { arcane: 5, mastery: 5, focus: 5, waterMastery: 0, ascend: 5, shopDmg: 6, shopCut: 6, drops: 12, glass: true, forge: true };
const g = new Game(7, 'MAGE', { element: 'FIRE' }); g.enemies = []; g.spawnQ = [];
const core = { type: 'duo', els: ['FIRE', 'EARTH'] }, dmgOf = s => s.dmg ?? (s.blast && s.blast.dmg) ?? (s.slam && s.slam.dmg) ?? 0;
const s0 = g.coreSkill(core), d0 = dmgOf(s0), c0 = s0.cost;
const up = (id, n) => { for (let i = 0; i < n; i++) { g.upgrades[id] = (g.upgrades[id] || 0) + 1; MINOR_BY_ID[id].apply(g.p.mods, g); } };
up('power', BUILD.arcane); up('fire', BUILD.mastery); up('focus', BUILD.focus);
for (let i = 0; i < BUILD.ascend; i++) { const cards = (await import('../../upgrades.js')).rollMajor(g).filter(c => c.type !== 'awaken'); g.pickMajor(cards[0]); g.state = 'fight'; }
g.p.gold = 1e9; for (let i = 0; i < BUILD.shopDmg; i++) buyStat(g, 'dmg'); for (let i = 0; i < BUILD.shopCut; i++) buyStat(g, 'cd');
const sd = STAT_DROPS.find(s => s.id === 'dmg'); for (let i = 0; i < BUILD.drops; i++) sd.apply(g.p.mods, g);
if (BUILD.glass) RELICS.find(r => r.id === 'glass').apply(g.p.mods);
g.skillCache.clear(); const s1 = g.coreSkill(core, BUILD.forge), d1 = dmgOf(s1), c1 = s1.cost;
const asc = g.upgradeLog.filter(s => s === 'Ascension').length;
const old = Math.pow(1.12, BUILD.arcane) * Math.pow(1.2, BUILD.mastery) * Math.pow(1.2, BUILD.ascend) * Math.pow(1.08, BUILD.shopDmg) * Math.pow(1.03, BUILD.drops) * (BUILD.glass ? 1.4 : 1) * (BUILD.forge ? 1.15 : 1);
const oldCost = Math.pow(0.92, BUILD.focus) * Math.pow(0.9, BUILD.ascend) * Math.pow(0.92, BUILD.shopCut);
const out = { skill: s0.name, dmgMul: +(d1 / d0).toFixed(2), costMul: +(c1 / c0).toFixed(2), costFloor: POWER.floor, ascensions: asc, oldDmgMul: +old.toFixed(1), oldCostMul: +oldCost.toFixed(2), noRelicNoForge: +(d1 / d0 / (BUILD.glass ? 1.4 : 1) / (BUILD.forge ? 1.15 : 1)).toFixed(2), cutNow: +costMul(g.p.mods, ['FIRE', 'EARTH']).toFixed(2) };
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else {
  console.log('Max build (' + Object.entries(BUILD).map(([k, v]) => k + ' ' + v).join(', ') + ') on ' + out.skill);
  console.log('  damage ×' + out.dmgMul + ' (no relic/forge ×' + out.noRelicNoForge + ')   old stacking ×' + out.oldDmgMul);
  console.log('  energy cost ×' + out.costMul + ' (floor ' + out.costFloor + ')   old ×' + out.oldCostMul);
  console.log('  ascensions taken: ' + out.ascensions + ' of ' + BUILD.ascend + ' major picks (cap ' + POWER.ascendMax + ')');
}
