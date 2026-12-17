import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Game, team, activeTeams, hasKiller } from './game.mjs';
import { Room } from './rooms.mjs';
import { choices, defaults, composition } from './settings.mjs';

const friends = (n) => Array.from({ length: n }, (_, i) => ({ name: 'Guest ' + (i + 1), mask: i }));
const timers = { night: 15, day: 30, vote: 10 };

test('all table sizes deal the advertised roles to distinct seats with valid powers', () => {
  for (const size of choices.size)
    for (const fill of [true, false]) {
      const humans = fill ? 2 : size;
      const g = new Game(friends(humans), 0, {
        size,
        fill,
        timings: timers,
        voting: 'headhunter',
        killer: 'arsonist',
      });
      assert.equal(g.players.length, size);
      assert.equal(g.players.filter((p) => p.bot).length, size - humans);
      assert.equal(new Set(g.humanSeats).size, humans);
      assert.equal(new Set(g.players.map((p) => p.mask)).size, size);
      assert.equal(g.roster.includes('wolfseer'), size >= 7);
      assert.equal(g.roster.includes('headhunter'), size >= 5);
      assert.equal(g.roster.includes('arsonist'), size >= 10);
      assert.equal(hasKiller(g.roster), size >= 10);
      assert.equal(activeTeams(g.roster).includes('solo'), size >= 5);
      assert.equal(g.roster.filter((r) => r === 'twin').length, size === 16 ? 2 : 0);
      for (const [side, n] of Object.entries(composition(size)))
        assert.equal(g.roster.filter((r) => team(r) === side).length, n);
      assert(g.roster.includes('oracle'));
      for (const p of g.players) {
        assert(g.roster.includes(p.bluff));
        assert(g.targets(p).every((id) => Number.isInteger(id) && id < size && id !== p.id));
        assert.equal(g.view(p.id).players.length, size);
      }
      assert.equal(g.ends, 15000);
      assert(!g.act(g.humanSeats[0], { kind: 'ready', turn: g.turn }));
      g.tick(15000);
      assert.equal(g.phase, 'day');
      assert.equal(g.ends, 45000);
      g.tick(45000);
      assert.equal(g.phase, 'vote');
      assert.equal(g.ends, 55000);
    }
});

test('host settings enforce capacity, no-bot start, guest privacy and disconnect policy', (t) => {
  let view;
  const room = new Room(friends(1)[0], (s) => (view = s), assert.fail);
  t.after(() => room.close());
  room.connected = true;
  const settings = { ...defaults, ...timers, size: 4, fill: false };
  for (const patch of [
    { size: 3 },
    { size: 17 },
    { size: '4' },
    { night: 1 },
    { day: Infinity },
    { vote: 0 },
    { fill: 'yes' },
    { killer: 'wolf' },
    { voting: 'oracle' },
  ])
    assert.equal(room.configure({ ...settings, ...patch }), false);
  assert(room.configure(settings));
  room.start();
  assert(!room.game);
  const clients = friends(5)
    .slice(1)
    .map((person) => {
      const c = new EventEmitter();
      c.open = true;
      c.close = () => c.emit('close');
      c.send = (value) => {
        c.state = value;
      };
      room.accept(c);
      c.emit('data', { kind: 'join', person });
      return c;
    });
  assert.equal(clients.at(-1).state.error, 'full');
  assert.equal(view.people.length, 4);
  assert.equal(clients[1].state.settings.vote, 10);
  room.start();
  assert.equal(view.players.length, 4);
  assert(view.players.every((p) => !p.bot));
  assert.equal(clients[0].state.duration, 15);
  assert(!room.configure(defaults));
  clients[0].emit('data', { kind: 'ready', turn: view.turn });
  assert.equal(view.phase, 'night');
  clients[0].close();
  assert.equal(view.phase, 'lobby');
  assert.equal(clients[1].state.phase, 'lobby');
  assert(view.interrupted && !room.game);
  assert(room.configure({ ...settings, size: 8, fill: true }));
  room.start();
  assert.equal(view.players.filter((p) => p.bot).length, 5);
  clients[1].close();
  assert.equal(view.players.filter((p) => p.bot).length, 6);
});

test('mixed custom games finish with all roles accounted for, including short timers', () => {
  for (const size of choices.size)
    for (let i = 0; i < 8; i++) {
      const g = new Game([{}], 0, { size, timings: timers });
      let now = 0;
      while (!g.winner && g.turn <= 30) {
        now += 480;
        g.tick(now);
        if (now > 600000) assert.fail('stalled game');
      }
      assert(g.winner);
      assert(g.view(0).players.every((p) => g.roster.includes(p.role)));
    }
});

test('short tables only accept team reports that fit the current deal', () => {
  const g = new Game(friends(4), 0, { size: 4, fill: false });
  g.tick(g.ends);
  const send = (side) => g.act(0, { kind: 'report', target: 1, side, turn: g.turn });
  assert.equal(send('solo'), false);
  assert.equal(send('unknown'), false);
  assert.equal(send('pack'), true);
});
