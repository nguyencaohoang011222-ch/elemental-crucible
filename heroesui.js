// Màn Heroes: đường mastery ngang cấp 1–15 (nút nhỏ = cộng chỉ số, huy chương lớn = mốc quan trọng), mốc còn xa bị che "???",
// thẻ xem chi tiết, xem trước chỉ số cấp kế tiếp và hiệu ứng lên cấp.
import * as PR from './profile.js';
import { TRACK, MAX_LEVEL, INNATE, INNATE_LV, FORGE_LEVEL, heroPerks, levelCost, revealed, isKeystone } from './heroes.js';
import { CLASSES } from './sim.js';
import { renderPixelIcon as PXI } from './gfx/pixelIcons.js';

const $ = id => document.getElementById(id);
const HEROES = ['KNIGHT', 'RANGER', 'MAGE'];
let A = null, cls = 'KNIGHT', pinned = 1, drag = null, dragged = false;

export function initHeroesUI(api) {
  A = api; $('hvbuy').onclick = buy;
  const V = $('hvtrack');
  $('hvprev').onclick = () => scrollBy(-1); $('hvnextbtn').onclick = () => scrollBy(1);
  V.addEventListener('wheel', e => { e.preventDefault(); V.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; }, { passive: false });
  V.addEventListener('scroll', arrows);
  // kéo bằng chuột (cảm ứng đã cuộn sẵn)
  V.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse') drag = { x: e.clientX, s: V.scrollLeft }; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 5) dragged = true; if (dragged) V.scrollLeft = drag.s - d; });
  addEventListener('pointerup', () => { drag = null; });
}
export function openHeroes(c) {
  if (c && HEROES.includes(c)) cls = c; $('hvmsg').textContent = ''; pinned = focusLevel(); A.openModal('herolv'); render(); center(pinned, false);
}
// cấp đáng xem nhất: cấp sắp mua (hoặc cấp cuối)
const focusLevel = () => Math.min(MAX_LEVEL, PR.heroLevel(cls) + 1);
const scrollBy = d => $('hvtrack').scrollBy({ left: d * $('hvtrack').clientWidth * 0.6, behavior: 'smooth' });
function arrows() { const V = $('hvtrack'); $('hvprev').disabled = V.scrollLeft <= 2; $('hvnextbtn').disabled = V.scrollLeft >= V.scrollWidth - V.clientWidth - 2; }
function center(level, smooth) {
  const V = $('hvtrack'), n = V.querySelector('[data-lv="' + level + '"]'); if (!n) return;
  // vị trí nút so với khung cuộn (offsetLeft tính theo hộp modal nên sai)
  const r = n.getBoundingClientRect(), v = V.getBoundingClientRect(), left = V.scrollLeft + r.left - v.left - (v.width - r.width) / 2;
  V.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' }); arrows();
}

// ---------- nội dung từng cấp ----------
const hpAt = lv => Math.round(CLASSES[cls].hp * (1 + heroPerks(lv).hp));
const dmgAt = lv => '+' + Math.round(heroPerks(lv).dmg * 100) + '%';
const forgeAt = lv => lv >= FORGE_LEVEL.tri ? 'All skills' : lv >= FORGE_LEVEL.duo ? 'Up to two-element' : lv >= FORGE_LEVEL.el ? 'Single skills' : 'Locked';
function info(t) {
  const lv = t.lv, I = INNATE[cls], diff = (label, a, b) => label + ' <s>' + a + '</s>' + PXI('arrowR', 12) + '<b>' + b + '</b>';
  if (t.kind === 'start') return { icon: 'banner', title: 'Recruit', text: 'Your hero joins the arena with basic attacks and skills.', impact: 'Max HP <b>' + hpAt(1) + '</b>' };
  if (t.kind === 'hp') return { icon: 'heart', title: t.title, text: 'More maximum health in every run.', impact: diff('Max HP', hpAt(lv - 1), hpAt(lv)) };
  if (t.kind === 'dmg') return { icon: 'swords', title: t.title, text: 'Skills and basic attacks hit harder.', impact: diff('Damage', dmgAt(lv - 1), dmgAt(lv)) };
  if (t.kind === 'innate') return { icon: I.art, title: I.name, text: I.text + ' This is the signature ability of the ' + CLASSES[cls].name + '.', impact: '<b>Signature ability unlocked</b>' };
  if (t.kind === 'potion') return { icon: 'potionHp', title: t.title, text: 'Every run begins with one health potion in your pocket.', impact: diff('Starting potions', 0, 1) };
  if (t.kind === 'reroll') return { icon: 'dice', title: t.title, text: 'One extra free reroll of your upgrade cards each run.', impact: diff('Free rerolls', 3, 4) };
  return { icon: lv === MAX_LEVEL ? 'trophy' : 'anvil', title: t.title, text: lv === FORGE_LEVEL.el ? 'The smith will forge single-element skills once you have mastered them.' : lv === FORGE_LEVEL.duo ? 'The smith will forge two-element and infused skills.' : 'The smith will forge three-element ultimates, and your hero earns the Master title.', impact: diff('Forge', forgeAt(lv - 1), forgeAt(lv)) };
}

