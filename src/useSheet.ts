import { useCallback, useMemo, useRef, useState } from 'react';
import { coordToA1, coordToKey, normalizeRange, rangeToCoords } from './address.js';
import { applyTSVPaste, rangeToTSV } from './clipboard.js';
import { evaluateAllCells } from './formula.js';
import { SheetHistory } from './history.js';
import type { CellCoord, CellData, CellRange, SelectionState, SheetData } from './types.js';

export interface UseSheetOptions {
  initialData?: SheetData | undefined;
  rowCount?: number | undefined;
  colCount?: number | undefined;
  maxHistory?: number | undefined;
}

export function useSheet(options: UseSheetOptions = {}) {
  const { initialData = {}, maxHistory = 50 } = options;

  const [rawSheet, setRawSheet] = useState<SheetData>(initialData);
  const historyRef = useRef<SheetHistory>(new SheetHistory(maxHistory));
  const [, setHistoryTick] = useState(0);

  const [selection, setSelection] = useState<SelectionState>({
    active: { row: 0, col: 0 },
    range: { startRow: 0, startCol: 0, endRow: 0, endCol: 0 },
    isSelecting: false,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  // Evaluated cells
  const evaluatedSheet = useMemo(() => {
    return evaluateAllCells(rawSheet);
  }, [rawSheet]);

  const activeKey = coordToKey(selection.active);
  const activeCellRaw = rawSheet[activeKey]?.raw ?? '';
  const activeCellData = evaluatedSheet[activeKey];
  const activeAddress = coordToA1(selection.active);

  const setCell = useCallback(
    (coord: CellCoord, raw: string) => {
      const key = coordToKey(coord);
      const prev = rawSheet[key] ?? { raw: '' };
      if (prev.raw === raw) return;

      const nextCell: CellData = { raw };
      const nextSheet: SheetData = { ...rawSheet, [key]: nextCell };

      historyRef.current.push({
        changes: [{ coord, prev, next: nextCell }],
      });
      setRawSheet(nextSheet);
      setHistoryTick((t) => t + 1);
    },
    [rawSheet],
  );

  const startEditing = useCallback(
    (initialVal?: string) => {
      setIsEditing(true);
      setEditValue(initialVal !== undefined ? initialVal : activeCellRaw);
    },
    [activeCellRaw],
  );

  const commitEdit = useCallback(
    (value: string) => {
      setIsEditing(false);
      setCell(selection.active, value);
    },
    [selection.active, setCell],
  );

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditValue('');
  }, []);

  const selectCell = useCallback((coord: CellCoord, extend = false) => {
    setSelection((prev) => {
      if (!extend) {
        return {
          active: coord,
          range: {
            startRow: coord.row,
            startCol: coord.col,
            endRow: coord.row,
            endCol: coord.col,
          },
          isSelecting: false,
        };
      }
      return {
        ...prev,
        range: {
          startRow: prev.active.row,
          startCol: prev.active.col,
          endRow: coord.row,
          endCol: coord.col,
        },
      };
    });
  }, []);

  const moveActive = useCallback((dRow: number, dCol: number, extend = false) => {
    setSelection((prev) => {
      const nextRow = Math.max(0, prev.active.row + dRow);
      const nextCol = Math.max(0, prev.active.col + dCol);
      const nextCoord = { row: nextRow, col: nextCol };

      if (!extend) {
        return {
          active: nextCoord,
          range: { startRow: nextRow, startCol: nextCol, endRow: nextRow, endCol: nextCol },
          isSelecting: false,
        };
      }
      return {
        ...prev,
        range: {
          startRow: prev.active.row,
          startCol: prev.active.col,
          endRow: Math.max(0, prev.range.endRow + dRow),
          endCol: Math.max(0, prev.range.endCol + dCol),
        },
      };
    });
  }, []);

  const clearRange = useCallback(
    (targetRange?: CellRange) => {
      const range = targetRange ?? selection.range;
      const coords = rangeToCoords(range);
      const changes = coords
        .map((coord) => {
          const key = coordToKey(coord);
          const prev = rawSheet[key] ?? { raw: '' };
          return { coord, prev, next: { raw: '' } };
        })
        .filter((c) => c.prev.raw !== '');

      if (changes.length === 0) return;

      const nextSheet: SheetData = { ...rawSheet };
      for (const ch of changes) {
        delete nextSheet[coordToKey(ch.coord)];
      }

      historyRef.current.push({ changes });
      setRawSheet(nextSheet);
      setHistoryTick((t) => t + 1);
    },
    [rawSheet, selection.range],
  );

  const copySelection = useCallback((): string => {
    return rangeToTSV(evaluatedSheet, selection.range);
  }, [evaluatedSheet, selection.range]);

  const pasteAtActive = useCallback(
    (tsv: string) => {
      const { nextSheet, changes } = applyTSVPaste(rawSheet, selection.active, tsv);
      if (changes.length === 0) return;
      historyRef.current.push({ changes });
      setRawSheet(nextSheet);
      setHistoryTick((t) => t + 1);
    },
    [rawSheet, selection.active],
  );

  const undo = useCallback(() => {
    const prev = historyRef.current.undo(rawSheet);
    if (prev) {
      setRawSheet(prev);
      setHistoryTick((t) => t + 1);
    }
  }, [rawSheet]);

  const redo = useCallback(() => {
    const next = historyRef.current.redo(rawSheet);
    if (next) {
      setRawSheet(next);
      setHistoryTick((t) => t + 1);
    }
  }, [rawSheet]);

  // Selection summary stats (SUM, AVERAGE, COUNT)
  const selectionSummary = useMemo(() => {
    const coords = rangeToCoords(normalizeRange(selection.range));
    const nums: number[] = [];
    let count = 0;

    for (const c of coords) {
      const data = evaluatedSheet[coordToKey(c)];
      if (data && data.raw !== '') {
        count++;
        if (typeof data.computed === 'number') {
          nums.push(data.computed);
        }
      }
    }
    const sum = nums.reduce((acc, v) => acc + v, 0);
    const avg = nums.length > 0 ? sum / nums.length : 0;
    return { count, sum, average: avg, hasNumbers: nums.length > 0 };
  }, [evaluatedSheet, selection.range]);

  return {
    sheet: evaluatedSheet,
    rawSheet,
    selection,
    activeAddress,
    activeCellRaw,
    activeCellData,
    isEditing,
    editValue,
    setEditValue,
    startEditing,
    commitEdit,
    cancelEdit,
    selectCell,
    moveActive,
    setCell,
    clearRange,
    copySelection,
    pasteAtActive,
    undo,
    redo,
    canUndo: historyRef.current.canUndo,
    canRedo: historyRef.current.canRedo,
    selectionSummary,
  };
}
