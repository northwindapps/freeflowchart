# FlowScript

**Type a flowchart instead of drawing it.** FlowScript turns a few lines of plain text into
a flowchart in your browser. Then you can drag the boxes, colour them, and export a PNG or PDF.
It's free, there's nothing to install, and you don't need an account.

**Try it:** <https://flowscript-fe2b2.web.app>

![The FlowScript editor: chart text and style on the left, the rendered flowchart on the right](docs/screenshot.png)

## Features

- **Text in, chart out.** One step per line. Decisions, branches, loops, database and document
  nodes, end points, and several pages (sheets) in one chart.
- **Edit beside the chart.** Change the text in the sidebar and press Ctrl/⌘+Enter to rebuild.
- **Tidy by hand.** Drag nodes, draw extra connections, set fill and text colours from the
  toolbar, and undo or redo any change.
- **Export.** Download the chart as PNG or PDF.
- **Files that work in git.** Save gives you two small text files: `name.flowscript` (the
  logic) and `name.flowstyle` (positions and colours, in a CSS subset). Moving a box never
  changes the logic file, so diffs stay clean. Open them again with **Open .flowscript / .flowstyle**.
- **Use it from AI agents.** The [`freeflowchart`](https://www.npmjs.com/package/freeflowchart)
  CLI and MCP server render the same files offline, so Claude Code, Cursor and other agents can
  draw flowcharts too.

## Quick start

1. Open <https://flowscript-fe2b2.web.app>, or open `index.html` from this repo in a browser
   (any static server works too, e.g. `npx serve .`).
2. Type a script, or start from one of the examples on the page.
3. Press **Build Chart**.

```
receive order
if in stock?
  then
    charge card
  endthen
else
    notify customer
    endflow backordered
  endelse
endif
endflow shipped
```

## Syntax

One statement per line. Indentation is only for readability. Any line that doesn't start
with a keyword becomes a process box.

### Keywords

| Keyword | Meaning |
|---|---|
| `if <question>` | Decision diamond (expects `then`, an optional `else`, then `endif`) |
| `if2 <question>` | Decision diamond with no `else`; "no" continues after `endif` |
| `then` / `endthen` | Start / end the "yes" branch |
| `else` / `endelse` | Start / end the "no" branch |
| `endif` | Close an if block |
| `while <question>` / `endwhile` | Loop: the steps between them repeat while the answer is "yes"; "no" continues after `endwhile` |
| `endflow [label]` | End of the flow (a circle), with an optional label beneath it |
| `db <name>` | Database cylinder |
| `file <name>` | Document node |
| `<step> <- file(<name>)` | Process box (or `db`) with a document attached above it |
| `none` | Spacer: an empty branch, drawn as a connector |
| `pagebreak [name]` | Start a new, independent page (sheet) |
| `endprocess` | No-op, kept for compatibility |

### Loops

```
while orders left?
  take next order
  ship order
endwhile
send report
endflow
```

`endwhile` draws the line back to the check. Loops can be nested and can contain `if` blocks;
an `endflow` inside a loop leaves it for good. When a loop ends with an `if/else`, only the `then`
side goes back to the check; the last box of the `else` side is a dead end. To send both sides
back, add a step after `endif`. Because `while` is a keyword, a step can't start
with that word (write `While` or reword it).

### Multiple flows

When every branch of an `if/else` ends in `endflow`, the next line starts a new flow below.
A plain line before it works as that flow's title:

```
Order Flow
if member?
  then
    apply discount
    endflow discount applied
  endthen
else
    regular price
    endflow no discount
  endelse
endif
Payment Flow
charge card
endflow payment done
```

### Pages (sheets)

```
pagebreak Plan A
build in-house
endflow
pagebreak Plan B
buy SaaS
endflow
```

A top-level `pagebreak` starts a new page, like a sheet in a spreadsheet. Sheet tabs at the
bottom switch pages, and PNG/PDF export saves the page on screen. To show that a flow
continues elsewhere, end it with e.g. `endflow continues on Plan B`.

### Naming and styling nodes

End a line with `#id` or `.class` (they're removed from the label), then style the nodes in
the **Style (.flowstyle)** box:

```
charge card #charge
endflow payment failed .error
```

```css
.error  { fill: #fdecea; text: #c00000 }
diamond { fill: #fff2cc }
#charge { font-weight: bold }
#charge { x: 400; y: 40 }          /* position, in px */
#charge:right -> #done:left        /* extra connection */
```

Dragging nodes and drawing connections writes these rules for you. Full spec:
[docs/flowscript-format.md](docs/flowscript-format.md).

## Chart page controls

- **Editor**: show or hide the text sidebar.
- **Move**: drag nodes. Click a node to select it.
- **Connect**: hover over a node to show its dots, then click two dots to join them.
  Right-click a line to delete it.
- **Fill / Text colour**: colour the selected nodes.
- **Undo / Redo**: Ctrl/⌘+Z and Ctrl+Y / ⌘⇧Z.
- **Zoom** slider, **PNG** and **PDF** export, and **Save** (downloads `.flowscript` + `.flowstyle`).

Prefer clicking to typing? The **Builder** page (`gui.html`) builds a script point-and-click.

Long labels are shortened with an ellipsis. Hover over a node to see the full text; exports
always show it in full.

## Development

Plain HTML, CSS and JavaScript, with no build step or dependencies. Open `index.html` in a
browser. The site is deployed from `public/` (Firebase Hosting), a copy of the app files.

## License

MIT © 2026 Yujin Yano
