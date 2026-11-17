import type {
  NaiteData,
  NaiteEventRegistry,
  NaiteTrace,
  NaiteStore,
  SerializedTrace,
} from './types.js';
import { getContext, createStore } from './context.js';
import { extractCallStack, isSerializable, matchesPattern } from './utils.js';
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
  t<Value extends NaiteData>(name: string, value: Value): void {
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
   *
   * Keys registered in NaiteEventRegistry return a typed NaiteQuery
   */
  get<Key extends keyof NaiteEventRegistry>(
    keyPattern: Key
  ): NaiteQuery<NaiteEventRegistry[Key]>;
  get(keyPattern: string): NaiteQuery;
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
  getAll(): Record<string, NaiteData[]> {
    const store = getContext();
    if (!store) {
      return {};
    }

    const result: Record<string, NaiteData[]> = {};
    for (const [key, traces] of store.entries()) {
      result[key] = traces.map((t: NaiteTrace) => t.data);
    }
    return result;
  }

  /**
   * Export all traces in a serializable form
   * Intended for passing traces across process/thread boundaries
   * (e.g. vitest task.meta → reporter). Naite.t() accepts any value, so
   * non-serializable values are reported with a warning and coerced via JSON.
   *
   * @example
   * Naite.getAllTraces()
   * // [{ key: 'step', value: 'start', filePath: '/.../a.ts', lineNumber: 10, at: '2025-...' }]
   */
  getAllTraces(): SerializedTrace[] {
    const store = getContext();
    if (!store) {
      return [];
    }

    const traces = Array.from(store.values()).flat();

    for (const trace of traces) {
      const check = isSerializable(trace.data);
      if (!check.valid) {
        console.warn(
          '\n' +
            '╔════════════════════════════════════════════════════════════════╗\n' +
            '║  [Naite] Non-serializable value detected!                      ║\n' +
            '╠════════════════════════════════════════════════════════════════╣\n' +
            `║  Key: ${trace.key.padEnd(57)}║\n` +
            `║  Reason: ${(check.reason ?? 'unknown').slice(0, 54).padEnd(54)}║\n` +
            `║  Location: ${(trace.stack[0]?.filePath ?? 'unknown').slice(-51).padEnd(52)}║\n` +
            `║  Line: ${String(trace.stack[0]?.lineNumber ?? 0).padEnd(56)}║\n` +
            '╠════════════════════════════════════════════════════════════════╣\n' +
            '║  Naite.t() accepts any type of value. However, values will     ║\n' +
            '║  be serialized to JSON when exported via Naite.getAllTraces(). ║\n' +
            '╚════════════════════════════════════════════════════════════════╝\n'
        );
      }
    }

    return traces.map((trace) => ({
      key: trace.key,
      value: toJsonValue(trace.data),
      filePath: trace.stack[0]?.filePath ?? '',
      lineNumber: trace.stack[0]?.lineNumber ?? 0,
      at: trace.at.toISOString(),
    }));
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
}

/**
 * Singleton Naite instance
 */
export const Naite = new NaiteClass();

/**
 * Coerce a value into a JSON-compatible value
 * - null/undefined become '' (same as upstream Sonamu)
 * - bigint becomes its string form
 * - values JSON cannot represent (circular refs, symbols, functions)
 *   fall back to String(value)
 */
function toJsonValue(data: NaiteData): unknown {
  try {
    const json = JSON.stringify(data ?? '', (_key, v: unknown) =>
      typeof v === 'bigint' ? v.toString() : v
    );
    return json === undefined ? String(data) : JSON.parse(json);
  } catch {
    return String(data);
  }
}
