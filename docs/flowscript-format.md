# FlowScript file format: IDs, classes and the .flowstyle file

Status: **draft v1**, implemented in the web app (`flowscript.js`, `chart.js`, `flowstyle.js`). Applies to the web app (`chart.js`) and the agent renderer (`freeflowchart-agent/renderer/chart.js`), which must stay in sync.

## Goals

- Save charts as files that work well in git: one statement per line, so a diff shows exactly which steps changed.
- Keep layout and styling (dragged positions, manual connections, colours) out of the chart text, so moving a box never shows up as a change to the logic.
- Let nodes be named and grouped like elements in HTML/CSS: `#id` for one node, `.class` for many.
- Every existing chart stays valid. Nothing here is required.

## 1. Files

| File | Holds | Edited by |
|---|---|---|
| `name.flowscript` | The chart: the FlowScript DSL, UTF-8, LF line endings | People and AI agents |
| `name.flowstyle` | Layout, connections and styles, in a CSS subset (section 3) | The app writes positions and connections when the user saves; people write styles |

- The style file is optional. Without it, the chart is drawn with the automatic layout.
- Tools find it by replacing `.flowscript` with `.flowstyle` in the file name.

## 2. IDs and classes in the chart

### 2.1 Syntax

A node line may end with one or more **selectors**, separated by spaces:

```
charge card #charge
retry .error
endflow payment failed #failed .error .terminal
soy patty(https://example.com) <- file(recipe.pdf) #soy
```

- `#name`: the node's **ID**. At most one per node.
- `.name`: a **class**. Any number per node.
- `name` must start with a letter, followed by letters, digits, `-` or `_`. As a regex: `[A-Za-z][A-Za-z0-9_-]*`. Names are case-sensitive.

### 2.2 Parsing rule

Before any other parsing of a node line, repeatedly remove the **last** whitespace-separated word while it fully matches `^[#.][A-Za-z][A-Za-z0-9_-]*$`. The removed words are the selectors; what remains is the line exactly as it is parsed today (label, `(url)`, `<- file(...)`).

Because the rule requires a space before the selector, a leading letter, and the very end of the line, ordinary labels are not affected:

| Line | Label | Selectors |
|---|---|---|
| `fix issue #5` | `fix issue #5` | none (`#5` starts with a digit) |
| `release v1.2` | `release v1.2` | none (no space before `.2`) |
| `see #notes here` | `see #notes here` | none (not at the end) |
| `retry .error` | `retry` | `.error` |
| `ship order #ship .happy` | `ship order` | `#ship`, `.happy` |

To keep a trailing word like `#tag` in a label, add any character after it, e.g. `price #tag.` or `price "#tag"`.

### 2.3 Which lines can carry selectors

| Line | Node that gets the selectors |
|---|---|
| Process: `label` | The process box |
| `db label` | The database cylinder |
| `if label` / `if2 label` / `while label` | The decision diamond |
| `endflow [label]` | The terminator circle. `endflow #done` gives an unlabelled circle with ID `done`. |
| `label <- file(name)` | The process box. The attached file icon gets the ID `<id>-file` automatically, if the process has an ID. |
| `then`, `else`, `endthen`, `endelse`, `endif`, `endwhile`, `endprocess`, `none`, `pagebreak`, `sequence` | None. Selectors here are ignored, with a console warning. |

A line made only of selectors, such as `#x`, is ignored with a warning.

Sequence charts are out of scope for v1.

### 2.4 Rules

- IDs are unique across the **whole file**, across all pages. If an ID repeats, the first node keeps it, later ones lose it, and a warning is logged.
- IDs and classes never change how a chart is drawn by themselves. Only the style file gives them a visual effect.
- When rendering to the DOM, selectors become `data-fs-id` and `data-fs-class` attributes. They are not used as raw HTML `id` or `class` values, to avoid clashes with the app's own CSS classes such as `process` or `seq-head`.

## 3. The style file (`.flowstyle`)

### 3.1 Example

```css
/* layout: written by the app on Save */
#check  { x: 120; y: 40 }
#charge { x: 400; y: 40 }

/* styles: written by hand */
db      { fill: #eef4ff }
.error  { fill: #fdecea; border: #d33333 }
#charge { border-width: 3 }

/* manual connections */
#charge:right -> #failed:left
```

### 3.2 Syntax

The file is a subset of CSS, UTF-8, LF line endings. It has three kinds of statement:

- **Rule**: `selector[, selector...] { property: value; ... }`. Selectors are listed in section 4.1. Properties are `x` and `y` (positions) plus the style properties in section 4.2.
- **Connection**: `#from:side -> #to:side`, one per line. `side` is `top`, `right`, `bottom` or `left`. Only manual connections are stored; automatic ones never are.
- **Comment**: `/* ... */`.

