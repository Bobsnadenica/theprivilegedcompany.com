import { voice } from './personalities.mjs?v=7';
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
    unknown: L('Unknown aura', 'Неясна аура'),
  };
  const causes = {
    pack: L('Wolf attack', 'Нападение на глутницата'),
    killer: L('Serial Killer', 'Сериен убиец'),
    arsonist: L('Fire', 'Пожар'),
    junior: L('Junior’s mark', 'Белег на младия върколак'),
    vote: L('Village vote', 'Вот на селото'),
    wound: L('Injuries', 'Наранявания'),
  };
  const goals = {
    village: L(
      'Eliminate all wolves and any solo killer. Watch for voting traps.',
      'Отстранете вълците и самотния убиец, ако има такъв. Внимавайте за клопки при вота.',
    ),
    pack: L(
      'Reach half the surviving players with no solo killer left.',
      'Бъдете поне половината от оцелелите и не оставяйте жив самотен убиец.',
    ),
    solo: L('Each solo player has a personal goal.', 'Всеки самотник има своя цел.'),
  };
  const hunt = L(
    'Pick a target. The pack hunts the player with the most wolf votes.',
    'Посочи жертва. Глутницата напада този с най-много гласове.',
  );
  const book = {
    oracle: [
      L('Seer', 'Провидец'),
      L(
        'Tap one player each night to see their role immediately. Only you see the result.',
        'Всяка нощ докосни един играч, за да видиш веднага ролята му. Само ти виждаш резултата.',
      ),
    ],
    aura: [
      L('Aura Seer', 'Провидец на аури'),
      L(
        'Tap a player to read their aura. Good means village and evil means pack. The Alpha, Medium and solo players have unknown auras.',
        'Нощем проверяваш една аура. Добрата означава село, а злата – глутница. Алфата, Медиумът и самотниците имат неясна аура.',
      ),
    ],
    guard: [
      L('Doctor', 'Лекар'),
      L(
        'Protect another player from the pack and the Serial Killer. You can protect the same person again.',
        'Пазиш друг играч от глутницата и от Серийния убиец. Можеш да избереш същия човек отново.',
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
        'Watch one player. If they die in a night attack, you learn two suspects. One led the attack.',
        'Наблюдаваш играч. Ако отпадне при нощно нападение, научаваш двама заподозрени. Единият е нападателят.',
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
        'Guard another player. If either of you is attacked, you learn the attacker’s role and survive until voting ends.',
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
    fool: [
      L('Fool', 'Шут'),
      L(
        'Convince the village to vote you out. You win only by the public vote.',
        'Убеди селото да те изгони. Печелиш само ако отпаднеш чрез гласуване.',
      ),
    ],
    headhunter: [
      L('Headhunter', 'Ловец на глави'),
      L(
        'Stay alive and get your target voted out. If they die on the first night, you get a new target. If they fall another way later, you share a win with the pack or the solo killer.',
        'Остани жив и убеди селото да изгони целта ти. Ако целта отпадне първата нощ, получаваш нова. Ако по-късно отпадне извън вота, печелиш при победа на глутницата или на самотния убиец.',
      ),
    ],
    killer: [
      L('Serial Killer', 'Сериен убиец'),
      L(
        'Choose one player to attack each night. The pack cannot kill you at night. Survive to the final two.',
        'Всяка нощ избери един играч за нападение. Глутницата не може да те убие през нощта. Остани сред последните двама.',
      ),
    ],
    arsonist: [
      L('Arsonist', 'Подпалвач'),
      L(
        'Each night, douse up to two players or ignite everyone doused on earlier nights. Fire bypasses protection. You survive pack attacks and win in the final two.',
        'Всяка нощ бележи до двама играчи или подпали всички белязани от предишни нощи. Огънят заобикаля защитата. Глутницата не може да те убие с нощно нападение. Остани сред последните двама.',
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
    oracle: L(
      'Tap a player to see their role now. One check per night.',
      'Докосни играч, за да видиш ролята му. Една проверка на нощ.',
    ),
    guard: L('Protect a player', 'Защити играч'),
    tracker: L('Watch a potential victim', 'Наблюдавай възможна жертва'),
    aura: L(
      'Tap a player to read their aura now. One check per night.',
      'Докосни играч, за да видиш аурата му. Една проверка на нощ.',
    ),
    bodyguard: L('Take the hit for a player', 'Поеми удара вместо играч'),
    briar: L('Guard another player', 'Пази друг играч'),
    medium: L('Revive a fallen villager', 'Върни играч от селото'),
    loud: L('Choose whose role to expose', 'Избери чия роля да разкриеш'),
    junior: L('Vote for a pack target', 'Гласувай за жертва'),
    wolfseer: L(
      'Tap once to reveal a role to the pack now.',
      'Докосни един играч, за да види глутницата ролята му.',
    ),
    wolf: L('Choose a pack target', 'Избери жертва'),
    alpha: L('Choose a pack target', 'Избери жертва'),
    bell: L(
      'Reveal yourself during discussion for a double vote.',
      'Разкрий се при обсъждането, за да имаш два гласа.',
    ),
    twin: L(
      'You know the other Villager. No night action.',
      'Познаваш другия селянин. Нямаш нощно действие.',
    ),
    fool: L('Get yourself voted out. No night action.', 'Убеди селото да те изгони. Нямаш нощно действие.'),
    killer: L('Tap a player to attack tonight.', 'Докосни играч, за да го нападнеш тази нощ.'),
    arsonist: L(
      'Tap up to two players to douse. Ignite on a later night.',
      'Бележи до двама играчи. Можеш да ги подпалиш друга нощ.',
    ),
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
    if (e.text && ['ask', 'askCheck', 'claim', 'repeat', 'accuse', 'report'].includes(e.type)) return e.text;
    const speech = voice(e.persona, e.type, target, r, bg);
    if (speech && Number.isInteger(e.denies)) {
      return who(e.denies) + L(', that’s wrong. ', ', грешиш. ') + speech;
    }
    if (speech) return speech;
    switch (e.type) {
      case 'contract':
        return L('Get ' + target + ' voted out.', 'Убеди селото да изгони ' + target + '.');
      case 'allied':
        if (players.length < 10)
          return L(
            'Your target is out. You now win with the wolves.',
            'Целта ти отпадна. Вече печелиш с вълците.',
          );
        return L(
          'Your target is out. You now win with the wolves or the solo killer.',
          'Целта ти отпадна. Вече печелиш с вълците или със самотния убиец.',
        );
      case 'foolWarning':
        return L(
          'I think ' + target + ' is the Fool. Don’t vote for them.',
          'Мисля, че ' + target + ' е Шутът. Не гласувайте за него.',
        );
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
        return (
          role(e.role) +
          ' · ' +
          teams[e.side] +
          '\n' +
          (e.side === 'solo' ? '' : goals[e.side] + '\n') +
          book[e.role]?.[1]
        );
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
        return '✓ ' + target + ' · ' + r;
      case 'changed':
        return L(
          target + ' previously claimed ' + r + '.',
          target + ' по-рано заяви друга роля – ' + r + '.',
        );
      case 'revised': {
        const previous = e.finding ? role(e.finding) : teams[e.side];
        return L(
          target + ' changed their story about ' + visit + '. Earlier they said ' + previous + '.',
          target + ' промени версията си за ' + visit + '. Преди посочи „' + previous + '“.',
        );
      }
      case 'remember':
        return L(
          target + ' voted out ' + visit + ', one of our villagers. Why?',
          target + ' гласува срещу ' + visit + ' от селото. Защо?',
        );
      case 'supported':
        return L(
          target + ' was right about ' + visit + '.',
          'Проверката на ' + target + ' за ' + visit + ' се потвърди.',
        );
      case 'refuted':
        return L(target + ' was wrong about ' + visit + '.', target + ' сгреши за ' + visit + '.');
      case 'claim':
        return L('My role is ' + r + '.', 'Моята роля е ' + r + '.');
      case 'repeat':
        return L('As I said, I’m the ' + r + '.', 'Вече казах, че съм ' + r + '.');
      case 'ask':
        return L(target + ', what’s your role?', target + ', каква е ролята ти?');
      case 'askCheck':
        return L(target + ', who did you check?', target + ', кого провери?');
      case 'checkedOut':
        return L(
          'I checked ' + target + '. Their role is public now.',
          'Проверих ' + target + '. Вече всички знаем ролята.',
        );
      case 'noCheck': {
        const denial = Number.isInteger(e.denies) ? who(e.denies) + L(', that’s wrong. ', ', грешиш. ') : '';
        const intro = denial + L('I’m the ', 'Аз съм ') + r + '. ';
        if (e.role === 'tracker' && Number.isInteger(e.target))
          return (
            intro +
            L('I watched ' + target + ' but got no lead.', 'Наблюдавах ' + target + ', но нямам следа.')
          );
        if (['guard', 'bodyguard', 'briar'].includes(e.role))
          return intro + L('I protect people. I can’t see roles.', 'Пазя играчи. Не виждам роли.');
        if (e.role === 'medium')
          return intro + L('I can talk to the dead. Who should I ask?', 'Говоря с духовете. Кого да питам?');
        return intro + L('I have no results to share.', 'Нямам резултат от проверка.');
      }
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
      case 'secondLook':
        return L(
          'Before we vote on ' + target + ', is there a second lead?',
          'Преди да гласуваме за ' + target + ', имаме ли друга следа?',
        );
      case 'defend':
        return L(
          'I trust ' + target + '. Can we hear the evidence?',
          'Имам доверие на ' + target + '. С какви улики разполагаме?',
        );
      case 'why':
        return L(target + ', what are you basing that on?', target + ', на какво се основаваш?');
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
      case 'recap': {
        const intro =
          e.type === 'recap'
            ? L('Same check as before. ', 'Пак ще кажа. ')
            : e.claim
              ? L('I’m the ', 'Аз съм ') + role(e.claim) + '. '
              : '';
        return (
          intro +
          L('I checked ', 'Проверих ') +
          target +
          ' · ' +
          (e.finding ? role(e.finding) : teams[e.side])
        );
      }
      case 'out':
        return target + L(' is out · ', ' отпада · ') + r + (causes[e.cause] ? ' · ' + causes[e.cause] : '');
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
      case 'left':
        return L('A bot took over for ', 'Бот замества ') + target + '.';
      default:
        return '';
    }
  }
  return { L, teams, causes, goals, book, role, phase, action, errors, line };
}
