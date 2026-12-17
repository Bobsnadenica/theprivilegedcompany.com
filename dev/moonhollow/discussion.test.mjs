import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './game.mjs';

// Start with human seats to control the night. Hand individual seats to bots for discussion.
function table() {
  const g = new Game(
    Array.from({ length: 16 }, (_, i) => ({ name: 'Guest' + i })),
    0,
    {
      protectors: ['guard', 'bodyguard'],
      voting: 'fool',
      killer: 'killer',
    },
  );
  const as = (role) => g.players.find((p) => p.role === role);
  const act = (p, kind, data = {}, now = 0) => g.act(p.id, { kind, turn: g.turn, ...data }, now);
  const say = (p, text) => assert(act(p, 'say', { text }));
  const check = (p, subject) => assert(act(p, 'pick', { target: subject.id }));
  const from = (p) => g.view(as('bell').id).logs.filter((e) => e.by === p.id);
  return { g, as, act, say, check, from };
}

test('true and invented typed checks look alike in public, with no private clues in profiles', () => {
  const { g, as, say, check, from } = table();
  const seer = as('oracle'),
    liar = as('alpha'),
    subject = as('guard');
  check(seer, subject);
  g.advance(0);
  const seat = '#' + (subject.id + 1);
  for (const [speaker, text, finding] of [
    [seer, 'I am seer, I checked ' + seat + ', they are a doctor', 'guard'],
    [liar, 'Аз съм провидец, проверих ' + seat + ', той е телохранител', 'bodyguard'],
  ]) {
    say(speaker, text);
    const own = g.view(speaker.id);
    assert(own.reported && own.declared);
    assert.equal(own.myClaim, 'oracle');
    const entries = from(speaker);
    assert.equal(entries.length, 1);
    const [{ seq, ...entry }] = entries;
    assert.deepEqual(entry, {
      type: 'report',
      text,
      by: speaker.id,
      target: subject.id,
      side: 'village',
      claim: 'oracle',
      finding,
    });
  }
  assert.equal(g.view(seer.id).players[subject.id].role, 'guard');
  assert.equal(g.view(liar.id).players[subject.id].role, null);
  const publicView = g.view(as('bell').id);
  assert.deepEqual(publicView.info, []);
  assert(!publicView.logs.some((e) => ['read', 'supported', 'refuted'].includes(e.type)));
  for (const player of [seer, liar, subject]) {
    const profile = publicView.players[player.id];
    assert.equal(profile.role, null);
    for (const field of ['info', 'side', 'claims', 'lastReport', 'suspicion', 'bluff'])
      assert(!(field in profile));
  }
  g.remove(subject);
  const resolved = g.logs.filter((e) => e.visit === subject.id).map((e) => [e.type, e.target]);
  assert.deepEqual(resolved, [
    ['supported', seer.id],
    ['refuted', liar.id],
  ]);
  assert.equal(g.reports.length, 0);
});

test('same-team false role reports contradict an exact read but not an aura', () => {
  const { g, as, say, check } = table();
  const seer = as('oracle'),
    aura = as('aura'),
    subject = as('guard'),
    liar = as('wolf');
  check(seer, subject);
  check(aura, subject);
  g.advance(0);
  say(liar, subject.name + ' is bodyguard');
  assert(seer.suspicion[liar.id] > 0 && subject.suspicion[liar.id] > 0);
  assert.equal(aura.suspicion[liar.id], 0);
  assert.equal(as('bell').suspicion[liar.id], 0);
  g.enter('day', 1);
  say(liar, subject.name + ' is doctor');
  const revision = g.logs.find((e) => e.type === 'revised');
  assert.equal(revision.finding, 'bodyguard');
  assert.equal(g.reports.length, 1);
  assert.equal(g.reports[0].finding, 'guard');
  g.remove(subject);
  assert.deepEqual(
    g.logs.filter((e) => e.visit === subject.id && e.target === liar.id).map((e) => e.type),
    ['revised', 'supported'],
  );
});

