import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './game.mjs';

// All seats are human so an undeclared action always means abstention.
const party = Array.from({ length: 16 }, (_, i) => ({ name: 'Guest ' + i }));
const table = (voting = 'fool', killer = 'killer') =>
  new Game(party, 0, { voting, killer, protectors: ['guard', 'bodyguard'] });
const as = (g, role) => g.players.find((p) => p.role === role);
const act = (g, p, kind, q) => g.act(p.id, { kind, turn: g.turn, target: q?.id });
const pick = (g, p, q) => act(g, p, 'pick', q);
function voteOut(g, target) {
  assert.equal(g.phase, 'vote');
  for (const p of g.living) if (p !== target) assert(pick(g, p, target));
  g.advance();
  assert.equal(g.lastVote.out, target.id);
}

test('every voting solo and dangerous solo combination has separate, private objectives', () => {
  for (const voting of ['fool', 'headhunter']) {
    for (const killer of ['killer', 'arsonist']) {
      const g = table(voting, killer);
      assert.deepEqual(
        g.players
          .filter((p) => p.side === 'solo')
          .map((p) => p.role)
          .sort(),
        [voting, killer].sort(),
      );
      for (const [role, other] of [
        [voting, killer],
        [killer, voting],
      ]) {
        const view = g.view(as(g, role).id);
        assert.equal(view.players[as(g, other).id].role, null);
      }
      assert.deepEqual(g.view(as(g, voting).id).targets, []);
      assert(!pick(g, as(g, voting), as(g, 'oracle')));
      assert(!act(g, as(g, voting), 'ignite'));
    }
  }
});

test('a human Seer sees an immediate private result, with no second or automatic check', () => {
  const g = table();
  const seer = as(g, 'oracle'),
    killer = as(g, 'killer'),
    wolf = as(g, 'wolf');
  assert(!pick(g, seer, seer));
  assert(pick(g, seer, killer));
  const view = g.view(seer.id);
  assert.equal(view.phase, 'night');
  assert.equal(view.players[killer.id].role, 'killer');
  assert.equal(view.info.length, 1);
  assert.equal(view.info[0].target, killer.id);
  assert(!pick(g, seer, wolf));
  for (const p of g.players) {
    if (p === seer) continue;
    const other = g.view(p.id);
    if (p !== killer) assert.equal(other.players[killer.id].role, null);
    assert(!other.logs.some((entry) => entry.type === 'read'));
  }
  g.advance();
  assert.equal(g.view(seer.id).info.length, 1);
  g.advance();
  g.advance();
  assert(g.view(seer.id).targets.includes(wolf.id));
  g.advance();
  assert.equal(g.view(seer.id).info.length, 1);
  assert.equal(g.view(seer.id).players[wolf.id].role, null);
});

test('only direct expulsion wins for the Fool, even if a linked elimination happens during the vote', () => {
  const g = table();
  const fool = as(g, 'fool');
  g.advance();
  g.advance();
  voteOut(g, fool);
  assert.equal(g.winner, 'fool');
  assert.equal(g.phase, 'end');
  assert(g.view(fool.id).won);
  assert(!g.view(as(g, 'killer').id).won);

  const linked = table();
  const other = as(linked, 'fool'),
    junior = as(linked, 'junior');
  assert(act(linked, junior, 'tag', other));
  linked.advance();
  linked.advance();
  voteOut(linked, junior);
  assert(!other.alive);
  assert.equal(linked.winner, null);
});

