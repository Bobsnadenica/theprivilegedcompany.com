import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseChat } from './conversation.mjs';
import { words } from './copy.mjs';

const names = ['Mira', 'Ash', 'Ashley', 'Violet Sky', 'Ники', 'Ани-Мари', 'Mira-2'];
const players = Array.from({ length: 16 }, (_, id) => ({ id, name: names[id] || 'Guest ' + id }));
function parses(intent, ...messages) {
  for (const message of messages) assert.deepEqual(parseChat(message, players), intent, message);
}

test('every English and Bulgarian title can be claimed or reported without reading any hidden roles', () => {
  for (const bg of [false, true]) {
    const { role, book } = words(bg);
    for (const key of Object.keys(book)) {
      parses({ kind: 'claim', role: key }, (bg ? 'Аз съм ' : 'I am the ') + role(key));
      parses({ kind: 'report', target: 12, finding: key }, '#13 ' + (bg ? 'е ' : 'is ') + role(key));
    }
  }
});

test('common role shorthand and combined reports preserve the speaker’s claimed role', () => {
  parses({ kind: 'claim', role: 'guard' }, 'I claim doc', 'doc here!', 'доктор съм');
  parses({ kind: 'claim', role: 'wolf' }, 'I’m a wolf', 'im ww', 'аз съм вълк');
  parses({ kind: 'claim', role: 'wolfseer' }, 'I am wws', 'вълк-провидец съм');
  parses(
    { kind: 'report', role: 'oracle', target: 5, side: 'pack' },
    'I am seer, I checked #6, they are a wolf',
    'I’m the seer and I checked #6. He’s evil!',
    'seer here 6 ww',
    'Аз съм провидец и видях, че #6 е вълк.',
  );
  parses(
    { kind: 'report', role: 'oracle', target: 5, finding: 'wolf' },
    'Аз съм провидец, проверих 6, той е върколак',
    'seer, checked 6 — werewolf',
  );
  parses(
    { kind: 'report', role: 'oracle', target: 6, finding: 'guard' },
    'seer here 7 is doctor',
    'Seer #7 doc',
    'Провидец съм. Проверих #7, тя е лекар.',
  );
  parses({ kind: 'report', target: 2, finding: 'guard' }, 'проверих #3 той е лекар', 'ASHLEY is a doc');
});

test('new role claims and exact findings work in both languages', () => {
  for (const [key, en, bg] of [
    ['detective', 'Detective', 'Детектив'],
    ['gunner', 'Gunner', 'Стрелец'],
    ['witch', 'Witch', 'Вещица'],
    ['shadow', 'Shadow Wolf', 'Вълк сянка'],
  ]) {
    parses({ kind: 'claim', role: key }, 'I’m the ' + en, bg + ' съм');
    parses({ kind: 'report', target: 3, finding: key }, '4 is the ' + en, '#4 е ' + bg);
  }
  parses({ kind: 'claim', role: 'detective' }, 'im det', 'Аз съм детектива.');
  parses({ kind: 'report', target: 15, finding: 'shadow' }, '16 sww', '#16 е вълк-сянка');
  parses({ kind: 'report', target: 5, side: 'unknown' }, '6 unk (unknown)', '6 unk', '#6 unknown aura');
  parses(
    { kind: 'report', role: 'aura', target: 5, side: 'unknown' },
    'aura 6 unk',
    'Аз съм провидец на аури. Проверих #6, неясна аура.',
  );
});

test('a Detective comparison preserves the two seat numbers without assigning a role to either', () => {
  const pair = { kind: 'compare', target: 8, other: 12 };
  parses({ ...pair, same: true }, '9=13', '9=13 i am detective', 'Det, #9 = #13', '9 = 13, детектив съм');
  parses(
    { ...pair, same: false },
    '9#13',
    'det 9#13',
    '#9 != #13',
    'Аз съм детектив, 9 ≠ 13.',
    '9≠13, I’m det!',
  );
  assert.equal(parseChat('9=13', players.slice(0, 10)), null);
});