test('invalid actions and ambiguous speech neither spend a claim nor create a report', () => {
  const { g, as, act, say, from } = table();
  const speaker = as('wolf'),
    target = as('guard').id;
  g.advance(0);
  for (const args of [
    { role: 'briar' },
    { role: ['oracle'] },
    { finding: 'arsonist' },
    { finding: null },
    { finding: 'guard', side: 'pack' },
    { finding: 'constructor' },
    { target: speaker.id },
    { target: String(target) },
    { turn: g.turn - 1 },
  ])
    assert(!act(speaker, 'report', { target, role: 'oracle', finding: 'guard', ...args }));
  for (const bad of [speaker.id, -1, 16, String(target)]) assert(!act(speaker, 'askCheck', { target: bad }));
  for (const message of ['I am seer?', 'I am not a doctor', 'seer here #17 wolf', 'I claim arsonist']) {
    say(speaker, message);
    assert.equal(from(speaker).at(-1).type, 'say');
  }
  assert(!speaker.declared && !speaker.reported && !g.reports.length && !g.replies.length);
  say(speaker, 'I claim doc');
  assert(!act(speaker, 'report', { target, role: 'oracle', finding: 'wolf' }));
  assert(!speaker.reported);
  assert(act(speaker, 'report', { target, role: 'guard', finding: 'wolf' }));
});

test('a Seer answers a typed question, then recaps the same check without doubling its influence', () => {
  const { g, as, check, say, act, from } = table();
  const bot = as('oracle'),
    subject = as('guard'),
    asker = as('bell');
  check(bot, subject);
  g.advance(0);
  say(bot, 'I am seer');
  g.replaceGuest(bot.id);
  say(asker, 'Кого провери ' + bot.name + '?');
  assert.equal(g.view(asker.id).askedCheck, bot.id);
  assert(!act(asker, 'askCheck', { target: bot.id }));
  assert(g.tick(4000));
  const score = asker.suspicion[subject.id];
  assert(act(as('loud'), 'askCheck', { target: bot.id }, 4000));
  assert(g.tick(8000));
  assert.deepEqual(
    from(bot)
      .filter((e) => e.type !== 'claim')
      .map((e) => [e.type, e.target, e.claim, e.finding]),
    [
      ['report', subject.id, 'oracle', 'guard'],
      ['recap', subject.id, 'oracle', 'guard'],
    ],
  );
  assert.equal(asker.suspicion[subject.id], score);
  assert.equal(g.reports.length, 1);
  assert.equal(g.view(asker.id).players[subject.id].role, null);
});

test('a bluffing Wolf Seer invents a check and keeps its real pack read private', () => {
  const { g, as, say, check, from } = table();
  const bot = as('wolfseer'),
    secret = as('guard'),
    suspect = as('medium');
  check(bot, secret);
  g.advance(0);
  say(bot, 'I am seer');
  bot.suspicion[suspect.id] = 8;
  g.replaceGuest(bot.id);
  say(as('bell'), 'Who did #' + (bot.id + 1) + ' check?');
  assert(g.tick(4000));
  const [report] = from(bot).filter((e) => e.type === 'report');
  assert.equal(report.claim, 'oracle');
  assert.equal(report.side, 'pack');
  assert.equal(report.target, suspect.id);
  assert.equal(report.finding, undefined);
  assert.equal(g.view(as('wolf').id).players[secret.id].role, 'guard');
  assert.equal(g.view(as('bell').id).players[secret.id].role, null);
});

test('a Seer without a check does not manufacture evidence', () => {
  const { g, as, act, from } = table();
  const bot = as('oracle');
  g.advance(0);
  assert(act(bot, 'claim', { role: 'oracle' }));
  g.replaceGuest(bot.id);
  assert(act(as('bell'), 'askCheck', { target: bot.id }));
  assert(g.tick(4000));
  assert(from(bot).some((e) => e.type === 'noCheck'));
  assert(!bot.reported && !g.reports.length);
});

