import { describe, expect, it } from 'vitest';
import { evaluateAllCells, FormulaEvaluator } from '../src/formula.js';
import type { SheetData } from '../src/types.js';

describe('FormulaEvaluator', () => {
  it('evaluates static literals (numbers, text, boolean)', () => {
    const sheet: SheetData = {
      '0,0': { raw: '42' },
      '0,1': { raw: 'Hello World' },
      '0,2': { raw: 'TRUE' },
      '0,3': { raw: 'FALSE' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,0').value).toBe(42);
    expect(ev.evaluateCell('0,1').value).toBe('Hello World');
    expect(ev.evaluateCell('0,2').value).toBe(true);
    expect(ev.evaluateCell('0,3').value).toBe(false);
  });

  it('evaluates simple math expressions', () => {
    const sheet: SheetData = {
      '0,0': { raw: '=10 + 5' },
      '0,1': { raw: '=2 * 3 + 4' },
      '0,2': { raw: '=(10 - 2) / 4' },
      '0,3': { raw: '=2 ^ 3' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,0').value).toBe(15);
    expect(ev.evaluateCell('0,1').value).toBe(10);
    expect(ev.evaluateCell('0,2').value).toBe(2);
    expect(ev.evaluateCell('0,3').value).toBe(8);
  });

  it('evaluates cell references', () => {
    const sheet: SheetData = {
      '0,0': { raw: '10' },
      '0,1': { raw: '=A1 * 3' },
      '0,2': { raw: '=B1 + A1' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,1').value).toBe(30);
    expect(ev.evaluateCell('0,2').value).toBe(40);
  });

  it('evaluates SUM, AVERAGE, MIN, MAX, COUNT', () => {
    const sheet: SheetData = {
      '0,0': { raw: '10' }, // A1
      '1,0': { raw: '20' }, // A2
      '2,0': { raw: '30' }, // A3
      '0,1': { raw: '=SUM(A1:A3)' },
      '1,1': { raw: '=AVERAGE(A1:A3)' },
      '2,1': { raw: '=MIN(A1:A3)' },
      '3,1': { raw: '=MAX(A1:A3)' },
      '4,1': { raw: '=COUNT(A1:A3)' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,1').value).toBe(60);
    expect(ev.evaluateCell('1,1').value).toBe(20);
    expect(ev.evaluateCell('2,1').value).toBe(10);
    expect(ev.evaluateCell('3,1').value).toBe(30);
    expect(ev.evaluateCell('4,1').value).toBe(3);
  });

  it('evaluates IF conditional logic', () => {
    const sheet: SheetData = {
      '0,0': { raw: '100' },
      '0,1': { raw: '=IF(A1, "Pass", "Fail")' },
      '0,2': { raw: '=IF(0, "Yes", "No")' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,1').value).toBe('Pass');
    expect(ev.evaluateCell('0,2').value).toBe('No');
  });

  it('evaluates ROUND and ABS', () => {
    const sheet: SheetData = {
      '0,0': { raw: '=ABS(-15)' },
      '0,1': { raw: '=ROUND(3.14159, 2)' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,0').value).toBe(15);
    expect(ev.evaluateCell('0,1').value).toBe(3.14);
  });

  it('detects circular references and returns #CIRCULAR!', () => {
    const sheet: SheetData = {
      '0,0': { raw: '=B1 + 1' }, // A1
      '0,1': { raw: '=A1 + 1' }, // B1
    };
    const ev = new FormulaEvaluator(sheet);
    const resA = ev.evaluateCell('0,0');
    expect(resA.error).toBe('#CIRCULAR!');
  });

  it('catches division by zero and returns #DIV/0!', () => {
    const sheet: SheetData = {
      '0,0': { raw: '=10 / 0' },
    };
    const ev = new FormulaEvaluator(sheet);
    expect(ev.evaluateCell('0,0').error).toBe('#DIV/0!');
  });

  it('evaluates batch cells with evaluateAllCells', () => {
    const sheet: SheetData = {
      '0,0': { raw: '5' },
      '0,1': { raw: '=A1 * 2' },
    };
    const evaluated = evaluateAllCells(sheet);
    expect(evaluated['0,0']?.computed).toBe(5);
    expect(evaluated['0,1']?.computed).toBe(10);
  });
});