function buy() {
  if (!PR.buyLevel(cls)) { $('hvmsg').textContent = 'Not enough gems.'; return; }
  const lv = PR.heroLevel(cls); pinned = lv;
  A.refreshGems(); render(); center(focusLevel(), true); celebrate(lv);
  $('hvmsg').textContent = CLASSES[cls].name + ' reached level ' + lv + '!';
}
// pháo vàng pixel + chớp sáng quanh diorama, nút vừa mở trên đường cấp nảy lên
function celebrate(lv) {
  const stage = $('hvside').querySelector('.hvstage'); if (!stage) return;
  stage.classList.add('up'); const cols = ['#ffe27a', '#ffd36b', '#fff3b0', '#c9a640', '#ffffff'];
  for (let i = 0; i < 34; i++) { const p = document.createElement('i'); p.className = 'hvspark'; const a = i / 34 * Math.PI * 2 + (i % 3) * 0.2, d = 46 + (i % 5) * 16; p.style.setProperty('--x', Math.round(Math.cos(a) * d) + 'px'); p.style.setProperty('--y', Math.round(Math.sin(a) * d * 0.8) + 'px'); p.style.background = cols[i % cols.length]; p.style.animationDelay = (i % 4) * 0.03 + 's'; if (i % 4 === 0) p.classList.add('big'); stage.appendChild(p); }
  stage.insertAdjacentHTML('beforeend', '<span class="hvbanner">LEVEL UP!</span>');
  const n = $('hvtrack').querySelector('[data-lv="' + lv + '"]'); if (n) n.classList.add('pop');
  setTimeout(() => { stage.classList.remove('up'); stage.querySelectorAll('.hvspark,.hvbanner').forEach(e => e.remove()); }, 1100);
}

function showCard(level) {
  const lv = PR.heroLevel(cls), t = TRACK[level - 1], i = info(t), done = level <= lv, next = level === lv + 1;
  const state = done ? '<em class="ok">Unlocked</em>' : next ? '<em class="next">Next · ' + PXI('gem', 12) + levelCost(lv) + '</em>' : '<em>In ' + (level - lv) + ' levels</em>';
  const C = $('hvcard'); C.className = (isKeystone(t) ? 'key' : '') + (done ? ' done' : '');
  const U = t.unlocks ? '<p class="hvunlock">' + PXI('lock', 12) + ' Unlocks upgrade <b>' + t.unlocks.upgrade + '</b> and relics <b>' + t.unlocks.relics.join('</b>, <b>') + '</b> (sold by the smith)</p>' : '';
  C.innerHTML = '<span class="hvcicon">' + PXI(i.icon, 32) + '</span><div><h4><span>Lv ' + level + '</span>' + i.title + state + '</h4><p>' + i.text + '</p><p class="hvimpact">' + i.impact + '</p>' + U + '</div>';
  for (const n of $('hvtrack').querySelectorAll('.hvnode')) n.classList.toggle('sel', +n.dataset.lv === level);
}