test('a curious bot challenges a Seer claim unless the speaker already supplied a check', () => {
  for (const answered of [false, true]) {
    const { g, as, say, from } = table();
    const bot = as('guard'),
      speaker = as('wolf');
    g.advance(0);
    g.replaceGuest(bot.id);
    say(speaker, 'I claim seer');
    if (answered) say(speaker, as('tracker').name + ' good');
    g.tick(4000);
    const questions = from(bot).filter((e) => e.type === 'askCheck');
    assert.deepEqual(
      questions.map((e) => e.target),
      answered ? [] : [speaker.id],
    );
  }
});

test('pack-only night speech and Alpha whispers never trigger public claims or bot replies', () => {
  const { g, as, act, say, from } = table();
  const alpha = as('alpha'),
    bot = as('guard');
  const text = 'Seer here #' + (bot.id + 1) + ' wolf';
  say(alpha, text);
  g.advance(0);
  g.replaceGuest(bot.id);
  assert(act(alpha, 'say', { text, whisper: true }));
  assert.deepEqual(
    g
      .view(as('wolf').id)
      .logs.filter((e) => e.text === text)
      .map((e) => e.type),
    ['say', 'whisper'],
  );
  assert.deepEqual(from(alpha), []);
  assert(!alpha.reported && !alpha.declared && !g.replies.length && !g.reports.length);
});

for (const [role, result, afterReply] of [
  ['oracle', 'report', false],
  ['tracker', 'suspects', false],
  ['tracker', 'suspects', true],
]) {
  test(
    'fast-forwarding ' + (afterReply ? 'after' : 'before') + ' a reply gives one ' + role + ' result',
    () => {
      const { g, as, check, act, from } = table();
      const bot = as(role),
        wolf = as('wolf'),
        victim = as('guard');
      if (role === 'tracker') {
        check(bot, victim);
        check(wolf, victim);
      } else check(bot, wolf);
      g.advance(0);
      g.replaceGuest(bot.id);
      assert(act(as('bell'), 'askCheck', { target: bot.id }));
      assert(act(as('loud'), 'ask', { target: bot.id }));
      if (afterReply) assert(g.tick(15000));
      g.advance(g.ends);
      assert.equal(g.phase, 'vote');
      assert.equal(g.replies.length, 0);
      assert.deepEqual(
        from(bot)
          .map((e) => e.type)
          .filter((type) => type !== 'claim'),
        [result],
      );
    },
  );
}

test('one question or a groundless accusation does not force any Day 1 role, even for the Mayor', () => {
  for (const kind of ['ask', 'askCheck', 'accuse']) {
    const { g, as, act, from } = table();
    g.enter('day', 0);
    const actor = as('loud');
    const delays = new Set();
    for (const p of g.players.filter((p) => p !== actor)) {
      g.replaceGuest(p.id);
      actor.accused = false;
      assert(act(actor, kind, { target: p.id }));
      delays.add(g.replies.find((r) => r.id === p.id).at);
    }
    assert(delays.size > 1);
    while (g.replies.length) g.reply(4000);
    for (const bot of g.players.filter((p) => p.bot)) {
      assert(!bot.revealed && !bot.claims && !bot.reported);
      const [reply] = from(bot);
      assert.equal(reply.type, kind === 'accuse' ? 'pushBack' : 'hold');
      assert.equal(reply.target, actor.id);
      assert(!reply.role);
    }
  }
});

test('several independent challenges can draw a defense and an established cover stays consistent', () => {
  const { g, as, act, from } = table();
  const wolf = as('wolf');
  g.enter('day', 0);
  g.replaceGuest(wolf.id);
  assert(act(as('guard'), 'ask', { target: wolf.id }));
  g.tick(4000);
  assert.equal(wolf.claims, null);
  assert(act(as('bell'), 'accuse', { target: wolf.id }, 5000));
  g.tick(9000);
  const bluff = wolf.claims;
  assert(bluff && g.roster.includes(bluff));
  assert(act(as('loud'), 'ask', { target: wolf.id }, 10000));
  g.tick(14000);
  assert.equal(from(wolf).at(-1).role, bluff);
  assert.equal(g.view(as('bell').id).players[wolf.id].role, null);
});
