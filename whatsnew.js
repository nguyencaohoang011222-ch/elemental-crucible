// Bảng thông báo cập nhật cho người chơi ("What's New"). Mỗi bản phát hành (tất cả những gì sắp push) là MỘT mục ở đầu RELEASES.
// Mở từ nút ở màn hình chính; tự bật một lần cho mỗi bản mới (PR.P.news giữ id bản đã xem).
// Chữ cho người chơi bằng tiếng Anh, không emoji (icon pixel). Con số lấy từ hằng số trong game khi được để khỏi lệch.
import * as PR from './profile.js';
import { renderPixelIcon as PXI } from './gfx/pixelIcons.js';
import { ULT_TABLE, KITS } from './kits.js';
import { CD } from './game.js';
import { BOSSWIN } from './boss.js';
import { ENVDOT } from './env.js';
import { FORGE_COST, FORGE_NEED } from './forge.js';
import { POWER } from './upgrades.js';
import { BALANCE } from './whatsnew-balance.js';
import { MAX_LEVEL, INNATE_LV, FORGE_LEVEL } from './heroes.js';

const $ = id => document.getElementById(id);
const pct = v => Math.round(v * 100) + '%';

// card: [icon, tiêu đề, mô tả, trước?, sau?, loại: buff | nerf | new | fix]
const C = (icon, title, text, from, to, kind = 'new') => ({ icon, title, text, from, to, kind });

