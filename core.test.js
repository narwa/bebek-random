import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNames, randomBelow, shuffle, finishTime, progressAt, pondY, voiceFor } from './core.js';

test('validates participant count and duplicate names', () => {
  assert.match(parseNames('Satu').error, /setidaknya 2/);
  assert.match(parseNames(Array.from({ length: 51 }, (_, i) => `Nama ${i}`).join('\n')).error, /Maksimal 50/);
  assert.match(parseNames(' Siti \nSITI').error, /lebih dari sekali/);
  assert.match(parseNames('Éka\nE\u0301KA').error, /lebih dari sekali/);
  assert.deepEqual(parseNames('  Siti \r\n\n Budi  ').names, ['Siti', 'Budi']);
  assert.equal(parseNames(Array.from({ length: 50 }, (_, i) => `Nama ${i}`).join('\n')).error, '');
});

test('each of 50 ducks has a distinct sound profile within a natural playback range', () => {
  const voices = Array.from({ length: 50 }, (_, index) => voiceFor(index));
  assert.equal(new Set(voices.map(({ sample, rate }) => `${sample}:${rate}`)).size, 50);
  assert.ok(voices.every(({ sample, rate }) => sample >= 0 && sample < 2 && rate >= 0.88 && rate <= 1.12));
});

test('rejection sampling discards biased random values and reports unavailable crypto', () => {
  const values = [0xffffffff, 7];
  const source = { getRandomValues: (buffer) => { buffer[0] = values.shift(); return buffer; } };
  assert.equal(randomBelow(3, source), 1);
  assert.equal(values.length, 0);
  assert.throws(() => randomBelow(3, {}), /HTTPS/);
});

test('shuffle returns all entries without mutating input', () => {
  const names = ['A', 'B', 'C'];
  const source = { getRandomValues: (buffer) => { buffer[0] = 0; return buffer; } };
  assert.deepEqual(shuffle(names, source), ['B', 'C', 'A']);
  assert.deepEqual(names, ['A', 'B', 'C']);
});

test('every runner crosses in rank order by the selected duration', () => {
  for (const count of [2, 10, 50]) {
    const times = Array.from({ length: count }, (_, rank) => finishTime(rank, count, 20));
    assert.equal(times.at(-1), 20);
    for (let rank = 0; rank < count; rank++) {
      assert.equal(progressAt(times[rank], times[rank], rank), 1);
      assert.ok(progressAt(times[rank] - 0.0001, times[rank], rank) < 1);
      if (rank) assert.ok(times[rank] > times[rank - 1]);
    }
  }
});

test('pond positions remain bounded with up to 50 overlapping swimmers', () => {
  for (const count of [2, 8, 50]) {
    for (let index = 0; index < count; index++) {
      for (const elapsed of [0, 3, 10, 60]) {
        const position = pondY(index, count, elapsed, index);
        assert.ok(position >= 0 && position <= 1);
      }
    }
  }
  assert.notEqual(pondY(0, 50, 0, 0), pondY(0, 50, 1, 0));
  assert.equal(pondY(0, 50, 0, 0), pondY(8, 50, 0, 0));
  assert.ok(Math.abs(progressAt(5, 10, 0) - progressAt(5, 10, Math.PI / 2)) > 0.1);
});
