// Nâng cấp ở lò rèn cho MỌI chiêu: 48 chiêu thường (lợi thế theo dạng chiêu + nét nguyên tố riêng) và 12 chiêu ghép 3.
// Nâng cấp là cơ chế giúp chơi mượt sau khi tung chiêu (khiên sau cú lao, bất tử khi lộn, mồi nhử khi dịch chuyển…),
// không chỉ cộng số. Mọi hook được game.js gọi; dữ liệu chiêu chỉ mang { forge: { k, form } } (không có hàm → an toàn khi scaleDef).
import { dist } from './sim.js';
import { slowmo, shield, dr, heal, stealth, lure, critNext, clearShots, reflectShots } from './defense.js';

const TAU = Math.PI * 2;
export const FORM_OF = {
  KNIGHT: { FIRE: 'cleave', WATER: 'whirl', EARTH: 'rupture', WIND: 'charge' },
  RANGER: { FIRE: 'volley', WATER: 'trap', EARTH: 'rain', WIND: 'tumble' },
  MAGE:   { FIRE: 'orb', WATER: 'lance', EARTH: 'meteor', WIND: 'blink' }
};
const near = (g, x, y, r) => g.enemies.filter(e => !e.dead && e.type !== 'DUMMY' && dist(x, y, e.x, e.y) < r + e.r).length;
// đánh dấu quái: nhận thêm sát thương (game.js hurtEnemy đọc e.vulnT / e.vulnMul)
export const vuln = (e, mul, t) => { if (!(e.vulnT > 0) || mul >= (e.vulnMul || 1)) e.vulnMul = mul; e.vulnT = Math.max(e.vulnT || 0, t); };
const markIn = (g, z, mul) => { for (const e of g.enemies) if (!e.dead && dist(z.x, z.y, e.x, e.y) < z.r + e.r) vuln(e, mul, 0.4); };
// tung lại phần hiệu ứng của chiêu (không tính năng lượng / hồi / thông thạo) với mul sát thương
const again = (g, sk, x, y, delay, mul) => { const o = JSON.parse(JSON.stringify(sk)); delete o.forge; eachDmg(o, mul); g.pend(delay, () => { const f0 = g._fsk; g._fsk = null; try { g.execute(o, x, y); } finally { g._fsk = f0; } }); };
const stones = (g, x, y, R, n, life) => { for (let k = 0; k < n; k++) { const a = k / n * TAU + 0.3, sx = x + Math.cos(a) * R, sy = y + Math.sin(a) * R; if (!g.world.blocked(sx, sy, 10)) { const o = g.world.addTemp('stone', sx, sy, 15, life, 140); o.rise = 0.2; o.earth = true; } } g.emit('forgeCover', { x, y, r: R }); };

