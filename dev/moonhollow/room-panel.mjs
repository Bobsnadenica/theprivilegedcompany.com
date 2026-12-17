import { choices, defaults, composition } from './settings.mjs?v=8';
import { emblem } from './motion.mjs?v=8';

function setLabel(key, L) {
  if (key === 'rotate') return L('Random each match', 'Случаен за всяка игра');
  if (key === 'eclipse') return L('Eclipse', 'Затъмнение');
  return L('Classic', 'Класически');
}

function setPreview(key, size, { L, role }) {
  if (key === 'rotate')
    return L(
      'Classic or Eclipse, chosen when the match starts.',
      'При старта се избира „Класически“ или „Затъмнение“.',
    );
  if (key === 'classic') return L('The original Moonhollow roles.', 'Първоначалните роли в Moonhollow.');
  const featured = ['detective', 'witch', 'shadow'];
  if (size >= 11) featured.push('gunner');
  if (size >= 14) featured.push('flower');
  if (size === 16) featured.push('beast');
  return featured.map(role).join(' · ');
}

export function lineup(size, text) {
  return `<div class="lineup">${Object.entries(composition(size))
    .filter(([, n]) => n)
    .map(
      ([side, n]) =>
        `<span data-team="${side}">${emblem({ village: 'twin', pack: 'wolf', solo: 'fool' }[side])}${side === 'solo' && n > 1 ? text.L('Solo', 'Самотници') : text.teams[side]} <b>${n}</b></span>`,
    )
    .join('')}</div>`;
}

export function setup(text, dialog, save, lobby) {
  const { L, role } = text;
  const settings = lobby?.settings || defaults;
  const sec = L('s', ' с');
  function select(key, label, format) {
    return `<label>${label}<select name="${key}">${choices[key]
      .map(
        (value) =>
          `<option value="${value}" ${settings[key] === value ? 'selected' : ''} ${key === 'size' && lobby?.people.length > value ? 'disabled' : ''}>${format(value)}</option>`,
      )
      .join('')}</select></label>`;
  }
  const time = (n) => n + sec;
  const solo = (r) => (r === 'random' ? L('Random', 'Случайна') : role(r));
  dialog(
    L('Room settings', 'Настройки на стаята'),
    `<form id="room-settings">
    <div class="room-row">
      ${select('size', L('Total players', 'Общо играчи'), (n) => n)}
      ${select('fill', L('Empty seats', 'Свободни места'), (on) => (on ? L('Fill with bots', 'Добави ботове') : L('Friends only', 'Само приятели')))}
    </div>
    <p class="fine" id="room-hint"></p>
    <output id="room-lineup"></output>
    <div id="solo-options">
    <div id="lineup-options">
      <div class="room-row">
        ${select('lineup', L('Role set', 'Набор от роли'), (key) => setLabel(key, L))}
      </div>
      <p class="fine" id="lineup-preview" aria-live="polite"></p>
    </div>
    <h3>${L('Solo roles', 'Самостоятелни роли')}</h3>
    <div class="room-row">
    ${select('voting', L('Vote objective', 'Цел при вота'), solo)}
    ${select('killer', L('Solo killer', 'Убиец'), solo)}
    </div></div>
    <h3>${L('Phase timers', 'Време за игра')}</h3>
    <div class="room-row clocks">
    ${select('night', L('Night', 'Нощ'), time)}
    ${select('day', L('Discussion', 'Разговор'), time)}
    ${select('vote', L('Voting', 'Вот'), time)}
    </div>
    <button class="primary full" type="submit">${lobby ? L('Save changes', 'Запази промените') : L('Create room', 'Създай стая')}</button>
  </form>`,
  );
  const form = document.getElementById('room-settings');
  const get = (key) => form.elements.namedItem(key);
  function update() {
    const n = Number(get('size').value);
    document.getElementById('room-lineup').innerHTML = lineup(n, text);
    document.getElementById('room-hint').textContent =
      get('fill').value === 'true'
        ? L(
            'Start whenever you like. Bots take open seats and replace players who leave.',
            'Започни по всяко време. Ботове заемат свободните места и заместват напусналите играчи.',
          )
        : L(
            'Wait for all ' + n + ' players. If a guest leaves mid-game, everyone returns to the lobby.',
            'Изчакай всички ' +
              n +
              ' играчи. Ако гост напусне по време на играта, всички се връщат в стаята.',
          );
    document.getElementById('solo-options').hidden = n < 5;
    document.getElementById('lineup-options').hidden = n < 10;
    document.getElementById('lineup-preview').textContent =
      n < 10 ? '' : setPreview(get('lineup').value, n, text);
    get('killer').closest('label').hidden = n < 10;
  }
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const settings = Object.fromEntries(
      Object.entries(choices).map(([key, values]) => [key, values.find((v) => String(v) === get(key).value)]),
    );
    if (settings.size < 10) {
      settings.lineup = 'classic';
      settings.killer = 'random';
    }
    if (settings.size < 5) settings.voting = 'random';
    save(settings);
  });
  update();
}

export function lobbyDetails(s, text, host) {
  const { size, fill, night, day, vote, lineup: set, voting, killer } = s.settings;
  const { L, role } = text;
  const count = s.people.length;
  const open = size - count;
  const sec = L('s', ' с');
  const solo = [size >= 5 && voting, size >= 10 && killer].filter((v) => v && v !== 'random');
  return `
    ${s.interrupted ? `<p role="status">${L('A guest left. Invite them back to start a new deal.', 'Гост напусна. Покани го отново за ново раздаване.')}</p>` : ''}
    <strong>${L('Players', 'Играчи')} ${count}/${size} · ${fill ? L('Bots', 'Ботове') + ' ' + open : L('Friends only', 'Само приятели')}</strong>
    ${lineup(size, text)}
    <small><b>${setLabel(set, L)}</b>${size >= 10 ? ' · ' + setPreview(set, size, text) : ''}</small><br>
    ${solo.length ? `<small>${solo.map(role).join(' · ')}</small><br>` : ''}
    <small>${L('Night', 'Нощ')} ${night}${sec} · ${L('Discussion', 'Разговор')} ${day}${sec} · ${L('Vote', 'Вот')} ${vote}${sec}</small>
    ${
      host
        ? `<button data-do="settings" class="link">${L('Edit room settings', 'Настройки на стаята')}</button>
      <button class="primary full" data-do="start" ${!fill && open ? 'disabled' : ''}>${!fill && open ? L('Waiting for players', 'Изчакване на играчи') + ' · ' + count + '/' + size : L('Start match', 'Започни играта')}</button>`
        : `<p>${L('Waiting for the host to start…', 'Изчакване на домакина…')}</p>`
    }
    <p class="fine">${L('Keep this tab open. ', 'Остави раздела отворен. ')}${fill ? L('A bot takes over if a guest leaves.', 'Ако гост напусне, бот заема мястото му.') : L('If a guest leaves mid-game, everyone returns to the lobby.', 'Ако гост напусне по време на играта, всички се връщат в стаята.')}</p>`;
}
