// Cấp tướng (mua bằng gem, ngoài ván): mỗi tướng cấp 1–MAX_LEVEL. Thuần dữ liệu: mô phỏng và giao diện dùng chung.
// Không truyền cấp (test, bot, Test Lab, trailer, demo hướng dẫn) = mở đủ mọi thứ, không cộng chỉ số.
export const MAX_LEVEL = 15;
export const STEP = 0.03;                       // mỗi mốc chỉ số +3%
export const levelCost = lv => 40 + 18 * (lv - 1);   // giá từ cấp lv lên lv + 1 (tổng 1 → 15 khoảng 2.200 gem)
export const clampLevel = v => Math.max(1, Math.min(MAX_LEVEL, Math.floor(+v) || 1));
export const INNATE_LV = 6;
export const FORGE_LEVEL = { el: 3, duo: 10, inf: 10, tri: 15 };
export const POTION_LV = 8, REROLL_LV = 12;

export const INNATE = {
  KNIGHT: { name: 'Shockwave Sweep', text: 'A full charge releases a shockwave all around you.', icon: 'swords', art: 'shockwave' },
  RANGER: { name: 'Focus', text: 'Time slows while you draw a charged shot.', icon: 'hourglass', art: 'focuseye' },
  MAGE: { name: 'Storm Orb', text: 'Charged orbs refill energy on hit; a full charge chains lightning.', icon: 'bolt', art: 'stormorb' },
  AXIOM: { name: 'Axiom', text: '', icon: 'star', art: 'star' }
};
// đường cấp: mỗi cấp một phần thưởng
export const TRACK = [
  { lv: 1, kind: 'start', title: 'Recruit', icon: 'play' },
  { lv: 2, kind: 'hp', title: '+3% max HP', icon: 'heart' },
  { lv: 3, kind: 'forge', title: 'Forge single skills', icon: 'anvil' },
  { lv: 4, kind: 'dmg', title: '+3% damage', icon: 'swords', unlocks: { upgrade: 'Momentum', relics: ['Ember Stride', 'Frost Sigil'] } },
  { lv: 5, kind: 'hp', title: '+3% max HP', icon: 'heart' },
  { lv: 6, kind: 'innate', title: 'Signature ability', icon: 'sparkle' },
  { lv: 7, kind: 'dmg', title: '+3% damage', icon: 'swords', unlocks: { upgrade: 'Titan Breaker', relics: ['Executioner', 'Thorn Mail'] } },
  { lv: 8, kind: 'potion', title: 'Start with a potion', icon: 'potionHp' },
  { lv: 9, kind: 'hp', title: '+3% max HP', icon: 'heart' },
  { lv: 10, kind: 'forge', title: 'Forge two-element skills', icon: 'anvil' },
  { lv: 11, kind: 'dmg', title: '+3% damage', icon: 'swords', unlocks: { upgrade: 'Second Wind', relics: ['Prism Core', 'Storm Battery'] } },
  { lv: 12, kind: 'reroll', title: '+1 free reroll', icon: 'dice' },
  { lv: 13, kind: 'hp', title: '+3% max HP', icon: 'heart' },
  { lv: 14, kind: 'dmg', title: '+3% damage', icon: 'swords', unlocks: { upgrade: 'Resonant Bond', relics: ['Bounty Hunter', 'Phoenix Feather'] } },
  { lv: 15, kind: 'forge', title: 'Forge ultimates · Master', icon: 'trophy' }
];
// đường cấp: chỉ lộ REVEAL_AHEAD cấp phía trước, xa hơn bị che; mốc lớn (nhận việc, rèn, nội tại) vẽ huy chương to
export const REVEAL_AHEAD = 4;
export const revealed = (level, node) => node <= level + REVEAL_AHEAD;
export const isKeystone = t => t.kind === 'start' || t.kind === 'forge' || t.kind === 'innate';
const count = (lv, kind) => TRACK.filter(t => t.kind === kind && t.lv <= lv).length;
export function heroPerks(level) {
  if (level === undefined || level === null) return { level: MAX_LEVEL, innate: true, hp: 0, dmg: 0, potion: false, reroll: false };
  const lv = clampLevel(level);
  return { level: lv, innate: lv >= INNATE_LV, hp: +(count(lv, 'hp') * STEP).toFixed(2), dmg: +(count(lv, 'dmg') * STEP).toFixed(2), potion: lv >= POTION_LV, reroll: lv >= REROLL_LV };
}
