import { voice } from './personalities.mjs?v=3';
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
      'Find and vote out the wolves and the Lantern Thief.',
      'Разкрийте и изгонете вълците и крадеца на фенери.',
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
    aura: [
      L('Aura Seer', 'Провидец на аури'),
      L(
        'Read one aura each night. Good means village and evil means pack. The Alpha, Medium and Lantern Thief have unknown auras.',
        'Нощем проверяваш една аура. Добрата означава село, а злата – глутница. Алфата, Медиумът и Крадецът на фенери имат неясна аура.',
      ),
    ],
    guard: [
      L('Doctor', 'Лекар'),
      L(
        'Protect another player from the pack and theft. You can protect the same person again.',
        'Пазиш друг играч от глутницата и от кражба. Можеш да избереш същия човек отново.',
      ),
    ],
    bodyguard: [
      L('Bodyguard', 'Телохранител'),
      L(
        'Take the hit for another player. Survive the first hit, including an attack on yourself.',
        'Поемаш удара вместо друг играч. Преживяваш първия удар, дори да нападнат теб.',
      ),
    ],
    tracker: [
      L('Sheriff', 'Шериф'),
      L(
        'Watch one player. If the pack eliminates them, you learn two suspects. One led the attack.',
        'Наблюдаваш играч. Ако глутницата го отстрани, научаваш двама заподозрени. Единият е нападателят.',
      ),
    ],
    medium: [
      L('Medium', 'Медиум'),
      L(
        'Speak anonymously with the departed at night. Once per match, bring one fallen villager back at dawn.',
        'Нощем разговаряш анонимно с отпадналите. Веднъж в играта можеш да върнеш на разсъмване един отпаднал играч от селото.',
      ),
    ],
    loud: [
      L('Loudmouth', 'Бъбривец'),
      L(
        'Choose someone at night or during discussion. If you are eliminated, everyone learns their role.',
        'Избери играч през нощта или при обсъждането. Ако отпаднеш, всички ще научат ролята му.',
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
        'Reveal your role during discussion. From then on your vote counts twice.',
        'Разкрий ролята си при обсъждането. От този момент гласът ти се брои два пъти.',
      ),
    ],
    briar: [
      L('Tough Guy', 'Корав тип'),
      L(
        'Guard another player. If the pack attacks either of you, you learn the attacker’s role and survive until voting ends.',
        'Пазиш друг играч. Ако нападнат теб или него, научаваш ролята на нападателя и оставаш до края на вота.',
      ),
    ],
    alpha: [
      L('Alpha Werewolf', 'Алфа върколак'),
      L(
        'Your night vote counts twice. During discussion you can send private messages to your pack.',
        'Нощем гласът ти тежи двойно. При обсъждането можеш да изпращаш тайни съобщения до глутницата.',
      ),
    ],
    wolfseer: [
      L('Wolf Seer', 'Вълк провидец'),
      L(
        'Check one role per night for your pack. Give up this power permanently to hunt. You automatically hunt as the last wolf.',
        'Всяка нощ проверяваш една роля за глутницата. Откажи се завинаги от дарбата си, за да ловуваш. Като последен вълк ловуваш автоматично.',
      ),
    ],
    junior: [
      L('Junior Werewolf', 'Млад върколак'),
      L(
        'Hunt with the pack. Mark a non-wolf separately. If you are eliminated, they go with you.',
        'Ловуваш с глутницата. Отделно бележиш играч извън нея. Ако отпаднеш, той отпада с теб.',
      ),
    ],
    wolf: [L('Werewolf', 'Върколак'), hunt],
    thief: [
      L('Lantern Thief', 'Крадец на фенери'),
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
    tracker: L('Watch a potential victim', 'Наблюдавай възможна жертва'),
    aura: L('Read an aura', 'Провери аура'),
    bodyguard: L('Take the hit for a player', 'Поеми удара вместо играч'),
    briar: L('Guard another player', 'Пази друг играч'),
    medium: L('Revive a fallen villager', 'Върни играч от селото'),
    loud: L('Choose whose role to expose', 'Избери чия роля да разкриеш'),
    junior: L('Vote for a pack target', 'Гласувай за жертва'),
    wolfseer: L('Check a role for the pack', 'Провери роля за глутницата'),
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
    const speech = voice(e.persona, e.type, target, r, bg);
    if (speech) return speech;
    switch (e.type) {
      case 'spirit':
        return (e.medium ? L('Medium', 'Медиум') : L('Spirit', 'Дух')) + ' · ' + e.text;
      case 'whisper':
        return L('Pack only · ', 'Само за глутницата · ') + e.text;
      case 'resigned':
        return target + L(' has joined the hunt.', ' вече участва в лова.');
      case 'revived':
        return target + L(' returned at dawn.', ' се завърна на разсъмване.');
      case 'injured':
        return L(
          'You were injured. You have until the end of the vote.',
          'Ранен си. Имаш време до края на гласуването.',
        );
      case 'linked':
        return L('The Junior Werewolf marked ', 'Младият върколак беляза ') + target + '.';
      case 'wounds':
        return target + L(' succumbed to their injuries.', ' не оцеля след раняването.');
      case 'shortfall':
        return (
          L('Nobody reached the required votes · ', 'Никой не събра необходимите гласове · ') + e.required
        );
      case 'suspects':
        return (
          L('Suspects for ', 'Заподозрени за загубата на ') +
          target +
          ' · ' +
          e.suspects.map(who).join(L(' or ', ' или '))
        );
      case 'noLead':
        return L('No lead from watching ', 'Няма улики от наблюдението на ') + target + '.';
      case 'aura':
        return (
          target +
          ' → ' +
          {
            good: L('Good aura', 'Добра аура'),
            evil: L('Evil aura', 'Зла аура'),
            unknown: L('Unknown aura', 'Неясна аура'),
          }[e.aura]
        );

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
        return (
          (e.pack ? L('Pack check · ', 'Проверка за глутницата · ') : '') +
          target +
          ' → ' +
          r +
          ' · ' +
          teams[e.side]
        );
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
