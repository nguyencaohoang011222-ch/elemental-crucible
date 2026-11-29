// Hiệu ứng LƯỚT (mua trong Shop): chỉ hiện khi lướt. Mỗi loại có cảnh riêng: bùng lúc bắt đầu, vệt trong lúc lướt, kết khi dừng.
// Vẽ bằng ô pixel vuông, gom theo màu (một path mỗi màu). Dùng chung cho trận đấu (toạ độ thế giới) và khung xem trước ở Shop (s = tỉ lệ).
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- bộ vẽ gom màu ----------
function batch() { const m = new Map(); return { sq(x, y, z, c, a = 1) { const k = c + '|' + Math.round(a * 10); let L = m.get(k); if (!L) m.set(k, L = []); L.push(x, y, z); }, flush(ctx) { for (const [k, L] of m) { const [c, a] = k.split('|'); ctx.globalAlpha = +a / 10; ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < L.length; i += 3) ctx.rect(Math.round(L[i] - L[i + 2] / 2), Math.round(L[i + 1] - L[i + 2] / 2), L[i + 2], L[i + 2]); ctx.fill(); } ctx.globalAlpha = 1; } }; }

const PAL = {
  flame: ['#3a0c06', '#c8301a', '#ff8a2a', '#ffd36b', '#fff4c0'],
  stars: ['#3a2a7a', '#8a6aff', '#7fe0ff', '#ffe27a', '#ffffff'],
  leaves: ['#1e4a1a', '#3e7a2a', '#6aa84c', '#a8e070', '#e8ffc0'],
  crown: ['#1a3a6a', '#3a8ad0', '#7fe0ff', '#ffe27a', '#ffffff']
};

// một bộ hiệu ứng: list các phần tử đang sống
export function dashSet() { return { list: [], prev: null, start: null, id: '' }; }

// gọi mỗi khung: id = loại hiệu ứng ('' = không có), dashing / x / y / dx / dy của nhân vật, c = 2 màu dự phòng (hiệu ứng độc quyền)
export function dashFrame(S, id, dashing, x, y, dx, dy, dt, c) {
  const P = PAL[id], L = S.list;
  if (id && dashing && !S.prev) { S.start = { x, y }; begin(L, id, P, x, y, dx, dy, c); }
  if (id && dashing) trail(L, id, P, x, y, dx, dy, dt, c);
  if (id && !dashing && S.prev && S.start) finish(L, id, P, S.start, x, y, dx, dy, c);
  S.prev = dashing;
  for (const e of L) { e.t += dt; if (e.vx !== undefined) { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += (e.g || 0) * dt; e.vx *= Math.exp(-(e.drag || 0) * dt); } }
  S.list = L.filter(e => e.t < e.T);
}

