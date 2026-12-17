import { mountRoster } from './roster.mjs?v=8';
import { powers, choosePower } from './powers-ui.mjs?v=8';
import { mentioned } from './talk.mjs?v=8';
import { setup, lobbyDetails } from './room-panel.mjs?v=8';
import { showSpeech } from './speech.mjs?v=8';
import { composeCheck, recentCheck } from './discussion.mjs?v=8';
import { clearing } from './clearing.mjs?v=8';
import { ledger } from './ledger.mjs?v=8';
import { mountChat } from './mobile.mjs?v=8';
import { decorateSeat } from './tokens.mjs?v=8';
import { createScore } from './music.mjs?v=8';
import { clearMotion, motion, emblem } from './motion.mjs?v=8';
import { roles, team, profile, voteWeight, activeTeams, hasKiller } from './game.mjs?v=8';
import { Room, validCode } from './rooms.mjs?v=8';
import { openWardrobe } from './wardrobe.mjs?v=8';
import { avatar, landscape } from './art.mjs?v=8';
import { clean as esc, words } from './copy.mjs?v=8';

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
      ? `<button data-do="leave" aria-label="${L('Leave', 'Изход')}" class="link">${icon('back')}<span>${L('Leave', 'Изход')}</span></button>`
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
    <p class="tag">${L('Villagers. Wolves. Solo players. Who do you trust?', 'Селяни. Вълци. Самотници. На кого вярваш?')}</p>
    <div class="landing">
      <button class="hero" data-do="edit" aria-label="${esc(player.name)} · ${L('Customize avatar', 'Промени героя')}">
        <span class="portrait">${avatar(player, true)}</span>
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
function edit() {
  openWardrobe(player, L, dialog, (updated) => {
    player = profile(updated);
    save('mh-avatar', JSON.stringify(player));
    modal.close();
    home();
  });
}
function friends(code = '') {
  dialog(
    L('Play with friends', 'Играй с приятели'),
    `
        <p>${L('Choose 4–16 players, set the timers and invite your friends. Bots are optional.', 'Избери от 4 до 16 играчи, задай времето и покани приятели. Ботовете са по избор.')}</p>
        ${btn('create', L('Create room', 'Създай стая'), 'primary full')}
        <form id="joinForm"><label>${L('Have a room code?', 'Имаш код за стая?')}
        <input id="code" autocapitalize="characters" autocomplete="off" maxlength="7" placeholder="AB3D4EF" value="${esc(code)}" required></label>
        <button>${L('Join room', 'Влез в стаята')}</button></form>
        <p class="fine">${L('Use a nickname and invite people you trust. PeerJS connects browsers directly, which may expose network addresses to peers. The host runs the game and must stay connected.', 'Използвай прякор и покани хора, на които имаш доверие. PeerJS свързва браузърите пряко и участниците може да видят мрежови адреси. Домакинът управлява играта и трябва да остане онлайн.')}</p>`,
  );
}
function rules() {
  const heading = (side) =>
    text.teams[side] + (state?.roster ? ' · ' + state.roster.filter((r) => team(r) === side).length : '');
  dialog(
    L('How to play', 'Как се играе'),
    `<div class="rules">
    <p>${L('Quick play has 10 villagers, 4 wolves and 2 solo players. Private rooms scale the roles to fit the group. Tap your role for private clues. Tap an avatar at night to use your power. Seer checks, Detective comparisons and poison take effect immediately. Other night actions resolve at dawn.', 'В бързата игра има 10 души от селото, 4 вълка и 2 самотници. В частните стаи ролите зависят от броя играчи. Докосни ролята си за лични улики. Нощем докосни герой, за да използваш силата си. Проверките на провидците, сравненията на детектива и отровата действат веднага. Останалите нощни действия се изпълняват на разсъмване.')}</p>
    <p>${L('Claim a role and share a check once per day. You can bluff. Try “I’m Seer, #6 is a wolf”, “Role #4?” or “#4 who did you check?” Tap a name in chat to address that player. Bots understand short messages in either language.', 'Веднъж на ден можеш да обявиш роля и да споделиш проверка. Можеш и да блъфираш. Пробвай „Аз съм провидец, #6 е вълк“, „Роля #4?“ или „#4, кого провери?“. Докосни име в чата, за да отговориш. Ботовете разбират кратки съобщения и на двата езика.')}</p>
    <p>${L('During discussion, choose someone to question or accuse. Use your notebook to track claims, votes and suspicions. Only known roles get icons. In voting, tap a player to raise your sign or tap again to abstain. A single leader needs half the living players’ votes, rounded down. Ties spare everyone.', 'При обсъждането избери кого да разпиташ или обвиниш. В бележника следиш твърденията, вота и подозренията си. Иконки имат само известните ти роли. При вота докосни играч, за да гласуваш, или докосни отново за отказ. Водачът отпада при поне половината гласове на живите, закръглено надолу. При равенство никой не отпада.')}</p>
    <p>${L('Try “any info?”, “why #4?”, “who do we vote for?” or “check #6”. A Detective can write “2=5” for the same team or “2≠5” for different teams. A highlighted message mentions you.', 'Пробвай „Има ли инфо?“, „Защо #4?“, „За кого гласуваме?“ или „Провери #6“. Детективът може да напише „2=5“ за един отбор или „2≠5“ за различни отбори. Оцветените съобщения те споменават.')}</p>
    <p>${L('Each phase ends when its timer runs out. A match ends in a draw after ten rounds.', 'Всяка фаза приключва, когато времето изтече. След десет рунда без победител играта завършва наравно.')}</p>
    <h3>${heading('village')}</h3>
    <p>${text.goals.village}</p>
    ${roleList('village')}
    <h3>${heading('pack')}</h3>
    <p>${text.goals.pack} ${L('A tied hunt picks one of the leading targets at random.', 'При равенство глутницата напада един от водачите на случаен принцип.')}</p>
    ${roleList('pack')}
    ${activeTeams(state?.roster || roles).includes('solo') ? `<h3>${heading('solo')}</h3><p>${text.goals.solo}</p>${roleList('solo')}` : ''}</div>`,
  );
}
function roleList(side) {
  const available = state?.roster || roles;
  return roles
    .filter((r) => team(r) === side && available.includes(r))
    .map(
      (r) =>
        '<p><b>' +
        emblem(r) +
        ' ' +
        text.role(r) +
        (r === 'twin' ? ' × 2' : '') +
        '</b> ' +
        text.book[r][1] +
        '</p>',
    )
    .join('');
}
function connect(mode, code, settings) {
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
  else {
    if (settings) room.configure(settings);
    room.connect(code);
  }
}
function reset() {
  ledger.reset();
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
    ${lobbyDetails(s, text, room.host)}</section>`;
}
function clock() {
  if (!$('clock')) return;
  const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
  $('clock').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  const urgent = left < 9;
  $('clock').classList.toggle('urgent', urgent);
  const fraction = Math.min(1, left / state.duration);
  $('clock').parentElement.style.setProperty('--remaining', fraction);
}
setInterval(clock, 300);
function receive(s) {
  ledger.record(s);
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
  const eliminated = !changed && previous.players[s.id].alive && !s.players[s.id].alive;
  if (eliminated || (selected !== null && !s.players[selected]?.alive)) {
    selected = null;
    modal.close();
  }
  until = Date.now() + s.remaining;
  if (!changed && s.checked && !previous?.checked) chime(523.25);
  if (changed || eliminated) {
    board(s);
    window.scrollTo(0, 0);
  }
  paint(s);
  if (!changed) showSpeech($('board'), s, previous.logs.at(-1)?.seq || 0, text);
  motion(previous, s, text);
}
function outcome(s) {
  const labels = {
    village: L('The village wins', 'Селото печели'),
    pack: L('The pack wins', 'Глутницата печели'),
    fool: L('The Fool wins', 'Шутът печели'),
    headhunter: L('The Headhunter wins', 'Ловецът на глави печели'),
    killer: L('The Serial Killer wins', 'Серийният убиец печели'),
    arsonist: L('The Arsonist wins', 'Подпалвачът печели'),
    draw: L('Draw', 'Равенство'),
  };
  const reasons = {
    village: hasKiller(s.roster)
      ? L('The wolves and the solo killer are out.', 'Вълците и самотният убиец отпаднаха.')
      : L('The village is safe. No wolves remain.', 'Селото е в безопасност. Няма останали вълци.'),
    pack: L('The wolves control the vote.', 'Вълците контролират вота.'),
    fool: L('The village voted out the Fool.', 'Селото изгони Шута.'),
    headhunter: L(
      'The village voted out the Headhunter’s target.',
      'Селото изгони целта на Ловеца на глави.',
    ),
    killer: L(
      'The Serial Killer survived to the final two.',
      'Серийният убиец остана сред последните двама.',
    ),
    arsonist: L('The Arsonist survived to the final two.', 'Подпалвачът остана сред последните двама.'),
    draw: s.players.some((p) => p.alive)
      ? L('No team secured a win.', 'Никой не постигна победа.')
      : L('Nobody survived.', 'Никой не оцеля.'),
  };
  return {
    title: labels[s.winner],
    reason: reasons[s.winner],
    result: s.winner === 'draw' ? text.phase.end : s.won ? L('Victory', 'Победа') : L('Defeat', 'Загуба'),
  };
}
function board(s) {
  const me = s.players[s.id],
    end = s.phase === 'end';
  document.body.dataset.scene = s.phase;
  const spirits = !end && (!me.alive || (s.phase === 'night' && me.role === 'medium'));
  const chat =
    spirits ||
    (me.alive &&
      (s.phase === 'day' || s.phase === 'vote' || (s.phase === 'night' && team(me.role) === 'pack')));
  const whisper = chat && me.alive && s.phase !== 'night' && me.role === 'alpha';
  const phaseName =
    s.phase === 'day' ? L('Day', 'Ден') : s.phase === 'vote' ? L('Vote', 'Вот') : text.phase[s.phase];
  stage.innerHTML = `<section class="game">
    <div class="phase">
    <h2>${emblem(end ? 'bell' : s.phase)} ${end ? esc(outcome(s).title) : phaseName + ' ' + s.round}</h2>
    <span class="alive">${icon('people')}${s.players.filter((p) => p.alive).length}/${s.players.length} ${L('alive', 'живи')}</span>
    ${end ? '' : '<strong id="clock"></strong><i aria-hidden="true"></i>'}</div>
    <div class="table">
    <section class="seats"><div id="identity"></div><div id="board"></div><div id="actions"></div></section>
    <aside><div class="loghead">${spirits ? L('Spirit chat', 'Чат с духовете') : chat && s.phase === 'night' ? L('Pack chat', 'Чат на глутницата') : chat ? L('Village chat', 'Чат на селото') : L('Village journal', 'Селски дневник')}${btn('notes', icon('edit') + L('Notebook', 'Бележник'), 'link')}</div>
    <div id="log" role="log" tabindex="0" aria-label="${L('Game events', 'Събития')}" aria-live="polite"></div>
    ${whisper ? '<label class="whisper"><input type="checkbox" id="whisper">' + L('Send to pack only', 'Само до глутницата') + '</label>' : ''}
    ${chat ? '<form id="chat"><input aria-label="' + L('Message', 'Съобщение') + '" placeholder="' + (spirits ? L('Speak anonymously…', 'Пиши анонимно…') : s.phase === 'day' && !whisper ? L('Any info? · #2 role? · Why #3?', 'Инфо? · #2 роля? · Защо #3?') : L('Say something…', 'Съобщение…')) + '" maxlength="160" autocomplete="off" required><button aria-label="' + L('Send', 'Изпрати') + '">' + icon('next') + '</button></form>' : ''}
    </aside></div></section>`;
  mountChat(L);
  mountRoster(stage.querySelector('.game aside'), s, text, dialog);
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
    if (me.role === 'witch')
      hint = s.spent
        ? s.poison
          ? L('Protection spent', 'Защитата е използвана')
          : L('Both potions used', 'Отварите са използвани')
        : L('Tap a player to protect them.', 'Докосни играч, за да го защитиш.');
    if (me.role === 'beast' && s.trap !== null)
      hint =
        L('Trap active on ', 'Активен капан на ') +
        num(s.trap) +
        L('. Moving resets it.', '. При преместване се изчаква.');
    if (me.role === 'arsonist' && s.igniting)
      hint = L('Igniting at dawn · ', 'Подпалване на разсъмване · ') + s.marked.map(num).join(', ');
    if (me.role === 'arsonist' && !s.igniting && s.marked.length)
      hint = L('Douse up to two or ignite ', 'Бележи до двама или подпали ') + s.marked.map(num).join(', ');
    if (me.role === 'medium' && !s.targets.length)
      hint = s.spent
        ? L('Revival used. Speak to the departed.', 'Връщането е използвано. Говори с духовете.')
        : L('No fallen villager yet.', 'Няма отпаднали от селото.');
    if (me.role === 'bodyguard' && s.spent)
      hint = L('Last life. Choose whom to guard.', 'Последен живот. Избери кого да пазиш.');
    if (me.role === 'bell' && me.mandate)
      hint = L('Your vote now counts twice.', 'Гласът ти вече се брои два пъти.');
  }
  if (day) hint = L('Select a player to question or accuse.', 'Избери кого да разпиташ или обвиниш.');
  if (s.phase === 'vote')
    hint =
      L('Vote for one suspect. Minimum votes · ', 'Гласувай за заподозрян. Нужни гласове · ') + s.required;
  if (me.role === 'headhunter' && (s.allied || s.contract !== null))
    hint = s.allied
      ? text.line({ type: 'allied' }, s.players)
      : L('Get the village to vote out ', 'Убеди селото да изгони ') +
        num(s.contract) +
        ' ' +
        s.players[s.contract].name;
  if (me.role === 'fool' && (day || s.phase === 'vote'))
    hint = L('Convince the village to vote you out.', 'Убеди селото да те изгони.');
  if (s.injured) hint = L('Injured · You leave after the vote.', 'Ранен · Отпадаш след вота.');
  if (!me.alive) hint = L('You’re out. Watch the others play.', 'Отпадна. Наблюдавай играта.');
  if (s.phase === 'vote' && me.alive && s.choice !== null) {
    const total = s.players.reduce(
      (n, p) => n + (p.vote === s.choice ? voteWeight(p.role, s.phase, p.mandate) : 0),
      0,
    );
    hint =
      L('Votes for ', 'Гласове за ') +
      num(s.choice) +
      ' · ' +
      total +
      ' / ' +
      s.required +
      L(' needed', ' нужни');
  }
  if (day && selected !== null) {
    hint = L('Selected ', 'Избран играч ') + num(selected) + ' · ' + s.players[selected].name;
  }
  document.querySelector('.game').classList.toggle('eclipsed', s.hidden && !end);
  if (s.hidden && !end && me.alive)
    hint =
      L('Eclipse · hidden votes', 'Затъмнение · таен вот') +
      (s.phase === 'vote' && s.choice !== null ? ' · ' + num(s.choice) : '');
  if (s.settling) hint = L('Counting votes…', 'Преброяване на гласовете…');
  patch(
    'identity',
    end
      ? '<strong>' + outcome(s).result + '</strong><span>' + esc(outcome(s).reason) + '</span>'
      : btn(
          'my-role',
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
  const douse = me.alive && me.role === 'arsonist' && s.phase === 'night';
  const grid = $('board');
  const columns = s.players.length <= 4 ? 2 : s.players.length <= 9 ? 3 : 4;
  grid.style.setProperty('--columns', columns);
  grid.dataset.rows = Math.ceil(s.players.length / columns);
  $('identity').classList.toggle('checked', s.checked);
  for (const p of s.players) {
    const id = p.id,
      mine = id === s.id,
      available = !s.settling && s.targets.includes(id);
    const votes = s.players.reduce(
      (sum, q) => sum + (q.vote === id ? voteWeight(q.role, s.phase, q.mandate) : 0),
      0,
    );
    const sub = p.role ? text.role(p.role) : p.bot ? L('Bot', 'Бот') : L('Player', 'Играч');
    const active = chosen === id || s.dousing.includes(id) || s.pair.includes(id);
    const badge = votes
      ? String(votes)
      : s.contract === id
        ? '◎'
        : s.marked.includes(id) || s.tag === id || s.pardon === id || s.trap === id
          ? '✧'
          : '';
    const cls = 'seat' + (mine ? ' mine' : '') + (!p.alive ? ' gone' : '') + (active ? ' chosen' : '');
    let slot = grid.children[id];
    if (!slot) {
      slot = document.createElement('button');
      slot.dataset.do = 'seat' + id;
      slot.style.setProperty('--offset', -((id * 2.73) % 7) + 's');
      slot.innerHTML =
        avatar(p, true) +
        '<span class="nameplate"><span class="seat-name"><i><span>#</span>' +
        (id + 1) +
        '</i><b></b></span><small></small></span><em></em><span class="talk" aria-hidden="true"></span>';
      grid.append(slot);
    }
    slot.className =
      cls + (p.role ? ' known' : '') + (slot.classList.contains('speaking') ? ' speaking' : '');
    slot.classList.toggle('friend', !room.quickMode && !p.bot && !mine);
    if (p.role) slot.dataset.team = team(p.role);
    else delete slot.dataset.team;
    slot.dataset.note = ledger.mark(id);
    slot.disabled = !available;
    slot.setAttribute('aria-pressed', String(active));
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
        ledger.label(id, L),
        s.canInspect && available ? text.action[me.role] : '',
        s.contract === id ? L('Your target', 'Твоята цел') : '',
        s.marked.includes(id) ? L('Doused', 'Белязан') : '',
        p.role ? L('Verified role', 'Потвърдена роля') : '',
        votes ? L('Votes ', 'Гласове ') + votes : '',
        !p.alive ? L('Eliminated', 'Отпада') : '',
      ]
        .filter(Boolean)
        .join(', '),
    );
    decorateSeat(slot, p, { L, phase: s.phase, players: s.players });
  }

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
        if (!s.players[selected].revealed) {
          const claimed = ledger.claims.has(selected) || s.asked === selected;
          if (claimed && s.askedCheck !== selected) actions += btn('askCheck', L('Checks?', 'Кого провери?'));
          else if (s.asked !== selected) actions += btn('ask', L('Ask role', 'Роля?'));
        }
        if (!s.accused) actions += btn('accuse', L('Accuse', 'Обвини'));
        if (!s.reported && !s.players[selected].revealed) actions += btn('report', L('Report', 'Отбор'));
      }

      if (selected === null && !me.revealed && !s.declared)
        actions += btn('claim', L('Claim role', 'Обяви роля'));
      if (selected === null && !s.reported && s.targets.some((id) => !s.players[id].revealed)) {
        const check = recentCheck(s);
        actions += btn(
          'compose',
          check ? L('Share check ', 'Сподели ') + num(check.target) : L('Share check', 'Проверка'),
        );
      }
    } else if (douse) {
      if (!s.igniting)
        actions +=
          '<span>' +
          L('Douse ', 'Бележи ') +
          s.dousing.length +
          '/2 ' +
          s.dousing.map(num).join(' ') +
          '</span>';
      if (s.marked.length)
        actions += btn(
          'ignite',
          s.igniting
            ? L('Cancel ignition', 'Отмени паленето')
            : L('Ignite', 'Подпали') + ' · ' + s.marked.length,
        );
    } else if (me.alive && s.phase === 'night' && ['tracker', 'detective'].includes(me.role)) {
      actions +=
        '<span class="power-hint">' +
        emblem(me.role) +
        (s.checked ? L('Compared', 'Сравнени') : s.pair.length + '/2') +
        ' ' +
        s.pair.map(num).join(' · ') +
        '</span>';
    } else if (me.alive && s.canInspect) {
      actions +=
        '<span class="power-hint">' +
        emblem(me.role) +
        ' ' +
        L('Choose a player', 'Избери играч') +
        '</span>';
    } else if (me.alive && s.checked) {
      actions +=
        '<span class="power-hint">' + icon('check') + L('Checked ', 'Проверка на ') + num(chosen) + '</span>';
    } else if (me.alive && s.targets.length) {
      actions += '<span>' + (chosen === null ? L('No selection', 'Без избор') : name(s, chosen)) + '</span>';
    }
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
  }
  actions = powers(s, text, btn, selected) + actions;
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
      label.className = by.id === s.id ? 'self' : '';
      label.textContent = num(by.id) + ' ' + by.name;
      if ((day || s.phase === 'vote') && me.alive && by.alive && by !== me) {
        const reply = document.createElement('button');
        reply.type = 'button';
        reply.className = 'mention';
        reply.dataset.mention = by.id;
        reply.title = L('Address ', 'Отговори на ') + label.textContent;
        reply.append(label);
        el.append(reply, ' ');
      } else el.append(label, ' ');
    } else
      el.className =
        entry.type === 'brief'
          ? 'brief'
          : [
                'read',
                'aura',
                'protected',
                'poisoned',
                'snared',
                'comparison',
                'noLead',
                'suspects',
                'injured',
                'saved',
                'spirit',
                'contract',
                'allied',
              ].includes(entry.type)
            ? 'private'
            : 'event';
    if (mentioned(entry, s.id)) el.classList.add('addressed');
    if (['day', 'vote', 'night'].includes(entry.type)) el.classList.add('new-phase');
    if (['out', 'confirmed', 'revived', 'read', 'mayor'].includes(entry.type) && roles.includes(entry.role))
      el.insertAdjacentHTML('beforeend', emblem(entry.role) + ' ');
    el.append(document.createTextNode(text.line(entry, s.players)));
    log.append(el);
    log.dataset.seq = entry.seq;
  }
  while (log.children.length > 85) log.firstElementChild.remove();
  if (bottom) log.scrollTop = log.scrollHeight;
}
function reportTeam() {
  const who = state.players[selected];
  if (!who?.alive || who.revealed || state.reported || state.phase !== 'day') return;
  dialog(
    name(state, selected),
    `<p>${L('Send a team now or add a role. You get one report per day and you can bluff.', 'Посочи отбор или добави роля. Можеш да споделиш по една проверка на ден и да блъфираш.')}</p>
    <div class="report-choices">${activeTeams(state.roster)
      .map((side, i) =>
        btn('report-' + side, emblem(['twin', 'wolf', 'fool'][i]) + text.teams[side], 'role ' + side),
      )
      .join('')}</div>
    ${btn('compose', L('Add my claim or an exact role', 'Добави моята роля или точен резултат'), 'add-check')}`,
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
  if (button.dataset.mention !== undefined) {
    const field = $('chat').querySelector('input');
    const prefix = num(Number(button.dataset.mention)) + ' ';
    field.focus();
    if (/^#\d+ $/.test(field.value)) field.value = '';
    if (field.value.length + prefix.length <= field.maxLength) {
      field.setRangeText(prefix, field.selectionStart, field.selectionEnd, 'end');
    }
    return;
  }
  const key = button.dataset.do;
  if (!key) return;
  if (['eclipse', 'shoot', 'poison', 'pardon', 'pair'].includes(key)) {
    const turn = state.turn;
    choosePower(key, state, text, dialog, (power, data = {}) => {
      modal.close();
      if (state?.turn !== turn) return;
      if (data.target !== undefined && !state.players[data.target].alive && power !== 'compare')
        return info(L('That player is already out.', 'Играчът вече отпадна.'));
      selected = null;
      move(power, data);
    });
    return;
  }
  if (key.startsWith('seat')) {
    const target = Number(key.slice(4));
    if (state.phase === 'day') {
      selected = selected === target ? null : target;
      paint(state);
    } else move('pick', { target });
    return;
  }
  if (key.startsWith('report-')) {
    modal.close();
    move('report', { target: selected, side: key.slice(7) });
    selected = null;
    paint(state);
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
      setup(text, dialog, (settings) => connect('host', undefined, settings));
      break;
    case 'settings':
      setup(
        text,
        dialog,
        (settings) => {
          if (!room.configure(settings))
            return info(
              L('More players joined. Choose a larger room.', 'Влязоха още играчи. Избери по-голяма стая.'),
            );
          modal.close();
        },
        state,
      );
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
    case 'report':
      reportTeam();
      break;
    case 'my-role':
    case 'notes':
      ledger.open(
        text,
        dialog,
        () => {
          if (state?.players) paint(state);
        },
        key === 'notes' ? selected : null,
      );
      break;
    case 'ignite':
      move('ignite');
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

    case 'compose':
      composeCheck(state, selected, text, dialog, (statement) => {
        if (state.reported || state.players[statement.target].revealed) {
          modal.close();
          info(L('That check is no longer available.', 'Тази проверка вече е недостъпна.'));
          return;
        }
        modal.close();
        selected = null;
        move('report', statement);
        paint(state);
      });
      break;
    case 'askCheck':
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
          (!state.reported && state.targets.some((id) => !state.players[id].revealed)
            ? btn('compose', L('Claim with a check', 'Роля с проверка'), 'add-check')
            : '') +
          '<h3>' +
          L('Bluff', 'Блъфирай') +
          '</h3><div class="claims">' +
          roles
            .filter((r) => state.roster.includes(r) && r !== state.players[state.id].role)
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
$('land').insertAdjacentHTML('afterend', clearing());
home();
function readInvite() {
  const invitation = location.hash.slice(1).toUpperCase();
  if (!validCode(invitation) || room) return;
  history.replaceState(null, '', location.pathname + location.search);
  friends(invitation);
}
window.addEventListener('hashchange', readInvite);
readInvite();
