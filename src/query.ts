import type {
  NaiteTrace,
  NaiteData,
  NaiteResult,
  ComparisonOperator,
} from './types.js';
import { get } from './utils.js';

/**
 * Query builder for filtering and retrieving Naite traces
 * Supports method chaining for complex queries
 *
 * @typeParam Payload - Type of recorded data (inferred from NaiteEventRegistry)
 */
export class NaiteQuery<Payload extends NaiteData = NaiteData> {
  constructor(private traces: NaiteTrace[]) {}

  private isComparableValue(value: unknown): value is number | string {
    return typeof value === 'number' || typeof value === 'string';
  }

  /**
   * Filter traces by file name
   * @param fileName - File name to match (e.g., "syncer.test.ts")
   *
   * @example
   * Naite.get('key').fromFile('syncer.test.ts')
   */
  fromFile(fileName: string): NaiteQuery<Payload> {
    const filtered = this.traces.filter((t) =>
      t.stack.some((frame) => frame.filePath.endsWith(`/${fileName}`))
    );
    return new NaiteQuery<Payload>(filtered);
  }

  /**
   * Filter traces by function name
   * @param funcName - Function name to match (uses includes)
   * @param options.from - Filter scope:
   *   - 'direct': Only direct calls (stack[0])
   *   - 'indirect': Only indirect calls (stack[1+])
   *   - 'both': All calls (default)
   *
   * @example
   * Naite.get('key').fromFunction('renderTemplate')
   * Naite.get('key').fromFunction('renderTemplate', { from: 'direct' })
   */
  fromFunction(
    funcName: string,
    options: { from: 'direct' | 'indirect' | 'both' } = { from: 'both' }
  ): NaiteQuery<Payload> {
    const filtered = this.traces.filter((t) => {
      if (options.from === 'direct') {
        return t.stack[0]?.functionName?.includes(funcName);
      }
      if (options.from === 'indirect') {
        return t.stack.slice(1).some((f) => f.functionName?.includes(funcName));
      }
      return t.stack.some((f) => f.functionName?.includes(funcName));
    });
    return new NaiteQuery<Payload>(filtered);
  }

  /**
   * Filter traces by data field comparison
   * @param path - Dot notation path to the field (e.g., "data.userId")
   * @param operator - Comparison operator or 'includes'
   * @param value - Value to compare against
   *
   * Ordering operators (>, <, >=, <=) only match when both values are
   * numbers or strings, and 'includes' only when both are strings,
   * so null/undefined fields never pass implicit coercion.
   *
   * @example
   * Naite.get('user').where('data.userId', '=', 123)
   * Naite.get('query').where('data.length', '>', 10)
   * Naite.get('log').where('data.message', 'includes', 'error')
   */
  where<Value extends NaiteData>(
    path: string,
    operator: ComparisonOperator | 'includes',
    value: Value
  ): NaiteQuery<Payload> {
    const filtered = this.traces.filter((trace) => {
      const actual = get(trace, path);

      switch (operator) {
        case '>':
          return (
            this.isComparableValue(actual) &&
            this.isComparableValue(value) &&
            actual > value
          );
        case '<':
          return (
            this.isComparableValue(actual) &&
            this.isComparableValue(value) &&
            actual < value
          );
        case '>=':
          return (
            this.isComparableValue(actual) &&
            this.isComparableValue(value) &&
            actual >= value
          );
        case '<=':
          return (
            this.isComparableValue(actual) &&
            this.isComparableValue(value) &&
            actual <= value
          );
        case '=':
          return actual === value;
        case '!=':
          return actual !== value;
        case 'includes':
          return (
            typeof actual === 'string' &&
            typeof value === 'string' &&
            actual.includes(value)
          );
        default:
          return false;
      }
    });
    return new NaiteQuery<Payload>(filtered);
  }

  /**
   * Get all data values as an array
   *
   * @example
   * Naite.get('key').result() // [value1, value2, value3]
   */
  result(): NaiteResult<Payload>;
  result(): NaiteData[] {
    return this.traces.map((t) => t.data);
  }

  /**
   * Get the first data value
   *
   * @example
   * Naite.get('key').first() // value1
   */
  first(): Payload;
  first(): NaiteData {
    return this.traces[0]?.data;
  }

  /**
   * Get the last data value
   *
   * @example
   * Naite.get('key').last() // valueN
   */
  last(): Payload;
  last(): NaiteData {
    return this.traces[this.traces.length - 1]?.data;
  }

  /**
   * Get the nth data value (0-indexed)
   *
   * @example
   * Naite.get('key').at(2) // value3
   */
  at(index: number): Payload;
  at(index: number): NaiteData {
    return this.traces[index]?.data;
  }

  /**
   * Get raw trace objects (for debugging/NaiteViewer)
   *
   * @example
   * Naite.get('key').getTraces() // [{ key, data, stack, at }, ...]
   */
  getTraces(): NaiteTrace[] {
    return this.traces;
  }
}
