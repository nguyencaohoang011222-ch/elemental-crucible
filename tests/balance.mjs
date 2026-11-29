// Luật cân bằng chung + đặc sản tuyệt kỹ: hồi chiêu, trần hồi máu, chốt pha boss, cộng hưởng nguyên tố, 12 đặc sản.
import { Game, CD, RESONANCE } from '../game.js';
import { HEAL } from '../defense.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const lab = (cls, seed = 5) => { const g = new Game(seed, cls, { training: true, lab: true }); g.enemies = []; g.spawnQ = []; g.sigils = []; g.p.energy = g.p.energyMax = 999; return g; };
const run = (g, s, it = {}) => { for (let i = 0; i < s * 60; i++) { g.p.energy = Math.max(g.p.energy, 0); g.step(1 / 60, it); g.events.length = 0; } };
const foe = (g, x, y, hp = 5000, type = 'GRUNT') => { const e = g.spawnAt(type, g.p.x + x, g.p.y + y); e.spawn = 0; e.hp = e.max = hp; return e; };

// ---------- hồi chiêu ----------
{ const g = lab('MAGE'), sk = g.coreSkill({ type: 'el', el: 'FIRE' });
  ok(sk.cd > 0.5 && sk.cd < 5, 'single skills have a short cooldown (' + sk.cd + 's)');
  const tri = g.coreSkill({ type: 'tri', els: ['FIRE', 'EARTH', 'WIND'] }); ok(tri.cd >= 18 && tri.cd <= 30, 'ultimates have a long cooldown (' + tri.cd + 's)'); const duo = g.coreSkill({ type: 'duo', els: ['FIRE', 'WATER'] }); ok(duo.cd >= 3.5 && duo.cd > sk.cd, 'two-element skills recharge slower than single ones (' + duo.cd + 's)');
  ok(g.tryCast(sk, { ax: 200, ay: 0 }), 'first cast goes off'); g.events.length = 0;
  run(g, 0.3); ok(!g.tryCast(sk, { ax: 200, ay: 0 }) && g.events.some(e => e.ev === 'notReady'), 'casting again during the cooldown is blocked with a notReady event');
  run(g, sk.cd); g.p.energy = 999; ok(g.tryCast(sk, { ax: 200, ay: 0 }), 'after the cooldown it casts again');
  ok(CD.scale > 0, 'CD.scale is a tunable constant'); }

// ---------- trần hồi máu ----------
{ const g = lab('KNIGHT'), p = g.p; run(g, 1.1); p.hp = 10; const got = g.heal(10000);
  ok(got <= HEAL.perSec * p.max * HEAL.burst + 1e-6 && got > 0, 'one huge heal is capped by the per-second budget (' + got.toFixed(1) + ' HP)');
  const h0 = p.hp; run(g, 1); ok(p.hp - h0 <= HEAL.perSec * p.max * 1.05 + (p.mods.regen || 0) + 2, 'the budget refills at the cap rate');
  p.mods.healMul = 0.5; p.healBud = 1e9; p.hp = 10; const half = g.heal(20); ok(Math.abs(half - 10) < 1e-6, 'healing respects healMul (Blood Pact)'); }

// ---------- chốt pha boss ----------
{ const g = new Game(8, 'MAGE', { element: 'FIRE' }); g.stage = 4; g.enemies = []; g.spawnQ = []; g.startStage(5); const b = g.boss; b.spawn = 0; b.invuln = 0;
  const at = b.def.phases[1].at; g.hurtEnemy(b, b.max * 0.9, 0, 0, 'skill');
  ok(b.hp >= b.max * at - 1e-6 && !b.dead, 'a huge hit stops at the phase threshold (' + (b.hp / b.max).toFixed(2) + ')');
  run(g, 0.3); ok(b.phase === 1 && b.invuln > 0, 'the boss then plays its phase change'); }