// ---------- lợi thế theo dạng chiêu ----------
const PERK = {
  cleave:  { text: 'After the cleave you take 30% less damage for 0.8s, and your next basic attack hits 40% harder.', cast(g) { dr(g, 0.3, 0.8); g.p.nextBasic = 1.4; } },
  whirl:   { text: 'You can\'t be knocked back while spinning; hitting at least one foe grants 15 shield.', cast(g, sk) { const p = g.p; p.steadyT = Math.max(p.steadyT || 0, (sk.spin ? sk.spin.time : 0.4) + 0.3); if (near(g, p.x, p.y, sk.radius || 150)) shield(g, 15, 3); } },
  rupture: { text: 'Braced for 1.5s: the next hit you take is halved.', cast(g) { g.p.braceT = 1.5; g.emit('brace', { x: g.p.x, y: g.p.y, on: true }); } },
  charge:  { text: 'Gain a 30 shield for 2.5s after the charge.', cast(g, sk, c, T) { const t = (sk.time || 0.2) * ((sk.charges || 1)) + 2.5; shield(g, T.shieldN || 30, t); } },
  volley:  { text: 'Firing refunds half of your dash cooldown.', cast(g) { g.p.dashCd *= 0.5; } },
  trap:    { text: 'When your trap springs, you get a burst of speed for 1.5s.', trap(g) { g.p.hasteT = Math.max(g.p.hasteT || 0, 1.5); } },
  rain:    { text: 'Foes hit are marked for 3s and take 15% more damage.', hit(g, e) { e.fMark = 3; } },
  tumble:  { text: '+0.2s invulnerability, and your next shot within 1.5s crits for ×1.6.', cast(g) { g.p.inv += 0.2; critNext(g, 1.6, 1.5); } },
  orb:     { text: 'Killing a foe with it refunds 30% of its energy.', kill(g, e, sk) { g.gainEnergy((sk.cost || 0) * 0.3); g.emit('refund', { x: e.x, y: e.y }); } },
  lance:   { text: 'Take 25% less damage while casting, then move faster for 1s.', cast(g) { dr(g, 0.25, 0.6); g.p.hasteT = Math.max(g.p.hasteT || 0, 1); } },
  meteor:  { text: 'A 20 shield while the strike falls; catching 3+ foes in the target area refunds 25% energy.', cast(g, sk, c, T) { shield(g, T.shieldN || 20, (sk.delay || 0.6) + 0.5); const [tx, ty] = g.aimTarget(sk, c.ax, c.ay); if (near(g, tx, ty, (sk.radius || sk.area || 120) + 20) >= 3) { g.gainEnergy((sk.cost || 0) * 0.25); g.emit('refund', { x: tx, y: ty }); } } },
  blink:   { text: 'Invulnerable for 0.4s on arrival; an afterimage left behind lures foes for 1.2s.', cast(g, sk, c, T) { g.p.inv = Math.max(g.p.inv, T.inv || 0.4); lure(g, c.ox, c.oy, 1.2); } }
};

