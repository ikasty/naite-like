import { describe, it, expect } from 'vitest';
import { get, matchesPattern, parseStackFrame } from '../src/utils.js';

describe('utils', () => {
  describe('get', () => {
    it('should get nested property value', () => {
      const obj = { a: { b: { c: 123 } } };
      expect(get(obj, 'a.b.c')).toBe(123);
    });

    it('should return undefined for non-existent path', () => {
      const obj = { a: { b: 1 } };
      expect(get(obj, 'a.c.d')).toBeUndefined();
    });

    it('should return undefined for null/undefined object', () => {
      expect(get(null, 'a.b')).toBeUndefined();
      expect(get(undefined, 'a.b')).toBeUndefined();
    });

    it('should handle array access', () => {
      const obj = { data: { items: [1, 2, 3] } };
      expect(get(obj, 'data.items')).toEqual([1, 2, 3]);
    });

    it('should handle single key', () => {
      const obj = { name: 'test' };
      expect(get(obj, 'name')).toBe('test');
    });
  });

  describe('matchesPattern', () => {
    describe('exact match', () => {
      it('should match exact key', () => {
        expect(matchesPattern('foo:bar', 'foo:bar')).toBe(true);
      });

      it('should not match different key', () => {
        expect(matchesPattern('foo:bar', 'foo:baz')).toBe(false);
      });
    });

    describe('wildcard at end', () => {
      it('should match prefix with any suffix', () => {
        expect(matchesPattern('syncer:a', 'syncer:*')).toBe(true);
        expect(matchesPattern('syncer:a:b', 'syncer:*')).toBe(true);
        expect(matchesPattern('syncer:a:b:c', 'syncer:*')).toBe(true);
      });

      it('should not match different prefix', () => {
        expect(matchesPattern('other:a', 'syncer:*')).toBe(false);
      });

      it('should not match incomplete prefix', () => {
        expect(matchesPattern('sync', 'syncer:*')).toBe(false);
      });
    });

    describe('wildcard in middle', () => {
      it('should match with wildcard in middle', () => {
        expect(matchesPattern('syncer:renderTemplate:user', 'syncer:*:user')).toBe(true);
        expect(matchesPattern('syncer:any:user', 'syncer:*:user')).toBe(true);
      });

      it('should not match with different end', () => {
        expect(matchesPattern('syncer:renderTemplate:service', 'syncer:*:user')).toBe(false);
      });

      it('should not match with different length', () => {
        expect(matchesPattern('syncer:a:b:c', 'syncer:*:user')).toBe(false);
      });
    });

    describe('multiple wildcards', () => {
      it('should match with multiple wildcards', () => {
        expect(matchesPattern('a:b:c', '*:*:c')).toBe(true);
        expect(matchesPattern('x:y:z', '*:*:z')).toBe(true);
      });
    });
  });

  describe('parseStackFrame', () => {
    it('should parse frame with function name', () => {
      const line = '    at FunctionName (/path/to/file.ts:123:45)';
      const frame = parseStackFrame(line);

      expect(frame).toEqual({
        functionName: 'FunctionName',
        filePath: '/path/to/file.ts',
        lineNumber: 123,
      });
    });

    it('should parse frame without function name', () => {
      const line = '    at /path/to/file.ts:123:45';
      const frame = parseStackFrame(line);

      expect(frame).toEqual({
        functionName: null,
        filePath: '/path/to/file.ts',
        lineNumber: 123,
      });
    });

    it('should handle node internal paths', () => {
      const line = '    at Module._compile (node:internal/modules/cjs/loader:1101:14)';
      const frame = parseStackFrame(line);

      expect(frame).toEqual({
        functionName: 'Module._compile',
        filePath: 'node:internal/modules/cjs/loader',
        lineNumber: 0,
      });
    });

    it('should return null for invalid format', () => {
      const line = '    some invalid line';
      const frame = parseStackFrame(line);

      expect(frame).toBeNull();
    });
  });
});
