import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, profile } from './game.mjs?v=8';
import { avatar } from './art.mjs?v=8';

const sizes = { eyes: 6, iris: 6, beard: 6, details: 6, hat: 10 };

test('legacy presets and bots get valid looks with lash-free eyes on bearded faces', () => {
  const game = new Game([{ mask: 0 }]);
  const beards = new Set();
  for (const player of game.view(game.humanSeats[0]).players) {
    const defaults = profile({ mask: player.mask });
    for (const [part, count] of Object.entries(sizes)) {
      assert(Number.isInteger(player[part]) && player[part] >= 0 && player[part] < count, part);
      if (part !== 'hat') assert.equal(player[part], defaults[part]);
    }
    if (player.beard) {
      beards.add(player.beard);
      assert(player.eyes >= 2);
      assert(![2, 3].includes(player.details));
    }
  }
  assert.equal(beards.size, 5);
});

test('invalid customization values fall back to the selected preset', () => {
  assert.deepEqual(profile(null), profile());
  for (const [part, count] of Object.entries(sizes)) {
    for (const value of [-1, count, 1.5, '2', null, false, NaN, {}, [1]]) {
      assert.deepEqual(profile({ mask: 15, [part]: value }), profile({ mask: 15 }), part);
    }
  }
});

test('each option survives another player’s view and changes both portrait and full figure', () => {
  for (const [part, count] of Object.entries(sizes)) {
    const party = Array.from({ length: count }, (_, i) => ({ name: 'Guest' + i, [part]: i }));
    const game = new Game([...party, { name: 'Viewer' }]);
    const view = game.view(game.humanSeats[count]);
    const looks = party.map((_, i) => view.players[game.humanSeats[i]]);
    assert.deepEqual(
      looks.map((p) => p[part]),
      party.map((p) => p[part]),
    );
    for (const standing of [false, true]) {
      // Ignore unique gradient and clip IDs so identical artwork cannot pass as different.
      const art = looks.map((p) => avatar(p, standing).replace(/portrait\d+/g, 'portrait'));
      assert.equal(new Set(art).size, count, part);
    }
  }
});
