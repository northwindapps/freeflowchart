# FlowScript file format: IDs, classes and the meta file

Status: **draft v1**, not implemented yet. Applies to the web app (`chart.js`) and the agent renderer (`freeflowchart-agent/renderer/chart.js`), which must stay in sync.

## Goals

- Save charts as files that work well in git: one statement per line, so a diff shows exactly which steps changed.
- Keep layout and styling (dragged positions, manual connections, colours) out of the chart text, so moving a box never shows up as a change to the logic.
- Let nodes be named and grouped like elements in HTML/CSS: `#id` for one node, `.class` for many.
- Every existing chart stays valid. Nothing here is required.

## 1. Files

| File | Holds | Edited by |
|---|---|---|
| `name.flowscript` | The chart: the FlowScript DSL, UTF-8, LF line endings | People and AI agents |
| `name.flowscript.meta.json` | Layout, connections and styles (section 3) | Mostly the app, when a user drags, connects or styles something |

- The meta file is optional. Without it, the chart is drawn with the automatic layout.
- Tools look for the meta file by appending `.meta.json` to the chart's file name.
- The web app may also export both files together as one download. That is a transport format, not a third file type.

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
| `if label` / `if2 label` | The decision diamond |
| `endflow [label]` | The terminator circle. `endflow #done` gives an unlabelled circle with ID `done`. |
| `label <- file(name)` | The process box. The attached file icon gets the ID `<id>-file` automatically, if the process has an ID. |
| `then`, `else`, `endthen`, `endelse`, `endif`, `endprocess`, `none`, `pagebreak`, `sequence` | None. Selectors here are ignored, with a console warning. |

A line made only of selectors, such as `#x`, is ignored with a warning.

Sequence charts are out of scope for v1.

### 2.4 Rules

- IDs are unique across the **whole file**, across all pages. If an ID repeats, the first node keeps it, later ones lose it, and a warning is logged.
- IDs and classes never change how a chart is drawn by themselves. Only the meta file gives them a visual effect.
- When rendering to the DOM, selectors become `data-fs-id` and `data-fs-class` attributes. They are not used as raw HTML `id` or `class` values, to avoid clashes with the app's own CSS classes such as `process` or `seq-head`.

## 3. The meta file

### 3.1 Example

```json
{
  "flowscriptMeta": 1,
  "layout": {
    "#check":  { "x": 120, "y": 40 },
    "#charge": { "x": 400, "y": 40 },
    "auto:1:2:enjoy": { "x": 640, "y": 220 }
  },
  "connections": [
    { "from": "#charge", "fromSide": "right", "to": "#failed", "toSide": "left" }
  ],
  "styles": {
    "db":      { "fill": "#eef4ff" },
    ".error":  { "fill": "#fdecea", "border": "#d33333" },
    "#charge": { "border-width": 3 }
  }
}
```

### 3.2 Fields

- `flowscriptMeta` (required): the format version, currently `1`. A reader that sees a higher version should still read the fields it knows and ignore the rest.
- `layout`: node reference → position in px, relative to the page origin. Only nodes the user moved are listed; others use the automatic layout.
- `connections`: manual connections drawn by the user. `fromSide` and `toSide` are `top`, `right`, `bottom` or `left`. Automatic connections are never stored.
- `styles`: selector → style properties (section 4).

### 3.3 Node references

Layout and connections need to point at one exact node:

1. **`#id`**: preferred, and stays valid when lines are moved or edited.
2. **`auto:<page>:<n>:<label>`**: for nodes without an ID. `<page>` is the 1-based page number. `<n>` is the 1-based occurrence of this exact label on that page. `<label>` is the label after selectors are removed. Parse the key by splitting on the first three `:` only, so labels may contain colons.

`auto:` references break if steps with the same label are reordered or the label changes. For that reason, the app adds an ID to a node the first time it is dragged or connected. The ID is generated from the label, e.g. `charge card` → `#charge-card`, with `-2`, `-3` and so on added if needed. The app writes it into the `.flowscript` text. This is the only time the app edits the chart text; after it, all layout changes stay in the meta file.

### 3.4 Missing and stale references

- On load, entries that point to a node that doesn't exist are skipped, with a console warning. The chart still renders.
- On save, the app drops entries whose node no longer exists.

## 4. Styles

### 4.1 Selectors

| Selector | Matches |
|---|---|
| `process`, `db`, `file`, `diamond`, `endflow` | Every node of that type |
| `.class` | Every node with that class |
| `#id` | The node with that ID |

Priority follows CSS: `#id` beats `.class`, which beats the type. Among classes, the later entry in `styles` wins. Combined or nested selectors, such as `.a.b` or `diamond .x`, aren't supported in v1.

### 4.2 Properties (allowlist)

| Property | Value |
|---|---|
| `fill` | colour |
| `border` | colour |
| `border-width` | number, 0–10 (px) |
| `border-style` | `solid`, `dashed` or `dotted` |
| `text` | colour |
| `font-weight` | `normal` or `bold` |

A **colour** is `#rgb`, `#rrggbb` or one of the CSS named colours. Anything else is ignored with a warning.

## 5. Security

The meta file may come from someone else's repository, and the renderer has already had a local-file disclosure bug (GHSA-5qmc-xg2g-f46x). So:

- Style values are checked against the allowlist in 4.2 and applied as individual style properties, e.g. `el.style.backgroundColor = value`. They are never concatenated into CSS text, a `style` attribute or HTML. This blocks `url(...)`, `expression(...)`, `;`-injection and similar.
- Property names outside the allowlist are ignored.
- IDs and classes are only ever set through `dataset` and `textContent`, never `innerHTML`.
- Positions must be finite numbers; others are ignored.
- The agent renderer keeps its existing request interceptor and Content Security Policy unchanged. The meta file adds no new network or file access.

## 6. Compatibility

- Charts without selectors parse exactly as before, and so do charts without a meta file.
- Older versions of the app reading a chart with selectors would show them as part of the label. That is acceptable for a draft; the format version lives in the meta file, not the chart.
- The agent's `render_flowchart` tool could accept the meta file as an optional input in a later release. Until then, agents get the automatic layout, which is the right default for generated charts.

## 7. Not in v1

- Visual diff between two versions. It builds on the stable IDs defined here.
- Styling sequence charts.
- Combined selectors and more style properties.
- Syntax highlighting for editors such as VS Code.