// ---------- cộng hưởng nguyên tố ----------
{ const g = lab('MAGE'), p = g.p, tri = g.coreSkill({ type: 'tri', els: ['FIRE', 'EARTH', 'WIND'] }); g.castNow(tri, p.x + 200, p.y);
  ok(p.res && p.res.FIRE > 0 && p.res.EARTH > 0 && p.res.WIND > 0 && !(p.res.WATER > 0), 'an ultimate gives resonance from exactly its three elements');
  ok(p.shield >= p.max * RESONANCE.earthShield - 1e-6, 'Earth resonance gives a shield');
  const e = foe(g, 120, 0); g.labFreezeAI = true; const h = e.hp; g.hurtEnemy(e, 100, 0, 0, 'skill'); ok(Math.abs(h - e.hp - 100 * (1 + RESONANCE.fire)) < 1, 'Fire resonance boosts skill damage');
  const sk = g.coreSkill({ type: 'el', el: 'WATER' }); p.cds[sk.key] = 2; run(g, 0.5); ok(p.cds[sk.key] < 2 - 0.5 * 1.2, 'Wind resonance makes cooldowns tick faster'); }

// ---------- đặc sản tuyệt kỹ ----------
const ultG = (cls, els, setup) => { const g = lab(cls); const es = setup ? setup(g) : []; g.labFreezeAI = true; const sk = g.coreSkill({ type: 'tri', els }); g.castNow(sk, g.p.x + 200, g.p.y); return { g, sk, es }; };
// Knight
{ const g = lab('KNIGHT'), e = foe(g, 100, 0, 1000); g.labFreezeAI = true; e.hp = 200; const h = e.hp; g.applyHit(e, { dmg: 50, exec: 0.6 }, 0); ok(h - e.hp > 50 * 1.5, 'execute: low-HP foes take more damage'); }
{ const { g, sk } = ultG('KNIGHT', ['FIRE', 'EARTH', 'WIND'], g => [foe(g, 160, 0)]); ok(sk.exec > 0 && sk.chain > 0, 'Meteor Blade has execute and kill chaining'); }
{ const { g } = ultG('KNIGHT', ['FIRE', 'WATER', 'WIND'], g => [foe(g, 160, 0)]); run(g, 0.15); ok(g.p.inv > 0, 'Monsoon Dance: you cannot be hit while dancing'); }
{ const { g } = ultG('KNIGHT', ['FIRE', 'WATER', 'EARTH'], g => [foe(g, 200, 0)]); run(g, 0.2); g.p.frozen = 1; run(g, 0.1); ok(g.p.shield > g.p.max * 0.25 && !(g.p.frozen > 0), 'Mountain Titan: big shield and immune to control'); }
{ const { g, es } = ultG('KNIGHT', ['WATER', 'EARTH', 'WIND'], g => [foe(g, 260, 0)]); g.labFreezeAI = false; const d0 = Math.hypot(es[0].x - g.p.x, es[0].y - g.p.y); run(g, 1); ok(Math.hypot(es[0].x - g.p.x, es[0].y - g.p.y) < d0 - 30, 'Sunder Cyclone pulls foes in'); }
// Ranger
{ const { g, sk } = ultG('RANGER', ['FIRE', 'EARTH', 'WIND'], g => [foe(g, 160, 40)]); ok(sk.big.dmg > 100 && !sk.meteor.stun, 'Meteor Arrow is damage + area: no stun'); }
{ const { g, es } = ultG('RANGER', ['WATER', 'EARTH', 'WIND'], g => [foe(g, 200, 0)]); const h = es[0].hp; run(g, 1.3); ok((es[0].root || 0) > 0 && es[0].hp < h && !(es[0].vulnUntil > g.t), 'Pentagram fires by itself, hits inside the star and roots, no damage mark'); }
{ const { g, es } = ultG('RANGER', ['FIRE', 'WATER', 'EARTH'], g => [foe(g, 66, 0)]); run(g, 1.2); ok(es[0].vulnUntil > g.t && !(es[0].slow > 0) && !(es[0].stun > 0), 'Firestorm Barrage is damage + area: shreds, no slow or stun'); }
{ const { g } = ultG('RANGER', ['FIRE', 'WATER', 'WIND'], g => [foe(g, 300, 0)]); run(g, 0.3); const n0 = g.shots.length; g.basicN = (g.basicN || 0) + 1; run(g, 1 / 60); ok(g.shots.length >= n0 + 3, 'Mirage decoys copy your basic attacks'); }
// Mage
{ const { g, es, sk } = ultG('MAGE', ['FIRE', 'WATER', 'EARTH'], g => [foe(g, 330, 0, 1e6)]); g.labFreezeAI = false; const d0 = Math.hypot(es[0].x - g.p.x, es[0].y - g.p.y); run(g, 1.5); ok(Math.hypot(es[0].x - g.p.x, es[0].y - g.p.y) < d0 - 40 && !sk.packBonus && sk.nova.dmg < 80, 'Solar Flare is area + control: drags foes in, modest damage'); }
{ const { g, es, sk } = ultG('MAGE', ['WATER', 'EARTH', 'WIND'], g => [foe(g, 60, 0)]); run(g, 0.6); ok(es[0].slow > 0 && !(es[0].vulnUntil > g.t) && !sk.refund, 'Abyssal Tide is area + control: slows, no damage mark or refund'); }
{ const { g } = ultG('MAGE', ['FIRE', 'EARTH', 'WIND'], g => [foe(g, 200, 0)]); run(g, 1); ok(g.walls.some(w => w.lava), 'Comet Trench leaves a wall'); }
{ const { g, sk } = ultG('MAGE', ['FIRE', 'WATER', 'WIND'], g => [foe(g, 200, 0)]); run(g, 0.2); const s1 = g.coreSkill({ type: 'el', el: 'FIRE' }); g.p.energy = 150; g.p.gcd = 0; g.castNow(s1, g.p.x + 200, g.p.y); ok(g.p.storm > 0 && !sk.bolt.stun && Math.abs(150 - g.p.energy - s1.cost) < 1, 'Thunderhead is damage + area: no discount, no stun'); }

