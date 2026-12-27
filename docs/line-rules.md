# Rules for rows and connection lines

How `chart.js` (what connects to what, and in which row) and `connect.js` (the path of each line)
draw a chart. Keep these when changing either file.

## What connects

1. A branch that doesn't end in `endflow` goes on to the node after `endif`, or back to the check if the loop ends there.
2. A branch that ends in `endflow` has no other line.
3. An empty branch (`none`) still has its line: the diamond connects straight to the next node.
4. An `if` without `else` sends "no" to the node after its own `endif`, never into an outer `else`.
5. `while`: "yes" goes into the loop, "no" to the node after `endwhile`.

## Rows

6. A branch gets as many rows as its contents need, so branches never share space.
7. A lower row with files attached above its nodes gets extra space above it.

## Lines

8. Lines never run through a box or a "yes"/"no" label.
9. Each branch keeps its own line until its target. Lines into the bottom of a box arrive side by side; lines into a diamond join just before its left tip.
10. A "no" line that skips ahead runs below everything it skips.
11. A loop's return line runs around everything in the loop, files included. Lines from lower rows and outer loops run further out.
12. Long return lines have direction marks along the way.
