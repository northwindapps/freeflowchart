# Rules for rows and connection lines

How `chart.js` (what connects to what, and in which row) and `connect.js` (the path of each line)
draw a chart. Keep these when changing either file.

## What connects

1. A branch that doesn't end in `endflow` goes on to the node after `endif`, or back to the check if the loop ends there (but see 6).
2. A branch that ends in `endflow` has no other line.
3. An empty branch (`none`) still has its line: the diamond connects straight to the next node.
4. An `if` without `else` sends "no" to the node after its own `endif`, never into an outer `else`.
5. `while`: "yes" goes into the loop, "no" to the node after `endwhile`.
6. When a loop ends with an `if/else`, the last box of the `else` side is a dead end: no line, no circle. Only if there is no other way back does it go back to the check.

## Rows

7. A branch gets as many rows as its contents need, so branches never share space.
8. A lower row with files attached above its nodes, or with a loop, gets extra space above it. The node after a loop gets extra space on its left.

## Lines

9. Lines never run through a box or a "yes"/"no" label.
10. Each branch keeps its own line until its target. Lines into the bottom of a box arrive side by side; lines into a diamond join just before its left tip.
11. A "no" line that skips ahead runs below everything it skips.
12. A loop's return line runs around everything in the loop, files included. Lines from lower rows and outer loops run further out. It keeps 60px from the boxes, like the "no" lines below.
13. Long return lines have direction marks along the way.
