import { avatar } from './art.mjs?v=8';
import { team } from './game.mjs?v=8';
import { clean } from './copy.mjs?v=8';

const symbols = {
  flower:
    '<circle cx="12" cy="12" r="3"/><path d="M9 9C-1 11 2 1 8 6C8 0 16 0 16 6C22 1 25 11 15 9M9 15C-1 13 2 23 8 18C8 24 16 24 16 18C22 23 25 13 15 15M6 9Q0 12 6 15M18 9Q24 12 18 15"/>',
  beast: '<path d="M2 5L8 10L10 6L12 12L15 6L17 10L22 5L20 16L12 22L4 16ZM4 16L9 14L12 18L15 14L20 16"/>',
  aura: '<circle cx="12" cy="12" r="3"/><path d="M7 6Q1 12 7 18M17 6Q23 12 17 18M8 3Q12 1 16 3M8 21Q12 23 16 21"/>',
  bodyguard: '<path d="M3 4L12 2L21 4V10Q21 17 12 22Q3 17 3 10ZM12 3V21M4 8L12 12L20 8"/>',
  medium: '<path d="M4 21V10A8 8 0 0 1 20 10V21L16 18L12 21L8 18Z M9 10V12M15 10V12"/>',
  loud: '<path d="M3 10H8L17 4V18L8 14H3ZM7 14L9 21H12L10 15M21 8V13"/>',
  detective:
    '<circle cx="10" cy="10" r="7.5"/><path d="M15.5 15.5L22 22M6 11Q6 6 10 6Q15 6 13 13M10 10Q10 13 8 14"/>',
  gunner: '<path d="M3 8H22V12H10Q7 14 7 20H2Q2 15 5 11H3ZM9 13Q14 19 15 12M7 8V5L4 4M19 6V12"/>',
  witch: '<path d="M8 3H16V6H8ZM10 6V9A7 7 0 1 0 14 9V6M5 15Q8 13 12 15T19 15M20 3V7M18 5H22"/>',
  wolfseer:
    '<path d="M3 3L9 7H15L21 3L20 15L12 22L4 15ZM5 13Q12 5 19 13Q12 20 5 13Z"/><circle cx="12" cy="13" r="2"/>',
  junior: '<path d="M3 4L8 7H16L21 4L19 15L12 21L5 15ZM7 11L9 12M17 11L15 12M12 14V18M10 16H14"/>',
  shadow:
    '<path d="M3 8L9 12H15L21 8L19 17L12 22L5 17ZM7 8A5 5 0 1 1 17 8M9 15L10 16M15 15L14 16M2 4L4 5M22 4L20 5"/>',

  oracle: '<path d="M2 12Q12 -2 22 12Q12 26 2 12ZM12 2V4M12 20V22"/><circle cx="12" cy="12" r="3"/>',
  guard: '<path d="M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6ZM12 7V16M8 11H16"/>',
  tracker: '<path d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z"/><circle cx="12" cy="12" r="2"/>',
  twin: '<path d="M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21"/>',
  bell: '<path d="M3 6L7 11L12 4L17 11L21 6L19 17H5ZM6 20H18"/>',
  briar: '<path d="M12 21L3 12C-1 4 8 1 12 7C16 1 25 4 21 12ZM3 12H8L10 9L13 15L15 12H21"/>',
  wolf: '<path d="M3 3L9 7H15L21 3L20 14L12 22L4 14ZM7 11L10 13M17 11L14 13M10 17H14L12 19Z"/>',
  alpha:
    '<path d="M3 6L8 9H16L21 6L20 15L12 22L4 15ZM7 12L10 14M17 12L14 14M8 3L10 5L12 2L14 5L16 3M11 18H13"/>',
  fool: '<path d="M5 13Q5 7 3 6Q8 4 11 10L13 3Q19 3 19 10L22 9L19 15L5 16ZM6 16Q12 26 18 15M8 11V12M15 10V11"/><circle cx="3" cy="5" r="1"/><circle cx="13" cy="3" r="1"/>',
  headhunter:
    '<circle cx="12" cy="12" r="8"/><path d="M2 12H6M18 12H22M12 2V6M12 18V22M8 15Q12 11 16 15"/><circle cx="12" cy="10" r="2"/>',
  killer:
    '<path d="M3 11Q4 3 12 2Q20 3 21 11V16L17 17V21H7V17L3 16ZM7 10L10 12Q6 15 7 10ZM17 10L14 12Q18 15 17 10ZM10 18V21M14 18V21"/>',
  arsonist:
    '<path d="M11 22Q1 19 6 8L9 12Q13 7 11 2Q16 3 17 11L19 8Q24 20 13 22Q18 18 13 14Q13 17 10 17Q9 20 11 22Z"/>',
  vote: '<path d="M7 3H17V14H7ZM10 8L12 10L15 6M4 13L2 17V21H22V17L20 13M2 17H22"/>',
  day: '<circle cx="12" cy="12" r="5"/><path d="M12 1V3M12 21V23M1 12H3M21 12H23M4 4L5 5M19 19L20 20M4 20L5 19M19 5L20 4"/>',
  night: '<path d="M13 3A9 9 0 1 0 21 15A8 8 0 0 1 13 3ZM18 3V9M15 6H21"/>',
};
export const emblem = (key) =>
  '<svg aria-hidden="true" class="icon emblem" viewBox="0 0 24 24">' + symbols[key] + '</svg>';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let cue;
