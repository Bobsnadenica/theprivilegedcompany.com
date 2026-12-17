import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './game.mjs';

function table() {
  const g = new Game(
    Array.from({ length: 16 }, (_, i) => ({ name: 'Guest' + i })),
    0,
    { lineup: 'eclipse', protectors: ['guard', 'bodyguard'], voting: 'fool', killer: 'killer' },
  );
  const as = (role) => g.players.find((p) => p.role === role);
  const act = (role, kind, target) =>
    g.act(as(role).id, { turn: g.turn, kind, target: as(target)?.id }, g.started);
  return { g, as, act };
}

test('Detective learns only alignment immediately, including separate solo objectives', () => {
  const { g, as, act } = table();
  const det = as('detective'),
    seer = as('oracle');
  assert(act('detective', 'pick', 'killer'));
  assert.equal(g.view(det.id).info.length, 0);
  assert(act('detective', 'pick', 'fool'));
  assert.equal(g.view(det.id).info.at(-1).same, false);
  assert(!act('detective', 'pick', 'guard'));
  assert.equal(g.view(det.id).players[as('fool').id].role, null);
  assert(!g.view(seer.id).logs.some((e) => e.type === 'comparison'));
  g.advance(30000);
  const claim = { turn: g.turn, kind: 'compare', target: as('killer').id, other: as('fool').id, same: true };
  assert(g.act(det.id, claim));
  assert(!g.act(det.id, claim));
  assert(g.view(seer.id).logs.some((e) => e.type === 'compare' && e.same));
  assert.equal(g.view(seer.id).players[det.id].role, null);
  assert.equal(g.view(det.id).info.at(-1).same, false);
});

test('the Witch keeps her save on a quiet night and spends poison separately, from night two', () => {
  const { g, as, act } = table();
  assert(!act('witch', 'poison', 'alpha'));
  assert(act('witch', 'pick', 'guard'));
  g.advance(30000);
  assert(!as('witch').spent);
  g.round = 2;
  g.enter('night', 120000);
  assert(act('witch', 'pick', 'oracle'));
  assert(act('junior', 'pick', 'oracle'));
  assert(act('witch', 'poison', 'alpha'));
  assert(!as('alpha').alive);
  assert(!act('witch', 'poison', 'shadow'));
  assert(!g.view(as('oracle').id).logs.some((e) => e.type === 'poisoned'));
  g.advance(150000);
  assert(as('oracle').alive && as('witch').spent);
  assert(!g.view(as('guard').id).logs.some((e) => e.type === 'protected'));
});

test('a Gunner can fire once per day starting at the first vote and invalidates ballots for the victim', () => {
  const { g, as, act } = table();
  g.enter('day', 0);
  assert(!act('gunner', 'shoot', 'alpha'));
  g.enter('vote', 60000);
  assert(act('medium', 'pick', 'alpha'));
  assert(act('gunner', 'shoot', 'alpha'));
  assert(!as('alpha').alive && as('medium').choice === null);
  assert.equal(g.view(as('guard').id).players[as('gunner').id].role, 'gunner');
  assert(!act('gunner', 'shoot', 'shadow'));
  g.round = 2;
  g.enter('day', 120000);
  assert(act('gunner', 'shoot', 'shadow'));
  assert.equal(as('gunner').bullets, 0);
});

test('an Eclipse hides all ballots, doubles the wolves and leaves no hidden vote bias', () => {
  const { g, as, act } = table();
  g.enter('day', 0);
  assert(act('shadow', 'eclipse'));
  g.enter('vote', 60000);
  for (const p of g.players.filter((p) => p.side === 'pack')) assert(act(p.role, 'pick', 'guard'));
  const oracle = as('oracle');
  assert(g.view(oracle.id).players.every((p) => p.vote === null));
  assert.equal(g.view(as('shadow').id).choice, as('guard').id);
  g.advance(90000);
  assert(!as('guard').alive);
  assert.deepEqual(g.lastVote.voters, []);
  assert.deepEqual(g.view(oracle.id).logs.find((e) => e.type === 'results').ballots, []);
  assert(oracle.suspicion.every((n) => n === 0));
  assert(!g.hidden);
  g.enter('day', 100000);
  assert(!act('shadow', 'eclipse'));
});

test('Flower Child can save their own seat once and stays anonymous', () => {
  const { g, as, act } = table();
  g.enter('day', 0);
  assert(act('flower', 'pardon', 'flower'));
  g.enter('vote', 60000);
  for (const voter of g.players.filter((p) => p.role !== 'flower')) assert(act(voter.role, 'pick', 'flower'));
  g.advance(90000);
  assert(as('flower').alive && as('flower').spent);
  assert.equal(g.view(as('oracle').id).players[as('flower').id].role, null);
  g.enter('day', 120000);
  assert(!act('flower', 'pardon', 'guard'));
});

test('a Beast Hunter trap needs a night to arm and catches only one attacker', () => {
  const { g, as, act } = table();
  assert(act('beast', 'pick', 'beast'));
  g.advance(30000);
  assert.equal(g.view(as('beast').id).trap, as('beast').id);
  assert.equal(g.view(as('alpha').id).trap, null);
  g.round = 2;
  g.enter('night', 120000);
  assert(act('alpha', 'pick', 'beast'));
  g.advance(150000);
  assert(as('beast').alive && !as('junior').alive);
  assert.equal(as('beast').trap, null);
});

test('the Gunner waits for independent evidence before shooting, even after repeated accusations', () => {
  const { g, as } = table();
  g.enter('day', 0);
  const target = as('shadow'),
    gun = as('gunner');
  g.replaceGuest(gun.id);
  g.report(as('oracle'), target.id, 'pack', 0);
  gun.suspicion[target.id] = 8;
  g.enter('vote', 60000);
  g.botPowers(61000);
  assert(target.alive);
  g.enter('day', 120000);
  g.report(as('aura'), target.id, 'pack', 120000);
  g.enter('vote', 180000);
  g.botPowers(185000);
  assert(!target.alive);
});
