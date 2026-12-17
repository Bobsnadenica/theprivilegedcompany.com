// Match only a complete request. Match public seats, never a hidden role by name.
export function prompt(text, players, sender) {
  const line = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[.,!?:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:pls|please|моля) | (?:pls|please|моля)$/g, '');
  if (
    /^(?:who did (?:you|u) (?:check|see|scan|compare)|your checks|кого провери|кого видя|кого сравни|какво видя|кого гледа)$/.test(
      line,
    )
  )
    return { topic: 'followCheck' };
  if (
    /^(?:your role|what(?:'s| is) your role|what are you|каква ти е ролята|кой си|какъв си|ролята ти)$/.test(
      line,
    )
  )
    return { topic: 'followRole' };
  if (/^(?:why|proof|any proof|how do you know|защо|откъде знаеш|доказателства)$/.test(line))
    return { topic: 'followWhy' };
  if (
    /^(?:any (?:info|checks|leads|results)|info|who checked|anyone checked|any info yet|any checks yet|any leads yet|anyone got info|what have we got|what do we know|any news|seers?|aura|det|detective|инфо|има ли (?:инфо|улики|проверки|нещо)|какво знаем|някой провери ли|кой провери)$/.test(
      line,
    )
  )
    return { topic: 'info' };
  if (
    /^(?:who (?:do we |to |should (?:we|i) |are we )?vote(?: for)?|who are we voting(?: for)?|vote who|who do you suspect|who is sus|who sus|who should we lynch|who we voting|who to lynch|vote|кого (?:гоним|подозирате)|за кого(?: да)?(?: гласуваме| гласувам| гласувате)?|кого да изгоним|кой е съмнителен)$/.test(
      line,
    )
  )
    return { topic: 'vote' };
  if (
    /^(?:why me|why vote me|why are you voting me|what did i do|защо гласувате за мен|защо аз|защо мен)$/.test(
      line,
    )
  )
    return { topic: 'why', target: sender };
  if (/^(?:hi|hey|hello|anyone here|здрасти|здравейте|има ли някой)$/.test(line)) return { topic: 'hello' };
  const request = line
    .replace(/^(?:can (?:you|someone|anyone)|could (?:you|someone)|може ли да|може ли някой да) /, '')
    .match(
      /^(?:(?:seer|aura|doc|doctor|bg|док|лекар|провидец) )?(check|scan|protect|save|guard|heal|провери|проверите|провериш|проверете|пази|пазите|пазете|защити|спаси|защитете|спасете|i cc|cc|counterclaim|оспорвам|why|защо|what about|а за) (.+)$/,
    );
  const reverse = line.match(/^(.+) (why|why me|защо|why vote me|защо мен|any news|checked who|кого гледа)$/);
  const whom = request?.[2] || reverse?.[1];
  if (!whom) return null;
  const matches = players.filter((p) =>
    [
      String(p.id + 1),
      '#' + (p.id + 1),
      '@' + (p.id + 1),
      p.name.toLowerCase(),
      '@' + p.name.toLowerCase(),
    ].includes(whom),
  );
  const target = ['me', 'мен', 'ме'].includes(whom) ? sender : matches.length === 1 ? matches[0].id : null;
  if (target === null) return null;
  if (reverse) return { topic: /why|защо/.test(reverse[2]) ? 'explain' : 'address', target };
  const action = request[1];
  const topic = /^check|scan|провери|проверете/.test(action)
    ? 'check'
    : /cc|counterclaim|оспорвам/.test(action)
      ? 'cc'
      : /why|защо|what about|а за/.test(action)
        ? 'why'
        : 'protect';
  return { topic, target };
}

export function mentioned(e, id) {
  if (!Number.isInteger(e.by) || e.by === id) return false;
  return (
    e.target === id ||
    e.other === id ||
    e.suspects?.includes(id) ||
    new RegExp('(?:^|[^\\p{L}\\d])[#@]?' + (id + 1) + '(?![\\p{L}\\d])', 'u').test(e.text || '')
  );
}

