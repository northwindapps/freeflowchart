# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

No build step, package manager, or server required. Open `index.html` directly in a browser (or use any static file server, e.g. `npx serve .`). There are no tests or linters configured.

## Architecture

This is a two-page vanilla JS web app that converts a text-based flowchart DSL into a rendered diagram.

### Page 1 — Input (`index.html` + `main.js`)

The user types pseudo-code into a `<textarea>`. On "Build Chart":
- `main.js` tokenizes the input by splitting on newlines (converted to `<>` sentinels) and recognizing reserved words
- The token array is stored in `sessionStorage` as `"src"`
- The browser navigates to `chart.html`

### Page 2 — Chart (`chart.html` + `chart.js` + `drag.js` + `connect.js`)

`chart.js` reads the token array from `sessionStorage` and renders the flowchart:

1. **`checkTotalLanes(filtered)`** — first pass; computes `elementLaneInfo[]`, a per-token lane index (0 = top lane, 1+ = nested branches). Lanes increment on `then`/`else`, decrement on `endthen`/`endelse`.

2. **`parseValue(ary)`** — second pass; walks the token list and dispatches to DOM-builder functions based on a `status` variable (0=normal, 1=then-branch, 2=else-branch, 3=then-process) and the token's `elementLaneInfo` lane index.

3. **DOM layout** — The chart is a `<ul id="main">` containing `<li class="branch branchN">` lane rows. Within each lane, elements are positioned absolutely using `style.left` computed by summing prior siblings' widths. Constants: process nodes are 220 px wide, half-line connectors are 110 px wide.

4. **`drag.js`** — Makes `p.process`, `li.d` (diamond), and `div.endflow` nodes draggable via the Pointer Events API. Converts relative-positioned elements to absolute on first drag.

5. **`flowstyle.js`** — Loads after `connect.js`. Applies the `.flowstyle` text (sessionStorage `"style"`, a CSS subset: `#id { x; y }`, styles, `#a:side -> #b:side`) to the nodes, and on every `fs:change` event (fired by `drag.js`/`connect.js`) writes positions and manual connections back to sessionStorage, adding `#id`s to the chart text when needed. It keeps the undo/redo stack in sessionStorage `"fsHistory"` (states of `{style, text}`); Save only downloads the two files. Spec: `docs/flowscript-format.md`. `flowscript.js` holds the shared tokenizer and `#id`/`.class` selector parsing.

6. **`sidebar.js`** — Left editor sidebar on the chart page (toggle: toolbar "Editor"; open state in localStorage `"fsSidebarOpen"`). Edits the chart text and `.flowstyle`; Build (Ctrl/Cmd+Enter) calls `FlowStyle.build()`, which records an undo step, then reloads. Undo across a rebuild also reloads, since the chart's structure differs.

7. **`labels.js`** / **`colors.js`** — Long labels are clamped with an ellipsis and shown in full in an instant tooltip and in exports. Toolbar Fill/Text colour buttons with a palette call `FlowStyle.setNodeStyle()` on the selection (`window._getSelection()` from `drag.js`; a click selects a node).

8. **`connect.js`** — Overlays a fixed SVG layer. Hoverable dots appear on chart nodes; clicking two dots draws an SVG `<line>` connection between them. Right-click a connection line to delete it. Uses `requestAnimationFrame` to keep line endpoints updated as nodes are dragged.

## DSL Reserved Words

| Keyword | Meaning |
|---|---|
| `if` | Start a decision diamond |
| `then` | Start a "yes" branch (downward) |
| `endthen` | End a `then` branch |
| `else` | Start the "no" branch |
| `endelse` | End an `else` block |
| `endif` | Close an if/else block |
| `while` | Start a loop: a decision diamond whose "yes" body follows in the same lane |
| `endwhile` | End the loop: draws the line back to the `while`; its "no" goes to the next node |
| `endprocess` | End a process block |
| `endflow` | Terminate the flow |
| `none` | Spacer (extends a lane with connector lines, no process box) |
| `pagebreak <name>` | Start a new, independent page (sheet). Top level only; `chart.html?page=N` shows page N with sheet tabs |

Non-reserved words between keywords become process node labels. A node line may end with `#id` and `.class` selectors (e.g. `charge card #charge .money`), which are stripped from the label.