// ---------- Boomerang Blade: tụ đầy vẫn giữ sóng đẩy lùi và các nâng cấp nhát tụ ----------
{ const { RELIC_BY_ID } = await import('../relics.js');
  const g = lab('KNIGHT'), p = g.p; g.labFreezeAI = true; RELIC_BY_ID.boomerang.apply(p.mods, g); p.mods.swordWave = 1; g.refreshStats(false);
  const near = foe(g, -120, 0), n0 = g.shots.length; const x0 = near.x;
  g.basicAttack(1); run(g, 0.2);
  ok((g.relicFx || []).some(f => f.type === 'blade'), 'full charge still throws the Boomerang Blade');
  ok(Math.abs(near.x - x0) > 5 || near.hp < near.max, 'the charged knockback wave still hits foes behind you');
  ok(g.shots.length > n0 || g.shots.some(s => s.kind === 'wave'), 'Sword Wave still fires on a Boomerang throw'); }

// ---------- boss 4 (Ignivar) có bộ chiêu mới, boss 4–5 dồn đòn hơn ----------
{ const { BOSS_DEFS } = await import('../boss.js'); const D = BOSS_DEFS.find(d => d.id === 'DRAGON'), S = BOSS_DEFS.find(d => d.id === 'SOVEREIGN');
  ok(['clawcombo', 'emberrain', 'flamedash'].every(m => D.phases.some(ph => ph.moves.includes(m))), 'Ignivar has its new moves');
  ok(D.idleMul < 1 && S.idleMul < 1 && D.staggerMul < 1 && S.staggerMul < 1, 'bosses 4 and 5 rest less and stay staggered shorter'); }