test('ambiguous seat mentions and speculative comparisons remain plain messages', () => {
  parses(
    null,
    '#9 #13',
    '9 #13',
    '#9#13',
    '9#13?',
    '9=13?',
    'I think 9 = 13',
    'maybe 9=13',
    'не съм детектив, 9=13',
    '9=13 says Ash',
    'seer 9=13',
    '9=13=15',
    '9!=13, 2=3',
    '0=1',
    '9=9',
    '9=17',
    '9=013',
    '9 != -13',
    '9 ! = 13',
    '!9=13',
    '9 = - 13',
    'детектив 9=13 детектив',
    'не съм вещица',
    'I might be the detective',
    '6 unk?',
    '6 unknown role',
    'who is the gunner?',
    '9 and 13 are wolves',
  );
});

test('team reports, accusations and requests for information are distinct', () => {
  parses(
    { kind: 'report', target: 2, side: 'pack' },
    '#3 is wolf',
    '3 is evil',
    '#3 е от глутницата',
    '3 - wolf',
  );
  parses({ kind: 'report', target: 4, side: 'pack' }, '5 wolf', 'Ники е вълк', '#5 Ники лош');
  parses({ kind: 'report', target: 3, side: 'village' }, 'I checked #4 good', 'Violet Sky is good');
  parses({ kind: 'report', target: 15, side: 'solo' }, '#16 solo', '16 е самотник');
  parses({ kind: 'accuse', target: 3 }, 'I suspect #4', '4 sus', 'Подозирам @Violet Sky', '4 лъже!');
  parses({ kind: 'accuse', target: 3 }, 'sus on 4', '4 looks sus', 'I vote 4', '4 е съмнителен', 'вот за 4');
  parses(
    { kind: 'askCheck', target: 3 },
    'who did #4 check?',
    'Кого провери #4?',
    '#4 who did you check?',
    'who did @4 check last night?',
    'Кого провери снощи, Violet Sky?',
    '4 info?',
    '4 who u check?',
    '#4 who did you compare?',
    '4 инфо?',
    '#4, кои сравни?',
  );
  parses({ kind: 'ask', target: 3 }, '4 ur role?', '#4 claim role pls', '4, кажи си ролята');
  parses({ kind: 'ask', target: 2 }, '3 роля?', 'Кой си, #3?', "what's #3's role?", 'Role Ashley?');
  parses({ kind: 'ask', target: 0 }, 'Role #1?', 'Каква е ролята на Mira?', '@mira role pls');
  parses({ kind: 'ask', target: 5 }, 'Роля @Ани-Мари?');
  parses({ kind: 'ask', target: 6 }, 'Mira-2 claim');
});

test('ordinary speech, hearsay, negation, guesses and conflicting targets never spend game actions', () => {
  parses(
    null,
    'ok',
    'I didn’t check 5',
    'do not vote 3',
    'I am not the doctor',
    'не съм лекар',
    'I am seer?',
    'I think 3 is a wolf',
    '5 wolf?',
    'is 5 wolf',
    '#3 не е вълк',
    'може би 7 е шут',
    'check #3',
    'info on 4?',
    '4 looks sus?',
    'vote for 4?',
    '4 е съмнителен май',
    '4 wolf？',
    '“I am seer”',
    '"#7 wolf"',
    'Mira says 5 wolf',
    'no, 5 wolf',
    'role Ashes?',
    '#3 or #4 role?',
    '#3 wolf, 6 good',
    'vote 4 or 5',
    '5 solo wolf',
    'seer checked 5',
    '17 wolf',
    '0 role?',
    'role #-1',
    '123456789',
    'I am a carpenter',
    'doc'.padEnd(161),
  );
  assert.equal(parseChat('Mira is a wolf', [...players, { id: 33, name: 'MIRA' }]), null);
  const ambiguous = [{ id: 0, name: 'Maybe' }];
  assert.equal(parseChat('maybe wolf', ambiguous), null);
  assert.deepEqual(parseChat('@maybe wolf', ambiguous), { kind: 'report', target: 0, side: 'pack' });
});
