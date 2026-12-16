import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, roles, team, tally, profile } from './game.mjs';
import { validCode } from './rooms.mjs';
const people = Array.from({ length: 16 }, (_, i) => ({ name: 'Friend ' + i }));
const table = () => new Game(people, 0);
const as = (g, r) => g.players.find((p) => p.role === r);
const move = (g, p, kind, data = {}) => g.act(p.id, { turn: g.turn, kind, ...data }, 0);
const select = (g, p, target) => move(g, p, 'pick', { target: target.id });

test('one to sixteen humans, unique seat IDs, nine roles and exactly three sides', () => {
  for (let n = 1; n <= 16; n++) {
    const g = new Game(people.slice(0, n));
    assert.equal(g.living.length, 16);
    assert.equal(g.living.filter((p) => p.bot).length, 16 - n);
    assert.deepEqual(g.players.map((p) => p.role).sort(), [...roles].sort());
    assert.deepEqual(
      ['village', 'pack', 'solo'].map((t) => g.players.filter((p) => p.side === t).length),
      [11, 4, 1],
    );
  }
  assert.throws(() => new Game([...people, {}]));
  assert.equal(new Set(roles).size, 9);
});
test('private actions, role briefs, old turns, known allies and pack-only messages', () => {
  const g = table(),
    wolf = as(g, 'wolf'),
    oracle = as(g, 'oracle'),
    guard = as(g, 'guard');
  assert.equal(g.view(guard.id).players.filter((p) => p.role).length, 1);
  assert.equal(g.view(as(g, 'twin').id).players.filter((p) => p.role).length, 2);
  assert.equal(g.view(wolf.id).players.filter((p) => p.role).length, 4);
  assert(!select(g, wolf, as(g, 'alpha')));
  assert(!select(g, oracle, oracle));
  assert(select(g, oracle, wolf));
  assert(select(g, wolf, guard));
  assert.equal(g.view(guard.id).players[wolf.id].vote, null);
  assert.equal(g.view(as(g, 'alpha').id).players[wolf.id].vote, guard.id);
  assert(move(g, wolf, 'say', { text: 'secret' }));
  assert(!move(g, guard, 'say', { text: 'not pack' }));
  assert(!g.view(guard.id).logs.some((e) => e.text === 'secret'));
  assert.equal(g.view(oracle.id).logs.filter((e) => e.type === 'brief').length, 1);
  g.advance();
  assert(!g.act(oracle.id, { kind: 'ready', turn: 1 }));
  assert(g.view(oracle.id).logs.some((e) => e.type === 'read' && e.side === 'pack'));
  assert(!g.view(guard.id).logs.some((e) => e.type === 'read'));
  assert(!move(g, guard, 'say', { text: 'eliminated' }));
  assert.equal(g.view(oracle.id).players[guard.id].role, 'guard');
});
test('simultaneous visits, repeated protections, shield, tracking and theft', () => {
  const g = table(),
    target = as(g, 'briar'),
    guard = as(g, 'guard'),
    wolf = as(g, 'wolf'),
    thief = as(g, 'thief'),
    tracker = as(g, 'tracker');
  select(g, wolf, target);
  select(g, thief, target);
  select(g, guard, target);
  select(g, tracker, wolf);
  g.advance();
  assert.equal(tracker.info[0].visit, target.id);
  assert(target.alive && !target.spent);
  assert.equal(g.marks.length, 0);
  g.advance();
  g.advance();
  assert(!select(g, guard, target));
  select(g, wolf, target);
  select(g, thief, target);
  g.advance();
  assert(target.alive && target.spent);
  assert.deepEqual(g.marks, [target.id]);
  g.advance();
  g.advance();
  assert(!select(g, thief, target));
  select(g, wolf, target);
  g.advance();
  assert(!target.alive);
});
test('weighted votes, no vote, ties, multiple teams reaching a threshold', () => {
  assert.equal(tally([]), null);
  assert.equal(tally([1, 2]), null);
  assert.equal(tally([1, 2], 2), 2);
  assert.equal(tally([0, 2, 2], 0), 2);
  const g = table();
  g.enter('vote', 0);
  const wolf = as(g, 'wolf'),
    bell = as(g, 'bell');
  select(g, wolf, bell);
  select(g, bell, wolf);
  g.advance();
  assert(!wolf.alive && bell.alive);
  for (const p of g.players) p.alive = p.side !== 'village' || p.role === 'twin';
  assert.equal(g.outcome(), 'pack');
  g.marks = [1, 2, 3, 4, 5, 6];
  assert.equal(g.outcome(), 'solo');
  as(g, 'thief').alive = false;
  assert.equal(g.outcome(), 'pack');
  for (const p of g.players) p.alive = p.side === 'village';
  assert.equal(g.outcome(), 'village');
});
test('a guest cannot advance alone, vote as a bot or submit an out-of-range target', () => {
  const g = new Game(people.slice(0, 2), 0);
  assert(!move(g, g.players[2], 'ready'));
  assert(!move(g, g.players[0], 'pick', { target: 20 }));
  move(g, g.players[0], 'ready');
  assert.equal(g.turn, 1);
  move(g, g.players[1], 'ready');
  assert.equal(g.turn, 2);
  assert(!move(g, g.players[1], 'claim', { role: 'invented' }));
  assert(move(g, g.players[1], 'claim', { role: 'bell' }));
  assert(!move(g, g.players[1], 'claim', { role: 'wolf' }));
  assert(g.tick(60001));
  assert.equal(g.phase, 'vote');
});
test('a bot replies to a numbered question, keeps its bluff and responds to accusations', () => {
  const g = table();
  const p = as(g, 'oracle'),
    wolf = as(g, 'wolf');
  wolf.bot = true;
  g.enter('day', 0);
  assert(move(g, p, 'say', { text: 'Role #' + (wolf.id + 1) + '?' }));
  assert(g.tick(1300));
  assert.equal(team(wolf.claims), 'village');
  assert.equal(g.view(p.id).players[wolf.id].role, null);
  assert.equal(g.view(as(g, 'alpha').id).players[wolf.id].role, 'wolf');
  assert(move(g, p, 'accuse', { target: wolf.id }));
  assert(!move(g, p, 'accuse', { target: wolf.id }));
  assert(g.players.every((q) => q.suspicion[wolf.id] > 0));
});
test('safe player details and private invitation format', () => {
  assert.deepEqual(profile({ name: '<Мира>', mask: -2, hat: 22, coat: '9' }), {
    name: 'Мира',
    mask: 0,
    skin: 0,
    hair: 0,
    hat: 0,
    coat: 0,
  });
  assert(validCode('AWQ2PJ9'));
  assert(!validCode('IO12345'));
  assert(!validCode('XX'));
});
test('bot-only continuations always terminate and reveal the deck', () => {
  for (let i = 0; i < 200; i++) {
    const g = new Game([{}], 0);
    g.players[0].bot = true;
    for (let turn = 1; turn <= 30 && !g.winner; turn++) {
      g.tick(g.ends - 6500);
      g.tick(g.ends);
    }
    assert(['solo', 'pack', 'village', 'draw'].includes(g.winner));
    assert.equal(g.phase, 'end');
    assert.equal(g.view(0).players.filter((p) => p.role).length, 16);
  }
});