// ---------- môi trường: độc / dung nham / cháy theo % máu, chảy máu, dọn sàn boss ----------
{ const { dotPlayer, envStep } = await import('../gameenv.js'); const { ENVDOT, envPct } = await import('../env.js'); const { bleedPlayer, dmgTakenMul } = await import('../defense.js');
  const stand = (diff, cls, type, maxHp) => { const g = new Game(3, cls, { element: 'FIRE', difficulty: diff }); g.enemies = []; g.spawnQ = []; g.p.inv = 0; if (maxHp) g.p.max = g.p.hp = maxHp;
    const i = Math.floor(g.p.x / 24), j = Math.floor(g.p.y / 24); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) g.surface.cells.set((i + a) + ',' + (j + b), { i: i + a, j: j + b, type, t: 99 });
    const h0 = g.p.hp; for (let k = 0; k < 60; k++) envStep(g, 1 / 60); return (h0 - g.p.hp) / g.p.max; };

  const p1 = stand('NORMAL', 'MAGE', 'poison'), p2 = stand('NORMAL', 'MAGE', 'poison', 400), pb = stand('HARD', 'MAGE', 'poison', 400);
  ok(Math.abs(p1 - p2) < 0.02 && p1 > 0.04, 'poison takes the same share of max HP whatever the HP pool (' + (p1 * 100).toFixed(1) + '% vs ' + (p2 * 100).toFixed(1) + '% per second)');
  ok(pb > p2 * 1.4, 'Brutal poison hurts more (' + (pb * 100).toFixed(1) + '%/s)');
  const lv = stand('NORMAL', 'KNIGHT', 'lava', 500); ok(lv > 0.15, 'lava burns a big share of max HP (' + (lv * 100).toFixed(1) + '%/s)');
  const g = new Game(3, 'MAGE', { element: 'FIRE' }); const base = dmgTakenMul(g, 10); bleedPlayer(g); ok(g.p.bleedT > 0 && Math.abs(dmgTakenMul(g, 10) / base - 1 - ENVDOT.bleed) < 1e-9, 'bleed makes every hit hurt more');
  const h0 = g.p.hp; dotPlayer(g, 10, 'poison', true); ok(Math.abs((h0 - g.p.hp) - 10 * (1 + ENVDOT.bleed)) < 1e-6, 'bleed also boosts damage over time');
  const gb = new Game(3, 'MAGE', { element: 'FIRE', difficulty: 'HARD' }); bleedPlayer(gb); ok(gb.p.bleedAmt === ENVDOT.bleedBrutal, 'Brutal bleed is stronger'); }
{ const g = new Game(8, 'MAGE', { element: 'FIRE' }); g.stage = 4; g.enemies = []; g.spawnQ = []; g.startStage(5); const A = g.arena, b = g.boss;
  for (const [x, y, type] of [[A.x + 40, A.y, 'fault'], [A.x - 60, A.y + 30, 'poison'], [A.x, A.y - 80, 'lava'], [A.x + 20, A.y + 90, 'water']]) g.surface.cells.set(Math.floor(x / 24) + ',' + Math.floor(y / 24), { i: Math.floor(x / 24), j: Math.floor(y / 24), type, t: 99 });
  b.hp = 0; b.dead = true; g.bossVictory(1 / 60); const left = [...g.surface.cells.values()].map(c => c.type);
  ok(!left.some(t => t === 'fault' || t === 'poison' || t === 'lava'), 'beating the boss clears its cracks, poison and lava'); ok(left.includes('water'), 'harmless ground stays'); }

