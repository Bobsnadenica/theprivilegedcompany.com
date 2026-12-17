import { emblem } from './motion.mjs?v=8';
import { team } from './game.mjs?v=8';

// The public deal never changes with claims, private checks or eliminations.
export function mountRoster(parent, s, text, dialog) {
  const { L, teams, book, role } = text;
  const title = L('Roles in play', 'Роли в играта');
  const counts = new Map();
  for (const r of s.roster) counts.set(r, (counts.get(r) || 0) + 1);
  const dealt = Object.keys(book).filter((r) => counts.has(r));
  const roles = ['village', 'pack', 'solo'].flatMap((side) => dealt.filter((r) => team(r) === side));
  const amount = (r) => (counts.get(r) > 1 ? ' ×' + counts.get(r) : '');
  const label = (r) => role(r) + amount(r);
  const sideName = (r) => teams[team(r)];
  const ribbon = document.createElement('div');
  ribbon.className = 'mh-role-strip';
  ribbon.setAttribute('role', 'group');
  ribbon.setAttribute('aria-label', title);
  ribbon.style.setProperty('--across', roles.length <= 8 ? roles.length : Math.ceil(roles.length / 2));
  ribbon.innerHTML = roles
    .map((r) => {
      const name = label(r) + ' · ' + sideName(r);
      return `<button type="button" aria-haspopup="dialog" data-team="${team(r)}" title="${name}" aria-label="${name}">
      ${emblem(r)}${amount(r) ? '<small>' + amount(r) + '</small>' : ''}
    </button>`;
    })
    .join('');
  parent.prepend(ribbon);
  [...ribbon.children].forEach((button, i) => button.addEventListener('click', () => inspect(roles[i])));

  // Share the chat heading on phones so even a full deal costs no message rows.
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'mh-role-strip-open';
  launcher.title = title;
  launcher.setAttribute('aria-label', title);
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.innerHTML = `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
    <path d="M8 3H21V19H8ZM5 6L2 20L13 22M14.5 7L15.5 10L18 11L15.5 12L14.5 15L13.5 12L11 11L13.5 10Z"/>
  </svg><span>${L('Roles', 'Роли')}</span>`;
  parent.querySelector('.loghead .link').before(launcher);
  launcher.addEventListener('click', () => inspect(roles[0]));

  function inspect(initial) {
    dialog(
      title,
      `<div id="mh-role-detail" role="status" aria-atomic="true"></div>
      <div id="mh-role-list" role="group" aria-label="${title}">
        ${roles
          .map(
            (r) => `<button type="button" data-team="${team(r)}" aria-controls="mh-role-detail">
          ${emblem(r)}<span>${label(r)}</span>
        </button>`,
          )
          .join('')}
      </div>`,
    );
    const detail = document.getElementById('mh-role-detail');
    const buttons = [...document.getElementById('mh-role-list').children];
    function select(r) {
      detail.dataset.team = team(r);
      detail.innerHTML = `<strong>${emblem(r)}${label(r)}</strong>
        <small>${sideName(r)}</small><p>${book[r][1]}</p>`;
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(roles[i] === r)));
      buttons[roles.indexOf(r)].scrollIntoView({ block: 'nearest' });
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => select(roles[i])));
    select(initial);
  }
}
