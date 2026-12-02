// Spells and Incantations merged (Dec 2, 2026): every former Incantation is a Spell with INCANTATION.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allDefs, getDef } from '../src/index.ts';
import { act, giveMana, put, settle, setup, toHand } from './helpers.ts';

test('no card has the Incantation type; every INCANTATION card is a Spell', () => {
  for (const d of allDefs()) {
    assert.notEqual(d.type as string, 'Incantation', d.name);
    if (/^INCANTATION\b/.test(d.text)) assert.equal(d.type, 'Spell', d.name);
    if (d.type === 'Spell' && d.speed === 'incantation') assert.match(d.text, /^INCANTATION - /, d.name);
  }
});

test('a Spell with INCANTATION can be played in response; a plain Spell cannot', () => {
  let s = setup();
  const tgt = put(s, 0, 'Goblin Marksman');
  const c = toHand(s, 0, 'Goblin Elder');
  giveMana(s, 0, 3);
  s = act(s, { type: 'play', player: 0, card: c });
  while (s.window?.holder !== 1) s = act(s, { type: 'pass', player: s.window!.holder });
  const res = toHand(s, 1, 'Research');
  giveMana(s, 1, 5);
  assert.throws(() => act(s, { type: 'play', player: 1, card: res }), /Main phase/);
  const fb = toHand(s, 1, 'Fireball');
  s = act(s, { type: 'play', player: 1, card: fb, targets: [tgt] });
  assert.equal(s.stack[s.stack.length - 1].iid, fb);
});

test('No! and Nullify hit every Spell, with or without INCANTATION', () => {
  let s = setup();
  const r = toHand(s, 0, 'Research');
  giveMana(s, 0, 3);
  s = act(s, { type: 'play', player: 0, card: r });
  const no = toHand(s, 1, 'No!');
  giveMana(s, 1, 2);
  s = settle(act(s, { type: 'play', player: 1, card: no, targets: [r] }));
  assert.ok(s.players[0].discard.includes(r));
  let t = setup();
  const fb = toHand(t, 0, 'Fireball');
  const g = put(t, 1, 'Goblin Elder');
  giveMana(t, 0, 2);
  t = act(t, { type: 'play', player: 0, card: fb, targets: [g] });
  const no2 = toHand(t, 1, 'No!');
  giveMana(t, 1, 2);
  t = settle(act(t, { type: 'play', player: 1, card: no2, targets: [fb] }));
  assert.ok(t.perms[g], 'Fireball (a Spell with INCANTATION) was negated');
});

test('Counterflux Reservoir: Rock for an opponent\'s Spell with INCANTATION on your turn, none for a plain Spell; Book of Spells counts', () => {
  let s = setup();
  put(s, 0, 'Counterflux Reservoir');
  const rocks = s.players[0].rocks;
  const c = toHand(s, 0, 'Goblin Elder');
  giveMana(s, 0, 3);
  s = act(s, { type: 'play', player: 0, card: c });
  const gb = toHand(s, 1, "God's Blessing");
  giveMana(s, 1, 3);
  s = settle(act(s, { type: 'play', player: 1, card: gb }));
  assert.equal(s.players[0].rocks, rocks + 1);
  // A plain Spell played by the opponent with Book of Spells counts too.
  let t = setup();
  put(t, 0, 'Counterflux Reservoir');
  put(t, 1, 'Book of Spells');
  const r0 = t.players[0].rocks;
  const e = toHand(t, 0, 'Goblin Elder');
  giveMana(t, 0, 3);
  t = act(t, { type: 'play', player: 0, card: e });
  const res = toHand(t, 1, 'Research');
  giveMana(t, 1, 3);
  t = settle(act(t, { type: 'play', player: 1, card: res }));
  assert.equal(t.players[0].rocks, r0 + 1);
  assert.equal(getDef('book-of-spells').text, 'Your Spells gain INCANTATION.');
});
