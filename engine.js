// Sorting algorithms and the race that runs them side by side.
// Every algorithm is a generator. It pauses after each comparison and each
// write to the array, so the race can give all of them the same number of
// operations per round.

const compare = (i, j) => ({ type: 'compare', cells: [i, j] });
const write = (i) => ({ type: 'write', cells: [i] });

// A swap changes two cells, so it counts as two writes.
function* swap(a, i, j) {
  [a[i], a[j]] = [a[j], a[i]];
  yield write(i);
  yield write(j);
}

function* bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      yield compare(i, i + 1);
      if (a[i] > a[i + 1]) {
        yield* swap(a, i, i + 1);
        swapped = true;
      }
    }
    if (!swapped) return; // a full pass without a swap: already sorted
  }
}

function* insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const value = a[i];
    let j = i;
    while (j > 0) {
      yield compare(j - 1, j);
      if (a[j - 1] <= value) break;
      a[j] = a[j - 1];
      yield write(j);
      j--;
    }
    if (j !== i) {
      a[j] = value;
      yield write(j);
    }
  }
}

function* mergeSort(a, lo = 0, hi = a.length) {
  if (hi - lo < 2) return;
  const mid = (lo + hi) >> 1;
  yield* mergeSort(a, lo, mid);
  yield* mergeSort(a, mid, hi);

  const left = a.slice(lo, mid);
  const right = a.slice(mid, hi);
  let l = 0;
  let r = 0;
  for (let k = lo; k < hi; k++) {
    let takeLeft = r === right.length;
    if (l < left.length && r < right.length) {
      yield compare(lo + l, mid + r);
      takeLeft = left[l] <= right[r];
    }
    a[k] = takeLeft ? left[l++] : right[r++];
    yield write(k);
  }
}

// Hoare partition with the middle element as pivot.
function* quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return;
  const mid = (lo + hi) >> 1;
  const pivot = a[mid];
  let i = lo - 1;
  let j = hi + 1;
  while (true) {
    do {
      i++;
      yield compare(i, mid);
    } while (a[i] < pivot);
    do {
      j--;
      yield compare(j, mid);
    } while (a[j] > pivot);
    if (i >= j) break;
    yield* swap(a, i, j);
  }
  yield* quickSort(a, lo, j);
  yield* quickSort(a, j + 1, hi);
}

function* heapSort(a) {
  for (let i = (a.length >> 1) - 1; i >= 0; i--) yield* siftDown(a, i, a.length);
  for (let end = a.length - 1; end > 0; end--) {
    yield* swap(a, 0, end);
    yield* siftDown(a, 0, end);
  }
}

function* siftDown(a, root, end) {
  while (2 * root + 1 < end) {
    let child = 2 * root + 1;
    if (child + 1 < end) {
      yield compare(child, child + 1);
      if (a[child + 1] > a[child]) child++;
    }
    yield compare(root, child);
    if (a[root] >= a[child]) return;
    yield* swap(a, root, child);
    root = child;
  }
}

const ALGORITHMS = [
  { id: 'bubble', name: 'Bubble Sort', cost: 'n² on average', idea: 'Swaps neighbours until nothing is out of order.', run: bubbleSort },
  { id: 'insertion', name: 'Insertion Sort', cost: 'n² on average', idea: 'Slides each value back to its place, like cards in a hand.', run: insertionSort },
  { id: 'merge', name: 'Merge Sort', cost: 'n log n, always', idea: 'Splits in half, sorts both halves, zips them together.', run: mergeSort },
  { id: 'quick', name: 'Quick Sort', cost: 'n log n on average', idea: 'Splits around a pivot: small left, large right, repeat.', run: quickSort },
  { id: 'heap', name: 'Heap Sort', cost: 'n log n, always', idea: 'Builds a heap, then keeps moving the largest to the end.', run: heapSort },
];

function makeArray(size, order, random = Math.random) {
  const sorted = Array.from({ length: size }, (_, i) => i + 1);
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  if (order === 'reversed') return sorted.reverse();
  if (order === 'nearly') {
    // Swap a few neighbours, about one pair for every ten values.
    for (let n = Math.max(1, Math.round(size / 10)); n > 0; n--) {
      const i = Math.floor(random() * (size - 1));
      [sorted[i], sorted[i + 1]] = [sorted[i + 1], sorted[i]];
    }
    return sorted;
  }
  if (order === 'few') return shuffle(sorted.map((v) => Math.ceil((v / size) * 5) * (size / 5)));
  return shuffle(sorted);
}

class Race {
  constructor(values, algorithms = ALGORITHMS) {
    this.finished = 0;
    this.lanes = algorithms.map((algorithm) => {
      const array = values.slice();
      return { algorithm, array, steps: algorithm.run(array), last: null, comparisons: 0, writes: 0, place: 0 };
    });
  }

  get done() {
    return this.finished === this.lanes.length;
  }

  // One round: every lane still running gets exactly one operation.
  // Lanes that finish in the same round share a place.
  round() {
    const place = this.finished + 1;
    for (const lane of this.lanes) {
      if (lane.place) continue;
      const { value, done } = lane.steps.next();
      if (done) {
        lane.place = place;
        lane.last = null;
        this.finished++;
      } else {
        lane.last = value;
        if (value.type === 'compare') lane.comparisons++;
        else lane.writes++;
      }
    }
  }
}

if (typeof module !== 'undefined') module.exports = { ALGORITHMS, Race, makeArray };
