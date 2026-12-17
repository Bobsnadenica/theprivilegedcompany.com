import { response } from './talk.mjs?v=8';
import { voice } from './personalities.mjs?v=8';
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
    gunner: L('Gunner’s shot', 'Изстрел на Стрелеца'),
    trap: L('Trap', 'Капан'),
    poison: L('Poison', 'Отрова'),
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
        'Read one aura each night. Good means village and evil means pack. The Alpha, Medium, Witch, Gunner, Beast Hunter and solo players have unknown auras.',
        'Нощем проверяваш една аура. Добрата означава село, а злата – глутница. Алфата, Медиумът, Вещицата, Стрелецът, Ловецът на зверове и самотниците имат неясна аура.',
      ),
    ],
    flower: [
      L('Flower Child', 'Дете на цветята'),
      L(
        'Choose someone, including yourself, to save from the village vote. You can change your choice until voting closes. Only a successful rescue spends your power.',
        'Избери кого да спасиш от вота, включително себе си. Можеш да смениш избора до края на гласуването. Силата се изразходва само при успешно спасение.',
      ),
    ],
    beast: [
      L('Beast Hunter', 'Ловец на зверове'),
      L(
        'Place a trap on anyone, including yourself. It arms next night. Leave it in place to block one attack and catch an attacking wolf. Moving it delays it by one night.',
        'Сложи капан на избран играч или на себе си. Той се задейства от следващата нощ и спира една атака. Ако нападне вълк, попада в капана. Преместването го забавя с една нощ.',
      ),
    ],
    detective: [
      L('Detective', 'Детектив'),
      L(
        'Compare two other living players each night. You learn only whether they share a team. Each solo player counts as a separate team.',
        'Всяка нощ сравняваш двама други живи играчи. Научаваш само дали са от един отбор. Всеки самотник се брои за отделен отбор.',
      ),
    ],
    witch: [
      L('Witch', 'Вещица'),
      L(
        'You have one protection potion and one poison. Protection is spent only if it saves someone. From night two, you can poison a player. The poison takes effect as soon as you confirm.',
        'Имаш една защитна отвара и една отрова. Отварата се изразходва само ако спаси някого. От втората нощ можеш да отровиш играч. Отровата действа веднага щом потвърдиш.',
      ),
    ],
    gunner: [
      L('Gunner', 'Стрелец'),
      L(
        'You have two shots. Starting with the first vote, you can shoot once per day during discussion or voting. Firing reveals your role to everyone.',
        'Имаш два изстрела. Можеш да стреляш за първи път при първото гласуване, а след това при обсъждането или вота. Имаш право на един изстрел на ден. Щом стреляш, всички научават ролята ти.',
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
        'Watch up to two players each night. For each one killed in a night attack, you get two suspects. One is the attacker.',
        'Наблюдаваш до двама играчи всяка нощ. За всеки от тях, убит при нощно нападение, получаваш две имена. Едното е на нападателя.',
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
        'Activate your double vote during discussion or voting. This reveals your role. If someone else reveals you first, you still need to activate it.',
        'Включи двойния вот при обсъждането или гласуването. Така разкриваш ролята си. Дори друг да те е разкрил, пак трябва да включиш двойния вот.',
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
        'Your night vote counts twice. During discussion and voting you can send private messages to your pack.',
        'Нощем гласът ти тежи двойно. При обсъждането и гласуването можеш да изпращаш тайни съобщения до глутницата.',
      ),
    ],
    shadow: [
      L('Shadow Wolf', 'Вълк сянка'),
      L(
        'Hunt with the pack at night. Once per match, call an eclipse during discussion or voting. It hides all ballots and doubles the pack’s votes for that day.',
        'Нощем ловуваш с глутницата. Веднъж в играта можеш да предизвикаш затъмнение при обсъждането или вота. За този ден гласуването става тайно и гласовете на вълците се удвояват.',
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
    flower: L('You can save one player from a vote.', 'Можеш да спасиш един играч от вота.'),
    beast: L('Set a trap for next night.', 'Постави капан за следващата нощ.'),
    oracle: L(
      'Tap a player to see their role now. One check per night.',
      'Докосни играч, за да видиш ролята му. Една проверка на нощ.',
    ),
    guard: L('Protect a player', 'Защити играч'),
    tracker: L('Watch up to two players.', 'Наблюдавай до двама играчи.'),
    detective: L(
      'Tap two players to compare their teams.',
      'Докосни двама играчи, за да сравниш отборите им.',
    ),
    witch: L('Choose a potion and a player.', 'Избери отвара и играч.'),
    gunner: L(
      'No night action. You can shoot from the first vote.',
      'Нямаш нощно действие. Можеш да стреляш от първия вот.',
    ),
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
    shadow: L('Choose a pack target', 'Избери жертва'),
    bell: L(
      'Activate your double vote during discussion or voting.',
      'Включи двойния вот при обсъждането или гласуването.',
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
    if (e.text && ['ask', 'askCheck', 'claim', 'repeat', 'accuse', 'report', 'compare'].includes(e.type))
      return e.text;
    if (e.type === 'response') return response(e, L);
    if (Number.isInteger(e.persona)) {
      const seat = '#' + (e.target + 1);
      if (e.type === 'compare')
        return (
          (e.persona % 2 ? L('Det · ', 'Детектив · ') : '') +
          seat +
          (e.same ? ' = ' : ' ≠ ') +
          '#' +
          (e.other + 1)
        );
      if (e.type === 'report') {
        const read = e.finding
          ? role(e.finding)
          : {
              village: L('good', 'добър'),
              pack: L('wolf', 'вълк'),
              unknown: L('unknown aura', 'неясна аура'),
              solo: L('solo', 'самотник'),
            }[e.side];
        const prefix = e.claim ? role(e.claim) + ' · ' : '';
        return prefix + seat + (e.persona % 2 ? ' → ' : ' ') + read;
      }
    }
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
      case 'snared':
        return L('Your trap stopped an attack on ', 'Капанът ти спря нападение срещу ') + target + '.';
      case 'pardoned':
        return (
          L('The Flower Child saved ', 'Детето на цветята спаси ') +
          target +
          L(' from the vote.', ' от вота.')
        );
      case 'eclipse':
        return L(
          'Eclipse! Ballots are secret and wolf votes count twice today.',
          'Затъмнение! Днес вотът е таен и гласовете на вълците се броят двойно.',
        );
      case 'shot':
        return target + L(' (Gunner) shot ', ' (Стрелец) стреля по ') + visit + '.';
      case 'protected':
        return L('You saved ', 'Спаси ') + target + L(' from an attack.', ' от нападение.');
      case 'poisoned':
        return L('You poisoned ', 'Отрови ') + target + '.';
      case 'mayor':
        return target + L(' activated the Mayor’s double vote.', ' включи двойния вот на Кмета.');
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
      case 'comparison':
        return (
          target +
          ' ↔ ' +
          who(e.other) +
          ' · ' +
          (e.same ? L('Same team', 'Един отбор') : L('Different teams', 'Различни отбори'))
        );
      case 'compare':
        return (
          L('I’m the Detective. ', 'Аз съм детектив. ') +
          target +
          L(' and ', ' и ') +
          who(e.other) +
          (e.same
            ? L(' are on the same team.', ' са в един отбор.')
            : L(' are on different teams.', ' са в различни отбори.'))
        );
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
        if (e.hidden) return L('The eclipse hid the ballots.', 'Затъмнението скри гласовете.');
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
