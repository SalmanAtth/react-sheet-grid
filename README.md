# react-sheet-grid

A fast, lightweight, and accessible spreadsheet data grid for React with formulas, undo/redo, clipboard TSV, and keyboard navigation.

Zero external dependencies. Works out of the box with headless hooks or styled components.

```
┌─────────────────────────────────────────────────────────────┐
│ ↶ ↷  [ A1 ] fx [ =SUM(B1:B5)                              ] │
├────┬────────────┬────────────┬────────────┬─────────────────┤
│    │     A      │     B      │     C      │        D        │
├────┼────────────┼────────────┼────────────┼─────────────────┤
│ 1  │ Revenue    │ 1500       │            │                 │
│ 2  │ Expenses   │ 800        │            │                 │
│ 3  │ Profit     │ 700        │ =B1-B2     │                 │
└────┴────────────┴────────────┴────────────┴─────────────────┘
│                                   Count: 3  Average: 1000   │
└─────────────────────────────────────────────────────────────┘
```

## Features

- ⚡ **Zero Dependencies** — built entirely with native React and TypeScript.
- 🧮 **Formula Engine** — supports `=SUM(A1:A5)`, `=AVERAGE()`, `=MIN()`, `=MAX()`, `=COUNT()`, `=ROUND()`, `=IF()`, math expressions, and circular reference detection (`#CIRCULAR!`).
- ⌨️ **Full Keyboard Navigation** — Arrow keys, Shift+Arrows selection, Enter/Tab inline editing, Delete/Backspace range clearing.
- 🔄 **Undo & Redo History** — Ctrl+Z / Ctrl+Y history stack with customizable depth.
- 📋 **Clipboard TSV** — Copy and paste directly between Excel, Google Sheets, and your app.
- 🎯 **Headless & Pre-styled** — use the `<SheetGrid />` component directly, or build your own custom UI with `useSheet()`.

## Install

```bash
npm install react-sheet-grid
```

Peer dependencies: `react >= 18.0.0`, `react-dom >= 18.0.0`.

## Quickstart

```tsx
import React from 'react';
import { SheetGrid } from 'react-sheet-grid';

export function App() {
  const initialData = {
    '0,0': { raw: 'Sales Q1' },
    '0,1': { raw: '1200' },
    '1,0': { raw: 'Sales Q2' },
    '1,1': { raw: '1850' },
    '2,0': { raw: 'Total' },
    '2,1': { raw: '=SUM(B1:B2)' },
  };

  return (
    <div style={{ padding: 24 }}>
      <h2>Financial Overview</h2>
      <SheetGrid initialData={initialData} rows={15} cols={8} />
    </div>
  );
}
```

## Headless API: `useSheet`

If you want complete control over your DOM rendering and styling:

```tsx
import { useSheet } from 'react-sheet-grid';

function CustomSpreadsheet() {
  const {
    sheet,
    activeAddress,
    activeCellRaw,
    isEditing,
    selectCell,
    startEditing,
    commitEdit,
    undo,
    redo,
    selectionSummary,
  } = useSheet({
    initialData: {
      '0,0': { raw: 'Item' },
      '0,1': { raw: 'Price' },
    },
  });

  return (
    <div>
      <div>Active: {activeAddress} | Value: {activeCellRaw}</div>
      <div>Sum: {selectionSummary.sum}</div>
      {/* Render your custom table */}
    </div>
  );
}
```

## Formula Support

Formulas start with `=`.

| Function / Operator | Example | Description |
|---|---|---|
| `+`, `-`, `*`, `/`, `^` | `=A1 * 1.15` | Arithmetic operations |
| `SUM(range)` | `=SUM(A1:A10)` | Total sum of numbers in range |
| `AVERAGE(range)` | `=AVERAGE(B1:B20)` | Arithmetic mean |
| `COUNT(range)` | `=COUNT(A1:C10)` | Count of numeric cells |
| `COUNTA(range)` | `=COUNTA(A1:C10)` | Count of non-empty cells |
| `MIN(range)` / `MAX(range)` | `=MIN(D1:D5)` | Minimum / maximum value |
| `ROUND(val, digits)` | `=ROUND(A1 * 0.08, 2)` | Rounding |
| `IF(cond, then, else)` | `=IF(A1 > 50, "Pass", "Fail")` | Conditional logic |
| `CONCATENATE(a, b)` | `=CONCATENATE(A1, " ", B1)` | String concatenation |

Errors:
- `#CIRCULAR!` — circular reference detected (e.g. `A1 = B1 + 1` and `B1 = A1 + 1`)
- `#DIV/0!` — division by zero
- `#VALUE!` — invalid mathematical operand
- `#NAME?` — unrecognized function name

## Keyboard Shortcuts

- `Arrows` — Move active cell
- `Shift + Arrows` — Expand rectangular selection
- `Enter` — Start editing, or commit edit and move down
- `Tab` / `Shift + Tab` — Commit edit and move right / left
- `Escape` — Cancel editing
- `Delete` / `Backspace` — Clear contents of selected range
- `Ctrl+Z` / `Cmd+Z` — Undo
- `Ctrl+Y` / `Cmd+Y` (or `Ctrl+Shift+Z`) — Redo
- `Ctrl+C` / `Cmd+C` — Copy TSV to clipboard
- `Ctrl+V` / `Cmd+V` — Paste TSV from clipboard

## Development

```bash
npm install
npm test          # vitest unit & integration tests
npm run typecheck # strict typescript checks
npm run build     # compiles to dist/ with .d.ts types
```

## License

MIT © Salman A
