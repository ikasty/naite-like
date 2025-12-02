import { describe, it, expect } from 'vitest';
import {
  getContext,
  createStore,
  runWithContext,
  runWithExistingContext,
} from '../src/context.js';

describe('context', () => {
  describe('createStore', () => {
    it('should create an empty Map', () => {
      const store = createStore();
      expect(store).toBeInstanceOf(Map);
      expect(store.size).toBe(0);
    });
  });

  describe('getContext', () => {
    it('should return undefined outside of context', () => {
      const store = getContext();
      expect(store).toBeUndefined();
    });

    it('should return store inside runWithContext', async () => {
      await runWithContext(() => {
        const store = getContext();
        expect(store).toBeInstanceOf(Map);
      });
    });
  });

  describe('runWithContext', () => {
    it('should create and provide a new store', async () => {
      await runWithContext(() => {
        const store = getContext();
        expect(store).toBeDefined();
        expect(store?.size).toBe(0);
      });
    });

    it('should isolate contexts between runs', async () => {
      await runWithContext(() => {
        const store = getContext();
        store?.set('key1', []);
      });

      await runWithContext(() => {
        const store = getContext();
        expect(store?.has('key1')).toBe(false);
      });
    });

    it('should return function result', async () => {
      const result = await runWithContext(() => {
        return 'test-value';
      });

      expect(result).toBe('test-value');
    });

    it('should handle async functions', async () => {
      const result = await runWithContext(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'async-value';
      });

      expect(result).toBe('async-value');
    });

    it('should maintain context across async operations', async () => {
      await runWithContext(async () => {
        const store1 = getContext();
        store1?.set('key', []);

        await new Promise((resolve) => setTimeout(resolve, 10));

        const store2 = getContext();
        expect(store2).toBe(store1);
        expect(store2?.has('key')).toBe(true);
      });
    });
  });

  describe('runWithExistingContext', () => {
    it('should use provided store', async () => {
      const store = createStore();
      store.set('existing', []);

      await runWithExistingContext(store, () => {
        const contextStore = getContext();
        expect(contextStore).toBe(store);
        expect(contextStore?.has('existing')).toBe(true);
      });
    });

    it('should share store across multiple runs', async () => {
      const store = createStore();

      await runWithExistingContext(store, () => {
        store.set('key1', []);
      });

      await runWithExistingContext(store, () => {
        expect(store.has('key1')).toBe(true);
        store.set('key2', []);
      });

      expect(store.size).toBe(2);
    });
  });

  describe('context isolation', () => {
    it('should not leak context outside runWithContext', async () => {
      await runWithContext(() => {
        const store = getContext();
        expect(store).toBeDefined();
      });

      const outsideStore = getContext();
      expect(outsideStore).toBeUndefined();
    });

    it('should isolate nested contexts', async () => {
      await runWithContext(async () => {
        const outerStore = getContext();
        outerStore?.set('outer', []);

        await runWithContext(() => {
          const innerStore = getContext();
          expect(innerStore).not.toBe(outerStore);
          expect(innerStore?.has('outer')).toBe(false);
        });

        const outerStore2 = getContext();
        expect(outerStore2).toBe(outerStore);
        expect(outerStore2?.has('outer')).toBe(true);
      });
    });
  });
});