test('host binds 15 guest channels to separate seats, sends private views and replaces drops', async () => {
  const { Room } = await import('./rooms.mjs');
  const { EventEmitter } = await import('node:events');
  let host;
  const room = new Room(people[0], (value) => (host = value), assert.fail);
  const guests = [];
  try {
    for (let i = 1; i <= 15; i++) {
      const c = new EventEmitter();
      c.open = true;
      c.send = (value) => (c.value = value);
      c.close = () => c.emit('close');
      guests.push(c);
      room.accept(c);
      c.emit('data', { kind: 'join', person: people[0] });
      assert.equal(c.value.id, i);
    }
    assert.equal(host.people.length, 16);
    assert.equal(new Set(host.people.map((p) => p.name)).size, 16);
    room.start();
    assert(host.players.every((p) => !p.bot));
    for (const [index, c] of guests.entries()) {
      const id = index + 1;
      assert.equal(c.value.id, id);
      assert.equal(c.value.players[id].role, room.game.players[id].role);
      assert.equal(c.value.logs.filter((e) => e.type === 'brief').length, 1);
      c.emit('data', { kind: 'ready', id: 0, turn: host.turn });
      assert(c.value.ready);
      assert(!host.ready);
    }
    room.move({ kind: 'ready', turn: host.turn });
    assert.equal(host.phase, 'day');
    guests[0].close();
    assert(host.players[1].bot);
    assert(!host.players[2].bot);
    assert.equal(guests[1].value.id, 2);
    clearInterval(room.interval);
    room.game.winner = 'village';
    room.rematch();
    assert.equal(guests[1].value.id, 1);
    assert.equal(guests[1].value.people[1].name, 'Friend 0-3');
  } finally {
    room.close();
  }
});

