import { describe, expect, it } from 'vitest';
import { applyTSVPaste, rangeToTSV, tsvToGrid } from '../src/clipboard.js';
import type { SheetData } from '../src/types.js';

describe('tsvToGrid', () => {
  it('parses tab-separated text into a 2D array', () => {
    const tsv = 'A\tB\tC\n1\t2\t3';
    expect(tsvToGrid(tsv)).toEqual([
      ['A', 'B', 'C'],
      ['1', '2', '3'],
    ]);
  });

  it('handles CRLF line breaks', () => {
    const tsv = 'Foo\tBar\r\nBaz\tQux';
    expect(tsvToGrid(tsv)).toEqual([
      ['Foo', 'Bar'],
      ['Baz', 'Qux'],
    ]);
  });
});

describe('rangeToTSV', () => {
  it('serializes a range of cells into TSV text', () => {
    const sheet: SheetData = {
      '0,0': { raw: '10', computed: 10 },
      '0,1': { raw: '20', computed: 20 },
      '1,0': { raw: '30', computed: 30 },
      '1,1': { raw: '40', computed: 40 },
    };
    const tsv = rangeToTSV(sheet, { startRow: 0, startCol: 0, endRow: 1, endCol: 1 });
    expect(tsv).toBe('10\t20\n30\t40');
  });
});

describe('applyTSVPaste', () => {
  it('pastes values at anchor coordinate and records changes', () => {
    const sheet: SheetData = {
      '0,0': { raw: 'original' },
    };
    const tsv = 'p1\tp2\np3\tp4';
    const { nextSheet, changes } = applyTSVPaste(sheet, { row: 0, col: 0 }, tsv);

    expect(nextSheet['0,0']?.raw).toBe('p1');
    expect(nextSheet['0,1']?.raw).toBe('p2');
    expect(nextSheet['1,0']?.raw).toBe('p3');
    expect(nextSheet['1,1']?.raw).toBe('p4');
    expect(changes).toHaveLength(4);
    expect(changes[0]?.prev.raw).toBe('original');
  });
});
