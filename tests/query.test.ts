import { describe, it, expect } from 'vitest';
import { NaiteQuery } from '../src/query.js';
import type { NaiteData, NaiteTrace } from '../src/types.js';

// Helper to create mock traces
function createTrace(
  key: string,
  data: NaiteData,
  filePath: string = '/test/file.ts',
  functionName: string | null = 'testFunc'
): NaiteTrace {
  return {
    key,
    data,
    stack: [
      {
        functionName,
        filePath,
        lineNumber: 10,
      },
    ],
    at: new Date(),
  };
}

describe('NaiteQuery', () => {
  describe('result', () => {
    it('should return all data values', () => {
      const traces = [
        createTrace('key', 'value1'),
        createTrace('key', 'value2'),
        createTrace('key', 'value3'),
      ];
      const query = new NaiteQuery(traces);

      expect(query.result()).toEqual(['value1', 'value2', 'value3']);
    });

    it('should return empty array for no traces', () => {
      const query = new NaiteQuery([]);
      expect(query.result()).toEqual([]);
    });
  });

  describe('first', () => {
    it('should return first data value', () => {
      const traces = [
        createTrace('key', 'first'),
        createTrace('key', 'second'),
      ];
      const query = new NaiteQuery(traces);

      expect(query.first()).toBe('first');
    });

    it('should return undefined for empty traces', () => {
      const query = new NaiteQuery([]);
      expect(query.first()).toBeUndefined();
    });
  });

  describe('last', () => {
    it('should return last data value', () => {
      const traces = [
        createTrace('key', 'first'),
        createTrace('key', 'second'),
        createTrace('key', 'last'),
      ];
      const query = new NaiteQuery(traces);

      expect(query.last()).toBe('last');
    });

    it('should return undefined for empty traces', () => {
      const query = new NaiteQuery([]);
      expect(query.last()).toBeUndefined();
    });
  });

  describe('at', () => {
    it('should return nth data value', () => {
      const traces = [
        createTrace('key', 'zero'),
        createTrace('key', 'one'),
        createTrace('key', 'two'),
      ];
      const query = new NaiteQuery(traces);

      expect(query.at(0)).toBe('zero');
      expect(query.at(1)).toBe('one');
      expect(query.at(2)).toBe('two');
    });

    it('should return undefined for out of bounds', () => {
      const traces = [createTrace('key', 'value')];
      const query = new NaiteQuery(traces);

      expect(query.at(10)).toBeUndefined();
      expect(query.at(-1)).toBeUndefined();
    });
  });

  describe('getTraces', () => {
    it('should return raw trace objects', () => {
      const traces = [
        createTrace('key', 'value1'),
        createTrace('key', 'value2'),
      ];
      const query = new NaiteQuery(traces);

      const result = query.getTraces();
      expect(result).toEqual(traces);
      expect(result[0]).toHaveProperty('key');
      expect(result[0]).toHaveProperty('data');
      expect(result[0]).toHaveProperty('stack');
      expect(result[0]).toHaveProperty('at');
    });
  });

  describe('fromFile', () => {
    it('should filter by file name', () => {
      const traces = [
        createTrace('key', 'value1', '/path/to/test.ts'),
        createTrace('key', 'value2', '/path/to/other.ts'),
        createTrace('key', 'value3', '/path/to/test.ts'),
      ];
      const query = new NaiteQuery(traces);

      const result = query.fromFile('test.ts').result();
      expect(result).toEqual(['value1', 'value3']);
    });

    it('should return empty for no matches', () => {
      const traces = [createTrace('key', 'value', '/path/to/test.ts')];
      const query = new NaiteQuery(traces);

      const result = query.fromFile('other.ts').result();
      expect(result).toEqual([]);
    });

    it('should handle chaining', () => {
      const traces = [
        createTrace('key', 'value1', '/path/to/test.ts'),
        createTrace('key', 'value2', '/path/to/test.ts'),
      ];
      const query = new NaiteQuery(traces);

      expect(query.fromFile('test.ts').first()).toBe('value1');
    });
  });

  describe('fromFunction', () => {
    it('should filter by function name (both)', () => {
      const traces = [
        createTrace('key', 'value1', '/test.ts', 'renderTemplate'),
        createTrace('key', 'value2', '/test.ts', 'processData'),
        createTrace('key', 'value3', '/test.ts', 'renderUser'),
      ];
      const query = new NaiteQuery(traces);

      const result = query.fromFunction('render').result();
      expect(result).toEqual(['value1', 'value3']);
    });

    it('should filter by direct calls only', () => {
      const trace1: NaiteTrace = {
        key: 'key',
        data: 'direct',
        stack: [
          { functionName: 'targetFunc', filePath: '/test.ts', lineNumber: 10 },
        ],
        at: new Date(),
      };

      const trace2: NaiteTrace = {
        key: 'key',
        data: 'indirect',
        stack: [
          { functionName: 'caller', filePath: '/test.ts', lineNumber: 5 },
          { functionName: 'targetFunc', filePath: '/test.ts', lineNumber: 10 },
        ],
        at: new Date(),
      };

      const query = new NaiteQuery([trace1, trace2]);

      const result = query.fromFunction('targetFunc', { from: 'direct' }).result();
      expect(result).toEqual(['direct']);
    });

    it('should filter by indirect calls only', () => {
      const trace1: NaiteTrace = {
        key: 'key',
        data: 'direct',
        stack: [
          { functionName: 'targetFunc', filePath: '/test.ts', lineNumber: 10 },
        ],
        at: new Date(),
      };

      const trace2: NaiteTrace = {
        key: 'key',
        data: 'indirect',
        stack: [
          { functionName: 'caller', filePath: '/test.ts', lineNumber: 5 },
          { functionName: 'targetFunc', filePath: '/test.ts', lineNumber: 10 },
        ],
        at: new Date(),
      };

      const query = new NaiteQuery([trace1, trace2]);

      const result = query.fromFunction('targetFunc', { from: 'indirect' }).result();
      expect(result).toEqual(['indirect']);
    });
  });

  describe('where', () => {
    it('should filter by equality', () => {
      const traces = [
        createTrace('key', { userId: 1 }),
        createTrace('key', { userId: 2 }),
        createTrace('key', { userId: 1 }),
      ];
      const query = new NaiteQuery(traces);

      const result = query.where('data.userId', '=', 1).result();
      expect(result).toEqual([{ userId: 1 }, { userId: 1 }]);
    });

    it('should filter by inequality', () => {
      const traces = [
        createTrace('key', { count: 5 }),
        createTrace('key', { count: 10 }),
      ];
      const query = new NaiteQuery(traces);

      const result = query.where('data.count', '!=', 5).result();
      expect(result).toEqual([{ count: 10 }]);
    });

    it('should filter by greater than', () => {
      const traces = [
        createTrace('key', { value: 5 }),
        createTrace('key', { value: 10 }),
        createTrace('key', { value: 15 }),
      ];
      const query = new NaiteQuery(traces);

      const result = query.where('data.value', '>', 10).result();
      expect(result).toEqual([{ value: 15 }]);
    });

    it('should filter by less than', () => {
      const traces = [
        createTrace('key', { value: 5 }),
        createTrace('key', { value: 10 }),
        createTrace('key', { value: 15 }),
      ];
      const query = new NaiteQuery(traces);

      const result = query.where('data.value', '<', 10).result();
      expect(result).toEqual([{ value: 5 }]);
    });

    it('should filter by includes', () => {
      const traces = [
        createTrace('key', { message: 'error occurred' }),
        createTrace('key', { message: 'success' }),
        createTrace('key', { message: 'error again' }),
      ];
      const query = new NaiteQuery(traces);

      const result = query.where('data.message', 'includes', 'error').result();
      expect(result).toEqual([
        { message: 'error occurred' },
        { message: 'error again' },
      ]);
    });

    it('should not match null/undefined with ordering operators', () => {
      const traces = [
        createTrace('key', { value: null }),
        createTrace('key', {}),
        createTrace('key', { value: 0 }),
      ];
      const query = new NaiteQuery(traces);

      // null >= 0 and null <= 0 are both true in plain JS
      expect(query.where('data.value', '>=', 0).result()).toEqual([{ value: 0 }]);
      expect(query.where('data.value', '<=', 0).result()).toEqual([{ value: 0 }]);
      expect(query.where('data.value', '<', 1).result()).toEqual([{ value: 0 }]);
    });

    it('should not match non-comparable values with ordering operators', () => {
      const traces = [
        createTrace('key', { value: [20] }),
        createTrace('key', { value: true }),
        createTrace('key', { value: 20 }),
      ];
      const query = new NaiteQuery(traces);

      expect(query.where('data.value', '>', 10).result()).toEqual([{ value: 20 }]);
    });

    it('should only match includes when both values are strings', () => {
      const traces = [
        createTrace('key', { message: 'code 123' }),
        createTrace('key', { message: ['123'] }),
      ];
      const query = new NaiteQuery(traces);

      expect(query.where('data.message', 'includes', 123).result()).toEqual([]);
      expect(query.where('data.message', 'includes', '123').result()).toEqual([
        { message: 'code 123' },
      ]);
    });

    it('should handle chaining multiple filters', () => {
      const traces = [
        createTrace('key', { count: 5, status: 'active' }, '/test.ts'),
        createTrace('key', { count: 10, status: 'active' }, '/test.ts'),
        createTrace('key', { count: 15, status: 'inactive' }, '/other.ts'),
      ];
      const query = new NaiteQuery(traces);

      const result = query
        .fromFile('test.ts')
        .where('data.count', '>', 5)
        .where('data.status', '=', 'active')
        .result();

      expect(result).toEqual([{ count: 10, status: 'active' }]);
    });
  });
});
