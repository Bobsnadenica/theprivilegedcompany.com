import { colors, complexions } from './art.mjs?v=5';
import { emblem } from './motion.mjs?v=5';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Keep the portrait and name nodes intact. paint() updates their siblings in place.
function wrap(node, className) {
  const span = document.createElement('span');
  span.className = className;
  node.before(span);
  span.append(node);
  return span;
}

function placard(p) {
  return `<svg class="vote-sign" viewBox="0 0 100 108" role="img">
    <g stroke="#28182f" stroke-linejoin="round" stroke-linecap="round" stroke-width="4">
      <path d="M5 83Q15 89 34 80L44 97Q17 111 2 101Z" fill="${colors[p.coat]}"/>
      <path d="M26 84L32 100" stroke="#ffe0a1" stroke-width="5"/>
      <path d="M45 62H58L56 105H44Z" fill="#ba6339"/>
      <path d="M49 73V102" stroke="#ffc46f" stroke-width="3"/>
      <path d="M34 88Q31 75 40 77L45 82Q46 77 57 78Q67 78 64 87Q68 93 60 98Q39 105 34 88Z" fill="${complexions[p.skin]}"/>
      <path d="M64 87L53 88M45 82L47 89" stroke-width="3" fill="none"/>
      <path d="M3 9L10 3H90L97 10V63L90 71H11L3 64Z" fill="#ae5733"/>
      <path d="M5 11L11 5H89L95 11V58L89 65H11L5 58Z" stroke="none" fill="#ffda88"/>
      <path d="M7 25V12L12 7H88L93 12V19" stroke="#fff4c2" fill="none"/>
      <path d="M6 57L11 62H89L94 57" stroke="#ea9950" fill="none"/>
      <path d="M12 32V36M88 32V36" stroke="#995033"/>
    </g>
    <text x="50" y="54" text-anchor="middle" fill="#321b33" font-weight="800" font-size="54"></text>
  </svg>`;
}

export function decorateSeat(slot, p, { L, phase, players }) {
  const name = slot.querySelector('.seat-name');
  const figure = slot.querySelector('.seat-figure') || wrap(slot.querySelector('.avatar'), 'seat-figure');
  if (name.dataset.role !== (p.role || '')) {
    name.dataset.role = p.role || '';
    name.querySelector('.emblem')?.remove();
    if (p.role) name.insertAdjacentHTML('beforeend', emblem(p.role));
  }

  if (!p.alive && !figure.querySelector('.stone')) {
    figure.insertAdjacentHTML(
      'beforeend',
      `<span class="stone" aria-hidden="true">
      <svg viewBox="0 0 100 102" fill="none" stroke="#262544" stroke-linejoin="round" stroke-width="4">
        <path d="M17 85V41C17 -1 82 -1 82 41V85Z" fill="#777693"/>
        <path d="M17 85V38C17 1 77 1 77 38V85Z" fill="#b9bbcc"/>
        <path d="M24 79V39C24 10 70 10 70 39V79" fill="#73758f" stroke="#efe7dd" stroke-width="2"/>
        <path d="M10 83H90L95 94H5Z" fill="#9495ac"/>
        <path d="M14 85H85" stroke="#ece4e9" stroke-width="2"/>
        <path d="M77 88Q58 87 56 73L70 78Q65 59 81 53L79 77Q93 63 97 70L82 89Z" fill="#65b69b" stroke-width="3"/>
        <path d="M72 73Q62 69 70 64Q74 53 80 63Q93 64 84 73Q85 81 75 78Q66 83 72 73Z" fill="#ffb988" stroke-width="2"/>
      </svg>${emblem(p.role)}</span>`,
    );
  }

  const target = (phase === 'vote' || phase === 'night') && p.vote !== null && players[p.vote];
  let sign = figure.querySelector('.vote-sign');
  if (!target) {
    sign?.remove();
    return;
  }
  if (!sign) {
    figure.insertAdjacentHTML('beforeend', placard(p));
    sign = figure.lastElementChild;
  }
  const number = String(p.vote + 1);
  const label = L('Votes for ', 'Гласува за ') + '#' + number + ' ' + target.name;
  if (sign.getAttribute('aria-label') === label) return;
  sign.setAttribute('aria-label', label);
  const face = sign.querySelector('text');
  if (face.textContent && face.textContent !== number && !reduced.matches) {
    sign.animate?.(
      [
        { transform: 'rotate(-10deg) scale(.8)' },
        { transform: 'rotate(8deg) scale(1.09)' },
        { transform: 'none' },
      ],
      { duration: 300, easing: 'ease-out' },
    );
  }
  face.textContent = number;
}
