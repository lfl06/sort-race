// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { ALGORITHMS, Race, makeArray } = require('./engine.js');

const ascending = (a) => a.slice().sort((x, y) => x - y);

function finish(values) {
  const race = new Race(values);
  while (!race.done) race.round();
  return race;
}

const lane = (race, id) => race.lanes.find((l) => l.algorithm.id === id);

for (const { id, name } of ALGORITHMS) {
  test(`${name} sorts every kind of array`, () => {
    for (const order of ['shuffled', 'reversed', 'nearly', 'few']) {
      for (const size of [2, 3, 10, 33, 120]) {
        for (let n = 0; n < 20; n++) {
          const values = makeArray(size, order);
          assert.deepStrictEqual(lane(finish(values), id).array, ascending(values));
        }
      }
    }
  });

  test(`${name} handles empty and single-value arrays`, () => {
    assert.deepStrictEqual(lane(finish([]), id).array, []);
    assert.deepStrictEqual(lane(finish([7]), id).array, [7]);
  });
}

test('sorted input takes n - 1 comparisons and no writes for bubble and insertion', () => {
  const race = finish([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const id of ['bubble', 'insertion']) {
    assert.strictEqual(lane(race, id).comparisons, 7);
    assert.strictEqual(lane(race, id).writes, 0);
  }
});

test('places follow the number of operations, and equal totals share a place', () => {
  for (let n = 0; n < 50; n++) {
    const race = finish(makeArray(40, 'shuffled'));
    const total = (l) => l.comparisons + l.writes;
    for (const l of race.lanes) {
      const ahead = race.lanes.filter((other) => total(other) < total(l)).length;
      assert.strictEqual(l.place, ahead + 1);
    }
  }
});

test('all lanes start from the same values and leave the input alone', () => {
  const values = [3, 1, 2];
  const race = finish(values);
  assert.deepStrictEqual(values, [3, 1, 2]);
  assert.strictEqual(race.lanes.length, ALGORITHMS.length);
});