// ---------- sức mạnh cộng trong nhóm, sàn giá mana, trần Ascension ----------
{ const { MINOR_BY_ID, POWER, rollMajor } = await import('../upgrades.js'); const g = new Game(7, 'MAGE', { element: 'FIRE' }); g.enemies = []; g.spawnQ = [];
  const core = { type: 'el', el: 'FIRE' }, d0 = g.coreSkill(core).dmg, c0 = g.coreSkill(core).cost;
  for (let i = 0; i < 5; i++) MINOR_BY_ID.power.apply(g.p.mods, g); g.skillCache.clear();
  ok(Math.abs(g.coreSkill(core).dmg / d0 - (1 + 5 * POWER.arcane)) < 0.02, 'five Arcane Power add up instead of multiplying (x' + (g.coreSkill(core).dmg / d0).toFixed(2) + ')');
  for (let i = 0; i < 5; i++) MINOR_BY_ID.focus.apply(g.p.mods, g); g.p.mods.cut += 0.5; g.skillCache.clear();
  ok(g.coreSkill(core).cost >= Math.floor(c0 * POWER.floor), 'skill cost never drops below the floor (' + g.coreSkill(core).cost + ' of ' + c0 + ')');
  for (let i = 0; i < 4; i++) { const c = rollMajor(g).find(c => c.type === 'ascend' || c.type === 'vigor'); g.pickMajor(c); g.state = 'fight'; }
  ok(g.upgradeLog.filter(x => x === 'Ascension').length === POWER.ascendMax && g.upgradeLog.includes('Vigor'), 'Ascension is capped per run, then Vigor is offered'); }

// ---------- máu khan hiếm: không rơi máu, Scavenger, Vampire Bats, Blood Magic ----------
{ const { DROPS } = await import('../game.js'); const { MINOR_BY_ID } = await import('../upgrades.js'); const { RELICS, canBloodPay } = await import('../relics.js');
  const g = new Game(9, 'MAGE', { element: 'FIRE' }); g.enemies = []; g.spawnQ = [];
  const heals = src => { g.pickups = []; for (let i = 0; i < 600; i++) g.rollDrop(src, g.p.x + 300, g.p.y); return g.pickups.filter(q => q.kind === 'heal').length; };
  ok(Object.keys(DROPS).every(k => heals(k) === 0), 'nothing drops healing any more');
  ok(Object.keys(DROPS).every(k => { g.pickups = []; for (let i = 0; i < 600; i++) g.rollDrop(k, g.p.x + 300, g.p.y); return g.pickups.every(q => q.kind !== 'stat'); }), 'breaking things never drops stats');
  for (let i = 0; i < 3; i++) MINOR_BY_ID.scav.apply(g.p.mods, g);
  const c = heals('crate'); ok(c > 600 * 0.2 && c < 600 * 0.36, 'Scavenger: crates can drop a heal (' + c + ' of 600)'); ok(heals('GRUNT') === 0 && heals('elite') === 0, 'Scavenger does not apply to monsters');
  RELICS.find(r => r.id === 'bloodmagic').apply(g.p.mods); g.p.energy = 0; g.p.hp = g.p.max * 0.34; ok(!canBloodPay(g, 10), 'Blood Magic cannot pay below 35% HP'); g.p.hp = g.p.max * 0.8; ok(canBloodPay(g, 10), 'Blood Magic still pays when healthy'); }

