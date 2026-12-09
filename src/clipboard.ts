import { coordToKey, normalizeRange } from './address.js';
import type { CellChange, CellCoord, CellData, CellRange, SheetData } from './types.js';

/** Converts selected cell range to standard TSV string suitable for system clipboard. */
export function rangeToTSV(sheet: SheetData, range: CellRange): string {
  const norm = normalizeRange(range);
  const rows: string[] = [];

  for (let r = norm.startRow; r <= norm.endRow; r++) {
    const cols: string[] = [];
    for (let c = norm.startCol; c <= norm.endCol; c++) {
      const key = `${r},${c}`;
      const cell = sheet[key];
      // Export evaluated or raw text
      const val = cell?.computed !== undefined && cell.computed !== null
        ? String(cell.computed)
        : cell?.raw ?? '';
      cols.push(val.replace(/\t/g, ' '));
    }
    rows.push(cols.join('\t'));
  }
  return rows.join('\n');
}

/** Parses clipboard TSV text into 2D array of string values. */
export function tsvToGrid(tsv: string): string[][] {
  const clean = tsv.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!clean.trim()) return [];
  return clean.split('\n').map((row) => row.split('\t'));
}

/** Applies pasted TSV values starting at the anchor coordinate. */
export function applyTSVPaste(
  sheet: SheetData,
  anchor: CellCoord,
  tsv: string,
): { nextSheet: SheetData; changes: CellChange[] } {
  const grid = tsvToGrid(tsv);
  if (grid.length === 0) return { nextSheet: sheet, changes: [] };

  const nextSheet: SheetData = { ...sheet };
  const changes: CellChange[] = [];

  for (let rOffset = 0; rOffset < grid.length; rOffset++) {
    const rowValues = grid[rOffset]!;
    const row = anchor.row + rOffset;
    for (let cOffset = 0; cOffset < rowValues.length; cOffset++) {
      const col = anchor.col + cOffset;
      const coord: CellCoord = { row, col };
      const key = coordToKey(coord);
      const prev: CellData = sheet[key] ?? { raw: '' };
      const nextRaw = rowValues[cOffset] ?? '';

      const nextCell: CellData = { raw: nextRaw };
      nextSheet[key] = nextCell;

      changes.push({ coord, prev, next: nextCell });
    }
  }

  return { nextSheet, changes };
}