export function clearMotion() {
  if (!cue) return;
  cue.remove();
  cue = null;
  document.removeEventListener('keydown', dismiss);
}
function dismiss(e) {
  if (e.key === 'Escape') clearMotion();
}
reduced.addEventListener?.('change', clearMotion);

// Draw the same landscape on every device. Two ridges separate as the camera moves in.
const horizon = `<svg class="mh-valley" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice">
  <defs>
    <path id="mh-fir" d="M0 -96L-14 -59L-9 -61L-20 -33L-13 -36L-26 -5L-4 -9L-4 0H4V-9L26 -4L13 -35L20 -31L10 -61L14 -58Z"/>
    <g id="mh-roofs">
      <path d="M0 113L123 185L169 175L292 239L500 298V310H0Z"/>
      <use href="#mh-fir" transform="translate(39 164) scale(1.7)"/>
      <use href="#mh-fir" transform="translate(80 178) scale(.83)"/>
      <use href="#mh-fir" transform="translate(134 187)"/>
      <use href="#mh-fir" transform="translate(157 187) scale(.6)"/>
      <path d="M177 196V167L173 169L184 154L218 153V140H226V154L243 171L235 169V219ZM247 235V181L271 161L289 180V202L321 203L332 217V264Z"/>
      <path fill="var(--light)" d="M188 172h6v10h-6ZM212 175h5v9h-5ZM221 175h5v9h-5ZM264 188h8v13h-8ZM292 220h7v10h-7ZM304 220h7v10h-7Z"/>
      <use href="#mh-fir" transform="translate(246 238) scale(.72)"/>
      <use href="#mh-fir" transform="translate(345 260) scale(.58)"/>
      <use href="#mh-fir" transform="translate(367 272) scale(.8)"/>
    </g>
  </defs>
  <g class="mh-hills">
    <path fill="#342e5e" d="M0 90L101 53L168 121L220 105L370 203L459 238L621 217L772 86L811 101L914 35L1000 93V300H0Z"/>
    <path fill="var(--light)" opacity=".55" d="M61 68L101 53L168 121L99 72L103 65L86 74L90 68ZM865 66L914 35L964 69L916 48L924 64L909 53L889 68L894 59Z"/>
    <path fill="#232047" d="M0 169L86 139L151 148L228 128L441 253L606 253L697 185L736 170L781 128L913 172L1000 130V300H0Z"/>
  </g>
  <g class="mh-roofs" fill="#14132f">
    <use href="#mh-roofs"/><use href="#mh-roofs" transform="translate(1000 0) scale(-1 1)"/>
    <path fill="#0e1028" d="M0 152Q183 199 284 238T736 233Q797 204 1000 164V300H0Z"/>
  </g>
</svg>`;
const marks = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const star = '<path d="M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7"/>';
const sky = `<svg viewBox="0 0 600 260" class="mh-sky" fill="var(--light)">
 ${marks(36, (i) => `<g transform="translate(${((i * 137) % 590) + 4} ${((i * 91) % 243) + 8}) scale(${[1, 0.42, 0.65, 0.25, 0.5][i % 5]})">${star}</g>`)}
</svg>`;
const sun = `<g class="mh-orb">
  <circle cx="80" cy="80" r="44" fill="#ffd18c"/>
  <circle cx="80" cy="77" r="41" fill="#fff3c1"/>
  <g class="mh-rays">${marks(16, (i) => `<path transform="rotate(${i * 22.5} 80 80)" d="M80 5L84 29L80 34L76 29Z"/>`)}</g>
</g>`;
const moon = `<g class="mh-orb">
  <path fill="#ffd5aa" d="M76 22A58 58 0 1 0 137 93Q71 105 76 22Z"/>
  <path fill="#fff2cd" d="M76 22A53 53 0 1 0 137 93A54 54 0 0 1 76 22Z"/>
  <g transform="translate(105 54) scale(2.6)">${star}</g>
  <g transform="translate(129 35)">${star}</g>
</g>`;
const ballot = `<g stroke="#402146" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#c17452" d="M14 99L32 75H128L146 99Z"/>
  <path d="M37 89H123" stroke-width="6"/>
  <g class="mh-ballot">
    <rect x="50" y="12" width="60" height="73" rx="4" fill="#ffe1a0"/>
    <path d="M58 25V20H102V77H58V30" stroke-width="1.5" stroke="#b87746" fill="none"/>
    <path class="mh-check" d="M66 49L76 58L94 36" stroke-width="6" fill="none"/>
  </g>
  <path fill="#744374" d="M19 97H141V149H19Z"/>
  <path fill="#ffc76c" d="M12 89H148V101H12ZM15 141H145V150H15ZM27 101V141H38V101ZM122 101V141H133V101Z"/>
  <path fill="#ffebb4" d="M80 96L99 121L80 146L61 121Z"/>
  <g transform="translate(80 121) scale(1.4)" stroke="none" fill="#ad594f">${star}</g>
</g>`;
function scene(phase) {
  if (phase === 'vote') return `<svg viewBox="0 0 160 160">${ballot}</svg>`;
  return `<svg viewBox="0 0 160 160" fill="var(--light)">
    ${phase === 'day' ? sun : moon}
    <path class="mh-cloud" d="M-21 94Q1 88 17 89Q29 68 48 89L82 94Z"/>
    <path class="mh-cloud" d="M72 120L97 114Q112 88 135 113L175 120Z"/>
  </svg>`;
}