The app writes one statement per line (`#a { x: 1; y: 2 }`), so moving a node changes exactly one line in a diff. Hand-written rules may span lines; the app rewrites them onto one line when it saves. Comments, blank lines between statements and the order of statements are kept.

### 3.3 Positions

- `x` and `y` are px relative to the chart origin (the top left of the page's node area), unscaled. A value may have a `px` suffix.
- They only work in a rule with exactly one `#id` selector. Elsewhere they are ignored with a warning.
- Only nodes the user moved are listed; others use the automatic layout.
- An `x`/`y` may share a rule with style properties: `#charge { x: 400; y: 40; fill: gold }`.

### 3.4 Node references and generated IDs

Positions and connections refer to nodes by `#id` only. When the user moves or connects a node that has no ID, the app generates one from the label (`charge card` → `charge-card`; `-2`, `-3`... if taken; the node type, e.g. `endflow`, when the label has no usable letters) and appends it to the node's line in the `.flowscript` text. This is the only time the app edits the chart text. An attached file gets `<id>-file` from its node.

### 3.5 In the web app

- The input page has a "Style (.flowstyle)" box under the chart text, and an "Open" button that loads a `.flowscript` and/or `.flowstyle` file.
- On the chart page, every move or connection change is written at once to the browser session (the chart text and style), so switching page tabs or going back to the input page keeps it.
- **Undo** / **Redo** (toolbar, Ctrl/⌘+Z, Ctrl+Y or ⌘⇧Z) step through these changes, across page tabs. A run of arrow-key nudges counts as one step. Building the chart again from the input page starts a new history.
- The toolbar's **Fill** and **Text** colour buttons set `fill` / `text` in each selected node's own `#id` rule (giving the node an ID first if needed). "No fill" / "Automatic" removes the property, and a rule left empty is removed. Each use is one undo step.
- **Save** downloads `name.flowscript` and `name.flowstyle`.

### 3.6 Missing and stale references

- On load, rules and connections that point to an ID that doesn't exist anywhere in the file are skipped, with a console warning. IDs on other pages are not an error.
- On save, the app drops positions of IDs that no longer exist. Style properties are kept.

## 4. Styles

### 4.1 Selectors

| Selector | Matches |
|---|---|
| `process`, `db`, `file`, `diamond`, `endflow` | Every node of that type |
| `.class` | Every node with that class |
| `#id` | The node with that ID |

Priority follows CSS: `#id` beats `.class`, which beats the type. Among equal selectors, the later rule in the file wins. Combined or nested selectors, such as `.a.b` or `diamond .x`, aren't supported in v1.

### 4.2 Properties (allowlist)

| Property | Value |
|---|---|
| `fill` | colour (on a diamond, the only property besides `text` and `font-weight`) |
| `border` | colour |
| `border-width` | number, 0–10 (px) |
| `border-style` | `solid`, `dashed` or `dotted` |
| `text` | colour |
| `font-weight` | `normal` or `bold` |

A **colour** is `#rgb`, `#rrggbb` or one of the CSS named colours. Anything else is ignored with a warning.

## 5. Security

The style file may come from someone else's repository, and the renderer has already had a local-file disclosure bug (GHSA-5qmc-xg2g-f46x). So:

- Style values are checked against the allowlist in 4.2 and applied as individual style properties, e.g. `el.style.backgroundColor = value`. They are never concatenated into CSS text, a `style` attribute or HTML. This blocks `url(...)`, `expression(...)`, `;`-injection and similar.
- Property names outside the allowlist are ignored.
- IDs and classes are only ever set through `dataset` and `textContent`, never `innerHTML`.
- Positions must be finite numbers; others are ignored.
- The agent renderer keeps its existing request interceptor and Content Security Policy unchanged. The style file adds no new network or file access.

## 6. Compatibility

- Charts without selectors parse exactly as before, and so do charts without a style file.
- Older versions of the app reading a chart with selectors would show them as part of the label. That is acceptable for a draft; neither file carries a format version in v1.
- The agent's `render_flowchart` tool could accept the style file as an optional input in a later release. Until then, agents get the automatic layout. The agent renderer must still strip selectors from labels (section 2.2) so `#id` doesn't show up in node text, which is the right default for generated charts.

## 7. Not in v1

- Visual diff between two versions. It builds on the stable IDs defined here.
- Styling sequence charts.
- Combined selectors and more style properties.
- Syntax highlighting for editors such as VS Code.
