import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './game.mjs';
import { words } from './copy.mjs';
import { prompt } from './talk.mjs';

function table() {
  const g = new Game(
    Array.from({ length: 16 }, (_, i) => ({ name: 'Guest' + i })),
    0,
    { lineup: 'eclipse', protectors: ['guard', 'bodyguard'], voting: 'fool', killer: 'killer' },
  );
  const as = (role) => g.players.find((p) => p.role === role);
  const say = (role, text, now = 0) => assert(g.act(as(role).id, { turn: g.turn, kind: 'say', text }, now));
  const respond = (now = 0) => {
    assert.equal(g.replies.length, 1);
    assert(g.tick(now + 4000));
    const reply = g.discussion().at(-1);
    assert(g.players[reply.by].bot);
    for (const bg of [false, true]) assert(words(bg).line(reply, g.players)?.length);
    return reply;
  };
  return { g, as, say, respond };
}

test('English and Bulgarian prompts cover vote, protection, investigation and follow-up questions', () => {
  const players = [
    { id: 0, name: 'Jules' },
    { id: 1, name: 'Pip' },
  ];
  for (const [text, topic, target] of [
    ['check @Pip', 'check', 1],
    ['док пази ме', 'protect', 0],
    ['проверете #2', 'check', 1],
    ['who should we vote for?', 'vote'],
    ['За кого гласуваме?', 'vote'],
    ['why me?', 'why', 0],
    ['Защо #2?', 'why', 1],
    ['any info?', 'info'],
    ['Кого провери?', 'followCheck'],
  ]) {
    const intent = prompt(text, players, 0);
    assert.equal(intent?.topic, topic, text);
    assert.equal(intent.target, target, text);
  }
  for (const text of ['check #17', 'check #2 or #1', 'I didn’t say check Pip', 'не пази #2'])
    assert.equal(prompt(text, players, 0), null);
});

test('one investigator answers and can repeat a check without exposing a friendly role', () => {
  const { g, as, say, respond } = table();
  const seer = as('oracle'),
    doctor = as('guard');
  assert(g.act(seer.id, { kind: 'pick', turn: g.turn, target: doctor.id }, 0));
  g.advance(0);
  g.replaceGuest(seer.id);
  g.replaceGuest(as('flower').id);
  say('bell', 'Има ли инфо?');
  assert(!g.tick(1200));
  const result = respond();
  assert.equal(result.type, 'report');
  assert.equal(result.by, seer.id);
  assert.equal(result.target, doctor.id);
  assert.equal(result.side, 'village');
  assert.equal(result.finding, undefined);
  const trust = as('bell').suspicion[doctor.id];
  say('bell', 'Who did you check?', 4000);
  const recap = respond(4000);
  assert.equal(recap.type, 'recap');
  assert.equal(recap.target, doctor.id);
  assert.equal(as('bell').suspicion[doctor.id], trust);
  assert.equal(g.view(as('bell').id).players[doctor.id].role, null);
});

test('open voting questions use public evidence, acknowledge a conflict, and never invent a lead', () => {
  const { g, as, say, respond } = table();
  g.advance(0);
  g.replaceGuest(as('gunner').id);
  say('bell', 'who do we vote for?');
  assert.equal(respond().reason, 'wait');
  const target = as('alpha').id;
  say('oracle', '#' + (target + 1) + ' wolf', 4000);
  say('bell', 'За кого гласуваме?', 4000);
  const vote = respond(4000);
  assert.equal(vote.reason, 'read');
  assert.equal(vote.target, target);
  assert.equal(vote.other, as('oracle').id);
  say('aura', '#' + (target + 1) + ' good', 8000);
  say('bell', 'why #' + (target + 1) + '?', 8000);
  assert.equal(respond(8000).reason, 'disputed');
});

test('an accuser explains their check when asked why, and can recap during voting', () => {
  const { g, as, say, respond } = table();
  g.advance(0);
  const bot = as('aura'),
    target = as('shadow');
  g.replaceGuest(bot.id);
  g.report(bot, target.id, 'pack', 0);
  say('shadow', 'why me?');
  const why = respond();
  assert.equal(why.type, 'recap');
  assert.equal(why.target, target.id);
  g.enter('vote', 8000);
  say('shadow', '#' + (bot.id + 1) + ' кого провери?', 8000);
  assert.equal(respond(8000).type, 'recap');
  assert.equal(g.reports.length, 1);
});

test('requests can guide future choices without a public role reveal', () => {
  const { g, as, say, respond } = table();
  g.advance(0);
  g.replaceGuest(as('guard').id);
  say('bell', 'protect me');
  const answer = respond();
  assert.equal(answer.reason, 'protect');
  assert.equal(answer.target, as('bell').id);
  assert.equal(as('guard').request.round, 2);
  assert.equal(g.view(as('bell').id).players[answer.by].role, null);
  assert(!JSON.stringify(g.view(as('bell').id).players).includes('request'));
});

test('the first discussion is led by investigators and quiet seats do not volunteer roles', () => {
  const saved = Math.random;
  let seed = 1050;
  try {
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (const lineup of ['classic', 'eclipse']) {
      let leaders = 0,
        voices = 0;
      for (let i = 0; i < 120; i++) {
        const g = new Game([{}], 0, { lineup });
        const advance = () => {
          const end = g.ends;
          for (let t = g.started + 300; t < end; t += 300) g.tick(t);
          g.tick(end);
        };
        advance();
        const end = g.ends;
        for (let t = g.started + 300; t < end; t += 300) g.tick(t);
        const events = g.discussion();
        if (['oracle', 'aura', 'detective'].includes(g.players[events[0]?.by]?.role)) leaders++;
        voices += new Set(events.map((e) => e.by)).size;
        for (const e of events.filter((e) => e.type === 'claim' && e.denies === undefined)) {
          assert(['flower', 'beast'].includes(g.players[e.by].role));
        }
      }
      assert(leaders > 90);
      assert(voices < 120 * 5);
    }
  } finally {
    Math.random = saved;
  }
});

test('a pack request reaches the Wolf Seer before the automatic check and stays in the pack', () => {
  const { g, as, say } = table();
  const scout = as('wolfseer'),
    target = as('witch');
  g.replaceGuest(scout.id);
  say('shadow', 'check #' + (target.id + 1));
  g.tick(2250);
  g.tick(4050);
  assert(scout.checked);
  for (const p of g.players) {
    const view = g.view(p.id);
    assert.equal(view.players[target.id].role, p.side === 'pack' || p === target ? 'witch' : null);
    assert.equal(
      view.logs.some((e) => e.type === 'say'),
      p.side === 'pack',
    );
    assert.equal(view.info.filter((e) => e.pack).length, p.side === 'pack' ? 1 : 0);
  }
});

test('a witness who shared a check can counter a later bluff without verifying either speaker', () => {
  const { g, as, say, respond } = table();
  const witness = as('oracle'),
    bluffer = as('shadow');
  g.advance(0);
  g.replaceGuest(witness.id);
  g.report(witness, as('guard').id, 'village', 0);
  say('shadow', 'I am seer');
  const reply = respond();
  assert.equal(reply.denies, bluffer.id);
  assert.equal(reply.role, 'oracle');
  assert(g.logs.some((e) => e.type === 'conflict'));
  const viewer = g.view(as('bell').id);
  assert.equal(viewer.players[witness.id].role, null);
  assert.equal(viewer.players[bluffer.id].role, null);
});