// ---------- nét nguyên tố của từng chiêu ----------
// text: mô tả; mod(def): đổi tham số trước khi áp chỉ số; cast/hit/trap/kill/dashEnd/zone/shot/shotEnd: hook.
// T.noPerk: thay hẳn phần lợi thế dạng chiêu; T.shieldN / T.inv: chỉnh số của lợi thế.
const T = {
  // ===== KNIGHT =====
  'KNIGHT:FIRE>FIRE':   { text: 'The fire crescent flies back like a boomerang for a second hit.', cast(g, sk, c) { const C = sk.crescent; if (!C) return; const a = c.a, ex = c.ox + Math.cos(a) * C.range, ey = c.oy + Math.sin(a) * C.range; g.pend(C.range / C.speed, () => g.proj('crescent', ex, ey, a + Math.PI, C, sk)); } },
  'KNIGHT:FIRE>WATER':  { text: 'Foes caught in your steam take 25% more damage.', zone(g, z) { if (z.kind === 'steam') markIn(g, z, 1.25); } },
  'KNIGHT:FIRE>EARTH':  { text: 'The lava pool erupts again after 1s (full damage, stuns 0.5s).', cast(g, sk, c) { const L = sk.leave || {}, x = c.ox + Math.cos(c.a) * (L.offset || 80), y = c.oy + Math.sin(c.a) * (L.offset || 80); g.pend(1, () => { g.hitCircle(x, y, L.radius || 85, { dmg: sk.dmg, stun: 0.5, burn: 2 }, sk); g.emit('boom', { x, y, r: L.radius || 85, el: 'FIRE' }); }); } },
  'KNIGHT:FIRE>WIND':   { text: 'Two extra crescents fly out at an angle (50% damage each).', cast(g, sk, c) { const C = sk.crescent; if (!C) return; const C2 = { ...C, dmg: C.dmg * 0.5, width: C.width * 0.75 }; for (const d of [-0.42, 0.42]) g.proj('crescent', c.ox, c.oy, c.a + d, C2, sk); } },
  'KNIGHT:WATER>WATER': { text: 'The water ring lasts 2.6s and reflects shots back at the nearest foe.', mod(d) { d.barrier = { ...d.barrier, life: 2.6 }; }, zone(g, z, dt, _in, sk) { if (z.kind === 'barrier') reflectShots(g, g.p.x, g.p.y, z.r + 40, sk); } },
  'KNIGHT:WATER>FIRE':  { text: 'The vortex ends in a scalding burst (40% wider) that throws foes back and burns them.', cast(g, sk) { const T = sk.spin ? sk.spin.time : 1.4, R = (sk.radius || 118) * 1.4; g.pend(T, () => { const p = g.p; g.hitCircle(p.x, p.y, R, { dmg: (sk.dmg || 14) * 2.5, burn: 2.5, push: 380 }, sk); g.emit('boom', { x: p.x, y: p.y, r: R, el: 'WATER' }); }); } },
  'KNIGHT:WATER>EARTH': { text: 'The swamp marks foes in it: +15% damage taken.', zone(g, z) { if (z.kind !== 'swamp') return; for (const e of g.enemies) if (!e.dead && dist(z.x, z.y, e.x, e.y) < z.r + e.r) e.fMark = Math.max(e.fMark || 0, 0.5); } },
  'KNIGHT:WATER>WIND':  { text: 'The pull drags enemy shots in too and destroys them.', cast(g, sk) { const p = g.p; clearShots(g, p.x, p.y, sk.radius); if (sk.after) g.pend(sk.after.t, () => clearShots(g, p.x, p.y, sk.radius)); } },
  'KNIGHT:EARTH>EARTH': { text: 'The last spike becomes a stone pillar for 3s that blocks shots.', cast(g, sk, c) { const L = sk.count * sk.spacing, x = c.ox + Math.cos(c.a) * L, y = c.oy + Math.sin(c.a) * L; g.pend(sk.count * sk.step + 0.05, () => stones(g, x, y, 0, 1, 3)); } },
  'KNIGHT:EARTH>FIRE':  { text: 'The fissure erupts a second time along the same line 0.8s later, and its lava lasts twice as long.', mod(d) { if (d.leaveEach) d.leaveEach = { ...d.leaveEach, life: d.leaveEach.life * 2 }; }, cast(g, sk, c) { const n = sk.count || 7, sp = sk.spacing || 55; g.pend(0.8 + n * (sk.step || 0.05), () => { for (let k = 1; k <= n; k++) { const x = c.ox + Math.cos(c.a) * k * sp, y = c.oy + Math.sin(c.a) * k * sp; g.hitCircle(x, y, (sk.radius || 44) * 1.2, { dmg: sk.dmg, burn: 2, stun: 0.3 }, sk); if (k % 2) g.emit('boom', { x, y, r: sk.radius || 44, el: 'FIRE' }); } }); } },
  'KNIGHT:EARTH>WATER': { text: 'Foes rooted by the rift take 25% more damage while rooted.', hit(g, e, sk) { if (e.root > 0) vuln(e, 1.25, e.root); } },
  'KNIGHT:EARTH>WIND':  { text: 'Five lines of stone instead of three, and every stone that hits stuns for 0.3s.', mod(d) { d.lines = 5; d.spread = 0.36; d.stun = Math.max(d.stun || 0, 0.3); } },
  'KNIGHT:WIND>WIND':   { text: 'Recast it once for free within 1.5s.', cast(g, sk, c) { if (!c.free) { g.p.freeCast = sk.key; g.p.freeCastT = 1.5; } } },
  'KNIGHT:WIND>FIRE':   { text: 'Foes that strike your shield are set ablaze.', cast(g) { g.p.shieldBurn = 3; } },
  'KNIGHT:WIND>WATER':  { text: 'The wave at the end of the charge freezes foes for 0.8s.', mod(d) { if (d.endWhirl) d.endWhirl = { ...d.endWhirl, freeze: 0.8 }; } },
  'KNIGHT:WIND>EARTH':  { text: 'The shield grows to 40, and a ring of stones rises where you land (2s cover).', shieldN: 40, dashEnd(g) { stones(g, g.p.x, g.p.y, 90, 7, 2); } },
  // ===== RANGER =====
  'RANGER:FIRE>FIRE':   { text: 'Every foe it pierces bursts into flame, scorching those around it (50% of the explosion).', hit(g, e, sk) { const E = sk.explode; if (!E || g._phx) return; g._phx = true; try { g.hitCircle(e.x, e.y, 70, { dmg: E.dmg * 0.5, burn: 1.5 }, { ...sk, forge: null }); } finally { g._phx = false; } g.emit('boom', { x: e.x, y: e.y, r: 70, el: 'FIRE' }); } },
  'RANGER:FIRE>WATER':  { text: 'Landing a hit makes you vanish for 1.2s; the next attack crits.', hit(g) { if (!(g.p.stealthT > 0)) stealth(g, 1.2); } },
  'RANGER:FIRE>EARTH':  { text: 'The blasts hurl foes away from you and stun 0.2s longer.', mod(d) { if (d.explode) { d.explode.stun = (d.explode.stun || 0) + 0.2; d.explode.push = (d.explode.push || 0) + 240; } } },
  'RANGER:FIRE>WIND':   { text: 'Fully resets your dash cooldown.', noPerk: true, cast(g) { g.p.dashCd = 0; } },
  'RANGER:WATER>WATER': { text: 'When the snare freezes foes, your next hit crits for ×1.8.', trap(g) { critNext(g, 1.8, 3); } },
  'RANGER:WATER>FIRE':  { text: 'The geyser forms a water column that blocks shots for 1.2s.', trap(g, t) { clearShots(g, t.x, t.y, 140); g.addZone('barrier', t.x, t.y, 110, 1.2); } },
  'RANGER:WATER>EARTH': { text: 'When it springs, the quicksand drags every foe nearby into its centre.', trap(g, t) { const R = (t.r || 130) * 1.5; for (const e of g.enemies) { if (e.dead || e.boss || e.type === 'DUMMY') continue; const d = dist(t.x, t.y, e.x, e.y); if (d < R + e.r && d > 8) { const k = Math.min(1, 0.75); e.x += (t.x - e.x) * k; e.y += (t.y - e.y) * k; g.world.collide(e, e.r); } } g.emit('whirl', { x: t.x, y: t.y, r: R, el: 'EARTH' }); } },
  'RANGER:WATER>WIND':  { text: 'The ice shards also shatter enemy shots.', shot(g, s) { if (s.kind === 'shard') clearShots(g, s.x, s.y, 14); } },
  'RANGER:EARTH>EARTH': { text: 'A second volley of arrows falls right after the first (60% damage).', cast(g, sk, c) { if (c.free) return; const [x, y] = g.aimTarget(sk, c.ax, c.ay); again(g, sk, x, y, sk.delay + sk.duration, 0.6); } },
  'RANGER:EARTH>FIRE':  { text: 'Burning foes killed by the rain explode (30 damage around them).', kill(g, e, sk) { if (e.burn > 0) { g.hitCircle(e.x, e.y, 80, { dmg: 30, burn: 1.5 }, sk); g.emit('boom', { x: e.x, y: e.y, r: 80, el: 'FIRE' }); } } },
  'RANGER:EARTH>WATER': { text: 'The hail destroys enemy shots in the area.', cast(g, sk, c) { const [x, y] = g.aimTarget(sk, c.ax, c.ay); g.addZone('ward', x, y, sk.area, sk.delay + sk.duration + 0.3); }, zone(g, z) { if (z.kind === 'ward') clearShots(g, z.x, z.y, z.r); } },
  'RANGER:EARTH>WIND':  { text: 'Three boulders stay behind as cover for 3s.', cast(g, sk, c) { const [x, y] = g.aimTarget(sk, c.ax, c.ay); g.pend(sk.delay + sk.duration, () => stones(g, x, y, sk.area * 0.55, 3, 3)); } },
  'RANGER:WIND>WIND':   { text: 'One extra tumble (each one fires arrows).', mod(d) { d.rolls = (d.rolls || 1) + 1; } },
  'RANGER:WIND>FIRE':   { text: 'Leaves a flame decoy that lures foes for 1.2s, then explodes.', cast(g, sk, c) { lure(g, c.ox, c.oy, 1.2); g.pend(1.2, () => { g.hitCircle(c.ox, c.oy, 110, { dmg: 34, burn: 2.5 }, sk); g.emit('boom', { x: c.ox, y: c.oy, r: 110, el: 'FIRE' }); }); } },
  'RANGER:WIND>WATER':  { text: 'Vanish for 2.5s; your next attack crits.', cast(g) { stealth(g, 2.5); } },
  'RANGER:WIND>EARTH':  { text: 'The stone wall lasts 7s and you gain 20 shield.', mod(d) { if (d.wallOrigin) d.wallOrigin = { ...d.wallOrigin, life: 7 }; }, cast(g) { shield(g, 20, 4); } },
  // ===== MAGE =====
  'MAGE:FIRE>FIRE':     { text: 'The six embers home in on nearby foes.', shot(g, s) { if (s.kind !== 'shard') return; let b = null, bd = 260; for (const e of g.enemies) if (!e.dead && e.type !== 'DUMMY') { const d = dist(s.x, s.y, e.x, e.y); if (d < bd) { bd = d; b = e; } } if (b) { const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(b.y - s.y, b.x - s.x), k = 0.18; s.vx += (Math.cos(a) * sp - s.vx) * k; s.vy += (Math.sin(a) * sp - s.vy) * k; s.a = Math.atan2(s.vy, s.vx); } } },
  'MAGE:FIRE>WATER':    { text: 'The steam cloud drifts toward the nearest foes, and foes in it take 25% more damage.', shotEnd(g, s) { g.pend(0.02, () => { for (const z of g.zones) if (z.kind === 'steam' && !z.fsk && dist(z.x, z.y, s.x, s.y) < 40) z.fsk = s.sk; }); }, zone(g, z, dt) { if (z.kind !== 'steam') return; markIn(g, z, 1.25); let b = null, bd = 500; for (const e of g.enemies) if (!e.dead && e.type !== 'DUMMY') { const d = dist(z.x, z.y, e.x, e.y); if (d < bd) { bd = d; b = e; } } if (b && bd > 20) { z.x += (b.x - z.x) / bd * 70 * dt; z.y += (b.y - z.y) / bd * 70 * dt; } } },
  'MAGE:FIRE>EARTH':    { text: 'The bomb bounces once: a second blast and a second lava pool further on.', shotEnd(g, s) { const E = s.sk && s.sk.explode; if (!E) return; const a = s.a ?? Math.atan2(s.vy || 0, s.vx || 1), x = s.x + Math.cos(a) * 130, y = s.y + Math.sin(a) * 130; g.pend(0.35, () => { if (g.world.blocked(x, y, 10)) return; g.hitCircle(x, y, E.radius, E, s.sk); g.emit('boom', { x, y, r: E.radius, el: 'FIRE' }); const L = s.sk.leave; if (L) g.addZone(L.kind, x, y, L.radius * 0.8, L.life); }); } },
  'MAGE:FIRE>WIND':     { text: 'The fire cyclone swallows enemy shots along its path.', shot(g, s) { if (s.kind === 'cyclone') clearShots(g, s.x, s.y, s.r); } },
  'MAGE:WATER>WATER':   { text: 'Foes that die frozen shatter, damaging and chilling those nearby.', kill(g, e, sk) { if (e.freeze > 0 || e.frozeHit) { g.hitCircle(e.x, e.y, 95, { dmg: 32, freeze: 0.6 }, sk); g.emit('slam', { x: e.x, y: e.y, r: 95, el: 'WATER' }); } } },
  'MAGE:WATER>FIRE':    { text: 'The beam scorches the ground: a burning line that lasts 2s.', cast(g, sk, c) { const L = sk.length || 500; for (let d = 60; d < L; d += 70) g.addZone('fire', c.ox + Math.cos(c.a) * d, c.oy + Math.sin(c.a) * d, 34, 2); } },
  'MAGE:WATER>EARTH':   { text: 'The shattering crystal drops a shard: pick it up for 25 shield.', cast(g, sk, c) { g.dropAt('crystal', c.ox + Math.cos(c.a) * sk.length, c.oy + Math.sin(c.a) * sk.length); } },
  'MAGE:WATER>WIND':    { text: 'The recoil pushes you back a step, and the ray erases shots along its line.', cast(g, sk, c) { const p = g.p; p.vx -= Math.cos(c.a) * 520; p.vy -= Math.sin(c.a) * 520; const L = sk.length; for (const f of g.foes) { const rx = f.x - c.ox, ry = f.y - c.oy, al = rx * Math.cos(c.a) + ry * Math.sin(c.a), sd = Math.abs(-rx * Math.sin(c.a) + ry * Math.cos(c.a)); if (al > 0 && al < L && sd < sk.width / 2 + 10) { f.life = 0; f.landed = true; g.emit('block', { x: f.x, y: f.y }); } } } },
  'MAGE:EARTH>EARTH':   { text: 'Four stone pillars rise around the crater as cover for 4s.', cast(g, sk, c) { const [x, y] = g.aimTarget(sk, c.ax, c.ay); g.pend(sk.delay + 0.05, () => stones(g, x, y, sk.radius + 30, 4, 4)); } },
  'MAGE:EARTH>FIRE':    { text: 'Three extra meteors aim straight at foes near the target.', cast(g, sk, c) { const [x, y] = g.aimTarget(sk, c.ax, c.ay), R = (sk.area || 150) + 160; const T = g.enemies.filter(e => !e.dead && e.type !== 'DUMMY' && dist(x, y, e.x, e.y) < R).sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y)).slice(0, 3);
    T.forEach((e, i) => { const tx = e.x, ty = e.y; g.pend((sk.delay || 0.6) + i * 0.15, () => { g.hitCircle(tx, ty, sk.radius || 72, { dmg: sk.dmg, burn: sk.burn || 2 }, sk); g.emit('boom', { x: tx, y: ty, r: sk.radius || 72, el: 'FIRE' }); }); }); } },
  'MAGE:EARTH>WATER':   { text: 'Foes it freezes take 30% more damage while frozen.', hit(g, e, sk) { if (!e.boss) vuln(e, 1.3, (sk.freeze || 2) + 0.2); } },
  'MAGE:EARTH>WIND':    { text: 'The well drags enemy shots in and swallows them.', zone(g, z) { if (z.kind === 'well') clearShots(g, z.x, z.y, z.r); } },
  'MAGE:WIND>WIND':     { text: 'Recast it once for free within 2s.', cast(g, sk, c) { if (!c.free) { g.p.freeCast = sk.key; g.p.freeCastT = 2; } } },
  'MAGE:WIND>FIRE':     { text: 'The afterimage explodes in flames when the lure ends.', cast(g, sk, c) { g.pend(1.2, () => { g.hitCircle(c.ox, c.oy, 120, { dmg: 36, burn: 2.5 }, sk); g.emit('boom', { x: c.ox, y: c.oy, r: 120, el: 'FIRE' }); }); } },
  'MAGE:WIND>WATER':    { text: 'Invulnerable for 0.8s on arrival.', inv: 0.8 },
  'MAGE:WIND>EARTH':    { text: 'A ring of stones rises where you land (2s cover).', cast(g) { stones(g, g.p.x, g.p.y, 95, 7, 2); } }
};

