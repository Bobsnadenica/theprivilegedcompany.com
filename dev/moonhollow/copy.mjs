export const clean = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function words(bg) {
  const L = (a, b) => (bg ? b : a);
  const teams = {
    village: L('Village', 'Село'),
    pack: L('Wolf pack', 'Глутница'),
    solo: L('Solo', 'Самотник'),
    draw: L('Draw', 'Равенство'),
  };
  const goals = {
    village: L(
      'Find and vote out the wolves and the Illusionist.',
      'Разкрийте и изгонете вълците и илюзиониста.',
    ),
    pack: L(
      'Win when wolves make up at least half the survivors.',
      'Спечелете, когато поне половината оцелели са вълци.',
    ),
    solo: L(
      'Steal six lanterns or be one of the last two with no wolves left.',
      'Открадни шест фенера или остани сред последните двама без жив вълк.',
    ),
  };
  const hunt = L(
    'Pick a target. The pack hunts the player with the most wolf votes.',
    'Посочи жертва. Глутницата напада този с най-много гласове.',
  );
  const book = {
    oracle: [
      L('Seer', 'Провидец'),
      L(
        'Read one player’s true role each night. Only you see the result.',
        'Всяка нощ научаваш ролята на един играч. Само ти виждаш резултата.',
      ),
    ],
    guard: [
      L('Doctor', 'Лекар'),
      L(
        'Protect someone from both the pack and the Illusionist. You may protect yourself. No repeat two nights in a row.',
        'Пази някого от вълците и илюзиониста. Може и себе си. Не повтаряй избора си две поредни нощи.',
      ),
    ],
    tracker: [
      L('Sheriff', 'Шериф'),
      L(
        'Follow one player to see whom they visit tonight. Wolves visit the pack’s target.',
        'Проследи един играч, за да видиш кого посещава. Вълците посещават общата си цел.',
      ),
    ],
    twin: [
      L('Villager', 'Селянин'),
      L(
        'You know the other Villager. You can trust each other from the start.',
        'Познаваш другия селянин. Можете да си вярвате от самото начало.',
      ),
    ],
    bell: [
      L('Mayor', 'Кмет'),
      L(
        'Your vote counts twice. You can prove your role to everyone during discussion.',
        'Гласът ти се брои два пъти. При обсъждане можеш да докажеш ролята си пред всички.',
      ),
    ],
    briar: [
      L('Tough Guy', 'Корав тип'),
      L(
        'Survive the first unguarded pack attack against you.',
        'Преживяваш първото нападение на глутницата без защита.',
      ),
    ],
    alpha: [
      L('Alpha Werewolf', 'Алфа върколак'),
      hunt +
        L(
          ' Your pick breaks a tie if tied for first.',
          ' При равенство между водещите твоят глас решава, ако си избрал един от тях.',
        ),
    ],
    wolf: [L('Werewolf', 'Върколак'), hunt],
    thief: [
      L('Illusionist', 'Илюзионист'),
      L(
        'Visit a different player each night. Take a lantern if they survive unguarded. Reach six before the pack takes over.',
        'Всяка нощ посети различен играч. Взимаш фенер, ако оцелее без защита. Събери шест преди победата на вълците.',
      ),
    ],
  };
  const role = (r) => book[r]?.[0] || '?';
  const phase = {
    night: L('Night', 'Нощ'),
    day: L('Discussion', 'Обсъждане'),
    vote: L('Vote', 'Гласуване'),
    end: L('Final roles', 'Край на играта'),
  };
  const action = {
    oracle: L('Check a role', 'Провери роля'),
    guard: L('Protect a player', 'Защити играч'),
    tracker: L('Follow a player', 'Проследи играч'),
    wolf: L('Choose a pack target', 'Избери жертва'),
    alpha: L('Choose a pack target', 'Избери жертва'),
    thief: L('Steal a lantern', 'Открадни фенер'),
  };
  const errors = {
    missing: L(
      'Room not found. Check the code with your host.',
      'Няма такава стая. Провери кода с домакина.',
    ),
    offline: L(
      'Could not connect. Check your network or try Quick play.',
      'Няма връзка. Провери мрежата си или опитай бърза игра.',
    ),
    full: L('This room is full.', 'Стаята е пълна.'),
    started: L('This match has already started.', 'Играта вече е започнала.'),
    lost: L(
      'The host disconnected. The room has closed.',
      'Връзката с домакина прекъсна. Стаята е затворена.',
    ),
  };
  function line(e, players) {
    const who = (id) => (players[id] ? '#' + (id + 1) + ' ' + players[id].name : '—');
    const target = who(e.target),
      r = role(e.role),
      visit = who(e.visit);
    switch (e.type) {
      case 'night':
      case 'day':
      case 'vote':
        return phase[e.type] + ' · ' + e.round;
      case 'end':
        return phase.end;
      case 'say':
        return e.text;
      case 'brief':
        return role(e.role) + ' · ' + teams[e.side] + '\n' + goals[e.side] + '\n' + book[e.role]?.[1];
      case 'hunt':
        return L('I’m voting for ' + target + ' tonight.', 'Тази нощ избирам ' + target + '.');
      case 'read':
        return target + ' → ' + r + ' · ' + teams[e.side];
      case 'confirmed':
        return '✓ ' + target + ' · ' + r + L(' (verified by the game)', ' (потвърдено от играта)');
      case 'changed':
        return L(
          target + ' previously claimed ' + r + '.',
          target + ' по-рано заяви друга роля – ' + r + '.',
        );
      case 'remember':
        return L(
          target + ' voted out ' + visit + ', one of our villagers. Why?',
          target + ' гласува срещу ' + visit + ' от селото. Защо?',
        );
      case 'supported':
        return L(
          'The team reported by ' + target + ' for ' + visit + ' was correct.',
          target + ' позна отбора на ' + visit + '.',
        );
      case 'refuted':
        return L(
          target + ' gave the wrong team for ' + visit + '.',
          target + ' посочи грешен отбор за ' + visit + '.',
        );
      case 'trail':
        return e.visit === null
          ? L(target + ' stayed home.', target + ' си остана вкъщи.')
          : target + ' → ' + visit;
      case 'claim':
        return L('My role is ' + r + '.', 'Моята роля е ' + r + '.');
      case 'repeat':
        return L('As I said, I’m the ' + r + '.', 'Вече казах, че съм ' + r + '.');
      case 'ask':
        return L(target + ', what’s your role?', target + ', каква е ролята ти?');
      case 'accuse':
        return L('I suspect ' + target + '.', 'Подозирам ' + target + '.');
      case 'check':
        return L(
          'Can someone check ' + target + ' tonight?',
          'Може ли някой да провери ' + target + ' довечера?',
        );
      case 'lean':
        return L(
          'I’m leaning towards ' + target + '. Any objections?',
          'Мисля да гласувам за ' + target + '. Някой против?',
        );
      case 'distrust':
        return L(
          target + ' claims ' + r + '. I don’t buy it.',
          target + ' твърди, че е ' + r + '. Не вярвам.',
        );
      case 'conflict':
        return L(
          'More claims than seats for ' + r + '. Someone is bluffing.',
          'Твърде много играчи твърдят, че са ' + r + '. Някой блъфира.',
        );
      case 'report':
        return L('I checked ' + target + '. Team: ', 'Проверих ' + target + '. Отбор: ') + teams[e.side];
      case 'seen':
        return L(
          'I saw ' + target + ' visit ' + visit + ' last night.',
          target + ' посети ' + visit + ' снощи.',
        );
      case 'out':
        return L(target + ' is out. Role: ', target + ' отпада. Роля: ') + r;
      case 'tie':
        return L('No clear vote. Nobody leaves.', 'Няма победител във вота. Никой не отпада.');
      case 'results':
        return L('Votes  ', 'Гласове  ') + e.ballots.map(([a, b]) => a + 1 + '→' + (b + 1)).join('  ·  ');
      case 'quiet':
        return L('Everyone survived the night.', 'Всички оцеляха през нощта.');
      case 'saved':
        return L(
          'You survived the attack. Your protection is spent.',
          'Преживя нападението. Вече нямаш защита.',
        );
      case 'stolen':
        return L('A lantern vanished. ', 'Изчезна фенер. ') + e.count + '/6';
      case 'left':
        return L('A bot took over for ', 'Бот замества ') + target + '.';
      default:
        return '';
    }
  }
  return { L, teams, goals, book, role, phase, action, errors, line };
}
