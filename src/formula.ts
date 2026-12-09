import { a1ToCoord, coordToKey, parseRange, rangeToCoords } from './address.js';
import type { CellScalar, SheetData } from './types.js';

export interface EvalResult {
  value: CellScalar;
  error?: string | undefined;
}

export class FormulaEvaluator {
  private readonly sheet: SheetData;
  private readonly visiting = new Set<string>();
  private readonly cache = new Map<string, EvalResult>();

  constructor(sheet: SheetData) {
    this.sheet = sheet;
  }

  evaluateCell(key: string): EvalResult {
    if (this.cache.has(key)) {
      return this.cache.get(key)!;
    }

    if (this.visiting.has(key)) {
      return { value: null, error: '#CIRCULAR!' };
    }

    const data = this.sheet[key];
    if (!data || data.raw === '') {
      return { value: null };
    }

    const raw = data.raw.trim();
    if (!raw.startsWith('=')) {
      // Literal value
      const num = Number(raw);
      if (!Number.isNaN(num) && raw !== '') {
        const res = { value: num };
        this.cache.set(key, res);
        return res;
      }
      if (raw.toUpperCase() === 'TRUE') return { value: true };
      if (raw.toUpperCase() === 'FALSE') return { value: false };
      const res = { value: raw };
      this.cache.set(key, res);
      return res;
    }

    // Formula execution
    this.visiting.add(key);
    try {
      const expr = raw.slice(1).trim();
      const res = this.evalExpression(expr);
      this.cache.set(key, res);
      return res;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '#ERROR!';
      const res = { value: null, error: msg.startsWith('#') ? msg : '#ERROR!' };
      this.cache.set(key, res);
      return res;
    } finally {
      this.visiting.delete(key);
    }
  }

  private evalExpression(expr: string): EvalResult {
    const trimmed = expr.trim();
    if (!trimmed) return { value: '' };

    // Function call detection, e.g. SUM(A1:A5)
    const fnMatch = trimmed.match(/^([A-Za-z_]+)\((.*)\)$/s);
    if (fnMatch && fnMatch[1] && fnMatch[2] !== undefined) {
      const fnName = fnMatch[1].toUpperCase();
      const argsRaw = this.splitArgs(fnMatch[2]);
      return this.executeFunction(fnName, argsRaw);
    }

    // Simple arithmetic/comparison expression evaluation
    return this.evalArithmetic(trimmed);
  }

