import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, team } from './game.mjs';
import { words } from './copy.mjs';

const table = () =>
  new Game(
    Array.from({ length: 16 }, (_, i) => ({ name: 'Guest' + i })),
    0,
    {
      protectors: ['guard', 'bodyguard'],
      voting: 'fool',
      killer: 'killer',
    },
  );
const as = (g, role) => g.players.find((p) => p.role === role);
const act = (g, actor, kind, data = {}) => g.act(actor.id, { kind, turn: g.turn, ...data }, 0);
const report = (g, from, about, side) => act(g, from, 'report', { target: about.id, side });

test('a report can be true or a bluff and never authenticates the speaker or the subject', () => {
  const g = table();
  const seer = as(g, 'oracle'),
    wolf = as(g, 'wolf'),
    doctor = as(g, 'guard'),
    observer = as(g, 'bell');
  assert(act(g, seer, 'pick', { target: wolf.id }));
  g.advance(0);
  assert(report(g, seer, wolf, 'pack'));
  assert(report(g, doctor, wolf, 'village'));
  const view = g.view(observer.id);
  const reports = view.logs.filter((e) => e.type === 'report');
  assert.deepEqual(
    reports.map(({ seq, ...e }) => e),
    [
      { type: 'report', by: seer.id, target: wolf.id, side: 'pack' },
      { type: 'report', by: doctor.id, target: wolf.id, side: 'village' },
    ],
  );
  assert(!view.logs.some((e) => ['read', 'supported', 'refuted'].includes(e.type)));
  assert(!view.info.length);
  for (const p of [seer, wolf, doctor]) assert.equal(view.players[p.id].role, null);
  assert.equal(g.view(seer.id).players[wolf.id].role, 'wolf');
  assert(seer.suspicion[doctor.id] > 0);
  assert.equal(observer.suspicion[doctor.id], 0);
  for (const bg of [false, true]) {
    const text = words(bg);
    for (const r of reports) {
      const line = text.line(r, view.players);
      assert(line.includes(text.teams[r.side]) && line.includes(wolf.name));
    }
  }
});

test('host enforces a single report per living player per day and validates the target and team', () => {
  const g = table();
  const p = as(g, 'wolf'),
    subject = as(g, 'guard'),
    mayor = as(g, 'bell'),
    dead = as(g, 'medium');
  assert(!report(g, p, subject, 'solo'));
  g.enter('day', 0);
  g.remove(dead);
  assert(act(g, mayor, 'reveal'));
  for (const side of ['', null, ['solo'], 'draw', 'oracle', 'constructor', undefined])
    assert(!report(g, p, subject, side));
  for (const target of [p.id, dead.id, mayor.id, String(subject.id), -1, 16, 1.5, null])
    assert(!act(g, p, 'report', { target, side: 'pack' }));
  assert(!report(g, dead, p, 'solo'));
  assert(!act(g, p, 'report', { target: subject.id, side: 'solo', turn: g.turn - 1 }));
  assert(!g.view(p.id).reported);
  assert(report(g, p, subject, 'solo'));
  assert(g.view(p.id).reported && !g.view(subject.id).reported);
  assert(!report(g, p, as(g, 'oracle'), 'village'));
  assert.equal(g.reports.length, 1);
  g.enter('vote', 1);
  assert(!report(g, p, subject, 'pack'));
  g.enter('day', 2);
  assert(!g.view(p.id).reported);
  assert(report(g, p, as(g, 'oracle'), 'village'));
});