test('claims stay in discussion while a Seer receives a private, persistent role check', () => {
  const g = table(),
    seer = as(g, 'oracle'),
    wolf = as(g, 'wolf'),
    doctor = as(g, 'guard');
  select(g, seer, wolf);
  g.advance();
  assert(move(g, wolf, 'claim', { role: 'oracle' }));
  const publicView = g.view(doctor.id);
  assert(!('claim' in publicView.players[wolf.id]));
  assert.equal(publicView.players[wolf.id].role, null);
  assert(!publicView.logs.some((e) => e.type === 'read'));
  assert.equal(g.view(seer.id).players[wolf.id].role, 'wolf');
  assert.equal(g.view(seer.id).info[0].role, 'wolf');
  assert.equal(g.choose(seer, g.targets(seer)), wolf.id);
  g.advance();
  assert.equal(g.view(seer.id).players[wolf.id].role, 'wolf');
  assert.equal(g.view(doctor.id).players[wolf.id].role, null);
});
test('all 16 quick play portraits differ and hidden allies are never voted out by their own bots', () => {
  const g = new Game([{ mask: 15 }]);
  assert.equal(new Set(g.players.map((p) => p.mask)).size, 16);
  g.enter('vote', 0);
  for (const p of g.players.filter((p) => p.role === 'twin' || p.side === 'pack')) {
    const ally = g.players.find(
      (q) => q !== p && (p.role === 'twin' ? q.role === 'twin' : q.side === 'pack'),
    );
    p.suspicion[ally.id] = 500;
    assert.notEqual(g.choose(p, g.targets(p)), ally.id);
  }
});
test('a disproven report changes trust without revealing the reporter’s role', () => {
  const g = table(),
    liar = as(g, 'wolf'),
    victim = as(g, 'guard'),
    witness = as(g, 'bell');
  g.report(liar, victim.id, 'pack');
  assert.equal(g.view(witness.id).players[victim.id].role, null);
  g.remove(victim);
  assert(witness.suspicion[liar.id] > 3);
  assert.equal(g.view(witness.id).players[liar.id].role, null);
  assert(g.view(witness.id).logs.some((e) => e.type === 'refuted'));
});
test('a public Mayor reveal requires the real power, survives the next phase and cannot be forged by claiming', () => {
  const g = table(),
    mayor = as(g, 'bell'),
    wolf = as(g, 'wolf'),
    bystander = as(g, 'guard');
  assert(!move(g, mayor, 'reveal'));
  g.enter('day', 0);
  for (const p of [wolf, mayor]) {
    assert(move(g, p, 'claim', { role: 'bell' }));
    assert.equal(g.view(bystander.id).players[p.id].role, null);
  }
  assert(!move(g, wolf, 'reveal', { role: 'bell', target: mayor.id }));
  assert(move(g, mayor, 'reveal'));
  assert(!move(g, mayor, 'reveal'));
  assert(g.players.every((p) => g.view(p.id).players[mayor.id].role === 'bell'));
  assert.equal(g.view(bystander.id).players[wolf.id].role, null);
  g.advance(1);
  assert.equal(g.view(bystander.id).players[mayor.id].role, 'bell');
  assert.equal(g.view(bystander.id).logs.filter((e) => e.type === 'confirmed').length, 1);
});
test('the two language links advertise the same full-size, locally hosted preview', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  const cover = 'https://www.theprivilegedcompany.com/dev/moonhollow/moonhollow-v2.jpg';
  for (const [field, content] of Object.entries({
    'og:image': cover,
    'twitter:image': cover,
    'og:image:width': '1200',
    'og:image:height': '630',
    'twitter:card': 'summary_large_image',
  })) {
    assert(
      html
        .match(/<meta[^>]*>/g)
        .some((tag) => tag.includes('"' + field + '"') && tag.includes('content="' + content + '"')),
    );
  }
  const jpeg = await readFile(new URL('./moonhollow-v2.jpg', import.meta.url));
  assert.equal(jpeg.readUInt16BE(0), 0xffd8);
  const frame = jpeg.indexOf(Buffer.from([0xff, 0xc0]));
  assert(frame > 0);
  assert.equal(jpeg.readUInt16BE(frame + 5), 630);
  assert.equal(jpeg.readUInt16BE(frame + 7), 1200);
});
