import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, roles, team, tally, profile } from './game.mjs';
import { personalities, voice } from './personalities.mjs';
import { words } from './copy.mjs';
import { validCode } from './rooms.mjs';
const people = Array.from({ length: 16 }, (_, i) => ({ name: 'Friend ' + i }));
const table = (defender = 'bodyguard') =>
  new Game(people, 0, { protectors: ['guard', defender], voting: 'fool', killer: 'killer' });
const as = (g, r) => g.players.find((p) => p.role === r);
const move = (g, p, kind, data = {}) => g.act(p.id, { turn: g.turn, kind, ...data }, 0);
const select = (g, p, target) => move(g, p, 'pick', { target: target.id });

test('one to sixteen humans, unique seat IDs, fifteen roles and exactly three sides', () => {
  for (let n = 1; n <= 16; n++) {
    const g = new Game(people.slice(0, n));
    assert.equal(g.living.length, 16);
    assert.equal(g.living.filter((p) => p.bot).length, 16 - n);
    assert.equal(new Set(g.humanSeats).size, n);
    assert.deepEqual(
      g.humanSeats.map((id) => g.players[id].name),
      people.slice(0, n).map((p) => p.name),
    );
    assert(g.players.every((p, id) => p.id === id && p.bot === !g.humanSeats.includes(id)));
    assert.deepEqual(g.players.map((p) => p.role).sort(), [...g.roster].sort());
    assert.equal(new Set(g.roster).size, 15);
    assert(g.roster.every((r) => roles.includes(r)));
    for (const role of ['oracle', 'wolfseer', 'bell', 'medium', 'aura', 'tracker', 'loud'])
      assert(g.roster.includes(role));
    for (const [pool, n] of [
      [['guard', 'briar', 'bodyguard'], 2],
      [['fool', 'headhunter'], 1],
      [['killer', 'arsonist'], 1],
    ]) {
      assert.equal(g.roster.filter((r) => pool.includes(r)).length, n);
    }
    assert.deepEqual(
      ['village', 'pack', 'solo'].map((t) => g.players.filter((p) => p.side === t).length),
      [10, 4, 2],
    );
  }
  assert.throws(() => new Game([]));
  assert.throws(() => new Game([...people, {}]));
  assert.equal(new Set(roles).size, 24);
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
  assert(move(g, guard, 'say', { text: 'eliminated' }));
  assert(!g.view(oracle.id).logs.some((e) => e.text === 'eliminated'));
  assert(!g.view(as(g, 'medium').id).logs.some((e) => e.text === 'eliminated'));
  assert.equal(g.view(oracle.id).players[guard.id].role, 'guard');
});
test('the Doctor can protect the same seat twice and blocks both wolf and solo attacks', () => {
  const g = table(),
    target = as(g, 'oracle'),
    guard = as(g, 'guard'),
    wolf = as(g, 'wolf'),
    killer = as(g, 'killer'),
    sheriff = as(g, 'tracker');
  for (let i = 0; i < 2; i++) {
    for (const p of [guard, wolf, killer, sheriff]) assert(select(g, p, target));
    g.advance();
    assert(target.alive);
    assert(g.logs.some((e) => e.type === 'quiet'));
    assert.equal(sheriff.info[i].type, 'noLead');
    g.advance();
    g.advance();
  }
  assert(select(g, killer, target));
  g.advance();
  assert(!target.alive);
});
test('the Sheriff watching a victim privately learns a pair including the attacker', () => {
  const g = table(),
    target = as(g, 'oracle'),
    wolf = as(g, 'wolf'),
    sheriff = as(g, 'tracker');
  assert(select(g, wolf, target));
  assert(select(g, sheriff, target));
  g.advance();
  assert(!target.alive);
  const [lead] = g.view(sheriff.id).info;
  assert.equal(lead.type, 'suspects');
  assert.equal(lead.target, target.id);
  assert.equal(lead.suspects.length, 2);
  assert.equal(new Set(lead.suspects).size, 2);
  assert(lead.suspects.includes(wolf.id));
  assert(lead.suspects.every((id) => id !== sheriff.id && g.players[id].alive));
  assert(lead.suspects.every((id) => g.view(sheriff.id).players[id].role === null));
  assert(!g.view(wolf.id).logs.some((e) => e.type === 'suspects'));
});
test('the Bodyguard absorbs one hit and dies in place of a protected player on the second', () => {
  for (const firstTarget of ['bodyguard', 'oracle']) {
    const g = table(),
      body = as(g, 'bodyguard'),
      target = as(g, 'oracle'),
      wolf = as(g, 'wolf');
    assert(select(g, body, target));
    assert(select(g, wolf, as(g, firstTarget)));
    g.advance();
    assert(body.spent && body.alive && target.alive);
    assert(g.view(body.id).logs.some((e) => e.type === 'saved'));
    assert(!g.view(wolf.id).logs.some((e) => e.type === 'saved'));
    g.advance();
    g.advance();
    assert(select(g, body, target));
    assert(select(g, wolf, target));
    g.advance();
    assert(target.alive && !body.alive);
  }
});
test('an injured Tough Guy learns the attacker, casts a decisive vote and then dies', () => {
  for (const prey of ['briar', 'oracle']) {
    const g = table('briar'),
      tough = as(g, 'briar'),
      target = as(g, 'oracle'),
      wolf = as(g, 'wolf');
    assert(select(g, tough, target));
    assert(select(g, wolf, as(g, prey)));
    g.advance();
    assert(tough.injured && tough.alive && target.alive);
    assert.equal(g.view(tough.id).players[wolf.id].role, 'wolf');
    assert.equal(g.view(wolf.id).players[tough.id].role, 'briar');
    assert.equal(g.view(target.id).players[wolf.id].role, null);
    g.advance();
    assert(tough.alive);
    const others = g.living.filter((p) => p !== tough && p !== wolf).slice(0, 7);
    for (const voter of [tough, ...others]) assert(select(g, voter, wolf));
    g.advance();
    assert(!wolf.alive && !tough.alive);
    assert.equal(g.lastVote.out, wolf.id);
    assert(g.lastVote.voters.includes(tough.id));
    assert.deepEqual(
      g.logs.filter((e) => e.type === 'out').map((e) => e.target),
      [wolf.id, tough.id],
    );
  }
});
test('the Alpha has two hunt votes, a tied hunt picks one leader', () => {
  for (const tie of [false, true]) {
    const g = table(),
      first = as(g, 'oracle'),
      second = as(g, 'guard');
    assert(select(g, as(g, 'alpha'), first));
    assert(select(g, as(g, 'wolf'), second));
    if (tie) assert(select(g, as(g, 'junior'), second));
    g.advance();
    if (!tie) assert(!first.alive);
    assert.notEqual(first.alive, second.alive);
  }
});
test('only a revealed Mayor can turn seven voters into eight votes', () => {
  for (const reveal of [false, true]) {
    const g = table(),
      mayor = as(g, 'bell'),
      target = as(g, 'wolf'),
      alpha = as(g, 'alpha');
    g.enter('day', 0);
    assert(move(g, mayor, 'claim', { role: 'bell' }));
    if (reveal) assert(move(g, mayor, 'reveal'));
    g.advance();
    const others = g.living.filter((p) => ![mayor, target, alpha].includes(p)).slice(0, 5);
    assert.equal(g.view(mayor.id).required, 8);
    for (const voter of [mayor, alpha, ...others]) assert(select(g, voter, target));
    g.advance();
    assert.equal(target.alive, !reveal);
    assert.equal(
      g.logs.some((e) => e.type === 'shortfall' && e.required === 8),
      !reveal,
    );
    if (reveal) assert.equal(g.lastVote.voters.length, 7);
  }
});
test('abstentions and ties spare everyone, seven votes suffice with fifteen alive', () => {
  assert.equal(tally([]), null);
  assert.equal(tally([1, 2]), null);
  assert.equal(tally([0, 2, 2]), 2);
  const g = table();
  g.enter('vote', 0);
  g.advance();
  assert.equal(g.living.length, 16);
  g.enter('vote', 0);
  for (const p of g.players) assert(select(g, p, g.players[p.id < 8 ? 8 : 0]));
  g.advance();
  assert.equal(g.living.length, 16);
  g.remove(as(g, 'guard'));
  g.enter('vote', 0);
  const wolf = as(g, 'wolf');
  assert.equal(g.view(wolf.id).required, 7);
  for (const p of g.living.filter((q) => q !== wolf).slice(0, 7)) assert(select(g, p, wolf));
  g.advance();
  assert(!wolf.alive);
});
test('multiple teams reaching a victory threshold', () => {
  const g = table();
  for (const p of g.players) p.alive = p.side !== 'village' || p.role === 'twin';
  assert.equal(g.outcome(), null);
  as(g, 'killer').alive = false;
  assert.equal(g.outcome(), 'pack');
  for (const p of g.players) p.alive = p.side === 'village';
  assert.equal(g.outcome(), 'village');
});
test('a guest cannot advance alone, vote as a bot or submit an out-of-range target', () => {
  const g = new Game(people.slice(0, 2), 0, { killer: 'arsonist', voting: 'fool' });
  const [host, guest] = g.humanSeats.map((id) => g.players[id]);
  assert(
    !move(
      g,
      g.players.find((p) => p.bot),
      'ready',
    ),
  );
  assert(!move(g, guest, 'pick', { target: 20 }));
  assert(!move(g, guest, 'ready'));
  assert.equal(g.turn, 1);
  assert(!move(g, host, 'ready'));
  assert.equal(g.turn, 1);
  assert(g.tick(g.ends));
  assert.equal(g.turn, 2);
  const survivor = g.living.find((p) => !p.bot && !p.revealed);
  assert(!move(g, survivor, 'claim', { role: 'invented' }));
  assert(move(g, survivor, 'claim', { role: 'bell' }));
  assert(!move(g, survivor, 'claim', { role: 'wolf' }));
  assert(g.tick(g.ends));
  assert.equal(g.phase, 'vote');
  const bot = g.living.find((p) => p.bot);
  assert(!select(g, bot, survivor));
  assert(!move(g, survivor, 'pick', { target: 20 }));
});
test('each quick play bot has its own stable profile and ten localized chat lines', () => {
  const taken = personalities[0].name;
  const g = new Game([{ name: taken.toUpperCase() }], 0);
  const bots = g.players.filter((p) => p.bot);
  assert.equal(personalities.length, 15);
  assert.equal(new Set(personalities.map((p) => p.name)).size, 15);
  assert.equal(new Set(g.players.map((p) => p.name.toLowerCase())).size, 16);
  assert.equal(new Set(bots.map((p) => p.persona)).size, 15);
  const lines = new Set();
  for (const { name, persona, trust } of bots) {
    const mind = personalities[persona];
    assert.equal(name, mind.name === taken ? taken + '-2' : mind.name);
    assert.equal(trust, mind.trust);
    assert(trust >= 0.6 && trust <= 1.3);
    for (const key of ['initiative', 'conformity', 'bluff', 'curiosity', 'caution']) {
      assert(Number.isFinite(mind[key]) && mind[key] >= 0 && mind[key] <= 1);
    }
    for (const kind of [
      'ask',
      'accuse',
      'lean',
      'check',
      'distrust',
      'claim',
      'repeat',
      'hold',
      'lead',
      'pushBack',
    ]) {
      for (const bg of [false, true]) {
        const copy = words(bg);
        const role = copy.role('oracle');
        const text = voice(persona, kind, '#9 Star', role, bg);
        assert(text.length > 0 && text.length <= 160);
        assert.equal(text.includes('#9 Star'), !['claim', 'repeat', 'lead'].includes(kind));
        assert.equal(text.includes(role), ['claim', 'repeat', 'distrust'].includes(kind));
        assert.equal(
          copy.line({ type: kind, persona, target: 8, role: 'oracle' }, { 8: { name: 'Star' } }),
          text,
        );
        lines.add(text);
      }
    }
  }
  assert.equal(lines.size, 300);
  for (const id of [-1, 15, 1.5, '0', null, undefined]) assert.equal(voice(id, 'ask'), null);
  for (const kind of ['read', 'constructor', 'toString', null]) assert.equal(voice(0, kind), null);
});
test('a bot replies to a numbered question, keeps its bluff and responds to accusations', () => {
  const g = table();
  const p = as(g, 'oracle'),
    wolf = as(g, 'wolf');
  g.replaceGuest(wolf.id);
  g.enter('day', 0);
  assert(move(g, p, 'say', { text: 'Role #' + (wolf.id + 1) + '?' }));
  assert(g.tick(4000));
  assert.equal(wolf.claims, null);
  assert(move(g, as(g, 'bell'), 'report', { target: wolf.id, side: 'pack' }));
  assert(g.tick(8000));
  assert.equal(team(wolf.claims), 'village');
  assert.equal(g.view(p.id).players[wolf.id].role, null);
  assert.equal(g.view(as(g, 'alpha').id).players[wolf.id].role, 'wolf');
  assert(move(g, p, 'accuse', { target: wolf.id }));
  assert(!move(g, p, 'accuse', { target: wolf.id }));
  assert(g.players.every((q) => q.suspicion[wolf.id] > 0));
  assert(g.tick(12000));
  const replies = g.view(p.id).logs.filter((e) => e.by === wolf.id);
  assert.deepEqual(
    replies.map((e) => e.type),
    ['hold', 'claim', 'repeat'],
  );
  assert(replies.slice(1).every((e) => e.persona === wolf.persona && e.role === wolf.claims));
});
test('safe player details and private invitation format', () => {
  assert.deepEqual(profile({ name: '<Мира>', mask: -2, hat: 22, coat: '9' }), {
    name: 'Мира',
    mask: 0,
    skin: 0,
    hair: 0,
    hat: 0,
    coat: 0,
    eyes: 0,
    beard: 0,
    details: 3,
    iris: 1,
  });
  assert(validCode('AWQ2PJ9'));
  assert(!validCode('IO12345'));
  assert(!validCode('XX'));
});
test('bot-only continuations always terminate and reveal the deck', () => {
  for (let i = 0; i < 200; i++) {
    const g = new Game([{}], 0);
    const spectator = g.humanSeats[0];
    g.remove(g.players[spectator]);
    for (let turn = 1; turn <= 30 && !g.winner; turn++) {
      g.tick(g.ends - 6500);
      g.tick(g.ends);
    }
    assert(['fool', 'headhunter', 'arsonist', 'killer', 'pack', 'village', 'draw'].includes(g.winner));
    assert.equal(g.phase, 'end');
    assert.equal(g.view(spectator).players.filter((p) => p.role).length, 16);
  }
});

