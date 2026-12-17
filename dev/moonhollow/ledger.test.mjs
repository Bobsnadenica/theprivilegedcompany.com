import test from 'node:test';
import assert from 'node:assert/strict';
import { words } from './copy.mjs';
import { Game } from './game.mjs';

// The shared role emblems live in the browser's motion module.
globalThis.matchMedia = () => ({ matches: true });
const { ledger } = await import('./ledger.mjs');
delete globalThis.matchMedia;

const humanTable = () =>
  new Game(
    Array.from({ length: 16 }, (_, id) => ({ name: 'Friend ' + id })),
    0,
  );

test('the private notebook keeps changing claims apart from facts after chat rolls off', () => {
  ledger.reset();
  const g = humanTable();
  const observer = g.players.find((p) => p.role === 'oracle');
  const actor = g.players.find((p) => p.role === 'wolf');
  g.advance();
  g.claim(actor, 'medium');
  g.claim(actor, 'tracker');
  g.log('repeat', { by: actor.id, role: 'tracker' });
  ledger.record(g.view(observer.id));
  for (let i = 0; i < 100; i++) g.log('say', { by: actor.id, text: 'Hi' });
  const view = g.view(observer.id);
  ledger.record(view);
  assert(!view.logs.some((e) => e.type === 'claim'));
  assert.deepEqual(ledger.claims.get(actor.id), ['medium', 'tracker']);
  assert.equal(view.players[actor.id].role, null);
  assert(ledger.players(words(false)).includes('Medium → Sheriff'));
  assert(ledger.players(words(true)).includes('Медиум → Шериф'));
  const original = JSON.stringify(view);
  ledger.notes.set(actor.id, { mark: 'suspect', text: 'My private note' });
  assert.equal(ledger.label(actor.id, words(true).L), 'Заподозрян');
  assert.equal(JSON.stringify(view), original);
  ledger.record({ phase: 'lobby' });
  assert.equal(ledger.mark(actor.id), '');
  assert.equal(ledger.claims.size, 0);
});

test('public ballot history counts the Mayor at the time and survives additional rounds', () => {
  ledger.reset();
  const g = humanTable();
  const mayor = g.players.find((p) => p.role === 'bell');
  const other = g.players.find((p) => p.role === 'oracle');
  const target = g.players.find((p) => p.role === 'wolf');
  for (let round = 1; round <= 2; round++) {
    g.advance();
    if (round === 2) g.revealMayor(mayor);
    g.advance();
    mayor.choice = other.choice = target.id;
    ledger.record(g.view(other.id));
    g.advance();
    ledger.record(g.view(other.id));
    ledger.record(g.view(other.id));
  }
  assert.deepEqual(
    ledger.ballots.map((v) => [v.round, v.groups[0].target, v.groups[0].total]),
    [
      [2, target.id, 3],
      [1, target.id, 2],
    ],
  );
  assert.equal(ledger.ballots[0].out, null);
  assert(ledger.votes(words(false)).includes('×2'));
  assert(ledger.votes(words(true)).includes('Ден 2'));
  ledger.record(humanTable().view(other.id));
  assert.equal(ledger.ballots.length, 0);
});

test('the notebook records both parts of a bluff without giving either player a badge', () => {
  ledger.reset();
  const g = humanTable();
  const [speaker, target, viewer] = ['wolf', 'bell', 'tracker'].map((r) =>
    g.players.find((p) => p.role === r),
  );
  g.advance();
  assert(
    g.act(speaker.id, { kind: 'report', role: 'oracle', target: target.id, finding: 'alpha', turn: g.turn }),
  );
  ledger.record(g.view(viewer.id));
  const sheet = ledger.players(words(false));
  assert(sheet.includes('Claimed · Seer'));
  assert(sheet.includes('Says #' + (target.id + 1) + ' · Alpha Werewolf'));
  for (const p of [speaker, target]) assert.equal(ledger.view.players[p.id].role, null);
});
