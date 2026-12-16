import { avatar } from './art.mjs?v=3';
import { team } from './game.mjs?v=3';
import { clean } from './copy.mjs?v=3';

const symbols = {
  aura: '<circle cx="12" cy="12" r="3"/><path d="M7 6Q1 12 7 18M17 6Q23 12 17 18M8 3Q12 1 16 3M8 21Q12 23 16 21"/>',
  bodyguard: '<path d="M3 4L12 2L21 4V10Q21 17 12 22Q3 17 3 10ZM12 3V21M4 8L12 12L20 8"/>',
  medium: '<path d="M4 21V10A8 8 0 0 1 20 10V21L16 18L12 21L8 18Z M9 10V12M15 10V12"/>',
  loud: '<path d="M3 10H8L17 4V18L8 14H3ZM7 14L9 21H12L10 15M21 8V13"/>',
  wolfseer:
    '<path d="M3 3L9 7H15L21 3L20 15L12 22L4 15ZM5 13Q12 5 19 13Q12 20 5 13Z"/><circle cx="12" cy="13" r="2"/>',
  junior: '<path d="M3 4L8 7H16L21 4L19 15L12 21L5 15ZM7 11L9 12M17 11L15 12M12 14V18M10 16H14"/>',

  oracle: '<path d="M2 12Q12 -2 22 12Q12 26 2 12ZM12 2V4M12 20V22"/><circle cx="12" cy="12" r="3"/>',
  guard: '<path d="M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6ZM12 7V16M8 11H16"/>',
  tracker: '<path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z"/><circle cx="12" cy="12" r="2"/>',
  twin: '<path d="M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21"/>',
  bell: '<path d="M3 6L7 11L12 4L17 11L21 6L19 17H5ZM6 20H18"/>',
  briar: '<path d="M12 21L3 12C-1 4 8 1 12 7C16 1 25 4 21 12ZM3 12H8L10 9L13 15L15 12H21"/>',
  wolf: '<path d="M3 3L9 7H15L21 3L20 14L12 22L4 14ZM7 11L10 13M17 11L14 13M10 17H14L12 19Z"/>',
  alpha:
    '<path d="M3 6L8 9H16L21 6L20 15L12 22L4 15ZM7 12L10 14M17 12L14 14M8 3L10 5L12 2L14 5L16 3M11 18H13"/>',
  thief: '<path d="M5 8L12 3L19 8ZM6 9L7 19H17L18 9M6 21H18M12 12V16M10 14H14"/>',
  vote: '<path d="M7 3H17V14H7ZM10 8L12 10L15 6M4 13L2 17V21H22V17L20 13M2 17H22"/>',
  day: '<circle cx="12" cy="12" r="5"/><path d="M12 1V3M12 21V23M1 12H3M21 12H23M4 4L5 5M19 19L20 20M4 20L5 19M19 5L20 4"/>',
  night: '<path d="M13 3A9 9 0 1 0 21 15A8 8 0 0 1 13 3ZM18 3V9M15 6H21"/>',
};
export const emblem = (key) =>
  '<svg aria-hidden="true" class="icon emblem" viewBox="0 0 24 24">' + symbols[key] + '</svg>';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let banner;