test('the host keeps private seat assignments through a disconnect and a reshuffled rematch', async (t) => {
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
    const lobby = host.people;
    // Force a nontrivial shuffle, then a different deal in the rematch.
    const random = t.mock.method(Math, 'random', () => 0.01);
    room.start();
    assert.equal(host.id, room.game.humanSeats[0]);
    assert.equal(host.players[host.id].name, lobby[0].name);
    assert.notEqual(host.id, 0);
    assert(host.players.every((p) => !p.bot));
    assert.equal(new Set([host.id, ...guests.map((c) => c.value.id)]).size, 16);
    for (const [index, c] of guests.entries()) {
      const id = room.game.humanSeats[index + 1];
      assert.equal(c.value.id, id);
      assert.equal(c.value.players[id].name, lobby[index + 1].name);
      assert.equal(c.value.players[id].role, room.game.players[id].role);
      assert.equal(c.value.logs.filter((e) => e.type === 'brief').length, 1);
      assert.equal(c.value.logs.find((e) => e.type === 'brief').role, room.game.players[id].role);
      c.emit('data', { kind: 'ready', id: host.id, turn: host.turn });
      assert.equal(c.value.phase, 'night');
      assert.equal(host.phase, 'night');
    }
    room.move({ kind: 'ready', turn: host.turn });
    assert.equal(host.phase, 'night');
    room.game.tick(room.game.ends);
    room.sync();
    assert.equal(host.phase, 'day');
    const dropped = guests[0].value.id;
    const retained = guests[1].value.id;
    const firstHost = host.id;
    guests[0].close();
    assert(host.players[dropped].bot);
    assert.equal(host.players[dropped].name, lobby[1].name);
    assert(Number.isInteger(room.game.players[dropped].persona));
    assert(!host.players[retained].bot);
    assert.equal(guests[1].value.id, retained);
    assert(host.logs.some((e) => e.type === 'left' && e.target === dropped));
    guests[0].emit('data', { kind: 'ready', turn: host.turn });
    assert.equal(room.game.phase, 'day');
    room.game.winner = 'village';
    room.sync();
    room.rematch();
    assert.equal(host.phase, 'lobby');
    assert.equal(host.people.length, 15);
    assert.equal(guests[1].value.id, 1);
    assert.equal(guests[1].value.people[1].name, 'Friend 0-3');
    random.mock.mockImplementation(() => 0.99);
    room.start();
    assert.notEqual(host.id, firstHost);
    assert.equal(host.id, room.game.humanSeats[0]);
    assert.equal(host.players[host.id].name, lobby[0].name);
    assert.equal(host.players.filter((p) => p.bot).length, 1);
    for (const [index, c] of guests.slice(1).entries()) {
      const id = room.game.humanSeats[index + 1];
      assert.equal(c.value.id, id);
      assert.equal(c.value.players[id].name, lobby[index + 2].name);
      assert.equal(c.value.players[id].role, room.game.players[id].role);
    }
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
  assert.equal(g.view(bystander.id).logs.filter((e) => e.type === 'mayor').length, 1);
});
test('the game and public share page use one playable shell and a crawler-accessible cover', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  const share = new URL('../../share/moonhollow/', import.meta.url);
  const canonical = 'https://www.theprivilegedcompany.com/share/moonhollow/';
  const cover = canonical + 'cover.jpg';
  assert.equal(await readFile(new URL('index.html', share), 'utf8'), html);
  assert(html.includes('rel="canonical" href="' + canonical + '"'));
  assert(html.includes('src="/dev/moonhollow/app.mjs'));
  for (const [field, content] of Object.entries({
    'og:url': canonical,
    'og:image': cover,
    'og:image:secure_url': cover,
    'og:image:type': 'image/jpeg',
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
  const jpeg = await readFile(new URL('cover.jpg', share));
  assert.equal(jpeg.readUInt16BE(0), 0xffd8);
  const frame = jpeg.indexOf(Buffer.from([0xff, 0xc0]));
  assert(frame > 0);
  assert.equal(jpeg.readUInt16BE(frame + 5), 630);
  assert.equal(jpeg.readUInt16BE(frame + 7), 1200);
});
