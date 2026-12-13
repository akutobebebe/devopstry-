import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { openings } from './src/openings.js';

test('Three distinct openings per side', () => {
  for (const side of ['w','b']) {
    const lessons = openings.filter(o => o.side === side);
    assert.equal(lessons.length,3);
    assert.equal(new Set(lessons.map(o => o.title)).size,3);
  }
});

for (const opening of openings) {
  test(opening.title, () => {
    const { moves, side, tips } = opening;
    assert.equal(moves.at(-1).color,side);
    const turns = moves.filter(move => move.color === side);
    assert.equal(turns.length,6);
    assert.equal(turns.length,tips.length);
    for (const move of moves) {
      const game = new Chess(move.before);
      game.move({from:move.from, to:move.to});
      assert.equal(game.fen(),move.after);
    }
  });
}
