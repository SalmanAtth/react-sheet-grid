import { describe, expect, it } from 'vitest';
import {
  a1ToCoord,
  colIndexToLabel,
  colLabelToIndex,
  coordToA1,
  normalizeRange,
  parseRange,
  rangeToCoords,
} from '../src/address.js';

describe('colIndexToLabel & colLabelToIndex', () => {
  it('converts standard single-letter columns', () => {
    expect(colIndexToLabel(0)).toBe('A');
    expect(colIndexToLabel(1)).toBe('B');
    expect(colIndexToLabel(25)).toBe('Z');

    expect(colLabelToIndex('A')).toBe(0);
    expect(colLabelToIndex('B')).toBe(1);
    expect(colLabelToIndex('Z')).toBe(25);
  });

  it('converts multi-letter columns', () => {
    expect(colIndexToLabel(26)).toBe('AA');
    expect(colIndexToLabel(27)).toBe('AB');
    expect(colIndexToLabel(51)).toBe('AZ');
    expect(colIndexToLabel(52)).toBe('BA');

    expect(colLabelToIndex('AA')).toBe(26);
    expect(colLabelToIndex('AB')).toBe(27);
    expect(colLabelToIndex('BA')).toBe(52);
  });
});

describe('coordToA1 & a1ToCoord', () => {
  it('converts coordinate to A1 representation', () => {
    expect(coordToA1({ row: 0, col: 0 })).toBe('A1');
    expect(coordToA1({ row: 9, col: 2 })).toBe('C10');
    expect(coordToA1({ row: 99, col: 26 })).toBe('AA100');
  });

  it('parses A1 representation back to coordinate', () => {
    expect(a1ToCoord('A1')).toEqual({ row: 0, col: 0 });
    expect(a1ToCoord('c10')).toEqual({ row: 9, col: 2 });
    expect(a1ToCoord('AA100')).toEqual({ row: 99, col: 26 });
    expect(a1ToCoord('invalid')).toBeNull();
    expect(a1ToCoord('10')).toBeNull();
  });
});

describe('parseRange & normalizeRange', () => {
  it('parses single cell as 1x1 range', () => {
    expect(parseRange('B3')).toEqual({
      startRow: 2,
      startCol: 1,
      endRow: 2,
      endCol: 1,
    });
  });

  it('parses rectangular range', () => {
    expect(parseRange('A1:C3')).toEqual({
      startRow: 0,
      startCol: 0,
      endRow: 2,
      endCol: 2,
    });
  });

  it('normalizes inverted ranges', () => {
    const inverted = { startRow: 5, startCol: 3, endRow: 1, endCol: 0 };
    expect(normalizeRange(inverted)).toEqual({
      startRow: 1,
      startCol: 0,
      endRow: 5,
      endCol: 3,
    });
  });

  it('generates all coordinates in range', () => {
    const coords = rangeToCoords({ startRow: 0, startCol: 0, endRow: 1, endCol: 1 });
    expect(coords).toEqual([
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 1, col: 1 },
    ]);
  });
});