// ---------- 12 chiêu ghép 3: bản rèn (cơ chế nằm trong ults.js, nhánh sk.forged) ----------
export const TRI_UP = {
  meteorblade: { text: 'Four leaps instead of three; the last is a giant meteor (radius 220). Invulnerable for the whole chain.', mod(d) { d.slam.dmg = 84; } },
  monsoon:     { text: 'Seven slashes, and the finale erases enemy shots around you.', mod(d) { d.strike.dmg = 46; } },
  titan:       { text: 'GOLDEN BULWARK: 1.2s as an invulnerable gold-stone statue that stomps twice, then the giant takes 55% less damage.', mod(d) {  } },
  sunder:      { text: 'Spin 3.5s and the landing freezes foes for 0.8s; rocks soak and slow.', mod(d) { d.rock.dmg = 9; d.land.dmg = 43; d.land.freeze = 0.8; } },
  meteorarrow: { text: '9 meteors, and the giant arrow splits into three at the end.', mod(d) { d.meteor.dmg = 70; } },
  mirage:      { text: 'STEALTH for 3s and four mirages.', mod(d) { d.boom.dmg = 17; } },
  pentagram:   { text: 'The star detonates a second time 1.5s later; 2s root.', mod(d) { d.beam.dmg = 32; d.blast.dmg = 38; d.blast.root = 2; } },
  airstrike:   { text: 'Four bombing runs and a final giant boulder.', mod(d) { d.bomb.dmg = 52; } },
  solar:       { text: 'The sun burns for 3.5s, dragging longer, and its collapse stuns for 1s.', mod(d) { d.nova.dmg = 70; d.nova.stun = 1; } },
  abyss:       { text: 'The wave crashes back a second time.', mod(d) { d.crash.dmg = 36; } },
  comettrench: { text: 'Impact 130, trench 105; two smaller comets follow at ±40°; the wall lasts 5s.', mod(d) { d.impact.dmg = 130; d.trench.dmg = 105; d.wallT = 5; } },
  thunderhead: { text: 'The cloud lasts 6s and each bolt chains to one more foe.', mod(d) { d.bolt.dmg = 39; } }
};

