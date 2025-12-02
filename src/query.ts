import type { NaiteTrace, ComparisonOperator } from './types.js';
import { get } from './utils.js';

/**
 * Query builder for filtering and retrieving Naite traces
 * Supports method chaining for complex queries
 */
export class NaiteQuery {
  constructor(private traces: NaiteTrace[]) {}

  /**
   * Filter traces by file name
   * @param fileName - File name to match (e.g., "syncer.test.ts")
   *
   * @example
   * Naite.get('key').fromFile('syncer.test.ts')
   */
  fromFile(fileName: string): NaiteQuery {
    const filtered = this.traces.filter((t) =>
      t.stack.some((frame) => frame.filePath.endsWith(`/${fileName}`))
    );
    return new NaiteQuery(filtered);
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
  ): NaiteQuery {
    const filtered = this.traces.filter((t) => {
      if (options.from === 'direct') {
        return t.stack[0]?.functionName?.includes(funcName);
      }
      if (options.from === 'indirect') {
        return t.stack.slice(1).some((f) => f.functionName?.includes(funcName));
      }
      return t.stack.some((f) => f.functionName?.includes(funcName));
    });
    return new NaiteQuery(filtered);
  }

  /**
   * Filter traces by data field comparison
   * @param path - Dot notation path to the field (e.g., "data.userId")
   * @param operator - Comparison operator or 'includes'
   * @param value - Value to compare against
   *
   * @example
   * Naite.get('user').where('data.userId', '=', 123)
   * Naite.get('query').where('data.length', '>', 10)
   * Naite.get('log').where('data.message', 'includes', 'error')
   */
  where(
    path: string,
    operator: ComparisonOperator | 'includes',
    value: unknown
  ): NaiteQuery {
    const filtered = this.traces.filter((trace) => {
      const actual = get(trace, path);

      switch (operator) {
        case '>':
          return (actual as number) > (value as number);
        case '<':
          return (actual as number) < (value as number);
        case '>=':
          return (actual as number) >= (value as number);
        case '<=':
          return (actual as number) <= (value as number);
        case '=':
          return actual === value;
        case '!=':
          return actual !== value;
        case 'includes':
          return typeof actual === 'string' && actual.includes(value as string);
        default:
          return false;
      }
    });
    return new NaiteQuery(filtered);
  }

  /**
   * Get all data values as an array
   *
   * @example
   * Naite.get('key').result() // [value1, value2, value3]
   */
  result(): unknown[] {
    return this.traces.map((t) => t.data);
  }

  /**
   * Get the first data value
   *
   * @example
   * Naite.get('key').first() // value1
   */
  first(): unknown | undefined {
    return this.traces[0]?.data;
  }

  /**
   * Get the last data value
   *
   * @example
   * Naite.get('key').last() // valueN
   */
  last(): unknown | undefined {
    return this.traces[this.traces.length - 1]?.data;
  }

  /**
   * Get the nth data value (0-indexed)
   *
   * @example
   * Naite.get('key').at(2) // value3
   */
  at(index: number): unknown | undefined {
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
