import { avatar } from './art.mjs?v=2';
import { team } from './game.mjs?v=2';
import { clean } from './copy.mjs?v=2';

const symbols = {
  oracle: '<path d="M2 12Q12 -2 22 12Q12 26 2 12ZM12 2V4M12 20V22"/><circle cx="12" cy="12" r="3"/>',
  guard: '<path d="M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6ZM12 7V16M8 11H16"/>',
  tracker: '<path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z"/><circle cx="12" cy="12" r="2"/>',
  twin: '<path d="M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21"/>',
  bell: '<path d="M3 6L7 11L12 4L17 11L21 6L19 17H5ZM6 20H18"/>',
  briar: '<path d="M12 21L3 12C-1 4 8 1 12 7C16 1 25 4 21 12ZM3 12H8L10 9L13 15L15 12H21"/>',
  wolf: '<path d="M3 3L9 7H15L21 3L20 14L12 22L4 14ZM7 11L10 13M17 11L14 13M10 17H14L12 19Z"/>',
  alpha:
    '<path d="M3 6L8 9H16L21 6L20 15L12 22L4 15ZM7 12L10 14M17 12L14 14M8 3L10 5L12 2L14 5L16 3M11 18H13"/>',
  thief: '<path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9ZM4 2V6M2 4H6M18 20H22M20 18V22"/>',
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
  document.querySelectorAll('.ballot').forEach((el) => el.remove());
}
function vote(from, to, delay) {
  const tiles = document.getElementById('board').children;
  const origin = tiles[from],
    destination = tiles[to];
  if (!origin || !destination) return;
  const a = origin.getBoundingClientRect(),
    b = destination.getBoundingClientRect();
  const ballot = document.createElement('span');
  ballot.className = 'ballot';
  ballot.setAttribute('aria-hidden', 'true');
  ballot.textContent = String(from + 1);
  document.body.append(ballot);
  const x = a.x + a.width / 2,
    y = a.y + a.height / 2,
    dx = b.right - 14,
    dy = b.top + 13;
  const at = (x, y, k) => `translate3d(${x}px,${y}px,0) scale(${k})`;
  const flight = ballot.animate(
    [
      { transform: at(x, y, 0.3), opacity: 0 },
      { transform: at((x + dx) / 2, (y + dy) / 2 - 36, 1.15), opacity: 1, offset: 0.46 },
      { transform: at(dx, dy, 0.7), opacity: 1 },
    ],
    { duration: 420, delay, easing: 'ease-in-out' },
  );
  flight.onfinish = () => {
    if (!ballot.isConnected) return;
    ballot.remove();
    destination
      .querySelector('em')
      .animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 310 });
  };
}
export function motion(prev, s, text) {
  const { L } = text;
  const changed = !prev || s.phase !== prev.phase || s.turn !== prev.turn;
  if (changed) clearMotion();
  if (reduced.matches || !Element.prototype.animate) return;
  const finalBallots =
    prev?.phase === 'vote' && changed
      ? s.logs.find((e) => e.type === 'results' && e.seq > prev.logs.at(-1)?.seq)?.ballots
      : null;
  if (finalBallots || (!changed && s.phase === 'vote')) {
    const pairs = finalBallots || s.players.map((p) => [p.id, p.vote]);
    let delay = 0;
    for (const [from, to] of pairs)
      if (to !== null && prev.players[from]?.vote !== to) {
        vote(from, to, delay);
        delay += 23;
      }
  }
  if (!changed) return;
  const out = s.players.find((p) => !p.alive && prev?.players?.[p.id]?.alive);
  const intro = s.phase === 'night' && s.round === 1;
  if (s.winner && !out) return;
  const me = s.players[s.id];
  const role = out?.role || me.role;
  const kind = intro ? 'intro' : out ? 'departure' : s.phase;
  const phase = s.winner ? text.phase.end : text.phase[s.phase] + ' ' + s.round;
  const duration = intro ? 2700 : out ? 2400 : 1300;
  const delay = finalBallots?.length ? 430 : 0;
  const label = intro
    ? L('Your secret role', 'Твоята тайна роля')
    : out
      ? prev.phase === 'night'
        ? L('Lost overnight', 'Отпада през нощта')
        : L('Voted out', 'Отпада след вота')
      : L('Round ', 'Рунд ') + s.round;
  const title = intro ? text.role(role) : out ? '#' + (out.id + 1) + ' ' + out.name : text.phase[s.phase];
  const detail = intro
    ? text.teams[team(role)] + ' · ' + (text.action[role] || text.book[role][1])
    : out
      ? text.role(role) + ' · ' + phase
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
 <small>${clean(label)}</small><strong>${clean(title)}</strong><span>${clean(detail)}</span></div>`;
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