function portrait(p, i, text, summary, cause) {
  const role = p.role;
  const status = text.L('Revived', 'Отново в игра');
  return `<span class="mh-player" data-team="${team(role)}" style="--delay:${Math.min(i * 80, 320)}ms">
      ${
        summary
          ? ''
          : `<span class="mh-medal ${p.alive ? 'mh-rise' : 'mh-depart'}">
        ${avatar(p)}
        ${!p.alive && cause === 'pack' ? '<svg aria-hidden="true" class="mh-tracks" viewBox="0 0 100 100"><path d="M56 2Q32 24 6 79Q20 36 56 2ZM81 5Q52 32 19 96Q40 37 81 5ZM94 16Q70 46 42 100Q55 58 94 16Z"/></svg>' : ''}
        ${p.alive ? '' : `<span class="mh-sparks">${marks(8, (i) => `<i style="--dx:${(i % 2 ? -1 : 1) * (18 + 7 * i)}px;--dy:-${55 + (i % 3) * 25}px;--wait:${i * 50}ms">✦</i>`)}</span>${emblem(role)}`}
      </span>`
      }
      <b>#${p.id + 1} ${clean(p.name)}</b>
      <span class="mh-role">${emblem(role)}${clean(text.role(role))}</span>
      ${p.alive ? `<small>↑ ${status}</small>` : text.causes[cause] ? `<small class="mh-cause">${text.causes[cause]}</small>` : ''}
    </span>`;
}
function transition(prev, s, text) {
  const { L } = text;
  const me = s.players[s.id];
  const intro = s.phase === 'night' && s.round === 1;
  // Only compare public player states for this round. A new deal can follow a finished board.
  const changed = intro
    ? []
    : s.players.filter((p) => prev?.players?.[p.id] && p.alive !== prev.players[p.id].alive);
  const phase = text.phase[s.phase] + (s.winner ? '' : ' · ' + s.round);
  if (changed.length) {
    const multi = changed.length > 1;
    const title =
      prev.phase === 'vote' || prev.phase === 'day'
        ? L('Eliminated', multi ? 'Отпаднали' : 'Отпада')
        : changed.some((p) => p.alive)
          ? L('At dawn', 'На разсъмване')
          : L('Lost overnight', multi ? 'Отпаднали през нощта' : 'Отпада през нощта');
    return {
      duration: multi ? 3150 : 2660,
      html: `<span class="mh-label">${phase}</span><strong>${title}</strong>
      <span class="mh-roster" data-size="${Math.min(changed.length, 5)}">${changed.map((p, i) => portrait(p, i, text, changed.length > 4, s.logs.findLast((e) => e.type === 'out' && e.target === p.id)?.cause)).join('')}</span>`,
    };
  }
  if (s.winner) return null;
  const label = intro ? L('Your secret role', 'Твоята тайна роля') : L('Round ', 'Рунд ') + s.round;
  const title = intro ? text.role(me.role) : text.phase[s.phase];
  // These are the publicly listed roles, independent of the shuffled seats.
  const orbit = intro
    ? `<span class="mh-orbit" aria-hidden="true">${s.roster
        .map(
          (role, i) =>
            `<span data-team="${team(role)}" style="--angle:${(i * 360) / s.roster.length}deg">${emblem(role)}</span>`,
        )
        .join('')}</span>`
    : '';
  const power =
    me.role === 'headhunter' && s.contract !== null
      ? text.line({ type: 'contract', target: s.contract }, s.players)
      : text.action[me.role] || text.book[me.role][1];
  const detail = intro
    ? text.teams[team(me.role)] + ' · ' + power
    : s.phase === 'day'
      ? L('Everyone survived.', 'Всички оцеляха.')
      : s.phase === 'night'
        ? L('No one was voted out.', 'Никой не отпадна.')
        : L('Votes needed to eliminate', 'Нужни гласове за отстраняване') + ' · ' + s.required;
  return {
    duration: intro ? 3250 : 1570,
    html: `<span class="mh-art">${orbit}${intro ? `<span class="mh-medal mh-secret" data-team="${team(me.role)}">${emblem(me.role)}</span>` : scene(s.phase)}</span>
    <span class="mh-label">${clean(label)}</span><strong>${clean(title)}</strong>
    <span class="mh-detail">${clean(detail)}</span>`,
  };
}

