import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, roles } from './game.mjs';
import { words } from './copy.mjs';

const table = () =>
  new Game(
    Array.from({ length: 16 }, (_, i) => ({ name: 'Guest ' + i })),
    0,
    { protectors: ['guard', 'bodyguard'], killer: 'killer', voting: 'fool' },
  );
const as = (g, r) => g.players.find((p) => p.role === r);
const act = (g, p, kind, extra = {}) => g.act(p.id, { turn: g.turn, kind, ...extra }, 0);
const select = (g, p, q) => act(g, p, 'pick', { target: q.id });

test('scouting is a single private pack check and cannot cast a hunt ballot', () => {
  const g = table(),
    scout = as(g, 'wolfseer'),
    target = as(g, 'medium'),
    wolf = as(g, 'wolf'),
    town = as(g, 'oracle');
  assert(!select(g, scout, wolf));
  assert(select(g, scout, target));
  assert.equal(g.view(wolf.id).players[scout.id].vote, null);
  assert(!act(g, as(g, 'tracker'), 'inspect'));
  assert(scout.checked);
  assert(!select(g, scout, town));
  assert(!act(g, scout, 'resign'));
  assert(!act(g, scout, 'inspect'));
  for (const p of g.players) {
    const view = g.view(p.id);
    assert.equal(view.players[scout.id].vote, null);
    assert.equal(
      view.info.some((e) => e.pack),
      p.side === 'pack',
    );
    assert.equal(
      view.logs.some((e) => e.pack),
      p.side === 'pack',
    );
    if (p !== target) assert.equal(view.players[target.id].role, p.side === 'pack' ? 'medium' : null);
  }
  g.advance(40_000);
  assert(target.alive);
  assert.equal(g.view(wolf.id).players[target.id].role, 'medium');
  assert.equal(g.view(town.id).players[target.id].role, null);
});
test('Wolf Seer can permanently trade checks for a hunt and auto-joins as the last wolf', () => {
  for (const last of [true, false]) {
    const g = table(),
      scout = as(g, 'wolfseer'),
      victim = as(g, 'guard');
    if (last) {
      for (const p of g.players) if (p.side === 'pack' && p !== scout) g.remove(p);
      g.enter('night', 0);
    } else {
      assert(act(g, scout, 'resign'));
      assert.equal(scout.choice, null);
    }
    assert(scout.resigned);
    assert(!act(g, scout, 'resign'));
    assert(select(g, scout, victim));
    assert.equal(g.view(scout.id).players[scout.id].vote, victim.id);
    assert(!act(g, scout, 'inspect'));
    g.advance();
    assert(!victim.alive);
    assert.equal(scout.info.length, 0);
  }
});
test('Seer sees a role, Aura Seer sees only alignment and neither sees pack votes', () => {
  for (const [role, aura] of [
    ['wolf', 'evil'],
    ['alpha', 'unknown'],
    ['killer', 'unknown'],
    ['fool', 'unknown'],
    ['medium', 'unknown'],
    ['guard', 'good'],
  ]) {
    const g = table(),
      seer = as(g, 'oracle'),
      reader = as(g, 'aura'),
      target = as(g, role);
    for (const p of [seer, reader]) {
      assert(select(g, p, target));
      assert(p.checked);
      assert.equal(g.phase, 'night');
    }
    assert.equal(g.view(seer.id).players[target.id].role, role);
    assert.equal(g.view(reader.id).players[target.id].role, null);
    assert.equal(reader.info[0].aura, aura);
    assert(!('role' in reader.info[0]));
    assert(!('side' in reader.info[0]));
    assert(!g.view(as(g, 'wolf').id).logs.some((e) => e.type === 'read' || e.type === 'aura'));
  }
});
test('Alpha whispers and spirit chat stay private, and revival is once per match', () => {
  const g = table(),
    alpha = as(g, 'alpha'),
    wolf = as(g, 'wolf'),
    medium = as(g, 'medium'),
    villager = as(g, 'tracker'),
    other = as(g, 'guard');
  g.enter('day', 0);
  const msg = { text: 'check a claim', whisper: true };
  assert(!act(g, wolf, 'say', msg));
  assert(act(g, alpha, 'say', msg));
  assert(g.view(wolf.id).logs.some((e) => e.text === msg.text));
  assert(!g.view(other.id).logs.some((e) => e.text === msg.text));
  g.remove(villager);
  g.remove(wolf);
  g.enter('night', 0);
  assert(act(g, villager, 'say', { text: 'hello' }));
  assert(act(g, medium, 'say', { text: 'answer' }));
  assert(!act(g, other, 'say', { text: 'secret' }));
  assert.equal(g.view(wolf.id).logs.filter((e) => e.type === 'spirit').length, 2);
  assert(!g.view(other.id).logs.some((e) => e.type === 'spirit'));
  assert(!select(g, medium, wolf));
  assert(select(g, medium, villager));
  g.advance();
  assert(villager.alive && villager.revealed && medium.spent);
  g.remove(other);
  g.enter('night', 0);
  assert(!g.view(other.id).logs.some((e) => e.type === 'spirit'));
  assert(!select(g, medium, other));
});
test('Loudmouth and Junior tags are private, independent of votes and resolve once in a chain', () => {
  const g = table(),
    junior = as(g, 'junior'),
    loud = as(g, 'loud'),
    seer = as(g, 'oracle'),
    wolf = as(g, 'wolf');
  assert(!act(g, junior, 'tag', { target: wolf.id }));
  assert(act(g, junior, 'tag', { target: loud.id }));
  assert(select(g, junior, seer));
  assert.equal(g.view(wolf.id).players[junior.id].vote, seer.id);
  assert(!('tag' in g.view(wolf.id).players[junior.id]));
  assert(select(g, loud, wolf));
  g.enter('day', 0);
  assert(act(g, loud, 'tag', { target: wolf.id }));
  assert.equal(g.view(seer.id).players[wolf.id].role, null);
  g.remove(junior);
  assert(!loud.alive);
  assert.equal(g.view(seer.id).players[wolf.id].role, 'wolf');
  assert.equal(g.logs.filter((e) => e.type === 'out').length, 2);
});
test('the final seconds show a stable board and no player can skip the vote', () => {
  const g = new Game([{}], 0),
    human = g.players[g.humanSeats[0]];
  g.enter('vote', 0);
  const target = g.players.find((p) => p !== human);
  assert(select(g, human, target));
  assert(!act(g, human, 'ready'));
  assert(!g.settling);
  assert(g.tick(g.ends - 1300));
  const s = g.view(human.id);
  assert(s.settling && s.phase === 'vote');
  assert.equal(s.players[human.id].vote, target.id);
  assert(s.players.some((p) => p.bot && Number.isInteger(p.vote)));
  assert(s.players.every((p) => p.vote === null || Number.isInteger(p.vote)));
  assert(!select(g, human, target));
  assert(!g.tick(g.ends - 1));
  assert(g.tick(g.ends));
  assert(['night', 'end'].includes(g.phase));
  if (g.phase === 'end') assert(['fool', 'headhunter'].includes(g.winner));
  assert(g.view(human.id).players.every((p) => p.vote === null));
});
test('every role has distinct English and Bulgarian labels and instructions', () => {
  for (const bg of [false, true]) {
    const t = words(bg);
    assert.equal(new Set(roles.map(t.role)).size, roles.length);
    for (const role of roles) {
      assert(t.role(role) !== '?');
      assert(t.book[role][1].length > 15);
    }
  }
});
test('a late Wolf Seer check can redirect bot hunts without changing a human vote', () => {
  const g = table(),
    scout = as(g, 'wolfseer'),
    hunter = as(g, 'wolf'),
    alpha = as(g, 'alpha'),
    doctor = as(g, 'guard'),
    other = as(g, 'bell');
  select(g, hunter, other);
  select(g, alpha, other);
  hunter.bot = true;
  select(g, scout, doctor);
  assert(scout.checked);
  assert.equal(hunter.choice, doctor.id);
  assert.equal(alpha.choice, other.id);
  assert.equal(g.view(doctor.id).players[hunter.id].vote, null);
  assert.equal(g.view(alpha.id).players[hunter.id].vote, doctor.id);
});
