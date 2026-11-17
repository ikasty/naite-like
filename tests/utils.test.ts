import { describe, it, expect } from 'vitest';
import {
  get,
  isSerializable,
  matchesPattern,
  parseStackFrame,
} from '../src/utils.js';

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

  describe('isSerializable', () => {
    it('should accept primitives and structured-cloneable objects', () => {
      expect(isSerializable(null).valid).toBe(true);
      expect(isSerializable(undefined).valid).toBe(true);
      expect(isSerializable(10n).valid).toBe(true);
      expect(
        isSerializable({
          a: 1,
          b: 'x',
          c: [true, new Date()],
          d: new Map([['k', new Set([1])]]),
          e: new Uint8Array(2),
          f: new Error('boom'),
        }).valid
      ).toBe(true);
    });

    it('should allow circular references', () => {
      const obj: Record<string, unknown> = {};
      obj.self = obj;
      expect(isSerializable(obj).valid).toBe(true);
    });

    it('should reject non-serializable values with a path', () => {
      expect(isSerializable(() => 1)).toEqual({
        valid: false,
        reason: 'Function at (root)',
      });
      expect(isSerializable({ deep: { nested: Promise.resolve() } })).toEqual({
        valid: false,
        reason: 'Promise at deep.nested',
      });
      expect(isSerializable([1, Symbol('s')])).toEqual({
        valid: false,
        reason: 'Symbol at [1]',
      });
      expect(isSerializable({ re: /a/ }).reason).toBe('RegExp at re');
      expect(isSerializable(new Map([['k', new WeakMap()]])).reason).toBe(
        'WeakMap at Map.value[0]'
      );
    });

    it('should reject class instances', () => {
      class Foo {}
      expect(isSerializable({ foo: new Foo() })).toEqual({
        valid: false,
        reason: 'Class instance (Foo) at foo',
      });
      expect(isSerializable(Object.create(null)).valid).toBe(true);
    });
  });
});