// ---------- cửa sổ trừng phạt + Brutal xả liên tục ----------
{ const { BOSSWIN } = await import('../boss.js');
  const fight = diff => { const g = new Game(8, 'MAGE', { element: 'FIRE', difficulty: diff }); g.stage = 4; g.enemies = []; g.spawnQ = []; g.startStage(5); g.infHp = true; const b = g.boss; b.spawn = 0; b.invuln = 0; return [g, b]; };
  const [g, b] = fight('NORMAL'); const hit = () => { b.hp = b.max; const h = b.hp; g.hurtEnemy(b, 100, 0, 0, 'trap'); return h - b.hp; };
  b.casting = false; b.open = 0; const base = hit(); b.casting = true; const arm = hit(); b.casting = false; b.open = 1; const op = hit();
  ok(Math.abs(arm / base - BOSSWIN.armor) < 0.02 && Math.abs(op / base - BOSSWIN.open) < 0.02, 'boss armor while casting (x' + (arm / base).toFixed(2) + '), open after a move (x' + (op / base).toFixed(2) + ')');
  const pace = diff => { let busy = 0, n = 0, open = 0, moved = 0; for (let seed = 0; seed < 1; seed++) { const [g, b] = fight(diff); let lx = b.x, ly = b.y; for (let i = 0; i < 60 * 40; i++) { g.p.hp = g.p.max; g.step(1 / 60, { mx: Math.cos(i / 90), my: Math.sin(i / 90) }); if (g.events.some(e => e.ev === 'bossOpen')) open++; g.events.length = 0; n++; if (b.casting) busy++; if (Math.hypot(b.x - lx, b.y - ly) > 0.2) moved++; lx = b.x; ly = b.y; } } return { cast: busy / n, open, moved: moved / n }; };
  const N = pace('NORMAL'), H = pace('HARD');
  ok(N.open >= 5, 'the boss opens up after its moves (' + N.open + ' windows in 40s)');
  ok(H.cast > 0.8 && H.cast > N.cast, 'Brutal bosses attack almost nonstop (' + (H.cast * 100).toFixed(0) + '% vs Normal ' + (N.cast * 100).toFixed(0) + '%)');
  ok(H.moved > 0.55 && H.moved > N.moved, 'Brutal bosses keep moving (' + (H.moved * 100).toFixed(0) + '% vs Normal ' + (N.moved * 100).toFixed(0) + '% of frames)'); }

// ---------- nâng cấp: chỉ tăng theo % (lặp lại được) hoặc là hằng số / số lượng thì lấy một lần ----------
{ const { MINOR, MINOR_BY_ID, defaultMods } = await import('../upgrades.js'); const FGM = await import('../forge.js');
  const FLAT = ['projExtra', 'pierce', 'comboFlow', 'hpMax', 'energyMax', 'regen', 'energyKill', 'swordWave', 'gapCloser', 'deflect', 'quakeWave', 'cleaveEcho', 'atkExtra', 'ricochet', 'volleyCharge', 'chainExtra', 'orbBurst'];
  const bad = [];
  for (const u of MINOR) { const g = new Game(1, u.cls || 'MAGE', { element: 'FIRE' }), m = defaultMods(); u.apply(m, g); if (u.max > 1 && FLAT.some(k => m[k])) bad.push(u.id); }
  ok(!('STAT_SHOP' in FGM) && !('buyStat' in FGM), 'the smith sells no stats');
  ok(!bad.length, 'repeatable upgrades only add percentages' + (bad.length ? ' (' + bad.join(', ') + ')' : ''));
  const g = new Game(1, 'MAGE', { element: 'FIRE' }), h = g.p.max, e = g.p.energyMax; for (const id of ['vital', 'reserve']) { MINOR_BY_ID[id].apply(g.p.mods, g); g.refreshStats(false); }
  ok(Math.abs(g.p.max - h * 1.12) <= 1 && Math.abs(g.p.energyMax - e * 1.15) <= 1, 'Vitality and Deep Reserves scale with the hero (' + g.p.max + ' HP, ' + g.p.energyMax + ' energy)'); }

// ---------- tuyệt kỹ chỉ giữ hai đặc tính ----------
{ const { ULT_TABLE } = await import('../kits.js'); const CONTROL = ['stun', 'freeze', 'root', 'blind', 'slow'];
  const has = d => { const out = new Set(); const walk = o => { if (!o || typeof o !== 'object' || Array.isArray(o)) return; for (const [k, v] of Object.entries(o)) { if (CONTROL.includes(k) && v) out.add(k); walk(v); } }; walk(d); return [...out]; };
  const bad = []; for (const [cls, set] of Object.entries(ULT_TABLE)) { if (cls === 'AXIOM') continue; const g = new Game(1, cls, { training: true, lab: true }); for (const d of Object.values(set)) { const tags = d.desc.split('.')[0]; const damageOnly = !tags.includes('CONTROL'); if (damageOnly && has(d).length) bad.push(d.name + ' ' + has(d)); if (!/^(DAMAGE|AREA|CONTROL|PROTECTION|MOBILITY) [+] (DAMAGE|AREA|CONTROL|PROTECTION|MOBILITY)$/.test(tags)) bad.push(d.name + ' tags'); } }
  ok(!bad.length, 'every ultimate names two traits and only control ultimates control' + (bad.length ? ' (' + bad.join('; ') + ')' : '')); }

