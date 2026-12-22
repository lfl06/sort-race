# Sort Race

Five sorting algorithms race on the same array: Bubble, Insertion, Merge, Quick and Heap Sort.

**[Play it in your browser](https://lfl06.github.io/sort-race/)**

![A bored retro computer times microchips racing on a track](referee.jpg)

## How it works

Every algorithm is a JavaScript generator that pauses after each comparison and each write. In every round, each lane that is still running gets exactly one operation. The race therefore compares **the amount of work**, not how fast your computer is.

The starting order changes the winner. These are average operation counts for 60 values over 200 runs:

| Starting order | Bubble | Insertion | Merge | Quick | Heap |
|---|---:|---:|---:|---:|---:|
| Shuffled | 3,498 | 1,880 | **637** | 696 | 1,134 |
| Reversed | 5,310 | 3,599 | 540 | **476** | 1,012 |
| Nearly sorted | 140 | **75** | 531 | 433 | 1,217 |
| Few unique values | 3,090 | 1,531 | **627** | 758 | 997 |

One operation is one comparison or one write to the array, and a swap is two writes. Merge Sort also copies values into helper arrays. Those copies are not counted, so its real cost is higher than the table shows.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

Run the tests with Node.js:

```
node --test
```

## Files

- `engine.js`: the algorithms, the starting arrays and the race itself
- `app.js`: controls, drawing and animation
- `engine.test.js`: tests for sorting, counting and places
