import { coordToKey } from './address.js';
import type { HistoryEntry, SheetData } from './types.js';

export class SheetHistory {
  private readonly undoStack: HistoryEntry[] = [];
  private readonly redoStack: HistoryEntry[] = [];
  private readonly maxDepth: number;

  constructor(maxDepth = 50) {
    this.maxDepth = maxDepth;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  push(entry: HistoryEntry): void {
    if (entry.changes.length === 0) return;
    this.undoStack.push(entry);
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0; // Clear redo history on new action
  }

  undo(sheet: SheetData): SheetData | null {
    const entry = this.undoStack.pop();
    if (!entry) return null;

    const next: SheetData = { ...sheet };
    for (const change of entry.changes) {
      const key = coordToKey(change.coord);
      if (!change.prev.raw && !change.prev.computed) {
        delete next[key];
      } else {
        next[key] = change.prev;
      }
    }
    this.redoStack.push(entry);
    return next;
  }

  redo(sheet: SheetData): SheetData | null {
    const entry = this.redoStack.pop();
    if (!entry) return null;

    const next: SheetData = { ...sheet };
    for (const change of entry.changes) {
      const key = coordToKey(change.coord);
      if (!change.next.raw && !change.next.computed) {
        delete next[key];
      } else {
        next[key] = change.next;
      }
    }
    this.undoStack.push(entry);
    return next;
  }

  clear(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}
