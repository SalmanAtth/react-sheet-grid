export interface CellCoord {
  row: number;
  col: number;
}

export interface CellRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export type CellScalar = string | number | boolean | null;

export interface CellData {
  /** The raw input string, e.g. "123" or "=SUM(A1:A5)". */
  raw: string;
  /** Evaluated output. If formula evaluation fails, error message is stored here. */
  computed?: CellScalar | undefined;
  /** Error code if evaluation failed, e.g. "#REF!", "#DIV/0!". */
  error?: string | undefined;
}

/** Map of "row,col" -> CellData */
export type SheetData = Record<string, CellData>;

export interface SelectionState {
  active: CellCoord;
  range: CellRange;
  isSelecting: boolean;
}

export interface CellChange {
  coord: CellCoord;
  prev: CellData;
  next: CellData;
}

export interface HistoryEntry {
  changes: CellChange[];
  description?: string | undefined;
}