export const RELEASES = [{
  id: '0.2', name: 'The Titan Update', date: 'November 2026',
  lead: 'Titans must be fought, not locked down. Power grows slower, healing is rare, and every skill now has a clear job.',
  tabs: [
    { id: 'heroes', name: 'Heroes', icon: 'star', cards: [
      C('star', 'Hero levels', 'Level each hero from 1 to ' + MAX_LEVEL + ' with gems: press Upgrade on its card when starting a run.', null, 'Everyone starts at 1', 'new'),
      C('sparkle', 'Signature abilities', 'Knight shockwave, Ranger slow motion and Mage storm orb now unlock at level ' + INNATE_LV + '.', 'Free', 'Level ' + INNATE_LV, 'nerf'),
      C('anvil', 'Forging unlocks', 'Single skills at level ' + FORGE_LEVEL.el + ', two elements at ' + FORGE_LEVEL.duo + ', ultimates at ' + FORGE_LEVEL.tri + '.', null, 'By level', 'nerf'),
      C('heart', 'Stat steps', 'A maxed hero has +12% health and damage, a starting potion and an extra reroll.', null, '+12%', 'buff'),
      C('gem', 'More gems', '1 gem per stage, and a one-time reward the first time each hero reaches stage ' + PR.ECON.milestones.join(', ') + '.', '1 per 3 stages', '1 per stage', 'buff'),
      C('trophy', 'Veteran gift', 'Players who already won runs receive ' + PR.ECON.heroGiftPerWin + ' gems per win, once.', null, 'Up to ' + PR.ECON.heroGiftMax, 'buff'),
      C('wrench', 'Test Lab unlock', 'The Test Lab opens after you win a run.', 'Open to all', 'Win first', 'nerf')
    ] },
    { id: 'boss', name: 'Titans', icon: 'skull', cards: [
      C('shield', 'Armor while casting', 'A titan in the middle of a move takes less damage. Dodge first.', null, pct(1 - BOSSWIN.armor) + ' less', 'new'),
      C('swords', 'OPEN window', 'Right after a move the titan is exposed and flashes OPEN.', null, '+' + pct(BOSSWIN.open - 1) + ' damage', 'new'),
      C('lock', 'Immune to control', 'No stun, freeze, root, blind, slow, knockback, pull or slow motion works on a titan. Only the first titan still stuns itself by crashing into rock (Normal).', 'Staggers', 'Immune', 'nerf'),
      C('bolt', 'Brutal never rests', 'Brutal titans chain moves almost without pause and keep moving while they cast.', null, 'Nonstop', 'new'),
      C('heart', 'Tougher late titans', 'Health now grows with the stage, so a strong build still gets a real fight.', 'Seconds', 'About a minute or more', 'nerf'),
      C('shield', 'First titan eased', 'With healing gone, the Ashen Colossus now hits softer.', null, 'Less damage', 'buff'),
      C('flame', 'Ignivar breathes on the run', 'The dragon now lowers its head and charges while breathing a cone of fire, and its wings widen the reach of every dive.', 'Flame walls', 'Flame charge', 'new'),
      C('restart', 'Clean arena', 'Cracks, poison and lava left by a titan vanish when it falls. A Brutal bug that froze the first titan against rocks is fixed.', null, 'Fixed', 'fix')
    ] },
    { id: 'survive', name: 'Survival', icon: 'heart', cards: [
      C('potionHp', 'No more healing drops', 'Monsters, crates and titans no longer drop health. Buy potions from the smith.', 'Drops everywhere', 'Potions only', 'nerf'),
      C('lock', 'No more stat pickups', 'Breaking crates, chests and monsters never grants stats. Stats come from upgrade cards. Treasure chests hold more gold.', 'Stats from loot', 'Removed', 'nerf'),
      C('bag', 'New upgrade: Scavenger', 'Breaking crates and chests can drop a small heal.', null, '12 / 20 / 28%', 'new'),
      C('skull', 'Poison hurts by health', 'Poison drains a share of your max health each second, more on Brutal.', 'Flat', pct(ENVDOT.poison) + ' / s', 'nerf'),
      C('flame', 'Fire and lava', 'Fire and lava also take a share of your max health.', 'Flat', 'Lava ' + pct(ENVDOT.lava) + ' / s', 'nerf'),
      C('banner', 'Palace bleed', 'Falling chandeliers and assassins make you bleed: every hit hurts more for ' + ENVDOT.bleedT + ' s.', null, '+' + pct(ENVDOT.bleed) + ' damage taken', 'new'),
      C('heart', 'Healing relics', 'Vampire Bats, Blood Magic, the phoenix feather and the Knight swing heal were retuned.', null, 'Rebalanced', 'nerf')
    ] },
    { id: 'power', name: 'Upgrades', icon: 'star', cards: [
      C('sparkle', 'Bonuses add up', 'Damage bonuses now add instead of multiplying each other.', 'Up to x40', 'About x5', 'nerf'),
      C('bolt', 'Cost floor', 'Skill energy cost can no longer fall to a fraction of its value.', 'x0.24', 'Min x' + POWER.floor, 'nerf'),
      C('trophy', 'Ascension is limited', 'After ' + POWER.ascendMax + ' picks per run, Elemental Vigor (health and energy) is offered instead.', 'Unlimited', POWER.ascendMax + ' per run', 'nerf'),
      C('book', 'Percent or once', 'Upgrades you can take again add a percentage. Fixed bonuses like extra projectiles can be taken once.', null, 'Clearer', 'new'),
      C('hourglass', 'Longer cooldowns', 'Two- and three-element skills recharge much slower. Cost upgrades shorten cooldowns only partly.', 'Merge 3: 9 s', 'About ' + Math.round(20 * CD.scale * CD.tier[2]) + ' s', 'nerf')
    ] },
    { id: 'ult', name: 'Ultimates', icon: 'swords', extra: 'roles' },
    { id: 'skills', name: 'Skills', icon: 'flame', extra: 'balance' },
    { id: 'forge', name: 'Forge & Shop', icon: 'anvil', cards: [
      C('lock', 'No stat shop', 'The smith no longer sells stat upgrades. Spend gold on forging, relics and potions.', 'Buy stats', 'Removed', 'nerf'),
      C('anvil', 'Skill Mastery', 'Cast a skill to fill its mastery bar (under each skill slot and on the smith card). A full bar lets the smith forge it.', 'Gold only', 'Mastery', 'nerf'),
      C('coin', 'Single skill', FORGE_NEED.el.casts + ' casts.', null, FORGE_COST.el + ' gold', 'nerf'),
      C('coin', 'Two elements', FORGE_NEED.duo.casts + ' casts.', null, FORGE_COST.duo + ' gold', 'nerf'),
      C('coin', 'Infused skill', FORGE_NEED.inf.casts + ' casts.', null, FORGE_COST.inf + ' gold', 'nerf'),
      C('coin', 'Three elements', FORGE_NEED.tri.casts + ' casts and 1 shard.', null, FORGE_COST.tri + ' gold', 'nerf'),
      C('gem', 'Prestige skins', 'High-tier skins are far rarer purchases. Chests are the cheaper road.', 'Heroes 480', 'Heroes ' + PR.PRICE.heroes, 'nerf'),
      C('star', 'Dash effects reworked', 'Flame, Stardust and Leaf Dash now play only when you dash, each with its own burst, trail and finish. Crown Lightning links both ends of the dash with a bolt.', 'Walking sparkles', 'Real dash effects', 'new'),
      C('sparkle', 'Skins all the way down', 'Skinned skills now leave skinned ground: burning trails, puddles, warning rings and raised rock take the skin’s colours and materials (snowy stone, black basalt, mossy rock…).', null, 'Fixed', 'fix'),
      C('trophy', 'Boss shard alert', 'Picking up a boss skin shard shows a big announcement with your progress.', null, 'New', 'new'),
      C('gem', 'Shared gift codes', 'Gift codes from the developer work for everyone, even without signing in. Press Redeem code on the title screen.', null, 'New', 'new'),
      C('trophy', 'Fresh leaderboard', 'Each game version has its own ranking. v0.2 starts empty; old records stay on the v0.1 board.', null, 'New', 'new'),
      C('bolt', 'Smoother on phones', 'Titans no longer freeze the game the first time they change pose, the Shop scrolls right away (swiping on a skin picture used to be blocked), and phones start on low graphics in Auto mode.', 'Stutters', 'Smoother', 'fix'),
      C('swords', 'Smaller, sharper waves', 'Stages send waves of 4 to 6 enemies with a fixed mix (a third heavy, a third ranged) and the next wave waits until you nearly clear the last one. Enemies have less health and each one drops more gold and energy.', 'Up to 34 at once', '5–6 per wave', 'nerf'),
      C('lock', 'Glacial Sentinel', 'Its shield now turns slowly and drops while it attacks: flank it or hit it after a slam. It blocks half of a frontal shot instead of nine tenths, and has less health.', 'Shot ×0.1', 'Shot ×0.5', 'buff'),
      C('swords', 'Balance pass', 'Enemies on Normal hit 10% softer. The Mage’s skills deal 7% more damage. The stage 10 titan has less health. Over forty skills had their damage, burn or cooldown nudged toward the middle (see the skill list).', null, 'Normal −10% damage taken', 'buff'),
      C('anvil', 'Forging adds a trick', 'Forged skills now gain a real new ability: Molten Cleave erupts again, Searing Crescent fires two extra crescents, Arrow Rain falls twice, Magma Bomb bounces, Meteor Shower aims extra meteors at foes, and more. No forge bonus needs you to stand in your own zone anymore. A forged infused skill fires its single-element half a second time.', 'Small bonus', 'New ability', 'buff'),
      C('star', 'Levels unlock relics', 'Hero levels 4, 7, 11 and 14 each unlock a new upgrade card and two new relics at the smith: Ember Stride, Frost Sigil, Executioner, Thorn Mail, Prism Core, Storm Battery, Bounty Hunter and Phoenix Feather.', null, '8 relics, 4 upgrades', 'new'),
      C('flame', 'Ignivar on Normal', 'The dragon’s dives now only hit inside their red warning line. On Normal it rests longer between attacks, chains fewer moves, its breath follows you less, and its dive no longer chains. Brutal keeps the full fury.', 'Hit outside the line', 'Hits inside only', 'buff'),
      C('door', 'Ice prison', 'The Frost Warden’s prison has a wider exit and waits a bit longer before it bursts. Dash toward the exit half and you slide straight out instead of catching on the edge. Green arrows show the exit even inside the blizzard.', '3-pillar exit, 1.5 s', '4-pillar exit, 1.75 s', 'buff'),
      C('flame', 'Ignivar takes flight', 'The dragon now flies over rocks, swoops down on you when you keep your distance, chains a claw combo after a dive and its sweeping breath follows you. Lava and fire on the floor never cover more than a fifth of the ground around you, and lava pools fade sooner.', 'Walks around rocks', 'Flies, swoops', 'nerf'),
      C('swords', 'Titanslayer is a Brutal prize', 'Win on Brutal to earn that hero’s Titanslayer skin. Your first victory ever still gives the Crown Lightning dash. Skins you already own stay yours.', 'Any win', 'Brutal win', 'nerf'),
      C('hourglass', 'Brutal season paused', 'The season ranking and its rewards are put away for now.', null, 'Paused', 'nerf'),
      C('star', 'Pentagram star', 'The star is always drawn in full and hits everything inside it.', null, 'Fixed', 'fix')
    ] }
  ]
}];