// ---------- chiêu đơn / ghép 2: một đặc tính (chỉ nhóm CONTROL mới khống chế) ----------
{ const { KITS, EL, skillDef } = await import('../kits.js'); const CC = ['stun', 'freeze', 'root', 'blind', 'slow', 'push', 'pull'];
  const has = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.entries(o).some(([k, v]) => (CC.includes(k) && v) || has(v));
  const bad = []; for (const cls of ['KNIGHT', 'RANGER', 'MAGE']) for (const a of EL) for (const b of EL) { const d = skillDef(cls, a, b); if (d.group !== 'CONTROL' && has(d)) bad.push(d.name); }
  ok(!bad.length, 'only control skills control (single and two-element)' + (bad.length ? ': ' + bad.join(', ') : '')); }

// ---------- hiệu ứng mặt đất mang nhãn loại chiêu (để skin vẽ theo chủ đề); Flame Cleave không đốt dưới chân ----------
{ const g = lab('RANGER'); g.labFreezeAI = true; g.castNow(g.coreSkill({ type: 'duo', els: ['EARTH', 'FIRE'] }), g.p.x + 220, g.p.y); run(g, 1.2);
  ok(g.zones.some(z => z.fx === 'duo') && [...g.surface.cells.values()].some(c => c.fx === 'duo') && g.world.temp.some(o => o.fx === 'duo'), 'Fire Rain zones, burnt ground and mounds remember the skill type');
  const k = lab('KNIGHT'); k.labFreezeAI = true; k.p.aim = 0; k.castNow(k.coreSkill({ type: 'el', el: 'FIRE' }), k.p.x + 200, k.p.y); run(k, 0.2);
  const near = [...k.surface.cells.values()].filter(c => c.type === 'fire' && Math.hypot((c.i + 0.5) * 24 - k.p.x, (c.j + 0.5) * 24 - k.p.y) < 70);
  ok(!near.length, 'Flame Cleave leaves its fire at the end of the slash, not under your feet'); }

// mọi dấu vết dưới đất của mọi chiêu (cả lướt, bẫy, đạn, tuyệt kỹ, lửa lan) đều mang nhãn loại chiêu → skin luôn vẽ được
{ const { EL } = await import('../kits.js'); const cores = []; for (const a of EL) for (const b of EL) cores.push(a === b ? { type: 'el', el: a } : { type: 'duo', els: [a, b] }); for (const m of EL) cores.push({ type: 'tri', els: EL.filter(e => e !== m) });
  const bad = []; for (const cls of ['KNIGHT', 'RANGER', 'MAGE']) for (const core of cores) { const g = lab(cls); for (const e of g.enemies) e.hp = e.max = 1e6; const sk = g.coreSkill(core); let miss = 0; g.castNow(sk, g.p.x + 150, g.p.y);
    for (let k = 0; k < 150; k++) { g.step(1 / 60, { ax: g.p.x + 150, ay: g.p.y }); g.events.length = 0; for (const z of g.zones) if (!z.fx && z.kind !== 'barrier') miss++; for (const q of g.surface.cells.values()) if (!q.fx) miss++; for (const o of g.world.temp) if (o.earth && !o.fx) miss++; for (const q of g.pending) if (q.tele && !q.fx) miss++; }
    if (miss) bad.push(cls + ' ' + sk.name); }
  ok(!bad.length, 'every skill leaves only skin-tagged ground' + (bad.length ? ': ' + bad.join(', ') : '')); }

if (fail) { console.log(fail + ' failed'); process.exit(1); } else console.log('all passed');