function begin(L, id, P, x, y, dx, dy, c) {
  if (id === 'flame') { L.push({ k: 'puff', x, y, t: 0, T: 0.35, P }); for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), v = rnd(60, 170); L.push({ k: 'ember', x, y: y - 6, vx: Math.cos(a) * v - dx * 40, vy: Math.sin(a) * v * 0.6 - 60, g: -40, drag: 3, t: 0, T: rnd(0.35, 0.7), c: P[2 + (i % 3)] }); } }
  else if (id === 'stars') { L.push({ k: 'star4', x, y: y - 14, t: 0, T: 0.45, r: 22, P }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; L.push({ k: 'speck', x, y: y - 12, vx: Math.cos(a) * 140, vy: Math.sin(a) * 90, drag: 5, t: 0, T: 0.5, c: P[2 + (i % 3)] }); } }
  else if (id === 'leaves') { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; L.push({ k: 'leaf', x, y: y - 8, vx: Math.cos(a) * 150 - dx * 60, vy: Math.sin(a) * 90 - 30, g: 70, drag: 2.5, t: 0, T: rnd(0.7, 1.1), sw: rnd(0, TAU), c: i % 3 }); } L.push({ k: 'gust', x, y: y - 6, t: 0, T: 0.35, a: Math.atan2(dy, dx), P }); }
  else if (id === 'crown') { L.push({ k: 'flash', x, y: y - 10, t: 0, T: 0.18, P }); for (let i = 0; i < 8; i++) { const a = rnd(0, TAU); L.push({ k: 'speck', x, y: y - 10, vx: Math.cos(a) * 160, vy: Math.sin(a) * 110, drag: 6, t: 0, T: 0.3, c: i & 1 ? P[3] : P[4] }); } }
  else if (c) for (let i = 0; i < 8; i++) { const a = rnd(0, TAU); L.push({ k: 'speck', x, y: y - 10, vx: Math.cos(a) * 120, vy: Math.sin(a) * 80, drag: 5, t: 0, T: 0.4, c: c[i % 2] }); }
}
function trail(L, id, P, x, y, dx, dy, dt, c) {
  if (id === 'flame') { L.push({ k: 'tongue', x: x + rnd(-6, 6), y: y + rnd(-3, 5), t: 0, T: rnd(0.55, 0.85), h: rnd(4, 7), P }); if (Math.random() < 0.6) L.push({ k: 'ember', x: x + rnd(-8, 8), y: y - rnd(4, 14), vx: -dx * 40 + rnd(-20, 20), vy: -rnd(40, 90), g: -20, drag: 1.5, t: 0, T: rnd(0.4, 0.8), c: P[3 + (Math.random() < 0.3 ? 1 : 0)] }); }
  else if (id === 'stars') { for (let i = 0; i < 2; i++) L.push({ k: 'speck', x: x + rnd(-10, 10), y: y - rnd(2, 26), vx: -dx * 30, vy: rnd(-10, 10), drag: 2, t: 0, T: rnd(0.4, 0.8), c: P[1 + Math.floor(Math.random() * 4)], tw: true }); if (Math.random() < 0.35) L.push({ k: 'star4', x: x + rnd(-8, 8), y: y - rnd(6, 24), t: 0, T: 0.45, r: rnd(7, 11), P }); }
  else if (id === 'leaves') { if (Math.random() < 0.8) L.push({ k: 'leaf', x: x + rnd(-8, 8), y: y - rnd(4, 18), vx: -dx * 90 + rnd(-30, 30), vy: -dy * 60 - rnd(10, 50), g: 60, drag: 2.2, t: 0, T: rnd(0.7, 1.2), sw: rnd(0, TAU), c: Math.floor(rnd(0, 3)) }); L.push({ k: 'wind', x, y: y - 8 + rnd(-8, 8), t: 0, T: 0.25, a: Math.atan2(dy, dx), P }); }
  else if (id === 'crown') { if (Math.random() < 0.7) L.push({ k: 'crackle', x: x + rnd(-10, 10), y: y - rnd(0, 24), t: 0, T: 0.12, P, seed: Math.random() * 9 }); }
  else if (c) L.push({ k: 'speck', x: x + rnd(-8, 8), y: y - rnd(2, 20), vx: -dx * 40, vy: -20, drag: 2, t: 0, T: 0.5, c: c[Math.floor(Math.random() * 2)] });
}
function finish(L, id, P, s, x, y, dx, dy) {
  if (id === 'crown') { L.push({ k: 'bolt', x0: s.x, y0: s.y - 12, x1: x, y1: y - 12, t: 0, T: 0.45, P, seed: Math.random() * 99 }); L.push({ k: 'flash', x, y: y - 10, t: 0, T: 0.2, P }); }
  else if (id === 'stars') L.push({ k: 'star4', x, y: y - 14, t: 0, T: 0.4, r: 16, P });
  else if (id === 'flame') for (let i = 0; i < 6; i++) L.push({ k: 'tongue', x: x + rnd(-12, 12), y: y + rnd(-4, 6), t: 0, T: rnd(0.4, 0.6), h: rnd(5, 8), P });
  else if (id === 'leaves') L.push({ k: 'gust', x, y: y - 6, t: 0, T: 0.3, a: Math.atan2(dy, dx) + Math.PI, P });
}