const TRAIT = { DAMAGE: '#ff7a3c', AREA: '#ffc04a', CONTROL: '#5bb8ff', PROTECTION: '#d4b46e', MOBILITY: '#a6ebcb' };
const HERO_NAME = { KNIGHT: 'Knight', RANGER: 'Ranger', MAGE: 'Mage' };
const KIND = { buff: 'Stronger', nerf: 'Changed', new: 'New', fix: 'Fixed' };

function cardHtml(c) {
  const delta = c.to ? '<span class="nwd">' + (c.from ? '<s>' + c.from + '</s>' + PXI('arrowR', 12) : '') + '<b>' + c.to + '</b></span>' : '';
  return '<article class="nwc ' + c.kind + '"><i class="nwi">' + PXI(c.icon, 24) + '</i><div><h4>' + c.title + '<em>' + KIND[c.kind] + '</em></h4><p>' + c.text + '</p>' + delta + '</div></article>';
}
// vai trò tuyệt kỹ: đọc thẳng từ mô tả trong game ("DAMAGE + MOBILITY. …")
function rolesHtml() {
  return '<p class="nwnote">Every three-element ultimate now does exactly two jobs.</p><div class="nwroles">' + Object.keys(HERO_NAME).map(h => '<section><h4>' + HERO_NAME[h] + '</h4>' +
    Object.values(ULT_TABLE[h]).map(d => { const tags = d.desc.split('.')[0].split(' + '); return '<div class="nwr"><b>' + d.name + '</b><span>' + tags.map(t => '<i style="--c:' + (TRAIT[t] || '#ccc') + '">' + t.toLowerCase() + '</i>').join('') + '</span></div>'; }).join('') + '</section>').join('') + '</div>';
}
// chỉnh số chiêu: BALANCE = [tên, damage ±%, cooldown ±%] (so với bản trước)
function balanceHtml() {
  const chip = (label, v, goodUp) => !v ? '' : '<i class="' + ((v > 0) === goodUp ? 'up' : 'dn') + '">' + label + ' ' + (v > 0 ? '+' : '') + v + '%</i>';
  const heroOf = name => Object.keys(HERO_NAME).find(h => Object.values(KITS[h]).some(d => d && d.name === name) || Object.values(ULT_TABLE[h]).some(d => d.name === name));
  return '<p class="nwnote">Only control skills now stun, freeze, root, slow or push, and they hit softer. Numbers below were rebalanced.</p><div class="nwroles">' + Object.keys(HERO_NAME).map(h => '<section><h4>' + HERO_NAME[h] + '</h4>' +
    BALANCE.filter(r => heroOf(r.name) === h).map(r => '<div class="nwr"><b>' + r.name + '</b><span>' + chip('damage', r.dmg, true) + chip('burn', r.burn, true) + chip('cooldown', r.cd, false) + chip('energy', r.cost, false) + '</span></div>').join('') + '</section>').join('') + '</div>';
}