  private splitArgs(argsStr: string): string[] {
    const args: string[] = [];
    let depth = 0;
    let current = '';
    let inQuote = false;

    for (let i = 0; i < argsStr.length; i++) {
      const ch = argsStr[i]!;
      if (ch === '"' && argsStr[i - 1] !== '\\') {
        inQuote = !inQuote;
        current += ch;
      } else if (!inQuote && ch === '(') {
        depth++;
        current += ch;
      } else if (!inQuote && ch === ')') {
        depth--;
        current += ch;
      } else if (!inQuote && ch === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim() || args.length > 0) {
      args.push(current.trim());
    }
    return args;
  }

  private executeFunction(name: string, args: string[]): EvalResult {
    switch (name) {
      case 'SUM': {
        const nums = this.flattenNumbers(args);
        return { value: nums.reduce((acc, v) => acc + v, 0) };
      }
      case 'AVERAGE': {
        const nums = this.flattenNumbers(args);
        if (nums.length === 0) return { value: null, error: '#DIV/0!' };
        const sum = nums.reduce((acc, v) => acc + v, 0);
        return { value: sum / nums.length };
      }
      case 'COUNT': {
        const nums = this.flattenNumbers(args);
        return { value: nums.length };
      }
      case 'COUNTA': {
        const vals = this.flattenAll(args).filter((v) => v !== null && v !== '');
        return { value: vals.length };
      }
      case 'MIN': {
        const nums = this.flattenNumbers(args);
        if (nums.length === 0) return { value: 0 };
        return { value: Math.min(...nums) };
      }
      case 'MAX': {
        const nums = this.flattenNumbers(args);
        if (nums.length === 0) return { value: 0 };
        return { value: Math.max(...nums) };
      }
      case 'ABS': {
        const val = this.resolveValue(args[0] ?? '');
        if (typeof val === 'number') return { value: Math.abs(val) };
        return { value: null, error: '#VALUE!' };
      }
      case 'ROUND': {
        const val = this.resolveValue(args[0] ?? '');
        const decimals = args[1] ? Number(this.resolveValue(args[1])) : 0;
        if (typeof val !== 'number' || Number.isNaN(decimals)) return { value: null, error: '#VALUE!' };
        const factor = Math.pow(10, decimals);
        return { value: Math.round(val * factor) / factor };
      }
      case 'IF': {
        if (args.length < 2) return { value: null, error: '#N/A' };
        const cond = this.resolveValue(args[0]!);
        const isTrue = Boolean(cond && cond !== 0 && cond !== 'FALSE');
        const branch = isTrue ? args[1]! : (args[2] ?? '""');
        return { value: this.resolveValue(branch) };
      }
      case 'CONCATENATE': {
        const vals = this.flattenAll(args);
        return { value: vals.map((v) => (v === null ? '' : String(v))).join('') };
      }
      default:
        return { value: null, error: `#NAME?` };
    }
  }

  private flattenNumbers(args: string[]): number[] {
    const nums: number[] = [];
    for (const arg of args) {
      if (arg.includes(':')) {
        const range = parseRange(arg);
        if (range) {
          const coords = rangeToCoords(range);
          for (const c of coords) {
            const ev = this.evaluateCell(coordToKey(c));
            if (typeof ev.value === 'number') nums.push(ev.value);
            else if (typeof ev.value === 'string' && ev.value.trim() !== '') {
              const n = Number(ev.value);
              if (!Number.isNaN(n)) nums.push(n);
            }
          }
        }
      } else {
        const val = this.resolveValue(arg);
        if (typeof val === 'number') nums.push(val);
        else if (typeof val === 'string' && val.trim() !== '') {
          const n = Number(val);
          if (!Number.isNaN(n)) nums.push(n);
        }
      }
    }
    return nums;
  }

  private flattenAll(args: string[]): CellScalar[] {
    const vals: CellScalar[] = [];
    for (const arg of args) {
      if (arg.includes(':')) {
        const range = parseRange(arg);
        if (range) {
          for (const c of rangeToCoords(range)) {
            vals.push(this.evaluateCell(coordToKey(c)).value);
          }
        }
      } else {
        vals.push(this.resolveValue(arg));
      }
    }
    return vals;
  }

  private resolveValue(token: string): CellScalar {
    const t = token.trim();
    if (!t) return null;

    // String literal
    if (t.startsWith('"') && t.endsWith('"')) {
      return t.slice(1, -1);
    }
    // Number literal
    const n = Number(t);
    if (!Number.isNaN(n)) return n;

    // Boolean
    if (t.toUpperCase() === 'TRUE') return true;
    if (t.toUpperCase() === 'FALSE') return false;

    // Cell reference
    const coord = a1ToCoord(t);
    if (coord) {
      const res = this.evaluateCell(coordToKey(coord));
      if (res.error) throw new Error(res.error);
      return res.value;
    }

    // Nested expression
    const ev = this.evalExpression(t);
    if (ev.error) throw new Error(ev.error);
    return ev.value;
  }

  private evalArithmetic(expr: string): EvalResult {
    // Replace cell references with evaluated numbers/strings
    const resolved = expr.replace(/\b[A-Za-z]+[0-9]+\b/g, (match) => {
      const coord = a1ToCoord(match);
      if (!coord) return match;
      const res = this.evaluateCell(coordToKey(coord));
      if (res.error) throw new Error(res.error);
      if (res.value === null) return '0';
      return typeof res.value === 'string' ? JSON.stringify(res.value) : String(res.value);
    });

    try {
      // Safe mathematical expression parser
      const val = this.safeCompute(resolved);
      return { value: val };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '#VALUE!';
      return { value: null, error: msg.startsWith('#') ? msg : '#VALUE!' };
    }
  }

  private safeCompute(str: string): number | string {
    // Basic sanitization: only allow numbers, math operators, parens, quotes
    const cleaned = str.trim();
    if (/^[0-9+\-*/().\s^%]+$/.test(cleaned)) {
      // Valid math expression: replace ^ with **
      const jsExpr = cleaned.replace(/\^/g, '**');
      // eslint-disable-next-line @typescript-eslint/no-implied-eval
      const fn = new Function(`return (${jsExpr});`);
      const res = fn();
      if (typeof res === 'number') {
        if (!Number.isFinite(res)) throw new Error('#DIV/0!');
        return res;
      }
    }
    throw new Error('#VALUE!');
  }
}

/** Evaluates all cells in the sheet and returns an updated SheetData record. */
export function evaluateAllCells(sheet: SheetData): SheetData {
  const evaluator = new FormulaEvaluator(sheet);
  const next: SheetData = {};

  for (const [key, cell] of Object.entries(sheet)) {
    const res = evaluator.evaluateCell(key);
    next[key] = {
      raw: cell.raw,
      computed: res.value,
      error: res.error,
    };
  }
  return next;
}
