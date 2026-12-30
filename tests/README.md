# Charts for testing by hand

On `index.html`, press **Open .flowscript / .flowstyle**, choose a file, then **Build Chart**.
Each case is a page: switch with the tabs at the bottom.

On every page: no line runs through a box or a "yes"/"no" label, no boxes overlap, and lines
from different boxes don't join before they reach their target.

## basic.flowscript

| Page | You should see |
|---|---|
| B1 steps | A straight row. The link is in the footer of "save". |
| B2 if else | Both branches end at "pay". |
| B3 if no else | "no" goes under "apply coupon" to "pay". |
| B4 if2 chain | "yes" goes down, "no" goes right to the next check. |
| B5 while | "process item" goes back over the top to the check; "no" goes to "save result". |
| B6 loop if else | "ship order" goes back. "notify customer" is a dead end: no line, no circle. |
| B7 db and files | Documents sit above their step; "receipt.pdf" is a step of its own. |
| B8 two flows | "Payment Flow" starts a new row; no line joins the two flows. |

## edge.flowscript

| Page | You should see |
|---|---|
| E1 nested loops | Two separate return lines. "no" of the inner check goes back to "rows left?". |
| E2 both go back | "ship order" and "notify customer" both go to "write log", which goes back. |
| E3 only else back | "log error" ends in a circle. "use item" goes back, as it is the only way back. |
| E4 loop if no else | "log error" and the "no" of "error?" both go back, on separate lines. |
| E5 loops in branches | One loop per row. Both "no" lines end at "finish". |
| E6 nested else | Three rows: "run", "prepare", then "ask, wait, cancel". All end at "finish". |
| E7 no skips else | "no" of "c?" goes to "finish", not to "step e". |
| E8 empty branches | "yes" of "skip?" goes straight to "extra?". Both lines of "extra?" go to "finish". |
| E9 files in loop | The return line runs above the documents. "reject" is a dead end, with its document below it (its top is taken by the "no" line). |
| E10 empty loop | "yes" loops straight back to "busy?". |
| E11 loop first and last | "check again" goes back. "no" has no line, as nothing follows. |
| E12 ids and long text | Long labels are shortened; hover shows them in full. `#5` stays in its label, the other `#names` don't show. |
| E13 ends right away | "yes" goes right to "rejected"; "no" drops straight down to "accepted", with no bend. |
| E14 if2 ends right away | "yes" drops straight to "failed"; "no" goes right to "save". |

## broken.flowscript

Mistakes on purpose: an `endwhile` without a `while`, and a `while` that is never closed. The chart
still draws, and the browser console shows two warnings.
