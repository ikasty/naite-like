import type { NaiteTrace, NaiteStore } from './types.js';
import { getContext, createStore } from './context.js';
import { extractCallStack, matchesPattern } from './utils.js';
import { NaiteQuery } from './query.js';

/**
 * Main Naite class for trace recording and retrieval
 */
export class NaiteClass {
  /**
   * Record a trace entry
   * Only works in test environment (NODE_ENV=test)
   *
   * @param name - Trace key
   * @param value - Value to record
   *
   * @example
   * Naite.t('step', 'processing data');
   * Naite.t('userId', user.id);
   */
  t(name: string, value: unknown): void {
    // Only run in test environment
    if (process.env.NODE_ENV !== 'test') {
      return;
    }

    try {
      const store = getContext();

      if (!store) {
        return;
      }

      // Collect call stack
      const stack = extractCallStack();

      const trace: NaiteTrace = {
        key: name,
        data: value,
        stack,
        at: new Date(),
      };

      // Always manage as array
      const existing = store.get(name) ?? [];
      store.set(name, [...existing, trace]);
    } catch {
      // Context not available
    }
  }

  /**
   * Query traces by key or wildcard pattern
   * Returns NaiteQuery for method chaining
   *
   * @param keyPattern - Exact key or wildcard pattern (e.g., "syncer:*")
   *
   * @example
   * Naite.get('key').first()
   * Naite.get('syncer:*').result()
   * Naite.get('step').fromFile('test.ts').last()
   */
  get(keyPattern: string): NaiteQuery {
    const store = getContext();

    if (!store) {
      return new NaiteQuery([]);
    }

    // Exact match if no wildcard
    if (!keyPattern.includes('*')) {
      const traces = store.get(keyPattern) ?? [];
      return new NaiteQuery(traces);
    }

    // Wildcard pattern matching
    const allTraces: NaiteTrace[] = [];
    for (const [key, traces] of store.entries()) {
      if (matchesPattern(key, keyPattern)) {
        allTraces.push(...traces);
      }
    }

    return new NaiteQuery(allTraces);
  }

  /**
   * Get all traces as a plain object
   * Returns trace data (not full NaiteTrace objects)
   *
   * @example
   * Naite.getAll() // { key1: [value1, value2], key2: [value3] }
   */
  getAll(): Record<string, unknown[]> {
    const store = getContext();
    if (!store) {
      return {};
    }

    const result: Record<string, unknown[]> = {};
    for (const [key, traces] of store.entries()) {
      result[key] = traces.map((t: NaiteTrace) => t.data);
    }
    return result;
  }

  /**
   * Delete traces for a specific key
   *
   * @example
   * Naite.del('key')
   */
  del(key: string): void {
    const store = getContext();
    if (!store) {
      return;
    }
    store.delete(key);
  }

  /**
   * Create a new empty store
   * Useful for manual context management
   *
   * @example
   * const store = Naite.createStore();
   */
  createStore(): NaiteStore {
    return createStore();
  }

  /**
   * Debug log (for future logger integration)
   */
  d(message: string): void {
    console.log(`[DEBUG] ${message}`);
  }

  /**
   * Info log (for future logger integration)
   */
  i(message: string): void {
    console.log(`[INFO] ${message}`);
  }

  /**
   * Warning log (for future logger integration)
   */
  w(message: string): void {
    console.log(`[WARN] ${message}`);
  }

  /**
   * Error log (for future logger integration)
   */
  e(message: string): void {
    console.log(`[ERROR] ${message}`);
  }
}

/**
 * Singleton Naite instance
 */
export const Naite = new NaiteClass();
