import { describe, it, expect, expectTypeOf, vi } from 'vitest';
import { Naite } from '../src/naite.js';
import { runWithContext } from '../src/context.js';
import type { NaiteData } from '../src/types.js';

describe('Naite', () => {
  describe('t() - trace recording', () => {
    it('should record a trace in context', async () => {
      await runWithContext(() => {
        Naite.t('testKey', 'testValue');

        const result = Naite.get('testKey').first();
        expect(result).toBe('testValue');
      });
    });

    it('should do nothing outside of context', () => {
      // Should not throw
      Naite.t('key', 'value');

      // get() returns empty query outside context
      const result = Naite.get('key').first();
      expect(result).toBeUndefined();
    });

    it('should record multiple traces with same key', async () => {
      await runWithContext(() => {
        Naite.t('key', 'value1');
        Naite.t('key', 'value2');
        Naite.t('key', 'value3');

        const result = Naite.get('key').result();
        expect(result).toEqual(['value1', 'value2', 'value3']);
      });
    });

    it('should record traces with different keys', async () => {
      await runWithContext(() => {
        Naite.t('key1', 'value1');
        Naite.t('key2', 'value2');

        expect(Naite.get('key1').first()).toBe('value1');
        expect(Naite.get('key2').first()).toBe('value2');
      });
    });

    it('should record complex data types', async () => {
      await runWithContext(() => {
        const obj = { user: { id: 123, name: 'test' } };
        const arr = [1, 2, 3];

        Naite.t('object', obj);
        Naite.t('array', arr);

        expect(Naite.get('object').first()).toEqual(obj);
        expect(Naite.get('array').first()).toEqual(arr);
      });
    });

    it('should record null and undefined', async () => {
      await runWithContext(() => {
        Naite.t('null', null);
        Naite.t('undefined', undefined);

        expect(Naite.get('null').first()).toBeNull();
        expect(Naite.get('undefined').first()).toBeUndefined();
      });
    });

    it('should include stack information', async () => {
      await runWithContext(() => {
        Naite.t('key', 'value');

        const traces = Naite.get('key').getTraces();
        expect(traces).toHaveLength(1);
        expect(traces[0].stack).toBeDefined();
        expect(traces[0].stack.length).toBeGreaterThan(0);
        expect(traces[0].stack[0]).toHaveProperty('functionName');
        expect(traces[0].stack[0]).toHaveProperty('filePath');
        expect(traces[0].stack[0]).toHaveProperty('lineNumber');
      });
    });

    it('should include timestamp', async () => {
      await runWithContext(() => {
        const before = new Date();
        Naite.t('key', 'value');
        const after = new Date();

        const traces = Naite.get('key').getTraces();
        expect(traces[0].at).toBeInstanceOf(Date);
        expect(traces[0].at.getTime()).toBeGreaterThanOrEqual(before.getTime());
        expect(traces[0].at.getTime()).toBeLessThanOrEqual(after.getTime());
      });
    });
  });

  describe('get() - querying traces', () => {
    it('should return empty query for non-existent key', async () => {
      await runWithContext(() => {
        const result = Naite.get('nonexistent').result();
        expect(result).toEqual([]);
      });
    });

    it('should support wildcard patterns', async () => {
      await runWithContext(() => {
        Naite.t('syncer:a', 'value1');
        Naite.t('syncer:b', 'value2');
        Naite.t('other:c', 'value3');

        const result = Naite.get('syncer:*').result();
        expect(result).toEqual(['value1', 'value2']);
      });
    });

    it('should support exact match when no wildcard', async () => {
      await runWithContext(() => {
        Naite.t('exact:key', 'value1');
        Naite.t('exact:key:nested', 'value2');

        const result = Naite.get('exact:key').result();
        expect(result).toEqual(['value1']);
      });
    });

    it('should return NaiteQuery for chaining', async () => {
      await runWithContext(() => {
        Naite.t('key', { count: 10 });
        Naite.t('key', { count: 20 });

        const result = Naite.get('key')
          .where('data.count', '>', 15)
          .first();

        expect(result).toEqual({ count: 20 });
      });
    });
  });

  describe('getAll()', () => {
    it('should return all traces as object', async () => {
      await runWithContext(() => {
        Naite.t('key1', 'value1');
        Naite.t('key2', 'value2');
        Naite.t('key1', 'value3');

        const result = Naite.getAll();
        expect(result).toEqual({
          key1: ['value1', 'value3'],
          key2: ['value2'],
        });
      });
    });

    it('should return empty object for no traces', async () => {
      await runWithContext(() => {
        const result = Naite.getAll();
        expect(result).toEqual({});
      });
    });

    it('should return empty object outside context', () => {
      const result = Naite.getAll();
      expect(result).toEqual({});
    });
  });

  describe('del()', () => {
    it('should delete traces for a key', async () => {
      await runWithContext(() => {
        Naite.t('key1', 'value1');
        Naite.t('key2', 'value2');

        Naite.del('key1');

        expect(Naite.get('key1').first()).toBeUndefined();
        expect(Naite.get('key2').first()).toBe('value2');
      });
    });

    it('should not throw for non-existent key', async () => {
      await runWithContext(() => {
        // Should not throw
        Naite.del('nonexistent');
      });
    });

    it('should do nothing outside context', () => {
      // Should not throw
      Naite.del('key');
    });
  });

  describe('createStore()', () => {
    it('should create a new empty store', () => {
      const store = Naite.createStore();
      expect(store).toBeInstanceOf(Map);
      expect(store.size).toBe(0);
    });
  });

  describe('integration tests', () => {
    it('should work in README example scenario', async () => {
      await runWithContext(async () => {
        // Simulate incomplete function
        function queryComplexResult() {
          Naite.t('step', 'First query generation');
          Naite.t('query1', 'SELECT * FROM users');

          Naite.t('step', 'Second query generation');
          Naite.t('query2', 'SELECT * FROM posts');

          Naite.t('step', 'Final result calculation');
          Naite.t('result', null);

          throw new Error('Not implemented');
        }

        // Test even though function throws
        try {
          queryComplexResult();
        } catch (error) {
          // Expected error
        } finally {
          // Verify execution flow
          expect(Naite.get('step').last()).toBe('Final result calculation');
          expect(Naite.get('query1').first()).toBe('SELECT * FROM users');
          expect(Naite.get('query2').first()).toBe('SELECT * FROM posts');
        }
      });
    });

    it('should maintain isolation between test runs', async () => {
      // First test
      await runWithContext(() => {
        Naite.t('key', 'value1');
        expect(Naite.get('key').first()).toBe('value1');
      });

      // Second test - should not see first test's data
      await runWithContext(() => {
        expect(Naite.get('key').first()).toBeUndefined();
        Naite.t('key', 'value2');
        expect(Naite.get('key').first()).toBe('value2');
      });
    });

    it('should work with async operations', async () => {
      await runWithContext(async () => {
        Naite.t('before', 'value1');

        await new Promise((resolve) => setTimeout(resolve, 10));

        Naite.t('after', 'value2');

        expect(Naite.get('before').first()).toBe('value1');
        expect(Naite.get('after').first()).toBe('value2');
      });
    });

    it('should handle nested function calls', async () => {
      await runWithContext(() => {
        function outer() {
          Naite.t('trace', 'outer');
          inner();
        }

        function inner() {
          Naite.t('trace', 'inner');
        }

        outer();

        const traces = Naite.get('trace').result();
        expect(traces).toEqual(['outer', 'inner']);
      });
    });
  });

  describe('removed logging methods', () => {
    it('should not expose d, i, w, e', () => {
      const naite = Naite as unknown as Record<string, unknown>;
      expect(naite.d).toBeUndefined();
      expect(naite.i).toBeUndefined();
      expect(naite.w).toBeUndefined();
      expect(naite.e).toBeUndefined();
    });
  });

  describe('getAllTraces() - serialized export', () => {
    it('should return empty array outside context', () => {
      expect(Naite.getAllTraces()).toEqual([]);
    });

    it('should export traces with location and ISO timestamp', async () => {
      await runWithContext(() => {
        Naite.t('a', { id: 1 });
        Naite.t('b', 'text');
        Naite.t('a', { id: 2 });

        const traces = Naite.getAllTraces();
        expect(traces.map((t) => [t.key, t.value])).toEqual([
          ['a', { id: 1 }],
          ['a', { id: 2 }],
          ['b', 'text'],
        ]);
        for (const trace of traces) {
          expect(trace.filePath).toMatch(/naite\.test\.ts$/);
          expect(trace.lineNumber).toBeGreaterThan(0);
          expect(new Date(trace.at).toISOString()).toBe(trace.at);
        }
      });
    });

    it('should warn and coerce non-serializable values', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        await runWithContext(() => {
          const circular: Record<string, unknown> = { name: 'loop' };
          circular.self = circular;

          Naite.t('fn', { run: () => 1, ok: true });
          Naite.t('date', new Date('2025-01-01T00:00:00.000Z'));
          Naite.t('big', 10n);
          Naite.t('sym', Symbol('s'));
          Naite.t('circular', circular);
          Naite.t('undef', undefined);

          const values = Object.fromEntries(
            Naite.getAllTraces().map((t) => [t.key, t.value])
          );
          expect(values).toEqual({
            fn: { ok: true },
            date: '2025-01-01T00:00:00.000Z',
            big: '10',
            sym: 'Symbol(s)',
            circular: '[object Object]',
            undef: '',
          });

          // fn and sym are non-serializable; circular refs are allowed
          expect(warn).toHaveBeenCalledTimes(2);
        });
      } finally {
        warn.mockRestore();
      }
    });
  });

  describe('NaiteEventRegistry - typed keys', () => {
    it('should infer payload type for registered keys', async () => {
      await runWithContext(() => {
        Naite.t('typed:user', { id: 1, name: 'kim' });

        const user = Naite.get('typed:user').first();
        expectTypeOf(user).toEqualTypeOf<{ id: number; name: string }>();
        expect(user.name).toBe('kim');

        expectTypeOf(Naite.get('untyped').first()).toEqualTypeOf<NaiteData>();
      });
    });
  });
});

declare module '../src/types.js' {
  interface NaiteEventRegistry {
    'typed:user': { id: number; name: string };
  }
}
