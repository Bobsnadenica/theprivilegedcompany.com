import { decorateSeat } from './tokens.mjs?v=3';
import { createScore } from './music.mjs?v=3';
import { clearMotion, motion, emblem } from './motion.mjs?v=3';
import { roles, team, profile, voteWeight } from './game.mjs?v=3';
import { Room, validCode } from './rooms.mjs?v=3.1';
import { avatar, colors, hairColors, complexions, landscape } from './art.mjs?v=3';
import { clean as esc, words } from './copy.mjs?v=3';

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  modal = $('modal');
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const params = new URLSearchParams(location.search);
let lang = (params.get('lang') || read('tpc-language')) === 'bg' ? 'bg' : 'en';
let text = words(lang === 'bg'),
  L = text.L;
let player = profile({ name: 'Rowan' }),
  draft,
  room,
  state,
  selected = null,
  until = 0,
  toastId,
  score,
  audio;
try {
  if (read('mh-avatar')) player = profile(JSON.parse(read('mh-avatar')));
} catch {}
const icons = {
  play: '<path d="M7 4L20 12L7 20Z" fill="currentColor"/>',
  people:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6M18 14q4 1 4 6"/>',
  book: '<path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/>',
  edit: '<path d="M4 20l5-1 12-12-5-5L4 14zM13 5l5 5"/>',
  back: '<path d="M20 12H4M11 5l-7 7 7 7"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  sound: '<path d="M2 9H6L12 4V20L6 15H2ZM16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
  mute: '<path d="M2 9H6L12 4V20L6 15H2ZM16 9l6 6M22 9l-6 6"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  copy: '<rect x="7" y="7" width="13" height="14" rx="3"/><path d="M4 17V5q0-2 2-2h10"/>',
};
const icon = (k) => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + '</svg>';
const btn = (action, label, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + action + '">' + label + '</button>';
const tool = (key, label, glyph) =>
  '<button class="round" data-do="' +
  key +
  '" title="' +
  label +
  '" aria-label="' +
  label +
  '">' +
  icon(glyph) +
  '</button>';
const num = (n) => '#' + (n + 1);
const name = (s, n) => num(n) + ' ' + esc(s.players[n]?.name);
const info = (message) => {
  clearTimeout(toastId);
  $('toast').textContent = message;
  toastId = setTimeout(() => ($('toast').textContent = ''), 3500);
};
function chime(freq = 440) {
  if (!audio || audio.state !== 'running') return;
  for (const ratio of [1, 1.5, 2]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      time = audio.currentTime + ratio * 0.09;
    osc.frequency.value = freq * ratio;
    osc.connect(gain);
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.018, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.8);
    osc.start(time);
    osc.stop(time + 0.85);
  }
}
function header() {
  document.documentElement.lang = lang;
  document.title = 'Moonhollow · ' + L('Hidden roles', 'Скрити роли');
  $('bar').innerHTML =
    (room
      ? btn('leave', icon('back') + L('Leave', 'Изход'), 'link')
      : '<a href="/dev/index.html?lang=' + lang + '">' + icon('back') + L('Projects', 'Проекти') + '</a>') +
    '<div>' +
    (room ? tool('rules', L('How to play', 'Правила'), 'book') : '') +
    `<button type="button" class="round ${room ? '' : 'music-label'}" data-do="sound" aria-pressed="${!!audio}" aria-label="${L('Music and sound', 'Музика и звук')}" title="${audio ? L('Mute music and sound', 'Спри музиката и звука') : L('Play music and sound', 'Пусни музика и звук')}">${icon(audio ? 'sound' : 'mute')}${room ? '' : L('Music', 'Музика')}</button>` +
    btn('lang', lang === 'en' ? 'БГ' : 'EN', 'round') +
    '</div>';
}
function home() {
  clearMotion();
  score?.setPhase('home');
  document.body.dataset.scene = 'home';
  header();
  stage.innerHTML = `<section class="welcome">
    <div class="crest" aria-hidden="true">✦</div>
    <h1>Moonhollow</h1>
    <p class="tag">${L('Sixteen strangers. Four wolves. Who do you trust?', 'Шестнайсет непознати. Четири вълка. На кого вярваш?')}</p>
    <div class="landing">
      <button class="hero" data-do="edit" aria-label="${esc(player.name)} · ${L('Customize avatar', 'Промени героя')}">
        <span class="portrait">${avatar(player)}</span>
        <span class="nametag">${esc(player.name)} ${icon('edit')}</span>
      </button>
      <div class="menu">
        ${btn('quick', icon('play') + L('Quick play', 'Бърза игра') + icon('next'), 'primary big')}
        ${btn('friends', icon('people') + L('Play with friends', 'Играй с приятели') + icon('next'), 'big')}
        <div class="menu-links">
          ${btn('rules', icon('book') + L('How to play', 'Как се играе'), 'link')}
          ${btn('share', icon('copy') + L('Copy link', 'Копирай линк'), 'link')}
        </div>
      </div>
    </div></section>`;
}
function dialog(title, content) {
  modal.innerHTML =
    tool('close', L('Close', 'Затвори'), 'close') + '<h2 id="modalTitle">' + title + '</h2>' + content;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
// A full cast to start from. Hair, complexion, accessory and cloak remain editable.
function costume(mask) {
  const [hair, skin, hat, coat] = [
    [0, 0, 0, 0],
    [1, 1, 5, 3],
    [7, 2, 1, 1],
    [2, 4, 0, 4],
    [5, 3, 3, 2],
    [6, 0, 0, 5],
    [1, 5, 4, 2],
    [3, 4, 0, 3],
    [4, 2, 2, 0],
    [2, 0, 1, 2],
    [6, 3, 3, 4],
    [5, 4, 0, 1],
    [3, 5, 0, 5],
    [1, 2, 4, 3],
    [7, 3, 5, 0],
    [0, 1, 2, 1],
  ][mask];
  return { mask, hair, skin, hat, coat };
}
function edit() {
  draft = { ...player };
  const palettes = { coat: colors, hair: hairColors, skin: complexions };
  const items = [
    [
      'mask',
      L('Character', 'Герой'),
      Array.from({ length: 16 }, (_, i) => L('Character ', 'Герой ') + (i + 1)),
    ],
    [
      'hat',
      L('Accessory', 'Аксесоар'),
      L(
        ['None', 'Crown', 'Wizard hat', 'Blossom', 'Glasses', 'Eye patch'],
        ['Без', 'Корона', 'Магьосническа шапка', 'Цвете', 'Очила', 'Превръзка'],
      ),
    ],
    ...Object.entries({
      hair: L('Hair', 'Коса'),
      skin: L('Skin tone', 'Цвят на кожата'),
      coat: L('Cloak', 'Пелерина'),
    }).map(([key, label]) => [key, label, palettes[key].map((c, i) => label + ' ' + (i + 1))]),
  ];
  dialog(
    L('Your character', 'Твоят герой'),
    `<form id="avatarForm">
        <div id="preview">${avatar(draft)}</div>
        <label>${L('Nickname', 'Прякор')}<input id="nickname" required maxlength="14" autocomplete="off" value="${esc(draft.name)}"></label>
        ${items
          .map(
            ([key, label, choices]) =>
              '<fieldset class="options-' +
              key +
              '"><legend>' +
              label +
              '</legend>' +
              choices
                .map(
                  (title, i) =>
                    `<button type="button" data-part="${key}" data-id="${i}" aria-label="${title}" title="${title}" aria-pressed="${draft[key] === i}">${palettes[key] ? '<i style="background:' + palettes[key][i] + '"></i>' : avatar(key === 'mask' ? costume(i) : { ...draft, [key]: i })}</button>`,
                )
                .join('') +
              '</fieldset>',
          )
          .join('')}
        <button class="primary">${L('Save character', 'Запази героя')}</button></form>`,
  );
}
function friends(code = '') {
  dialog(
    L('Play with friends', 'Играй с приятели'),
    `
        <p>${L('Create a room, invite friends, then start. Bots fill every empty seat.', 'Създай стая, покани приятели и започни. Ботове заемат свободните места.')}</p>
        ${btn('create', L('Create room', 'Създай стая'), 'primary full')}
        <form id="joinForm"><label>${L('Have a room code?', 'Имаш код за стая?')}
        <input id="code" autocapitalize="characters" autocomplete="off" maxlength="7" placeholder="AB3D4EF" value="${esc(code)}" required></label>
        <button>${L('Join room', 'Влез в стаята')}</button></form>
        <p class="fine">${L('Use a nickname and invite people you trust. PeerJS connects browsers directly, which may expose network addresses to peers. The host runs the game and must stay connected.', 'Използвай прякор и покани хора, на които имаш доверие. PeerJS свързва браузърите пряко и участниците може да видят мрежови адреси. Домакинът управлява играта и трябва да остане онлайн.')}</p>`,
  );
}
function rules() {
  dialog(
    L('How to play', 'Как се играе'),
    `<div class="rules">
    <p>${L('Every match has 16 seats. Your character is public, your role is secret. Pick a player to act, or leave your choice empty to pass. Ready moves on once all living players agree. The timer also ends each phase.', 'Всяка игра има 16 места. Героят ти се вижда, но ролята ти е тайна. Избери играч за действие или не избирай никого, за да пропуснеш. Фазата приключва, когато всички живи играчи са готови или времето изтече.')}</p>
    <p>${L('At night use your power. During the day select someone to ask their role or accuse them. Claims stay in chat. A role icon means you know the role. Each sign shows the voter’s target. The leader needs half the living players’ votes, rounded down. Ties spare everyone. Eliminated players can watch. After ten rounds the game ends in a draw.', 'Нощем използвай силата си. Денем попитай някого за ролята му или го обвини. Твърденията остават в чата. Иконка има само до потвърдените за теб роли. Табелката показва за кого гласува играчът. За да отпадне, водачът трябва да събере поне половината гласове на живите, закръглено надолу. При равенство всички остават. Отпадналите са зрители. След десет рунда без победител играта завършва наравно.')}</p>
    ${['village', 'pack', 'solo']
      .map(
        (t) =>
          '<h3>' +
          text.teams[t] +
          ' · ' +
          roles.filter((r) => team(r) === t).length +
          '</h3><p>' +
          text.goals[t] +
          '</p>' +
          Object.keys(text.book)
            .filter((r) => team(r) === t)
            .map(
              (r) =>
                '<p><b>' +
                emblem(r) +
                ' ' +
                text.role(r) +
                ' × ' +
                roles.filter((x) => x === r).length +
                '</b> ' +
                text.book[r][1] +
                '</p>',
            )
            .join(''),
      )
      .join('')}
    <p>${L('A successful sixth theft wins first, even on a night when the wolves reach half. A tied pack vote means a quiet night.', 'Шестият успешен обир печели дори ако същата нощ вълците станат половината от оцелелите. При равен вот на глутницата няма нападение.')}</p></div>`,
  );
}
function connect(mode, code) {
  modal.close();
  state = null;
  room = new Room(player, receive, (why) => {
    reset();
    dialog(
      L('Room closed', 'Стаята е затворена'),
      '<p>' + text.errors[why] + '</p>' + btn('friends', L('Try again', 'Опитай пак'), 'primary full'),
    );
    modal.querySelector('[data-do="friends"]').onclick = (event) => {
      event.stopPropagation();
      friends(why === 'offline' ? code || '' : '');
    };
  });
  header();
  stage.innerHTML =
    '<section class="panel center"><h2>' +
    L('Connecting…', 'Свързване…') +
    '</h2>' +
    btn('exit', L('Cancel', 'Отказ')) +
    '</section>';
  if (mode === 'quick') room.quick();
  else room.connect(code);
}
function reset() {
  modal.close();
  room?.close();
  state = null;
  room = null;
  selected = null;
  home();
}
function lobby(s) {
  clearMotion();
  document.body.dataset.scene = 'lobby';
  stage.innerHTML = `<section class="panel center lobby">
    <h2>${L('Gather your friends', 'Събери приятели')}</h2>
    <p>${L('Private room code', 'Код за частна стая')}</p>
    ${btn('copy', '<strong>' + room.code + '</strong>' + icon('copy'), 'code')}
    ${btn('invite', L('Copy invitation link', 'Копирай поканата'), 'link')}
    <div class="guests">${s.people.map((person) => '<span>' + avatar(person) + esc(person.name) + '</span>').join('')}</div>
    <p>${L('Players', 'Играчи')} · ${s.people.length}/16 &nbsp; ${L('Bots', 'Ботове')} · ${16 - s.people.length}</p>
    ${room.host ? btn('start', L('Start match', 'Започни играта'), 'primary full') : '<p>' + L('Waiting for the host to start…', 'Изчакване на домакина…') + '</p>'}
    <p class="fine">${L('Keep this tab open. If a guest leaves, a bot takes over.', 'Не затваряй този раздел. Ако гост напусне, бот заема мястото му.')}</p></section>`;
}
function clock() {
  if (!$('clock')) return;
  const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  $('clock').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  $('clock').classList.toggle('urgent', left < 9);
}
setInterval(clock, 300);
function receive(s) {
  const previous = state;
  const changed = s.turn !== state?.turn || s.phase !== state?.phase;
  if (changed) {
    modal.close();
    selected = null;
    score?.setPhase(s.phase);
    if (s.phase !== 'lobby') chime(s.phase === 'night' ? 246.94 : 370);
  }
  state = s;
  if (s.phase === 'lobby') return lobby(s);
  until = Date.now() + s.remaining;
  if (changed) {
    board(s);
    window.scrollTo(0, 0);
  }
  paint(s);
  motion(previous, s, text);
}
function outcome(s) {
  const labels = {
    village: L('The village wins', 'Селото печели'),
    pack: L('The pack wins', 'Глутницата печели'),
    solo: L('The Lantern Thief wins', 'Крадецът на фенери печели'),
    draw: L('Draw', 'Равенство'),
  };
  const reasons = {
    village: L(
      'All the wolves and the Lantern Thief are out.',
      'Всички вълци и крадецът на фенери отпаднаха.',
    ),
    pack: L(
      'The wolves control at least half the surviving seats.',
      'Вълците вече са поне половината от оцелелите.',
    ),
    solo:
      s.marks === 6
        ? L('The Lantern Thief escaped with six lanterns.', 'Крадецът на фенери избяга с шест фенера.')
        : L(
            'The Lantern Thief survived to the last two without a wolf.',
            'Крадецът на фенери остана сред последните двама без жив вълк.',
          ),
    draw: L('Ten rounds passed without a winner.', 'Десет рунда без победител.'),
  };
  return {
    title: labels[s.winner],
    reason: reasons[s.winner],
    result:
      s.winner === 'draw'
        ? text.phase.end
        : team(s.players[s.id].role) === s.winner
          ? L('Victory', 'Победа')
          : L('Defeat', 'Загуба'),
  };
}
function board(s) {
  const me = s.players[s.id],
    end = s.phase === 'end';
  document.body.dataset.scene = s.phase;
  const spirits = s.phase === 'night' && (!me.alive || me.role === 'medium');
  const chat =
    spirits ||
    (me.alive &&
      (s.phase === 'day' || s.phase === 'vote' || (s.phase === 'night' && team(me.role) === 'pack')));
  const whisper = chat && s.phase === 'day' && me.role === 'alpha';
  stage.innerHTML = `<section class="game">
    <div class="phase">
    <h2>${emblem(end ? 'bell' : s.phase)} ${end ? esc(outcome(s).title) : text.phase[s.phase] + ' ' + s.round}</h2>
    <span>${s.players.filter((p) => p.alive).length}/16 ${L('alive', 'живи')} · ${L('Lanterns', 'Фенери')} ${s.marks}/6</span>
    ${end ? '' : '<strong id="clock"></strong>'}</div>
    <div class="table">
    <section class="seats"><div id="identity"></div><div id="board"></div><div id="actions"></div></section>
    <aside><div class="loghead">${spirits ? L('Spirit chat', 'Чат с духовете') : chat && s.phase === 'night' ? L('Pack chat', 'Чат на глутницата') : L('Village journal', 'Селски дневник')}${btn('notes', L('My clues', 'Моите улики'), 'link')}</div>
    <div id="log" role="log" tabindex="0" aria-label="${L('Game events', 'Събития')}" aria-live="polite"></div>
    ${whisper ? '<label class="whisper"><input type="checkbox" id="whisper">' + L('Send to pack only', 'Само до глутницата') + '</label>' : ''}
    ${chat ? '<form id="chat"><input aria-label="' + L('Message', 'Съобщение') + '" placeholder="' + (spirits ? L('Speak anonymously…', 'Пиши анонимно…') : L('Say something…', 'Съобщение…')) + '" maxlength="160" autocomplete="off" required><button aria-label="' + L('Send', 'Изпрати') + '">' + icon('next') + '</button></form>' : ''}
    </aside></div></section>`;
  clock();
}
function patch(id, html) {
  const elem = $(id);
  if (elem._last === html) return;
  const active = elem.contains(document.activeElement) ? document.activeElement.dataset.do : null;
  elem.innerHTML = html;
  elem._last = html;
  if (active)
    Array.from(elem.querySelectorAll('button'))
      .find((b) => b.dataset.do === active)
      ?.focus({ preventScroll: true });
}
function paint(s) {
  const me = s.players[s.id],
    day = s.phase === 'day',
    end = s.phase === 'end';
  let hint = text.action[me.role] || text.book[me.role][1];
  if (s.phase === 'night') {
    if (me.role === 'wolfseer' && s.resigned) hint = text.action.wolf;
    if (s.checked) hint = text.line(s.info.at(-1), s.players);
    if (me.role === 'medium' && !s.targets.length)
      hint = s.spent
        ? L('Revival used. Speak to the departed.', 'Връщането е използвано. Говори с духовете.')
        : L('No fallen villager yet.', 'Няма отпаднали от селото.');
    if (me.role === 'bodyguard' && s.spent)
      hint = L('Last life. Choose whom to guard.', 'Последен живот. Избери кого да пазиш.');
    if (me.role === 'bell' && me.revealed)
      hint = L('Your vote now counts twice.', 'Гласът ти вече се брои два пъти.');
  }
  if (day) hint = L('Select someone to question or accuse.', 'Избери кого да попиташ или обвиниш.');
  if (s.phase === 'vote')
    hint =
      L('Vote for one suspect. Minimum votes · ', 'Гласувай за заподозрян. Нужни гласове · ') + s.required;
  if (s.injured) hint = L('Injured · You leave after the vote.', 'Ранен · Отпадаш след вота.');
  if (!me.alive) hint = L('You’re out. Watch the others play.', 'Отпадна. Наблюдавай играта.');
  if (s.settling) hint = L('Counting votes…', 'Преброяване на гласовете…');
  patch(
    'identity',
    end
      ? '<strong>' + outcome(s).result + '</strong><span>' + esc(outcome(s).reason) + '</span>'
      : btn(
          'notes',
          emblem(me.role) +
            '<span><small>' +
            L('Your role', 'Твоята роля') +
            ' · ' +
            esc(text.teams[team(me.role)]) +
            '</small><b>' +
            esc(text.role(me.role)) +
            '</b></span>',
          'role ' + team(me.role),
        ) +
          '<span>' +
          esc(hint) +
          '</span>',
  );
  const chosen = day ? selected : s.choice;
  const grid = $('board');
  for (const p of s.players) {
    const id = p.id,
      mine = id === s.id,
      available = !s.settling && s.targets.includes(id);
    const votes = s.players.reduce(
      (sum, q) => sum + (q.vote === id ? voteWeight(q.role, s.phase, q.revealed) : 0),
      0,
    );
    const sub = p.role ? text.role(p.role) : p.bot ? L('Bot', 'Бот') : L('Player', 'Играч');
    const badge = votes ? String(votes) : s.marked.includes(id) || s.tag === id ? '✧' : !p.alive ? '×' : '';
    const cls = 'seat' + (mine ? ' mine' : '') + (!p.alive ? ' gone' : '') + (chosen === id ? ' chosen' : '');
    let slot = grid.children[id];
    if (!slot) {
      slot = document.createElement('button');
      slot.dataset.do = 'seat' + id;
      slot.innerHTML = '<i>' + num(id) + '</i>' + avatar(p) + '<b></b><small></small><em></em>';
      grid.append(slot);
    }
    slot.className = cls + (p.role ? ' known' : '');
    if (p.role) slot.dataset.team = team(p.role);
    else delete slot.dataset.team;
    slot.disabled = !available;
    slot.setAttribute('aria-pressed', String(chosen === id));
    slot.querySelector('b').textContent = mine ? L('You', 'Ти') : p.name;
    slot.querySelector('small').textContent = sub;
    slot.querySelector('em').textContent = badge;
    slot.title =
      num(id) +
      ' ' +
      p.name +
      ' · ' +
      (p.role ? L('Verified', 'Потвърдено') + ' · ' + sub + ' · ' + text.book[p.role][1] : sub);
    slot.setAttribute(
      'aria-description',
      [
        p.role ? L('Verified role', 'Потвърдена роля') : '',
        votes ? L('Votes ', 'Гласове ') + votes : '',
        !p.alive ? L('Eliminated', 'Отпада') : '',
      ]
        .filter(Boolean)
        .join(', '),
    );
    decorateSeat(slot, p, { L, phase: s.phase, players: s.players });
  }
  const waiting = !me.alive && s.players.some((p) => p.alive && !p.bot);
  let actions = '';
  if (end) {
    actions =
      (room.host
        ? btn(
            'replay',
            room.quickMode ? L('Play again', 'Играй отново') : L('Return to room', 'Към стаята'),
            'primary',
          )
        : '') + btn('exit', L('Menu', 'Меню'));
  } else {
    if (me.alive && day) {
      if (selected !== null) {
        if (s.asked !== selected && !s.players[selected].revealed)
          actions += btn('ask', L('Ask role ', 'Попитай ') + num(selected));
        if (!s.accused) actions += btn('accuse', L('Accuse ', 'Обвини ') + num(selected));
      }
      if (me.role === 'bell' && !me.revealed) actions += btn('reveal', L('Prove role', 'Докажи роля'));
      if (!me.revealed && !s.declared) actions += btn('claim', L('Claim role', 'Обяви роля'));
    } else if (me.alive && s.targets.length) {
      actions += '<span>' + (chosen === null ? L('No selection', 'Без избор') : name(s, chosen)) + '</span>';
    }
    if (me.alive && s.canInspect && chosen !== null)
      actions += btn('inspect', L('Check ', 'Провери ') + num(chosen));
    if (me.alive && me.role === 'wolfseer' && s.canInspect)
      actions += btn('resign', L('Join hunt', 'Към лова'));
    if (
      me.alive &&
      chosen !== null &&
      !s.settling &&
      ((me.role === 'junior' && team(s.players[chosen].role) !== 'pack') || (me.role === 'loud' && day))
    ) {
      actions += btn(
        'mark',
        (s.tag === chosen ? L('Unmark ', 'Отмени ') : L('Mark ', 'Бележи ')) + num(chosen),
      );
    }
    if (!waiting && !s.settling)
      actions += btn(
        'ready',
        s.ready
          ? L('Waiting… Undo', 'Изчакване… Откажи')
          : room.quickMode
            ? s.phase === 'night'
              ? L('To dawn', 'Към изгрева')
              : day
                ? L('To vote', 'Към вота')
                : L('Count votes', 'Преброй')
            : L('Ready', 'Готов'),
        'primary',
      );
  }
  if (me.alive && s.tag !== null && !end)
    actions = '<span>' + L('Marked ', 'Белязан ') + num(s.tag) + '</span>' + actions;
  patch(
    'actions',
    s.settling ? '<span class="counting">' + L('Final votes', 'Последни гласове') + '</span>' : actions,
  );
  const log = $('log'),
    bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 45;
  for (const entry of s.logs) {
    if (entry.seq <= Number(log.dataset.seq || 0)) continue;
    const el = document.createElement('div'),
      by = s.players[entry.by];
    if (by) {
      const label = document.createElement('b');
      label.textContent = num(by.id) + ' ' + by.name + (by.bot ? ' · ' + L('Bot', 'Бот') : '');
      el.append(label);
      if (['claim', 'repeat', 'report', 'suspects'].includes(entry.type)) {
        const tag = document.createElement('span');
        tag.className = 'hearsay';
        tag.textContent = L('Unverified', 'Непотвърдено');
        label.append(tag);
      }
    } else
      el.className =
        entry.type === 'brief'
          ? 'brief'
          : ['read', 'aura', 'noLead', 'suspects', 'injured', 'saved', 'spirit'].includes(entry.type)
            ? 'private'
            : 'event';
    if (['out', 'confirmed', 'revived', 'read'].includes(entry.type) && roles.includes(entry.role))
      el.insertAdjacentHTML('beforeend', emblem(entry.role) + ' ');
    el.append(document.createTextNode(text.line(entry, s.players)));
    log.append(el);
    log.dataset.seq = entry.seq;
  }
  while (log.children.length > 85) log.firstElementChild.remove();
  if (bottom) log.scrollTop = log.scrollHeight;
}
function notes() {
  const me = state.players[state.id],
    side = team(me.role);
  dialog(
    emblem(me.role) + ' ' + esc(text.role(me.role)),
    `<h3>${esc(text.teams[side])}</h3>
    <p>${esc(text.goals[side])}</p><p>${esc(text.book[me.role]?.[1])}</p>
    ${state.spent ? '<p>' + (me.role === 'medium' ? L('Revival used.', 'Връщането е използвано.') : L('Your protection has been used.', 'Защитата ти е използвана.')) + '</p>' : ''}
    ${state.resigned ? '<p>' + L('You gave up role checks to hunt.', 'Отказа се от проверките и вече ловуваш.') + '</p>' : ''}
    <h3>${L('Roles you know', 'Известни роли')}</h3>
    ${state.players
      .filter((p) => p.role)
      .map(
        (p) =>
          '<p class="known-line">' +
          emblem(p.role) +
          ' ' +
          name(state, p.id) +
          ' · <b>' +
          esc(text.role(p.role)) +
          '</b></p>',
      )
      .join('')}
    <h3>${L('Private clues', 'Лични улики')}</h3>
    ${state.info.length ? state.info.map((e) => '<p>' + esc(e.round) + ' · ' + esc(text.line(e, state.players)) + '</p>').join('') : '<p>' + L('No new clues yet.', 'Все още няма нови улики.') + '</p>'}`,
  );
}
const move = (kind, extra = {}) => room?.move({ kind, turn: state.turn, ...extra });
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    info(L('Copied', 'Копирано'));
  } catch {
    dialog(L('Copy', 'Копирай'), '<input readonly value="' + esc(value) + '">');
    modal.querySelector('input').select();
  }
}
document.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (button) clearMotion();
  if (!button || button.disabled) return;
  if (button.dataset.part) {
    const key = button.dataset.part,
      id = Number(button.dataset.id);
    if (key === 'mask') Object.assign(draft, costume(id));
    else draft[key] = id;
    for (const choice of modal.querySelectorAll('[data-part]')) {
      const part = choice.dataset.part,
        index = Number(choice.dataset.id);
      choice.setAttribute('aria-pressed', String(index === draft[part]));
      if (part === 'hat' && key !== 'hat') choice.innerHTML = avatar({ ...draft, hat: index });
    }
    $('preview').innerHTML = avatar(draft);
    return;
  }
  const key = button.dataset.do;
  if (!key) return;
  if (key.startsWith('seat')) {
    const target = Number(key.slice(4));
    if (state.phase === 'day') {
      selected = selected === target ? null : target;
      paint(state);
    } else move('pick', { target });
    return;
  }
  if (key.startsWith('claim-')) {
    modal.close();
    move('claim', { role: key.slice(6) });
    return;
  }
  switch (key) {
    case 'close':
      modal.close();
      break;
    case 'lang': {
      lang = lang === 'en' ? 'bg' : 'en';
      save('tpc-language', lang);
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
      text = words(lang === 'bg');
      L = text.L;
      header();
      if (!room) home();
      else if (state?.phase === 'lobby') lobby(state);
      else if (state) {
        const draft = $('chat')?.querySelector('input').value;
        const whisper = $('whisper')?.checked;
        board(state);
        paint(state);
        if (draft) $('chat').querySelector('input').value = draft;
        if (whisper && $('whisper')) $('whisper').checked = true;
      }
      break;
    }
    case 'sound': {
      if (audio) {
        const previous = audio,
          oldScore = score;
        audio = null;
        score = null;
        header();
        await oldScore?.stop();
        await previous.close();
      } else {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return info(L('Audio unavailable', 'Звукът не е достъпен'));
        try {
          const ctx = new Audio();
          audio = ctx;
          const ready = ctx.resume();
          score = createScore(ctx);
          score.setPhase(state?.phase || 'home');
          header();
          await ready;
        } catch {
          score?.stop();
          audio?.close();
          audio = score = null;
          header();
          info(L('Audio unavailable', 'Звукът не е достъпен'));
        }
      }
      break;
    }
    case 'edit':
      edit();
      break;
    case 'rules':
      rules();
      break;
    case 'friends':
      friends();
      break;
    case 'quick':
      connect('quick');
      break;
    case 'create':
      connect('host');
      break;
    case 'copy':
      copy(room.code);
      break;
    case 'share':
    case 'invite': {
      const link = new URL('/share/moonhollow/', location.origin);
      if (lang === 'bg') link.searchParams.set('lang', lang);
      if (key === 'invite') link.hash = room.code;
      copy(link.href);
      break;
    }
    case 'start':
      room.start();
      break;
    case 'notes':
      notes();
      break;
    case 'inspect':
      move('inspect');
      break;
    case 'mark':
      move('tag', { target: state.phase === 'day' ? selected : state.choice });
      break;
    case 'resign':
      dialog(
        L('Join the hunt?', 'Включваш ли се в лова?'),
        '<p>' +
          L(
            'You will permanently lose role checks and vote with the pack each night.',
            'Губиш завинаги проверките на роли и ще гласуваш с глутницата всяка нощ.',
          ) +
          '</p>' +
          btn('confirm-resign', L('Give up checks', 'Отказвам се от проверките'), 'primary full'),
      );
      break;
    case 'confirm-resign':
      modal.close();
      move('resign');
      break;
    case 'ready':
      move('ready');
      break;
    case 'ask':
    case 'accuse':
      move(key, { target: selected });
      if (matchMedia('(max-width:760px)').matches) $('log').scrollIntoView({ block: 'nearest' });
      break;
    case 'reveal':
      dialog(
        L('Reveal yourself as Mayor?', 'Разкриваш ли се като кмет?'),
        '<p>' +
          L(
            'Everyone will see your verified role for the rest of the match. Your vote will then count twice.',
            'Всички ще виждат потвърдената ти роля до края на играта. След това гласът ти ще се брои два пъти.',
          ) +
          '</p>' +
          btn('prove', L('Reveal to everyone', 'Разкрий пред всички'), 'primary full'),
      );
      break;
    case 'prove':
      modal.close();
      move('reveal');
      break;
    case 'claim':
      dialog(
        L('Claim a role', 'Обяви роля'),
        '<p>' +
          L(
            'This sends a message to everyone. You can bluff. Your real role stays the same.',
            'Всички ще видят съобщението. Можеш да блъфираш. Истинската ти роля остава същата.',
          ) +
          '</p>' +
          btn(
            'claim-' + state.players[state.id].role,
            L('Claim my role · ', 'Моята роля · ') + text.role(state.players[state.id].role),
            'primary full',
          ) +
          '<h3>' +
          L('Bluff', 'Блъфирай') +
          '</h3><div class="claims">' +
          Object.keys(text.book)
            .filter((r) => r !== state.players[state.id].role)
            .map((r) => btn('claim-' + r, emblem(r) + text.role(r)))
            .join('') +
          '</div>',
      );
      break;
    case 'replay':
      room.rematch();
      break;
    case 'leave':
      dialog(
        L('Leave the game?', 'Излизаш ли?'),
        '<p>' +
          (room.host && !room.quickMode
            ? L('This closes the room for everyone.', 'Стаята ще се затвори за всички.')
            : L('You cannot rejoin this match.', 'Не можеш да се върнеш в тази игра.')) +
          '</p>' +
          btn('exit', L('Leave', 'Изход'), 'primary full'),
      );
      break;
    case 'exit':
      reset();
      break;
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  switch (e.target.id) {
    case 'avatarForm':
      draft.name = $('nickname').value;
      player = profile(draft);
      save('mh-avatar', JSON.stringify(player));
      modal.close();
      home();
      break;
    case 'joinForm': {
      const value = $('code').value.trim().toUpperCase();
      if (validCode(value)) connect('join', value);
      else {
        $('code').setCustomValidity(
          L('Enter the seven characters of your code.', 'Въведи седемте знака на кода.'),
        );
        $('code').reportValidity();
      }
      break;
    }
    case 'chat': {
      const field = e.target.querySelector('input');
      if (field.value.trim()) {
        move('say', { text: field.value, whisper: !!$('whisper')?.checked });
        field.value = '';
      }
      break;
    }
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'code') e.target.setCustomValidity('');
});
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) audio.suspend().catch(() => {});
  else audio.resume().catch(() => {});
});
window.addEventListener('pagehide', () => room?.close());
window.addEventListener('pageshow', () => {
  if (room?.closed) reset();
});
$('land').innerHTML = landscape();
home();
function readInvite() {
  const invitation = location.hash.slice(1).toUpperCase();
  if (!validCode(invitation) || room) return;
  history.replaceState(null, '', location.pathname + location.search);
  friends(invitation);
}
window.addEventListener('hashchange', readInvite);
readInvite();
