// Rèn chiêu thêm tính năng thật: không nét nào cần người chơi đứng trong vùng; từng nét mới chạy đúng
import { readFileSync } from 'fs';
import { Game } from '../game.js';
import { FORGE_KEYS } from '../forgeups.js';
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK  ' : 'FAIL') + ' ' + m); if (!c) fail++; };

// 1) không còn nét "đứng trong vùng mới có lợi": tham số inside không được dùng ở đâu trong bảng nét
{ const src = readFileSync(new URL('../forgeups.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('const T = {'), src.indexOf('export const TRI_UP'));
  const bad = body.split('\n').filter(l => /\binside\b/.test(l) || /zoneDr/.test(l)).map(l => (l.match(/'([A-Z]+:[A-Z>]+)'/) || [])[1]);
  ok(bad.length === 0, 'no forge trick needs you to stand inside your own zone' + (bad.length ? ' (' + bad.join(', ') + ')' : ''));
  ok(FORGE_KEYS.length === 48, 'every single and two-element skill has a forge trick (' + FORGE_KEYS.length + ')'); }

// 2) đo: tung chiêu vào một cụm quái đứng yên, cộng sát thương trong 4 s; bản rèn so với bản thường
function trial(cls, core, forged, setup, D = cls === 'KNIGHT' ? 110 : 220) {
  const g = new Game(21, cls, {}); g.step(1 / 60, {}); g.startStage(3); g.enemies = []; g.spawnQ = []; g.waveN = 9; g.wavesLeft = 0; g.infHp = true;
  const p = g.p, tx = p.x + D, ty = p.y, foes = [];
  for (const [dx, dy] of [[0, 0], [40, 35], [40, -35], [-35, 40], [-35, -40], [80, 0]]) { g.spawnAt('GRUNT', tx + dx, ty + dy); const e = g.enemies[g.enemies.length - 1]; e.spawn = 0; e.hp = e.max = 1e5; e.speed = 0; e.ai = 'none'; foes.push(e); }
  const sk0 = g.coreSkill(core); if (forged) { p.forged.add(core.type === 'inf' ? 'INF:' + core.els.join('>') + '+' + core.add : sk0.key); g.skillCache.clear(); }
  const sk = g.coreSkill(core); if (setup) setup(g, foes);
  p.energy = 999; p.cds = {}; p.gcd = 0; g.castNow(sk, tx, ty);
  let froze = 0, vul = 0, pulled = 0; const x0 = foes.map(e => [e.x, e.y]);
  for (let i = 0; i < 240; i++) { p.hp = p.max; g.step(1 / 60, {}); for (const e of foes) { if (e.freeze > 0) froze++; if (e.vulnT > 0) vul++; } }
  foes.forEach((e, i) => { pulled += Math.hypot(e.x - tx, e.y - ty); });
  return { dmg: foes.reduce((a, e) => a + (e.max - e.hp), 0), froze, vul, pulled, sk };
}
const duo = (a, b) => ({ type: 'duo', els: [a, b] }), el = a => ({ type: 'el', el: a });
// nét thêm sát thương: bản rèn phải hơn hẳn mức +15% cơ bản
for (const [cls, core, label] of [
  ['KNIGHT', duo('FIRE', 'EARTH'), 'Molten Cleave erupts again'], ['KNIGHT', duo('FIRE', 'WIND'), 'Searing Crescent fires two extra crescents'], ['KNIGHT', duo('WATER', 'FIRE'), 'Boiling Vortex ends in a burst'],
  ['KNIGHT', duo('EARTH', 'FIRE'), 'Magma Fissure erupts twice'], ['KNIGHT', duo('EARTH', 'WIND'), 'Stone Storm fires five lines'], ['RANGER', el('FIRE'), 'Phoenix Arrow scorches each foe it pierces'],
  ['RANGER', el('EARTH'), 'Arrow Rain falls twice'], ['MAGE', duo('FIRE', 'EARTH'), 'Magma Bomb bounces'], ['MAGE', duo('WATER', 'FIRE'), 'Boiling Beam scorches the ground'], ['MAGE', duo('EARTH', 'FIRE'), 'Meteor Shower adds aimed meteors']]) {
  const wide = /Crescent/.test(label) ? (g, foes) => foes.forEach((e, i) => { const an = (i - 2.5) * 0.17, d = 200; e.x = g.p.x + Math.cos(an) * d; e.y = g.p.y + Math.sin(an) * d; }) : null;
  const a = trial(cls, core, false, wide), b = trial(cls, core, true, wide), r = b.dmg / Math.max(1, a.dmg);
  ok(r > 1.22, `${cls} ${label}: forged deals ×${r.toFixed(2)} damage (${Math.round(a.dmg)} → ${Math.round(b.dmg)})`);
}
// nét khống chế / đánh dấu
{ const a = trial('KNIGHT', duo('WIND', 'WATER'), false), b = trial('KNIGHT', duo('WIND', 'WATER'), true); ok(b.froze > a.froze + 30, `Tidal Charge: the end wave freezes (${a.froze} → ${b.froze} frozen frames)`); }
{ const b = trial('KNIGHT', duo('EARTH', 'WATER'), true); ok(b.vul > 0, 'Quicksand Rift: rooted foes are marked to take more damage'); }
{ const b = trial('KNIGHT', duo('FIRE', 'WATER'), true); ok(b.vul > 0, 'Steam Cleave: foes in the steam are marked'); }
{ const b = trial('MAGE', duo('FIRE', 'WATER'), true); ok(b.vul > 0, 'Steam Bomb: foes in the cloud are marked'); }
{ const b = trial('MAGE', duo('EARTH', 'WATER'), true); ok(b.vul > 0, 'Glacier Drop: frozen foes are marked'); }
{ const b = trial('RANGER', duo('WATER', 'EARTH'), true, (g, foes) => { foes.forEach((e, i) => { e.x += (i - 2.5) * 70; }); }), a = trial('RANGER', duo('WATER', 'EARTH'), false, (g, foes) => { foes.forEach((e, i) => { e.x += (i - 2.5) * 70; }); });
  ok(b.pulled < a.pulled - 100, `Quicksand Trap drags foes to its centre (total distance ${Math.round(a.pulled)} → ${Math.round(b.pulled)} px)`); }
{ // Fire Rain: quái đang cháy chết thì nổ
  const g = new Game(22, 'RANGER', {}); g.step(1 / 60, {}); g.startStage(3); g.enemies = []; g.spawnQ = []; g.waveN = 9; g.wavesLeft = 0; const p = g.p, tx = p.x + 220, ty = p.y;
  g.spawnAt('GRUNT', tx, ty); g.spawnAt('GRUNT', tx + 50, ty); const [e1, e2] = g.enemies.slice(-2); for (const e of [e1, e2]) { e.spawn = 0; e.speed = 0; e.ai = 'none'; } e2.hp = e2.max = 1e5; e1.hp = 1; e1.burn = 3;
  const core = duo('EARTH', 'FIRE'); p.forged.add(g.coreSkill(core).key); g.skillCache.clear(); const sk = g.coreSkill(core); e1._lastSk = sk; const h0 = e2.hp; g.hurtEnemy(e1, 10, 0, 0, 'skill'); for (let i = 0; i < 5; i++) g.step(1 / 60, {});
  ok(e2.hp < h0 - 20, 'Fire Rain: a burning foe killed by it explodes on its neighbours'); }
// Infused đã rèn: hai nửa đều có nét rèn, nửa chiêu đơn nổ lại lần hai
{ const inf = { type: 'inf', els: ['FIRE', 'EARTH'], add: 'EARTH' }, a = trial('MAGE', inf, false), b = trial('MAGE', inf, true), r = b.dmg / Math.max(1, a.dmg);
  ok(b.sk.forgedInf && r > 1.25, `Forged infused skill: the single half fires again (×${r.toFixed(2)} damage)`); }
if (fail) { console.log(fail + ' failed'); process.exit(1); } else console.log('all passed');
