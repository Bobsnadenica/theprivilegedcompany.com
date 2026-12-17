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
  parses(
    { kind: 'askCheck', target: 3 },
    'who did #4 check?',
    'Кого провери #4?',
    '#4 who did you check?',
    'who did @4 check last night?',
    'Кого провери снощи, Violet Sky?',
  );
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