export function clearMotion() {
  banner?.remove();
}
function updateTokens(prev, s) {
  const tiles = document.getElementById('board').children;
  const reCount = new Set();
  for (const p of s.players) {
    const was = prev.players[p.id];
    if (p.role && !was.role) {
      tiles[p.id].querySelector('.seat-name .emblem')?.animate(
        [
          { transform: 'scale(.25) rotate(-35deg)', opacity: 0 },
          { transform: 'scale(1.35) rotate(6deg)', offset: 0.67 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 420, easing: 'ease-out' },
      );
    }
    if (p.vote !== was.vote) {
      if (p.vote !== null) reCount.add(p.vote);
      if (was.vote !== null) reCount.add(was.vote);
    }
  }
  for (const target of reCount) {
    const counter = tiles[target].querySelector('em');
    if (!counter.textContent) continue;
    counter.animate(
      [
        { transform: 'scale(.82)' },
        { transform: 'scale(1.18)', boxShadow: '0 0 0 5px #ffcf8055', offset: 0.42 },
        { transform: 'scale(1)', boxShadow: '0 0 0 10px #ffcf8000' },
      ],
      { duration: 390, easing: 'ease-out' },
    );
  }
}
export function motion(prev, s, text) {
  const { L } = text;
  const changed = !prev || s.phase !== prev.phase || s.turn !== prev.turn;
  if (changed) clearMotion();
  if (reduced.matches || !Element.prototype.animate) return;
  if (!changed) return updateTokens(prev, s);
  const departed = s.players.filter((p) => !p.alive && prev?.players?.[p.id]?.alive);
  const out = departed[0];
  const intro = s.phase === 'night' && s.round === 1;
  if (s.winner && !out) return;
  const me = s.players[s.id];
  const role = out?.role || me.role;
  const kind = intro ? 'intro' : out ? 'departure' : s.phase;
  const phase = s.winner ? text.phase.end : text.phase[s.phase] + ' ' + s.round;
  const duration = intro ? 2700 : out ? 2400 : 1300;
  const delay = prev?.phase === 'vote' ? 110 : 0;
  const label = intro
    ? L('Your secret role', 'Твоята тайна роля')
    : out
      ? prev.phase === 'night'
        ? L('Lost overnight', 'Отпада през нощта')
        : L('Eliminated', departed.length === 1 ? 'Отпада' : 'Отпаднали')
      : L('Round ', 'Рунд ') + s.round;
  const title = intro ? text.role(role) : out ? '#' + (out.id + 1) + ' ' + out.name : text.phase[s.phase];
  const detail = intro
    ? text.teams[team(role)] + ' · ' + (text.action[role] || text.book[role][1])
    : out
      ? text.role(role) +
        ' · ' +
        (departed.length > 1
          ? departed
              .slice(1)
              .map((p) => '#' + (p.id + 1) + ' ' + text.role(p.role))
              .join(' · ')
          : phase)
      : s.phase === 'day'
        ? L('Everyone survived.', 'Всички оцеляха.')
        : s.phase === 'night'
          ? L('No one was voted out.', 'Никой не отпадна.')
          : L('Choose a suspect.', 'Избери заподозрян.');
  const node = document.createElement('div');
  banner = node;
  node.className = 'reveal ' + kind;
  node.dataset.team = intro || out ? team(role) : '';
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `<div class="reveal-card"><div class="sigil">${out ? avatar(out) : emblem(intro ? role : s.phase)}</div>
 <small>${clean(label)}</small><strong>${out ? emblem(role) + ' ' : ''}${clean(title)}</strong><span>${clean(detail)}</span></div>`;
  document.body.append(node);
  node.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], {
    duration,
    delay,
    fill: 'both',
  }).onfinish = () => node.remove();
  node
    .querySelector('.reveal-card')
    .animate([{ transform: 'translateY(17px) scale(.92)' }, { transform: 'none' }], {
      duration: 490,
      delay,
      easing: 'cubic-bezier(.15,.83,.3,1)',
    });
  const symbol = node.querySelector('.sigil svg');
  if (out) {
    symbol.animate(
      [
        { transform: 'none' },
        { transform: 'translateY(-13px)', filter: 'grayscale(1)', opacity: 0.78 },
        { transform: 'translateY(-40px)', filter: 'grayscale(1)', opacity: 0 },
      ],
      { delay: delay + 470, duration: duration - 470, fill: 'forwards' },
    );
    const seat = document.getElementById('board').children[out.id];
    seat.querySelector('.avatar').animate(
      [
        { opacity: 1, filter: 'none' },
        { transform: 'translateY(-12%)', opacity: 0 },
        { opacity: 0.38, filter: 'grayscale(1)' },
      ],
      { duration: 1650, delay, fill: 'backwards' },
    );
  } else {
    symbol.animate([{ transform: 'rotate(-28deg) translateY(24px) scale(.55)' }, { transform: 'none' }], {
      duration: 680,
      delay,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    });
  }
}