function render() {
  const lv = PR.heroLevel(cls), k = heroPerks(lv), c = CLASSES[cls], I = INNATE[cls], next = lv < MAX_LEVEL ? TRACK[lv] : null;
  $('hvtabs').innerHTML = HEROES.map(h => '<button data-h="' + h + '" class="' + (h === cls ? 'on' : '') + '">' + CLASSES[h].name + ' <small>Lv ' + PR.heroLevel(h) + '</small></button>').join('');
  for (const b of $('hvtabs').children) b.onclick = () => { cls = b.dataset.h; $('hvmsg').textContent = ''; pinned = focusLevel(); render(); center(pinned, false); };

  // ----- cột trái: diorama, chỉ số + xem trước cấp kế tiếp (xanh), nội tại -----
  const stat = (icon, label, now, after, on) => '<div class="hvstat' + (on ? ' on' : '') + '">' + PXI(icon, 16) + '<span>' + label + '</span><b>' + now + (after && after !== now ? '<u>' + PXI('arrowR', 10) + after + '</u>' : '') + '</b></div>';
  const known = revealed(lv, INNATE_LV);
  $('hvside').innerHTML = '<div class="hvstage"><div class="hvart"></div></div><div class="hvlv' + (lv === MAX_LEVEL ? ' max' : '') + '">' + (lv === MAX_LEVEL ? 'MASTER' : 'LEVEL ' + lv) + '</div>' +
    stat('heart', 'Max HP', hpAt(lv), next ? hpAt(lv + 1) : null, k.hp > 0) + stat('swords', 'Damage', dmgAt(lv), next ? dmgAt(lv + 1) : null, k.dmg > 0) + stat('anvil', 'Forge', forgeAt(lv), next ? forgeAt(lv + 1) : null, lv >= FORGE_LEVEL.el) +
    '<div class="hvinnate' + (k.innate ? ' on' : '') + (next && next.kind === 'innate' ? ' soon' : '') + '">' + PXI(k.innate || known ? I.art : 'lock', 20) + '<div><b>' + (known ? I.name : '???') + (k.innate ? '' : ' · Lv ' + INNATE_LV) + '</b><span>' + (known ? I.text : 'A signature ability waits further along the path.') + '</span></div></div>';
  const art = A.heroArt(cls); if (art) $('hvside').querySelector('.hvart').appendChild(art);

  // ----- đường mastery: đoạn nối + nút; mốc còn xa bị che -----
  $('hvtrack').innerHTML = '<div class="hvpath">' + TRACK.map(t => {
    const done = t.lv <= lv, isNext = t.lv === lv + 1, show = revealed(lv, t.lv), key = isKeystone(t), i = show ? info(t) : null;
    const label = show ? (t.kind === 'forge' ? (t.lv === MAX_LEVEL ? 'Ultimate Master' : t.lv === FORGE_LEVEL.duo ? 'Two-Element Forge' : 'Forge Singles') : t.kind === 'potion' ? 'Potion Start' : t.kind === 'reroll' ? '+1 Reroll' : i.title.replace('max ', '').replace('damage', 'DMG')) : '???';
    return (t.lv > 1 ? '<i class="hvlink' + (done ? ' on' : isNext ? ' next' : '') + '"></i>' : '') +
      '<div class="hvslot' + (key ? ' key' : '') + '"><button class="hvnode ' + (key ? 'key' : 'minor') + (done ? ' done' : '') + (isNext ? ' next' : '') + (show ? '' : ' mystery') + '" data-lv="' + t.lv + '"' + (show ? '' : ' disabled') + ' aria-label="Level ' + t.lv + (show ? ' ' + label : ' locked mystery') + '"><span>' + (show ? PXI(i.icon, key ? 32 : 16) : '?') + '</span></button><em>Lv ' + t.lv + '</em><small>' + label + (t.unlocks && show ? ' +new' : '') + '</small></div>';
  }).join('') + '</div>';
  for (const n of $('hvtrack').querySelectorAll('.hvnode:not(.mystery)')) {
    const l = +n.dataset.lv;
    n.onclick = () => { if (dragged) return; pinned = l; showCard(l); };
    n.onpointerenter = e => { if (e.pointerType === 'mouse' && !drag) showCard(l); };
    n.onpointerleave = e => { if (e.pointerType === 'mouse' && !drag) showCard(pinned); };
    n.onfocus = () => showCard(l);
  }
  if (!revealed(lv, pinned)) pinned = focusLevel();
  showCard(pinned);

  const cost = next ? levelCost(lv) : 0;
  $('hvnext').innerHTML = next ? 'Level ' + (lv + 1) + ' of ' + MAX_LEVEL : 'Highest level reached';
  const B = $('hvbuy'); B.classList.toggle('hidden', !next); B.disabled = !!next && PR.P.gems < cost; if (next) B.innerHTML = 'Level up · ' + PXI('gem', 14) + cost;
  $('hvgems').innerHTML = PXI('gem', 14) + PR.P.gems;
}
