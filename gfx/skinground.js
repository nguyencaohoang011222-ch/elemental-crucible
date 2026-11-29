// Hiệu ứng mặt đất theo SKIN: vùng lửa/đầm/hơi nước, ô mặt đất (lửa, nước, đá vụn…), vòng báo trước của chiêu
// và các cục đất lồi do chiêu của người chơi tạo ra được nhuộm sang bảng màu của skin (giữ nguyên sáng tối),
// còn đất lồi thì dùng vật liệu riêng của từng chủ đề (đá phủ tuyết, khối băng, đá đen ám lửa…).
import { THEMES, covers } from './skinfx.js';

// skin của người chơi có đổi hiệu ứng cho loại chiêu đã tạo ra vật này không (fx = 'single' | 'duo' | 'ult')
export function groundTheme(sim, fx) {
  const sk = sim && sim.p && sim.p.skinFx; if (!fx || !sk || !covers(sk, fx)) return null;
  return THEMES[sk.theme] ? sk.theme : null;
}
export const groundPal = theme => THEMES[theme].pal;

// ---------- nhuộm màu theo độ sáng ----------
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const PALRGB = new Map();
// dải nhuộm: tối → giữa → sáng → sáng pha trắng (không dùng màu nhấn thứ 4 cho vùng sáng nhất: hơi nước trắng không biến thành vàng)
const palRgb = pal => { const k = pal.join(); let v = PALRGB.get(k); if (!v) { const s3 = hex(pal[2]); PALRGB.set(k, v = [hex(pal[0]), hex(pal[1]), s3, s3.map(q => Math.round(q + (255 - q) * 0.65))]); } return v; };
const TINT = new Map();
// màu mặc định → màu cùng độ sáng trên dải [tối, giữa, sáng, trắng] của skin; giữ độ trong suốt
export function tint(c, pal) {
  if (typeof c !== 'string') return c;
  const key = c + '|' + pal.join(); let v = TINT.get(key); if (v) return v;
  let r, g, b, a = 1, m;
  if (c[0] === '#' && c.length === 7) [r, g, b] = hex(c);
  else if ((m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] === undefined ? 1 : +m[4]; }
  else { TINT.set(key, c); return c; }
  const L = Math.min(1, (0.3 * r + 0.59 * g + 0.11 * b) / 255 * 1.08), P = palRgb(pal), f = L * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i;
  const o = P[i].map((q, n) => Math.round(q + (P[i + 1][n] - q) * k));
  v = a < 1 ? 'rgba(' + o.join(',') + ',' + a + ')' : '#' + o.map(q => q.toString(16).padStart(2, '0')).join('');
  TINT.set(key, v); return v;
}
// bọc canvas: mọi màu tô / nét được nhuộm theo bảng màu skin (dùng cho vùng hiệu ứng, vòng báo, tường)
const WRAP = new WeakMap();
export function tintCtx(ctx, pal) {
  let byPal = WRAP.get(ctx); if (!byPal) WRAP.set(ctx, byPal = new Map());
  const k = pal.join(); let w = byPal.get(k); if (w) return w;
  w = new Proxy(ctx, {
    get(t, p) { const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; },
    set(t, p, v) { t[p] = p === 'fillStyle' || p === 'strokeStyle' ? tint(v, pal) : v; return true; }
  });
  byPal.set(k, w); return w;
}

// ---------- vật liệu đất lồi theo chủ đề skin: đá [4 tông], mặt trên [3 tông | null], mảnh nhọn [4 tông] ----------
export const SKIN_EARTH = {
  radiant: { rock: ['#4a3a20', '#8a6a34', '#c8a050', '#f0d890'], cap: ['#c8983a', '#ffe27a', '#ffffff'], shard: ['#8a6a20', '#c8983a', '#ffe27a', '#ffffff'] },
  abyss: { rock: ['#0a0614', '#1e1236', '#34205a', '#5a3a8a'], cap: ['#6a3ab0', '#a87aff', '#e8d8ff'], shard: ['#1e1236', '#3a1a6a', '#a87aff', '#e8d8ff'] },
  dragonfire: { rock: ['#100806', '#2a1410', '#46221a', '#6a3424'], cap: ['#c8301a', '#ff8a2a', '#ffe08a'], shard: ['#2a0804', '#7a1c10', '#ff8a2a', '#ffe08a'] },
  frost: { rock: ['#2a4a6a', '#5a8ab8', '#a8d4f0', '#e8f8ff'], cap: ['#cfe8f8', '#eef8ff', '#ffffff'], shard: ['#3a74a0', '#6cb4e0', '#a8e0ff', '#eaffff'], snow: true },
  shadow: { rock: ['#06060c', '#16162a', '#26263e', '#3a3a5a'], cap: ['#5a3aa8', '#9a6aff', '#e0d0ff'], shard: ['#16162a', '#3a2a6a', '#9a6aff', '#e0d0ff'] },
  starlight: { rock: ['#0e1a3a', '#1e3260', '#34528a', '#5a7ab8'], cap: ['#8ac8ff', '#d0ecff', '#ffffff'], shard: ['#1e3260', '#3a6aa8', '#8ac8ff', '#ffffff'] },
  inferno: { rock: ['#120806', '#2c1610', '#48261a', '#6a3a26'], cap: ['#a02a0c', '#ff6a1e', '#ffc04a'], shard: ['#3a0a04', '#c83a14', '#ff7a2a', '#ffd84a'] },
  void: { rock: ['#02020a', '#121030', '#22204a', '#3a3870'], cap: ['#3a8ab0', '#7fe0ff', '#e0f8ff'], shard: ['#121030', '#2a2050', '#7fe0ff', '#e0f8ff'] },
  celestial: { rock: ['#5a5070', '#9a92b0', '#d8d4e8', '#ffffff'], cap: ['#c89a2a', '#ffd84a', '#fff2a0'], shard: ['#2a0e5a', '#ffb81a', '#fff2a0', '#ffffff'] },
  storm: { rock: ['#14122a', '#2a2a4a', '#44446a', '#64648e'], cap: ['#3a6ad0', '#7fe0ff', '#ffe27a'], shard: ['#1c2a5a', '#3a6ad0', '#7fe0ff', '#ffe27a'] },
  magma: { rock: ['#100a08', '#2a1c14', '#46302a', '#5a3a2a'], cap: ['#a02a0c', '#ff6a1e', '#ffd36b'], shard: ['#1c0e08', '#5a3a2a', '#ff6a1e', '#ffd36b'] },
  glacier: { rock: ['#1e2a3a', '#3a4e66', '#5a7490', '#8aa4c0'], cap: ['#c8e4f4', '#eef8ff', '#ffffff'], shard: ['#2f7ac8', '#6cb4e0', '#c8f4ff', '#ffffff'], snow: true },
  spore: { rock: ['#14200a', '#2a3a16', '#3e5424', '#5a7034'], cap: ['#7a2ab0', '#b45ae8', '#c8ff6a'], shard: ['#3a1a50', '#7a2ab0', '#3ad0e0', '#c8ff6a'] },
  wyrm: { rock: ['#100606', '#2a1210', '#461e18', '#6a2e22'], cap: ['#9a2e1c', '#ff7a2a', '#ffe27a'], shard: ['#24080a', '#9a2e1c', '#ff7a2a', '#ffe27a'] },
  tempest: { rock: ['#1a1030', '#2e2050', '#463478', '#6a4aa8'], cap: ['#6a4aa8', '#a8f0ff', '#ffe27a'], shard: ['#2e2050', '#6a4aa8', '#a8f0ff', '#ffe27a'] }
};
