import React, { useEffect, useRef } from 'react';
import { colIndexToLabel, coordToKey, normalizeRange } from './address.js';
import type { SheetData } from './types.js';
import { useSheet, type UseSheetOptions } from './useSheet.js';

export interface SheetGridProps extends UseSheetOptions {
  rows?: number | undefined;
  cols?: number | undefined;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  onDataChange?: ((data: SheetData) => void) | undefined;
}

export const SheetGrid: React.FC<SheetGridProps> = ({
  rows = 20,
  cols = 10,
  className,
  style,
  onDataChange,
  ...hookOptions
}) => {
  const sheet = useSheet(hookOptions);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (onDataChange) {
      onDataChange(sheet.rawSheet);
    }
  }, [sheet.rawSheet, onDataChange]);

  useEffect(() => {
    if (sheet.isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [sheet.isEditing]);

  const normRange = normalizeRange(sheet.selection.range);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (sheet.isEditing) {
      if (e.key === 'Enter') {
        e.preventDefault();
        sheet.commitEdit(sheet.editValue);
        sheet.moveActive(1, 0);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        sheet.commitEdit(sheet.editValue);
        sheet.moveActive(0, e.shiftKey ? -1 : 1);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        sheet.cancelEdit();
      }
      return;
    }

    // Normal navigation mode
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) sheet.redo();
        else sheet.undo();
        return;
      }
      if (e.key === 'y') {
        e.preventDefault();
        sheet.redo();
        return;
      }
      if (e.key === 'c') {
        e.preventDefault();
        const tsv = sheet.copySelection();
        navigator.clipboard?.writeText(tsv).catch(() => {});
        return;
      }
      if (e.key === 'v') {
        e.preventDefault();
        navigator.clipboard?.readText().then((tsv) => {
          if (tsv) sheet.pasteAtActive(tsv);
        }).catch(() => {});
        return;
      }
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        sheet.moveActive(-1, 0, e.shiftKey);
        break;
      case 'ArrowDown':
        e.preventDefault();
        sheet.moveActive(1, 0, e.shiftKey);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        sheet.moveActive(0, -1, e.shiftKey);
        break;
      case 'ArrowRight':
        e.preventDefault();
        sheet.moveActive(0, 1, e.shiftKey);
        break;
      case 'Tab':
        e.preventDefault();
        sheet.moveActive(0, e.shiftKey ? -1 : 1);
        break;
      case 'Enter':
        e.preventDefault();
        sheet.startEditing();
        break;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        sheet.clearRange();
        break;
      default:
        // Direct typing into active cell
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          sheet.startEditing(e.key);
        }
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        background: '#ffffff',
        outline: 'none',
        userSelect: 'none',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        ...style,
      }}
    >
      {/* Top Toolbar: Address box + Formula Bar + Undo/Redo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 10px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
          fontSize: 13,
        }}
      >
        <button
          type="button"
          onClick={() => sheet.undo()}
          disabled={!sheet.canUndo}
          title="Undo (Ctrl+Z)"
          style={{
            padding: '3px 8px',
            borderRadius: 4,
            border: '1px solid #cbd5e1',
            background: sheet.canUndo ? '#fff' : '#f1f5f9',
            cursor: sheet.canUndo ? 'pointer' : 'not-allowed',
            color: sheet.canUndo ? '#1e293b' : '#94a3b8',
          }}
        >
          ↶
        </button>
        <button
          type="button"
          onClick={() => sheet.redo()}
          disabled={!sheet.canRedo}
          title="Redo (Ctrl+Y)"
          style={{
            padding: '3px 8px',
            borderRadius: 4,
            border: '1px solid #cbd5e1',
            background: sheet.canRedo ? '#fff' : '#f1f5f9',
            cursor: sheet.canRedo ? 'pointer' : 'not-allowed',
            color: sheet.canRedo ? '#1e293b' : '#94a3b8',
          }}
        >
          ↷
        </button>

        {/* Cell Coordinate display */}
        <div
          style={{
            width: 48,
            fontWeight: 600,
            textAlign: 'center',
            background: '#fff',
            border: '1px solid #cbd5e1',
            borderRadius: 4,
            padding: '3px 0',
            color: '#334155',
          }}
        >
          {sheet.activeAddress}
        </div>

        <div style={{ color: '#94a3b8', fontWeight: 600 }}>fx</div>

        {/* Formula Input Box */}
        <input
          type="text"
          value={sheet.isEditing ? sheet.editValue : sheet.activeCellRaw}
          onChange={(e) => {
            if (!sheet.isEditing) sheet.startEditing(e.target.value);
            else sheet.setEditValue(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              sheet.commitEdit((e.target as HTMLInputElement).value);
              containerRef.current?.focus();
            } else if (e.key === 'Escape') {
              sheet.cancelEdit();
              containerRef.current?.focus();
            }
          }}
          placeholder="Enter a value or formula (e.g. =SUM(A1:A5))"
          style={{
            flex: 1,
            padding: '4px 8px',
            border: '1px solid #cbd5e1',
            borderRadius: 4,
            fontSize: 13,
            outline: 'none',
          }}
        />
      </div>

      {/* Spreadsheet Table Grid */}
      <div style={{ overflow: 'auto', maxHeight: 500, position: 'relative' }}>
        <table
          style={{
            borderCollapse: 'collapse',
            width: '100%',
            tableLayout: 'fixed',
            fontSize: 13,
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  width: 42,
                  minWidth: 42,
                  background: '#f1f5f9',
                  borderBottom: '1px solid #cbd5e1',
                  borderRight: '1px solid #cbd5e1',
                  position: 'sticky',
                  top: 0,
                  left: 0,
                  zIndex: 3,
                }}
              />
              {Array.from({ length: cols }, (_, c) => (
                <th
                  key={c}
                  style={{
                    width: 100,
                    minWidth: 100,
                    padding: '4px 6px',
                    background: '#f1f5f9',
                    borderBottom: '1px solid #cbd5e1',
                    borderRight: '1px solid #cbd5e1',
                    color: '#475569',
                    fontWeight: 600,
                    textAlign: 'center',
                    position: 'sticky',
                    top: 0,
                    zIndex: 2,
                  }}
                >
                  {colIndexToLabel(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, r) => (
              <tr key={r}>
                {/* Row Header */}
                <th
                  style={{
                    padding: '4px 6px',
                    background: '#f1f5f9',
                    borderBottom: '1px solid #cbd5e1',
                    borderRight: '1px solid #cbd5e1',
                    color: '#475569',
                    fontWeight: 600,
                    textAlign: 'center',
                    position: 'sticky',
                    left: 0,
                    zIndex: 1,
                  }}
                >
                  {r + 1}
                </th>

                {/* Cells */}
                {Array.from({ length: cols }, (_, c) => {
                  const coord = { row: r, col: c };
                  const key = coordToKey(coord);
                  const cell = sheet.sheet[key];
                  const isActive =
                    sheet.selection.active.row === r && sheet.selection.active.col === c;
                  const isSelected =
                    r >= normRange.startRow &&
                    r <= normRange.endRow &&
                    c >= normRange.startCol &&
                    c <= normRange.endCol;

                  const displayValue =
                    cell?.error ??
                    (cell?.computed !== undefined && cell.computed !== null
                      ? String(cell.computed)
                      : cell?.raw ?? '');

                  const hasError = Boolean(cell?.error);
                  const isNumeric = typeof cell?.computed === 'number';

                  return (
                    <td
                      key={c}
                      onClick={(e) => sheet.selectCell(coord, e.shiftKey)}
                      onDoubleClick={() => sheet.startEditing()}
                      style={{
                        padding: '4px 8px',
                        borderBottom: '1px solid #e2e8f0',
                        borderRight: '1px solid #e2e8f0',
                        background: isActive
                          ? '#eff6ff'
                          : isSelected
                            ? '#f0f9ff'
                            : '#ffffff',
                        outline: isActive ? '2px solid #2563eb' : 'none',
                        outlineOffset: -2,
                        textAlign: isNumeric ? 'right' : 'left',
                        color: hasError ? '#dc2626' : '#0f172a',
                        fontWeight: hasError ? 600 : 400,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        cursor: 'cell',
                        position: 'relative',
                      }}
                    >
                      {isActive && sheet.isEditing ? (
                        <input
                          ref={inputRef}
                          type="text"
                          value={sheet.editValue}
                          onChange={(e) => sheet.setEditValue(e.target.value)}
                          onBlur={() => sheet.commitEdit(sheet.editValue)}
                          style={{
                            width: '100%',
                            height: '100%',
                            border: 'none',
                            outline: 'none',
                            padding: 0,
                            margin: 0,
                            fontFamily: 'inherit',
                            fontSize: 'inherit',
                            background: 'transparent',
                          }}
                        />
                      ) : (
                        displayValue
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Status Bar: Count, Sum, Average */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 16,
          padding: '4px 12px',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          fontSize: 12,
          color: '#64748b',
        }}
      >
        {sheet.selectionSummary.count > 0 && (
          <div>Count: <strong style={{ color: '#1e293b' }}>{sheet.selectionSummary.count}</strong></div>
        )}
        {sheet.selectionSummary.hasNumbers && (
          <>
            <div>Average: <strong style={{ color: '#1e293b' }}>{Number(sheet.selectionSummary.average.toFixed(2))}</strong></div>
            <div>Sum: <strong style={{ color: '#1e293b' }}>{Number(sheet.selectionSummary.sum.toFixed(2))}</strong></div>
          </>
        )}
      </div>
    </div>
  );
};