test('only the living Headhunter wins a direct vote against the private contract', () => {
  for (const survives of [true, false]) {
    const g = table('headhunter');
    const hunter = as(g, 'headhunter'),
      target = g.players[hunter.contract];
    assert.equal(target.side, 'village');
    assert.notEqual(target.role, 'bell');
    assert.equal(g.view(hunter.id).contract, target.id);
    for (const p of g.players) {
      if (p === hunter) continue;
      const view = g.view(p.id);
      assert.notEqual(view.contract, target.id);
      assert(!('contract' in view.players[hunter.id]));
      assert(!view.logs.some((entry) => entry.type === 'contract'));
    }
    if (!survives) assert(pick(g, as(g, 'killer'), hunter));
    g.advance();
    assert.equal(hunter.alive, survives);
    g.advance();
    voteOut(g, target);
    assert.equal(g.winner, survives ? 'headhunter' : null);
    if (survives) assert(g.view(hunter.id).won);
  }
});

test('a first-night loss replaces the contract and a later loss allies the Headhunter against the village', () => {
  for (const winner of ['village', 'pack', 'killer']) {
    const g = table('headhunter');
    const hunter = as(g, 'headhunter'),
      killer = as(g, 'killer');
    for (const night of [1, 2]) {
      const target = g.players[hunter.contract];
      assert(target.alive && target.side === 'village' && target.role !== 'bell');
      // Exercise contract loss even if the random target normally survives one hit.
      if (target.role === 'bodyguard') target.spent = true;
      assert(pick(g, killer, target));
      g.advance();
      assert(!target.alive);
      const view = g.view(hunter.id);
      if (night === 1) {
        assert.notEqual(view.contract, target.id);
        assert.equal(view.contract, hunter.contract);
        assert(!view.allied);
        g.advance();
        g.advance();
      } else {
        assert.equal(view.contract, null);
        assert(view.allied);
      }
    }
    for (const p of g.living) {
      if (p !== hunter && p.role !== winner && p.side !== winner) g.remove(p);
    }
    g.advance();
    g.advance();
    assert.equal(g.winner, winner);
    assert.equal(g.view(hunter.id).won, winner !== 'village');
  }
});

test('the Serial Killer and pack act independently at night, with Doctor protection on either target', () => {
  for (const protectedRole of ['oracle', 'tracker', null]) {
    const g = table();
    const killer = as(g, 'killer'),
      wolf = as(g, 'wolf');
    const first = as(g, 'oracle'),
      second = as(g, 'tracker');
    assert(!pick(g, killer, killer));
    assert(pick(g, killer, first));
    assert(pick(g, wolf, second));
    if (protectedRole) assert(pick(g, as(g, 'guard'), as(g, protectedRole)));
    assert.equal(g.view(wolf.id).players[killer.id].vote, null);
    assert.equal(g.view(killer.id).players[wolf.id].vote, null);
    g.advance();
    assert.equal(first.alive, protectedRole === first.role);
    assert.equal(second.alive, protectedRole === second.role);
    assert(!g.logs.some((entry) => entry.type === 'quiet'));
    assert(!pick(g, killer, wolf));
  }
});

test('the Arsonist privately marks two players and must wait until another night to ignite them', () => {
  const g = table('fool', 'arsonist');
  const arsonist = as(g, 'arsonist'),
    wolf = as(g, 'wolf'),
    seer = as(g, 'oracle');
  assert(!act(g, arsonist, 'ignite'));
  assert(!pick(g, arsonist, arsonist));
  assert(pick(g, arsonist, wolf));
  assert(pick(g, arsonist, seer));
  assert(!pick(g, arsonist, as(g, 'bell')));
  const expected = new Set([wolf.id, seer.id]);
  assert.deepEqual(new Set(g.view(arsonist.id).dousing), expected);
  assert.deepEqual(g.view(wolf.id).dousing, []);
  assert(!act(g, arsonist, 'ignite'));
  g.advance();
  assert(wolf.alive && seer.alive);
  assert.deepEqual(new Set(g.view(arsonist.id).marked), expected);
  assert.deepEqual(g.view(wolf.id).marked, []);
  assert(!act(g, arsonist, 'ignite'));
  g.advance();
  g.advance();
  assert(!pick(g, arsonist, wolf));
  assert(!act(g, wolf, 'ignite'));
  assert(pick(g, arsonist, as(g, 'bell')));
  assert(act(g, arsonist, 'ignite'));
  assert(g.view(arsonist.id).igniting);
  assert.deepEqual(g.view(arsonist.id).dousing, []);
  assert(!pick(g, arsonist, as(g, 'bell')));
  assert(!g.view(wolf.id).igniting);
  assert(wolf.alive && seer.alive);
  g.advance();
  assert(!wolf.alive && !seer.alive);
  assert.deepEqual(g.view(arsonist.id).marked, []);
  assert.equal(g.living.length, 14);
});