export function response(e, L) {
  const seat = '#' + (e.target + 1),
    other = '#' + (e.other + 1);
  const choose = (en, bg) => L(en, bg)[e.variant % en.length];
  switch (e.reason) {
    case 'hello':
      return choose(['hey', 'hi, I’m here', 'hey, good luck'], ['здрасти', 'тук съм', 'хей, успех']);
    case 'disputed':
      return L(
        'The checks on ' + seat + ' disagree. Who else checked?',
        'Проверките за ' + seat + ' си противоречат. Някой друг провери ли?',
      );
    case 'notMe':
      return L(
        'I’m not voting myself. What proof do you have?',
        'Няма да гласувам за себе си. Какви доказателства имаш?',
      );
    case 'noRead':
      return L('Nobody has shared a check on ' + seat + ' yet.', 'Още няма проверка за ' + seat + ' в чата.');
    case 'hunch':
      return L(
        'Just a hunch about ' + seat + '. Anyone got a check?',
        'Само подозирам ' + seat + '. Някой провери ли?',
      );
    case 'wait':
      return choose(
        ['No solid lead yet.', 'Waiting on a check.', 'I’d hold my vote for now.'],
        ['Още нямаме сигурна следа.', 'Чакам проверка.', 'Засега се въздържам.'],
      );
    case 'waitInfo':
      return choose(
        ['Any checks?', 'Did anyone find a wolf?', 'Who got info?'],
        ['Проверки?', 'Някой откри ли вълк?', 'Някой с инфо?'],
      );
    case 'why':
      return choose(
        ['Why ' + seat + '?', 'What’s the case against ' + seat + '?', 'Did someone check ' + seat + '?'],
        ['Защо ' + seat + '?', 'Какво имаме срещу ' + seat + '?', 'Някой провери ли ' + seat + '?'],
      );
    case 'trail':
      return choose(
        [
          other + ' called out ' + seat + '.',
          'I’m going off ' + other + '’s check on ' + seat + '.',
          'Ask ' + other + ' about ' + seat + '.',
        ],
        [
          other + ' посочи ' + seat + '.',
          'Разчитам на проверката на ' + other + ' за ' + seat + '.',
          'Питай ' + other + ' за ' + seat + '.',
        ],
      );
    case 'read':
      return L(
        'I’d vote ' + seat + '. ' + other + ' flagged them.',
        'Аз съм за ' + seat + '. ' + other + ' го посочи.',
      );
    case 'unclear':
      return L(
        'Unknown doesn’t mean wolf. Give ' + seat + ' time.',
        'Неясна аура не значи вълк. Дайте време на ' + seat + '.',
      );
    case 'safe':
      return L(other + ' got a good read on ' + seat + '.', other + ' посочи ' + seat + ' като добър.');
    case 'pair':
      return L(
        seat + ' and ' + other + ' don’t match. Which one do we trust?',
        seat + ' и ' + other + ' са от различни отбори. На кого вярваме?',
      );
    case 'pressure':
      return L(
        'I only asked ' + seat + ' for a role. No check.',
        'Само попитах ' + seat + ' за ролята. Нямам проверка.',
      );
    case 'counter':
      return L('We can’t both be telling the truth, ' + seat + '.', 'Един от нас лъже, ' + seat + '.');
    case 'conflict':
      return L(
        seat + ' and ' + other + ' claimed the same role.',
        'И ' + seat + ', и ' + other + ' твърдят, че имат една и съща роля.',
      );
    case 'protect':
      return choose(
        ['Keep ' + seat + ' safe tonight.', 'Doc on ' + seat + '?'],
        ['Пазете ' + seat + ' довечера.', 'Лекарят да пази ' + seat + '?'],
      );
    case 'check':
      return L('Let’s check ' + seat + ' tonight.', 'Да проверим ' + seat + ' довечера.');
    case 'pack':
      return L('I’m on ' + seat + '.', 'Избирам ' + seat + '.');
    case 'decline':
      return L('I’d leave ' + seat + ' alone for now.', 'Засега бих оставил ' + seat + ' на мира.');
    case 'out':
      return L('My check died last night.', 'Играчът, когото проверих, отпадна.');
    case 'pairRepeat':
      return seat + (e.same ? ' = ' : ' ≠ ') + other;
    default:
      return '';
  }
}
