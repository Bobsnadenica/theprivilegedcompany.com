// Keep each player's habits and dialogue together. The index follows the bot when seats are shuffled.
const cast = [
  {
    name: 'Mira',
    trust: 1.18,
    initiative: 0.94,
    conformity: 0.58,
    bluff: 0.32,
    curiosity: 0.88,
    caution: 0.36,
    lines: {
      ask: ['Let’s hear from {target}. What’s your role?', 'Да чуем и {target}. Каква ти е ролята?'],
      accuse: ['I suspect {target}. Anyone else?', 'Подозирам {target}. Още някой?'],
      lean: [
        'I’m leaning towards {target}. What do you all think?',
        'Мисля да гласувам за {target}. Вие как мислите?',
      ],
      check: ['Can we get a check on {target} tonight?', 'Ще може ли някой да провери {target} довечера?'],
      distrust: [
        'Does anyone believe {target} is really {role}? I’m torn.',
        'Вярвате ли, че {target} е {role}? Аз се колебая.',
      ],
      claim: ['I’ll share mine. I got {role}.', 'Да кажа и аз. Падна ми се {role}.'],
      repeat: ['In case you missed it, I’m {role}.', 'За тези, които пропуснаха, аз съм {role}.'],
    },
  },
  {
    name: 'Ash',
    trust: 0.72,
    initiative: 0.8,
    conformity: 0.18,
    bluff: 0.74,
    curiosity: 0.29,
    caution: 0.19,
    lines: {
      ask: ['{target}, role?', '{target}, роля?'],
      accuse: ['I want {target} out.', 'Да махаме {target}.'],
      lean: ['Probably {target}.', 'Май ще е {target}.'],
      check: ['Check {target} tonight.', 'Проверете {target} довечера.'],
      distrust: ['{target} as {role}? Doubt it.', '{target} е {role}? Съмнявам се.'],
      claim: ['{role}.', '{role}.'],
      repeat: ['Still {role}.', 'Все още съм {role}.'],
    },
  },
  {
    name: 'Cedar',
    trust: 0.91,
    initiative: 0.41,
    conformity: 0.28,
    bluff: 0.15,
    curiosity: 0.73,
    caution: 0.87,
    lines: {
      ask: [
        '{target}, what role should I put down for you?',
        '{target}, каква роля да запиша срещу името ти?',
      ],
      accuse: ['{target} is at the top of my list.', '{target} е начело в списъка ми със заподозрени.'],
      lean: ['I’d put {target} on the shortlist.', 'Според мен трябва да следим {target}.'],
      check: ['A check on {target} would narrow it down.', 'Ако проверим {target}, ще стесним кръга.'],
      distrust: [
        'I’ve got {role} down for {target}, with a big question mark.',
        'За {target} записвам {role} с голяма въпросителна.',
      ],
      claim: ['Put me down as {role}.', 'Запишете ме като {role}.'],
      repeat: ['My role hasn’t changed. {role}.', 'Ролята ми си е същата. {role}.'],
    },
  },
  {
    name: 'Rue',
    trust: 0.64,
    initiative: 0.52,
    conformity: 0.13,
    bluff: 0.83,
    curiosity: 0.48,
    caution: 0.62,
    lines: {
      ask: [
        '{target}, care to spoil the mystery? What role did you get?',
        '{target}, ще разбулиш ли тайната? Каква роля ти се падна?',
      ],
      accuse: ['My money’s on {target} fooling us.', 'Според мен {target} ни води за носа.'],
      lean: [
        'Probably voting for {target}. Feel free to talk me out of it.',
        'Май ще гласувам за {target}. Пробвайте да ме разубедите.',
      ],
      check: [
        'Someone check {target} so I can stop guessing.',
        'Някой да провери {target}, че ми писна да гадая.',
      ],
      distrust: [
        'Sure, {target}. And I’m supposed to believe you’re {role}?',
        'Е, {target}, сега и да повярвам, че си {role}?',
      ],
      claim: ['So much for keeping quiet. I’m {role}.', 'Дотук с мълчанието. Аз съм {role}.'],
      repeat: ['Still {role}. Shocking, I know.', 'Пак {role}. Голяма изненада, нали?'],
    },
  },
  {
    name: 'Bram',
    trust: 1.11,
    initiative: 0.97,
    conformity: 0.76,
    bluff: 0.69,
    curiosity: 0.23,
    caution: 0.12,
    lines: {
      ask: ['Come on, {target}, tell us your role!', 'Хайде, {target}, казвай ролята!'],
      accuse: ['Let’s vote {target} out. Who’s with me?', 'Да изгоним {target}! Кой е с мен?'],
      lean: ['I could go for {target} if we stick together.', 'Ако гласуваме заедно, и аз съм за {target}.'],
      check: ['Let’s put {target} first in line for a check!', 'Хайде първо да проверим {target}!'],
      distrust: [
        'Who else thinks {target} is bluffing about being {role}?',
        'Кой друг мисли, че {target} блъфира за ролята на {role}?',
      ],
      claim: ['You can count on me. I’m {role}!', 'Разчитайте на мен! Аз съм {role}.'],
      repeat: ['You heard me. {role}!', 'Чухте ме. {role}!'],
    },
  },
  {
    name: 'Lumi',
    trust: 1.27,
    initiative: 0.62,
    conformity: 0.44,
    bluff: 0.09,
    curiosity: 0.78,
    caution: 0.8,
    lines: {
      ask: ['{target}, okay to share your role?', '{target}, искаш ли да си кажеш ролята?'],
      accuse: [
        '{target}, I suspect you, but I’m listening.',
        '{target}, подозирам те, но искам да чуя и теб.',
      ],
      lean: [
        'Maybe {target}? Let’s give them a chance to talk.',
        'Може би {target}? Нека първо чуем какво ще каже.',
      ],
      check: [
        'Could we give {target} a chance and check tonight?',
        'Да дадем ли шанс на {target} и да проверим довечера?',
      ],
      distrust: [
        '{target}, I want to believe you’re {role}. Can you say more?',
        '{target}, иска ми се да вярвам, че си {role}. Ще кажеш ли още нещо?',
      ],
      claim: ['Happy to share. I’m {role}.', 'Няма проблем да кажа. Аз съм {role}.'],
      repeat: ['No worries, I’ll say it again. {role}.', 'Спокойно, ще повторя. {role}.'],
    },
  },
  {
    name: 'Sage',
    trust: 0.67,
    initiative: 0.46,
    conformity: 0.06,
    bluff: 0.4,
    curiosity: 0.59,
    caution: 0.75,
    lines: {
      ask: [
        '{target}, let’s skip the guesses. What’s your role?',
        '{target}, вместо да гадаем, кажи си ролята.',
      ],
      accuse: ['I suspect {target}. Talk me out of it.', 'Подозирам {target}. Убедете ме, че греша.'],
      lean: [
        'What’s the best argument against voting for {target}?',
        'Коя е най-добрата причина да не гласуваме за {target}?',
      ],
      check: [
        'Let’s test my theory. Can someone check {target}?',
        'Да видим дали съм на прав път. Кой ще провери {target}?',
      ],
      distrust: [
        'What if {target} just picked {role} as a cover?',
        'Ами ако {target} просто се прикрива зад ролята на {role}?',
      ],
      claim: ['Make of it what you will. I’m {role}.', 'Вие си преценете. Аз съм {role}.'],
      repeat: ['I said {role}. What makes you doubt it?', 'Казах {role}. Защо се съмняваш?'],
    },
  },
  {
    name: 'Pip',
    trust: 1.22,
    initiative: 0.87,
    conformity: 0.66,
    bluff: 0.78,
    curiosity: 0.96,
    caution: 0.08,
    lines: {
      ask: ['hey {target} what role did you get?', 'ей {target}, каква роля ти се падна?'],
      accuse: ['ok i think it’s {target}', 'ок, според мен е {target}'],
      lean: ['kinda wanna vote {target} tbh', 'май ми се гласува за {target}'],
      check: ['can someone check {target} pls', 'някой да провери {target} плс'],
      distrust: ['wait, {target} got {role}? really?', 'чакай, {target} е {role}? сериозно?'],
      claim: ['oh i got {role}', 'а, на мен ми се падна {role}'],
      repeat: ['yep, {role} like i said', 'да бе, {role}, нали казах'],
    },
  },
  {
    name: 'Nova',
    trust: 0.79,
    initiative: 0.9,
    conformity: 0.25,
    bluff: 0.96,
    curiosity: 0.4,
    caution: 0.05,
    lines: {
      ask: ['{target}, feeling brave? Tell us your role.', '{target}, стиска ли ти да си кажеш ролята?'],
      accuse: ['I’d bet it’s {target}.', 'Бас държа, че е {target}.'],
      lean: ['Tempted to take a chance on {target}.', 'Май ще рискувам с вот за {target}.'],
      check: ['Take a chance and check {target} tonight.', 'Рискувайте и проверете {target} довечера.'],
      distrust: [
        '{target}, nice try. I don’t buy {role} for a second.',
        '{target}, добър опит. Изобщо не ти вярвам за {role}.',
      ],
      claim: ['Cards on the table. I’m {role}.', 'Свалям картите. Аз съм {role}.'],
      repeat: ['{role}. Want to bet I’m lying?', '{role}. Хващаш ли се на бас, че лъжа?'],
    },
  },
  {
    name: 'Theo',
    trust: 1.02,
    initiative: 0.76,
    conformity: 0.68,
    bluff: 0.41,
    curiosity: 0.53,
    caution: 0.5,
    lines: {
      ask: [
        'Quick one before the vote. {target}, what’s your role?',
        'Само да питам преди вота. {target}, каква ти е ролята?',
      ],
      accuse: [
        'Don’t split the vote. Let’s go for {target}.',
        'Да не си делим гласовете. Всички за {target}.',
      ],
      lean: ['If we had to vote now, I’d pick {target}.', 'Ако гласуваме сега, избирам {target}.'],
      check: [
        'Can someone check {target} and report back tomorrow?',
        'Кой ще провери {target} довечера и ще ни каже утре?',
      ],
      distrust: [
        'Can anyone back up {target}’s claim to be {role}?',
        'Може ли някой да потвърди, че {target} е {role}?',
      ],
      claim: ['To save time, I’m {role}.', 'За да пестим време, аз съм {role}.'],
      repeat: ['{role}, same as before. Let’s move on.', '{role}, както казах. Да продължим.'],
    },
  },
  {
    name: 'Iris',
    trust: 1.07,
    initiative: 0.13,
    conformity: 0.54,
    bluff: 0.12,
    curiosity: 0.31,
    caution: 0.98,
    lines: {
      ask: ['Um, {target}… could I ask your role?', 'Ами… {target}, може ли да питам за ролята ти?'],
      accuse: [
        'I hope I’m wrong about {target}, but I suspect them.',
        'Дано да греша, но подозирам {target}.',
      ],
      lean: ['Maybe {target}… I need a little more time.', 'Може би {target}… Трябва ми още малко време.'],
      check: [
        'I’d feel better if someone checked {target} tonight.',
        'Ще ми е по-спокойно, ако някой провери {target} довечера.',
      ],
      distrust: [
        'I’m having a hard time believing {target} is {role}…',
        'Трудно ми е да повярвам, че {target} е {role}…',
      ],
      claim: ['Okay… I’m {role}.', 'Добре де… Аз съм {role}.'],
      repeat: ['I did say {role} earlier…', 'Мисля, че вече казах… {role}.'],
    },
  },
  {
    name: 'Otis',
    trust: 1.3,
    initiative: 0.18,
    conformity: 0.98,
    bluff: 0.25,
    curiosity: 0.39,
    caution: 0.7,
    lines: {
      ask: ['Did we get a role from {target} yet?', '{target}, каза ли вече каква ти е ролята?'],
      accuse: [
        'I think it’s {target}. Are we on the same page?',
        'Според мен е {target}. На едно мнение ли сме?',
      ],
      lean: ['Are we going for {target}? I’d be on board.', 'За {target} ли гласуваме? Аз съм с вас.'],
      check: ['How about we agree on a check for {target}?', 'Съгласни ли сте да проверим {target}?'],
      distrust: [
        'Am I the only one who doubts {target} got {role}?',
        'Само аз ли се съмнявам, че {target} е {role}?',
      ],
      claim: ['Just so everyone knows, I’m {role}.', 'Да знаете и за мен, аз съм {role}.'],
      repeat: ['We’re all clear I’m {role}, right?', 'Всички разбрахте, че съм {role}, нали?'],
    },
  },
  {
    name: 'Finn',
    trust: 0.85,
    initiative: 0.59,
    conformity: 0.34,
    bluff: 0.62,
    curiosity: 0.16,
    caution: 0.31,
    lines: {
      ask: [
        '{target}, tell me your role so I can see if I guessed right.',
        '{target}, кажи си ролята, да видя дали познах.',
      ],
      accuse: [
        'Bad feeling about {target}. I’m going with my gut.',
        'Имам лошо предчувствие за {target}. Ще се доверя на усета си.',
      ],
      lean: ['Something about {target} feels off.', 'Нещо около {target} ме притеснява.'],
      check: [
        'I’ve got a hunch. Could someone check {target}?',
        'Имам едно предчувствие. Някой ще провери ли {target}?',
      ],
      distrust: [
        '{role} just doesn’t feel right for {target}.',
        'Нещо не ми се връзва {target} да е {role}.',
      ],
      claim: ['Guess what I got. {role}!', 'Познайте какво ми се падна. {role}!'],
      repeat: ['{role}. What did you think I was?', '{role}. А ти какво си помисли?'],
    },
  },
  {
    name: 'Wren',
    trust: 0.95,
    initiative: 0.69,
    conformity: 0.37,
    bluff: 0.48,
    curiosity: 1,
    caution: 0.66,
    lines: {
      ask: [
        '{target}, what’s your role and who do you suspect?',
        '{target}, каква ти е ролята и кого подозираш?',
      ],
      accuse: [
        'My suspect is {target}. Who can vouch for them?',
        'Подозирам {target}. Някой ще се застъпи ли?',
      ],
      lean: ['I’m thinking {target}. What am I missing?', 'Мисля си за {target}. Какво пропускам?'],
      check: [
        'Who can find out what role {target} has tonight?',
        'Кой може да провери довечера каква е ролята на {target}?',
      ],
      distrust: [
        '{target}, what makes you think we’ll believe you’re {role}?',
        '{target}, ако наистина си {role}, как ще ни убедиш?',
      ],
      claim: ['I’m {role}. What else do you want to know?', 'Аз съм {role}. Какво още искате да знаете?'],
      repeat: ['{role}, as I said. Why do you ask?', '{role}, нали казах. Защо питаш?'],
    },
  },
  {
    name: 'Nox',
    trust: 0.6,
    initiative: 0.32,
    conformity: 0.1,
    bluff: 0.91,
    curiosity: 0.64,
    caution: 0.57,
    lines: {
      ask: ['Your turn, {target}. Name your role.', 'Твой ред е, {target}. Кажи си ролята.'],
      accuse: [
        '{target}, give me one reason to spare you.',
        '{target}, дай ми една причина да те оставя в играта.',
      ],
      lean: ['{target}, you’re close to getting my vote.', '{target}, още малко и ще гласувам за теб.'],
      check: [
        'Put {target} to the test tonight. Check that role.',
        'Да видим какво крие {target}. Проверете ролята довечера.',
      ],
      distrust: ['{target}, you say you’re {role}. Prove it.', '{target}, казваш, че си {role}. Докажи го.'],
      claim: ['I’m {role}. Feel free to check.', 'Аз съм {role}. Проверете ме, ако не вярвате.'],
      repeat: ['I said {role}. Got a problem with that?', 'Казах {role}. Някакъв проблем?'],
    },
  },
];

export const personalities = cast.map(({ lines, ...profile }) => profile);

export function voice(index, kind, target, role, bg) {
  if (!Number.isInteger(index) || index < 0 || index >= cast.length) return null;
  const { lines } = cast[index];
  if (typeof kind !== 'string' || !Object.hasOwn(lines, kind)) return null;
  return lines[kind][bg ? 1 : 0].replace(/\{(target|role)\}/g, (_, key) =>
    key === 'target' ? target : role,
  );
}