test('a public reveal settles each report once, even if the player later dies', () => {
  for (const reveal of ['mayor', 'loud', 'out']) {
    const g = table();
    g.enter('day', 0);
    const subject = as(g, reveal === 'mayor' ? 'bell' : 'guard');
    const liar = as(g, 'alpha'),
      witness = as(g, 'oracle'),
      observer = as(g, 'bodyguard');
    assert(report(g, liar, subject, 'pack'));
    assert(report(g, witness, subject, 'village'));
    if (reveal === 'mayor') assert(act(g, subject, 'reveal'));
    if (reveal === 'loud') {
      const loud = as(g, 'loud');
      assert(act(g, loud, 'tag', { target: subject.id }));
      g.remove(loud);
    }
    if (reveal === 'out') g.remove(subject);
    assert(observer.suspicion[liar.id] > 0 && observer.suspicion[witness.id] < 0);
    assert.equal(g.view(observer.id).players[liar.id].role, null);
    g.remove(subject);
    assert.deepEqual(
      g.logs.filter((e) => e.type === 'refuted').map((e) => e.target),
      [liar.id],
    );
    assert.deepEqual(
      g.logs.filter((e) => e.type === 'supported').map((e) => e.target),
      [witness.id],
    );
  }
});

test('changing a story is visible, repeating it cannot stack trust or extra votes', () => {
  const g = table();
  const actor = as(g, 'killer'),
    victim = as(g, 'guard'),
    observer = as(g, 'medium');
  g.enter('day', 0);
  assert(report(g, actor, victim, 'village'));
  const suspicion = observer.suspicion[victim.id];
  g.enter('day', 1);
  assert(report(g, actor, victim, 'village'));
  assert.equal(observer.suspicion[victim.id], suspicion);
  g.enter('day', 2);
  assert(report(g, actor, victim, 'pack'));
  assert.equal(g.reports.length, 1);
  const revised = g.logs.find((e) => e.type === 'revised');
  assert.equal(revised.side, 'village');
  assert(observer.suspicion[actor.id] > 0);
  for (const bg of [false, true]) assert(words(bg).line(revised, g.players).includes(victim.name));
  g.remove(victim);
  assert.equal(g.logs.filter((e) => e.type === 'refuted').length, 1);
  assert(!g.logs.some((e) => e.type === 'supported'));
});

test('a bot gives one in-character answer to an overlapping question, accusation and report', () => {
  const g = table();
  const actor = as(g, 'oracle'),
    wolf = as(g, 'wolf');
  g.replaceGuest(wolf.id);
  g.enter('day', 0);
  const text = 'Кой си, #' + (wolf.id + 1) + '?';
  assert(act(g, actor, 'say', { text }));
  assert.equal(words(true).line(g.logs.at(-1), g.players), text);
  assert(act(g, actor, 'accuse', { target: wolf.id }));
  assert(report(g, actor, wolf, 'pack'));
  assert.equal(g.replies.length, 1);
  assert(!g.tick(1199));
  assert(g.tick(4000));
  const replies = g.view(actor.id).logs.filter((e) => e.by === wolf.id);
  assert.equal(replies.length, 1);
  assert.equal(team(replies[0].role), 'village');
  assert.equal(g.view(actor.id).players[wolf.id].role, null);
  for (const bg of [false, true]) assert(words(bg).line(replies[0], g.players).includes(actor.name));
});

test('a doctor answers without exposing a role to one casual question', () => {
  const g = table();
  const actor = as(g, 'wolf'),
    doctor = as(g, 'guard');
  g.replaceGuest(doctor.id);
  g.enter('day', 0);
  assert(act(g, actor, 'ask', { target: doctor.id }));
  assert(g.tick(4000));
  assert(g.view(actor.id).logs.some((e) => e.type === 'hold' && e.by === doctor.id && e.target === actor.id));
  assert.equal(doctor.claims, null);
  assert.equal(g.view(actor.id).players[doctor.id].role, null);
  assert(!g.replies.length);
});

test('an unknown aura cannot be used to catch a lie about team', () => {
  const g = table();
  const aura = as(g, 'aura'),
    alpha = as(g, 'alpha'),
    actor = as(g, 'wolf');
  assert(act(g, aura, 'pick', { target: alpha.id }));
  assert.equal(aura.info[0].aura, 'unknown');
  g.advance(0);
  assert(report(g, actor, alpha, 'village'));
  assert.equal(aura.suspicion[actor.id], 0);
  assert(as(g, 'junior').suspicion[actor.id] > 0);
  assert.equal(g.view(aura.id).players[alpha.id].role, null);
});