// vẽ: ctx ở toạ độ thế giới (hoặc toạ độ khung xem trước); u = cỡ một ô pixel (thế giới: 3)
export function dashDraw(ctx, S, u = 3) {
  if (!S.list.length) return;
  const B = batch(), q = (x, y, c, a = 1, n = 1) => B.sq(x, y, u * n, c, a);
  for (const e of S.list) {
    const k = e.t / e.T, fade = 1 - k, P = e.P;
    switch (e.k) {
      case 'ember': q(e.x, e.y, e.c, fade); break;
      case 'speck': { const tw = e.tw ? (Math.sin(e.t * 30 + e.x) > 0 ? 1 : 0.4) : 1; q(e.x, e.y, e.c, fade * tw); break; }
      case 'tongue': { const h = Math.max(1, Math.round(e.h * (1 - k * 0.7))), fl = Math.sin(e.t * 26 + e.x) > 0 ? 1 : 0;   // ngọn lửa đứng: chân đỏ sẫm, giữa cam, đỉnh vàng, chập chờn
        for (let i = 0; i < h; i++) { const c = i === 0 ? P[1] : i < h * 0.45 ? P[2] : i < h - 1 ? P[3] : P[4], w = i < h * 0.4 ? 3 : i < h - 1 ? 2 : 1; for (let j = 0; j < w; j++) q(e.x + (j - (w - 1) / 2) * u + (i > 2 ? (fl ? u : -u) * (i % 2) * 0.5 : 0), e.y - i * u, c, fade); }
        q(e.x, e.y + u, P[0], fade * 0.6, 2); break; }
      case 'puff': { const r = 8 + k * 26; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; q(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.5, i & 1 ? P[2] : P[3], fade); } break; }
      case 'star4': { const r = e.r * (k < 0.3 ? k / 0.3 : 1 - (k - 0.3) * 0.6), n = Math.max(1, Math.round(r / u));   // sao 4 cánh: tâm trắng, cánh dài nhọn
        q(e.x, e.y, P[4], fade, 2); for (let i = 1; i <= n; i++) { const c = i < n * 0.4 ? P[4] : i < n * 0.75 ? P[3] : P[2]; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q(e.x + ax * i * u, e.y + ay * i * u, c, fade); }
        if (n > 3) for (const [ax, ay] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) q(e.x + ax * u, e.y + ay * u, P[3], fade); break; }
      case 'leaf': { const sw = Math.sin(e.t * 9 + e.sw), cs = [['#3e7a2a', '#6aa84c'], ['#5a8a2a', '#a8e070'], ['#7a6a1e', '#d8c04a']][e.c], x = e.x + sw * 6, y = e.y;   // lá rơi lật hai mặt, lắc lư
        q(x, y, cs[1], fade); q(x + (sw > 0 ? u : -u), y - u, cs[sw > 0 ? 0 : 1], fade); q(x - (sw > 0 ? u : -u), y + u, cs[0], fade); break; }
      case 'gust': case 'wind': { const L = e.k === 'gust' ? 34 : 18, ca = Math.cos(e.a), sa = Math.sin(e.a), n = Math.round(L / u);   // vệt gió cong màu lá non
        for (let i = 0; i < n; i++) { const tt = i / n, off = Math.sin(tt * Math.PI) * (e.k === 'gust' ? 8 : 4); if ((i + Math.floor(e.t * 40)) % 3 === 0) continue; q(e.x - ca * (tt * L - L * k) - sa * off, e.y - sa * (tt * L - L * k) + ca * off, e.P[3], fade * 0.8); } break; }
      case 'flash': { const r = 6 + k * 18; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; q(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.7, i & 1 ? P[4] : P[3], fade); } q(e.x, e.y, P[4], fade, 3); break; }
      case 'crackle': { let x = e.x, y = e.y; for (let i = 0; i < 4; i++) { q(x, y, i & 1 ? P[2] : P[4], fade); x += u * (Math.sin(e.seed + i * 2.1) > 0 ? 1 : -1); y += u; } break; }
      case 'bolt': { const dx = e.x1 - e.x0, dy = e.y1 - e.y0, Ls = Math.hypot(dx, dy), n = Math.max(6, Math.round(Ls / 14)), nx = -dy / (Ls || 1), ny = dx / (Ls || 1), fl = Math.floor(e.t * 30);   // tia sét gấp khúc nối điểm đầu và điểm cuối cú lướt
        let px = e.x0, py = e.y0; for (let i = 1; i <= n; i++) { const tt = i / n, j = i === n ? 0 : Math.sin(e.seed + i * 3.7 + fl) * 9, x = e.x0 + dx * tt + nx * j, y = e.y0 + dy * tt + ny * j, m = Math.max(1, Math.round(Math.hypot(x - px, y - py) / u));
          for (let s = 0; s < m; s++) { const X = px + (x - px) * s / m, Y = py + (y - py) * s / m; q(X, Y, P[1], fade * 0.7, 3); q(X, Y, P[2], fade, 2); q(X, Y, P[4], fade); } px = x; py = y; }
        break; }
    }
  }
  B.flush(ctx);
}