let rel = RELEASES[0], tab = rel.tabs[0].id;
function render() {
  $('nwtitle').innerHTML = '<span class="nwver">v' + rel.id + '</span>' + rel.name;
  $('nwlead').textContent = rel.lead;
  $('nwtabs').innerHTML = rel.tabs.map(t => '<button data-t="' + t.id + '" class="' + (t.id === tab ? 'on' : '') + '">' + PXI(t.icon, 14) + '<span>' + t.name + '</span></button>').join('');
  for (const b of $('nwtabs').children) b.onclick = () => { tab = b.dataset.t; render(); };
  const t = rel.tabs.find(q => q.id === tab) || rel.tabs[0], B = $('nwbody');
  B.innerHTML = t.extra === 'roles' ? rolesHtml() : t.extra === 'balance' ? balanceHtml() : '<div class="nwgrid">' + t.cards.map(cardHtml).join('') + '</div>';
  B.scrollTop = 0;
}
export const newsUnseen = () => PR.P.news !== RELEASES[0].id;
export function updateNewsDot() { const d = $('newsdot'); if (d) d.classList.toggle('on', newsUnseen()); }
export function openNews(openModal) {
  tab = rel.tabs[0].id; render(); openModal('news');
  if (newsUnseen()) { PR.P.news = RELEASES[0].id; PR.save(); } updateNewsDot();
}