function updateTokens(prev, s) {
  const tiles = document.getElementById('board').children;
  const reCount = new Set();
  if (s.checked && !prev.checked) {
    const seat = tiles[s.choice];
    seat?.querySelector('.avatar')?.animate([{ scale: 1 }, { scale: 1.14, offset: 0.36 }, { scale: 1 }], {
      duration: 500,
      easing: 'ease-out',
    });
  }
  for (const p of s.players) {
    const was = prev.players[p.id];
    if (was.alive && !p.alive) {
      tiles[p.id].animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0.35, transform: 'scale(.7)', filter: 'brightness(3)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 540, easing: 'ease-out' },
      );
    }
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
  const changed = !prev || s.phase !== prev.phase || s.turn !== prev.turn;
  if (changed) clearMotion();
  if (reduced.matches || !Element.prototype.animate) return;
  if (!changed) return updateTokens(prev, s);
  const passage = transition(prev, s, text);
  if (!passage) return;
  const node = document.createElement('div');
  node.className = 'mh-cue';
  node.dataset.phase = s.phase;
  node.innerHTML =
    '<span aria-hidden="true" class="mh-scenery">' +
    sky +
    horizon +
    '</span>' +
    '<button type="button" class="mh-dismiss" aria-label="' +
    text.L('Dismiss animation', 'Затвори анимацията') +
    '">' +
    passage.html +
    '</button>';
  node.addEventListener('click', clearMotion);
  cue = node;
  document.addEventListener('keydown', dismiss);
  document.body.append(node);
  const fade = node.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
    { duration: passage.duration },
  );
  fade.onfinish = () => {
    if (cue === node) clearMotion();
  };
}