// ---------- API ----------
const twistKey = d => d && d.key && !d.ult ? d.key : null;
FORM_OF.AXIOM = { FIRE: 'cube', WATER: 'pane', EARTH: 'pillar', WIND: 'fold' };
export function hasForgeUp(d) { if (!d) return false; if (d.ult) return !!TRI_UP[d.ult]; return !!T[d.key]; }
export function forgeInfo(cls, d) {
  if (!d) return null;
  if (d.ult) return TRI_UP[d.ult] ? { kind: 'tri', text: TRI_UP[d.ult].text } : null;
  const t = T[d.key], form = FORM_OF[cls][d.combo ? d.combo[0] : d.els[0]]; if (!t) return null;
  return { kind: 'skill', perk: t.noPerk ? null : PERK[form].text, twist: t.text, form };
}
// nhân bản định nghĩa chiêu thành bản rèn (trước khi áp chỉ số): +15% sát thương, tham số riêng, cờ forge
const eachDmg = (o, f) => { if (!o || typeof o !== 'object' || Array.isArray(o)) return; if (typeof o.dmg === 'number') o.dmg *= f; for (const v of Object.values(o)) eachDmg(v, f); };
export function forgeDef(cls, d) {
  const o = JSON.parse(JSON.stringify(d));
  if (o.ult) { const U = TRI_UP[o.ult]; if (U) U.mod(o); o.forged = true; }
  else { const t = T[o.key]; if (!t) return d; if (t.mod) t.mod(o); eachDmg(o, 1.15); o.forged = true; o.forge = { k: o.key, form: FORM_OF[cls][o.combo[0]] }; }
  o.name = 'Forged ' + o.name; o.key = o.key; return o;
}
const tw = sk => sk && sk.forge ? T[sk.forge.k] : null;
const pk = sk => { const t = tw(sk); return t && !t.noPerk ? PERK[sk.forge.form] : null; };
const call = (sk, name, ...a) => { const P = pk(sk), t = tw(sk); if (P && P[name]) P[name](...a, t); if (t && t[name]) t[name](...a); };
// gọi sau khi chiêu được tung. c = { ox, oy, ax, ay, a, free }
export function onCast(g, sk, c) { if (!sk.forge) return; const P = pk(sk), t = tw(sk); if (P && P.cast) P.cast(g, sk, c, t); if (t.cast) t.cast(g, sk, c); g.emit('forgeProc', { x: g.p.x, y: g.p.y }); }
export function onHit(g, e, sk) { if (sk && sk.forge) call(sk, 'hit', g, e, sk); }
export function onTrap(g, t) { if (t.sk && t.sk.forge) call(t.sk, 'trap', g, t); }
export function onKill(g, e, sk) { if (sk && sk.forge) call(sk, 'kill', g, e, sk); }
export function onDashEnd(g, sk) { if (sk && sk.forge) call(sk, 'dashEnd', g, sk); }
export function onZone(g, z, dt, inside) { const t = z.fsk && tw(z.fsk); if (t && t.zone) t.zone(g, z, dt, inside, z.fsk); }
export function onShot(g, s) { const t = tw(s.sk); if (t && t.shot) t.shot(g, s); }
export function onShotEnd(g, s) { const t = tw(s.sk); if (t && t.shotEnd) t.shotEnd(g, s); }
export const FORGE_KEYS = Object.keys(T);