test('overlapping attacks produce a single elimination and a single public role reveal', () => {
  const g = table();
  const target = as(g, 'oracle');
  for (const role of ['wolf', 'killer']) assert(pick(g, as(g, role), target));
  g.advance();
  assert.equal(g.living.length, 15);
  for (const p of g.players) {
    const view = g.view(p.id);
    assert.equal(view.players[target.id].role, target.role);
    assert.deepEqual(
      view.logs.filter((e) => e.type === 'out').map((e) => e.target),
      [target.id],
    );
  }
});

test('a surviving dangerous solo prevents pack parity and wins among the last two', () => {
  for (const role of ['killer', 'arsonist']) {
    const g = table('fool', role);
    const solo = as(g, role),
      wolf = as(g, 'wolf');
    assert(pick(g, wolf, solo));
    g.advance();
    assert(solo.alive);
    for (const p of g.living) if (p.side !== 'pack' && p !== solo) g.remove(p);
    assert.equal(g.outcome(), null);
    for (const p of g.living) if (p !== solo && p !== wolf) g.remove(p);
    assert.equal(g.outcome(), role);
    g.remove(wolf);
    assert.equal(g.outcome(), role);
  }
});

test('bot decisions respect a known Fool, a known immune rival, and a private contract', () => {
  const g = table('fool', 'arsonist');
  const seer = as(g, 'oracle'),
    fool = as(g, 'fool'),
    rival = as(g, 'arsonist'),
    wolf = as(g, 'wolf');
  assert(pick(g, seer, fool));
  assert(pick(g, as(g, 'wolfseer'), rival));
  g.replaceGuest(wolf.id);
  assert.equal(g.choose(wolf, [rival.id]), null);
  g.replaceGuest(seer.id);
  g.enter('vote', 0);
  seer.suspicion[fool.id] = 100;
  assert.equal(g.choose(seer, [fool.id, wolf.id]), wolf.id);

  const other = table('headhunter');
  const hunter = as(other, 'headhunter');
  other.replaceGuest(hunter.id);
  other.advance();
  other.advance();
  hunter.suspicion[as(other, 'wolf').id] = 100;
  assert.equal(other.choose(hunter, other.targets(hunter)), hunter.contract);
});

test('the public journal explains eliminations without disclosing the attacking seats', () => {
  const g = table();
  const witness = as(g, 'bell');
  const first = as(g, 'oracle');
  const second = as(g, 'tracker');
  assert(pick(g, as(g, 'alpha'), first));
  assert(pick(g, as(g, 'killer'), second));
  g.advance();
  const view = g.view(witness.id);
  const out = view.logs.filter((entry) => entry.type === 'out');
  assert.deepEqual(
    out.map((entry) => [entry.target, entry.role, entry.cause]),
    [
      [first.id, 'oracle', 'pack'],
      [second.id, 'tracker', 'killer'],
    ],
  );
  assert(out.every((entry) => entry.by == null));
  for (const role of ['alpha', 'killer']) assert.equal(view.players[as(g, role).id].role, null);
  g.advance();
  const junior = as(g, 'junior');
  const marked = as(g, 'aura');
  assert(act(g, junior, 'tag', marked));
  voteOut(g, junior);
  assert.deepEqual(
    g
      .view(witness.id)
      .logs.filter((e) => e.type === 'out')
      .slice(-2)
      .map((e) => e.cause),
    ['vote', 'junior'],
  );
});
