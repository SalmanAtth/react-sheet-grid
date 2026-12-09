import { describe, expect, it } from 'vitest';
import { SheetHistory } from '../src/history.js';
import type { SheetData } from '../src/types.js';

describe('SheetHistory', () => {
  it('records changes and supports undo and redo', () => {
    const history = new SheetHistory(10);
    let sheet: SheetData = {};

    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(false);

    // Make an edit
    const change = {
      coord: { row: 0, col: 0 },
      prev: { raw: '' },
      next: { raw: 'Hello' },
    };
    history.push({ changes: [change] });
    sheet = { '0,0': { raw: 'Hello' } };

    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);

    // Undo
    const undone = history.undo(sheet);
    expect(undone).toBeDefined();
    expect(undone!['0,0']).toBeUndefined();
    expect(history.canUndo).toBe(false);
    expect(history.canRedo).toBe(true);

    // Redo
    const redone = history.redo(undone!);
    expect(redone).toBeDefined();
    expect(redone!['0,0']?.raw).toBe('Hello');
    expect(history.canUndo).toBe(true);
    expect(history.canRedo).toBe(false);
  });

  it('bounds stack to maxDepth', () => {
    const history = new SheetHistory(2);
    for (let i = 0; i < 5; i++) {
      history.push({
        changes: [
          {
            coord: { row: i, col: 0 },
            prev: { raw: '' },
            next: { raw: String(i) },
          },
        ],
      });
    }

    let sheet: SheetData = {};
    const u1 = history.undo(sheet);
    expect(u1).toBeDefined();
    const u2 = history.undo(u1!);
    expect(u2).toBeDefined();
    const u3 = history.undo(u2!);
    expect(u3).toBeNull(); // Only 2 undos stored
  });
});
