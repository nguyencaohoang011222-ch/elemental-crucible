// Màn Heroes: nâng cấp tướng bằng gem. Đường cấp 1–15, chỉ số hiện tại, phần thưởng kế tiếp, nút lên cấp.
import * as PR from './profile.js';
import { TRACK, MAX_LEVEL, INNATE, INNATE_LV, FORGE_LEVEL, heroPerks, levelCost } from './heroes.js';
import { CLASSES } from './sim.js';
import { renderPixelIcon as PXI } from './gfx/pixelIcons.js';

const $ = id => document.getElementById(id);
const HEROES = ['KNIGHT', 'RANGER', 'MAGE'];
let A = null, cls = 'KNIGHT';

export function initHeroesUI(api) { A = api; $('hvbuy').onclick = buy; }
export function openHeroes(c) { if (c && HEROES.includes(c)) cls = c; $('hvmsg').textContent = ''; render(); A.openModal('herolv'); }

function buy() {
  if (!PR.buyLevel(cls)) { $('hvmsg').textContent = 'Not enough gems.'; return; }
  const lv = PR.heroLevel(cls); $('hvmsg').textContent = CLASSES[cls].name + ' reached level ' + lv + ': ' + TRACK[lv - 1].title + '.';
  A.refreshGems(); render();
}
function render() {
  const lv = PR.heroLevel(cls), k = heroPerks(lv), c = CLASSES[cls], I = INNATE[cls], next = lv < MAX_LEVEL ? TRACK[lv] : null;
  $('hvtabs').innerHTML = HEROES.map(h => '<button data-h="' + h + '" class="' + (h === cls ? 'on' : '') + '">' + CLASSES[h].name + ' <small>Lv ' + PR.heroLevel(h) + '</small></button>').join('');
  for (const b of $('hvtabs').children) b.onclick = () => { cls = b.dataset.h; $('hvmsg').textContent = ''; render(); };
  const stat = (icon, label, v, on) => '<div class="hvstat' + (on ? ' on' : '') + '">' + PXI(icon, 16) + '<span>' + label + '</span><b>' + v + '</b></div>';
  const forge = lv >= FORGE_LEVEL.tri ? 'All skills' : lv >= FORGE_LEVEL.duo ? 'Up to two-element' : lv >= FORGE_LEVEL.el ? 'Single skills' : 'Locked';
  $('hvside').innerHTML = '<div class="hvart"></div><div class="hvlv' + (lv === MAX_LEVEL ? ' max' : '') + '">' + (lv === MAX_LEVEL ? 'MASTER' : 'LEVEL ' + lv) + '</div>' +
    stat('heart', 'Max HP', Math.round(c.hp * (1 + k.hp)), k.hp > 0) + stat('swords', 'Damage', '+' + Math.round(k.dmg * 100) + '%', k.dmg > 0) + stat('anvil', 'Forge', forge, lv >= FORGE_LEVEL.el) +
    '<div class="hvinnate' + (k.innate ? ' on' : '') + '">' + PXI(k.innate ? I.icon : 'lock', 18) + '<div><b>' + I.name + (k.innate ? '' : ' · Lv ' + INNATE_LV) + '</b><span>' + I.text + '</span></div></div>';
  const art = A.heroArt(cls); if (art) $('hvside').querySelector('.hvart').appendChild(art);
  $('hvtrack').innerHTML = TRACK.map(t => { const done = t.lv <= lv, title = t.kind === 'innate' ? I.name : t.title;
    return '<div class="hvnode k-' + t.kind + (done ? ' done' : '') + (next && t.lv === next.lv ? ' next' : '') + '"><em>' + t.lv + '</em>' + PXI(done || (next && t.lv === next.lv) ? t.icon : 'lock', 20) + '<span>' + title + '</span></div>'; }).join('');
  const cost = next ? levelCost(lv) : 0;
  $('hvnext').innerHTML = next ? 'Next: <b>' + (next.kind === 'innate' ? I.name : next.title) + '</b>' : 'This hero is at the highest level.';
  const B = $('hvbuy'); B.classList.toggle('hidden', !next); B.disabled = !!next && PR.P.gems < cost; if (next) B.innerHTML = 'Level up · ' + PXI('gem', 14) + cost;
  $('hvgems').innerHTML = PXI('gem', 14) + PR.P.gems;
}
