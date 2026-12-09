import type { CellCoord, CellRange } from './types.js';

/** Converts 0-based column index to letter label (0 -> 'A', 25 -> 'Z', 26 -> 'AA'). */
export function colIndexToLabel(col: number): string {
  let label = '';
  let curr = col;
  while (curr >= 0) {
    label = String.fromCharCode((curr % 26) + 65) + label;
    curr = Math.floor(curr / 26) - 1;
  }
  return label;
}

/** Converts column letter label to 0-based index ('A' -> 0, 'Z' -> 25, 'AA' -> 26). */
export function colLabelToIndex(label: string): number {
  const upper = label.toUpperCase();
  let index = 0;
  for (let i = 0; i < upper.length; i++) {
    index = index * 26 + (upper.charCodeAt(i) - 64);
  }
  return index - 1;
}

/** Key used in the flat SheetData record, e.g. "0,1". */
export function coordToKey(coord: CellCoord): string {
  return `${coord.row},${coord.col}`;
}

export function keyToCoord(key: string): CellCoord {
  const [r, c] = key.split(',').map(Number);
  return { row: r ?? 0, col: c ?? 0 };
}

/** Converts { row: 0, col: 0 } to 'A1'. */
export function coordToA1(coord: CellCoord): string {
  return `${colIndexToLabel(coord.col)}${coord.row + 1}`;
}

/** Converts 'A1' or 'b2' to { row: 0, col: 0 } or { row: 1, col: 1 }. */
export function a1ToCoord(a1: string): CellCoord | null {
  const match = a1.trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
  if (!match || !match[1] || !match[2]) return null;
  const col = colLabelToIndex(match[1]);
  const row = parseInt(match[2], 10) - 1;
  if (col < 0 || row < 0) return null;
  return { row, col };
}

/** Normalizes a range so start <= end. */
export function normalizeRange(range: CellRange): CellRange {
  return {
    startRow: Math.min(range.startRow, range.endRow),
    startCol: Math.min(range.startCol, range.endCol),
    endRow: Math.max(range.startRow, range.endRow),
    endCol: Math.max(range.startCol, range.endCol),
  };
}

/** Converts 'A1:B3' to normalized CellRange. */
export function parseRange(rangeStr: string): CellRange | null {
  const parts = rangeStr.trim().split(':');
  if (parts.length === 1 && parts[0]) {
    const coord = a1ToCoord(parts[0]);
    if (!coord) return null;
    return { startRow: coord.row, startCol: coord.col, endRow: coord.row, endCol: coord.col };
  }
  if (parts.length === 2 && parts[0] && parts[1]) {
    const start = a1ToCoord(parts[0]);
    const end = a1ToCoord(parts[1]);
    if (!start || !end) return null;
    return normalizeRange({
      startRow: start.row,
      startCol: start.col,
      endRow: end.row,
      endCol: end.col,
    });
  }
  return null;
}

/** Iterates all coordinates within a range. */
export function rangeToCoords(range: CellRange): CellCoord[] {
  const norm = normalizeRange(range);
  const coords: CellCoord[] = [];
  for (let r = norm.startRow; r <= norm.endRow; r++) {
    for (let c = norm.startCol; c <= norm.endCol; c++) {
      coords.push({ row: r, col: c });
    }
  }
  return coords;
}
