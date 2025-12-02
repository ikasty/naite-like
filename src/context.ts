import { AsyncLocalStorage } from 'node:async_hooks';
import type { NaiteStore, NaiteTrace } from './types.js';

/**
 * AsyncLocalStorage instance for Naite context
 * Replaces Sonamu.getContext()
 */
const naiteContext = new AsyncLocalStorage<NaiteStore>();

/**
 * Get the current Naite store from AsyncLocalStorage
 * Returns undefined if not within a Naite context
 */
export function getContext(): NaiteStore | undefined {
  return naiteContext.getStore();
}

/**
 * Create a new empty Naite store
 */
export function createStore(): NaiteStore {
  return new Map<string, NaiteTrace[]>();
}

/**
 * Run a function within a Naite context
 * Creates a new store and makes it available via getContext()
 *
 * @example
 * await runWithContext(async () => {
 *   Naite.t('key', 'value');
 *   expect(Naite.get('key').first()).toBe('value');
 * });
 */
export async function runWithContext<T>(
  fn: () => T | Promise<T>
): Promise<T> {
  const store = createStore();
  return naiteContext.run(store, fn);
}

/**
 * Run a function within a Naite context with an existing store
 * Useful for sharing context across multiple operations
 *
 * @example
 * const store = createStore();
 * await runWithExistingContext(store, async () => {
 *   Naite.t('key', 'value');
 * });
 */
export async function runWithExistingContext<T>(
  store: NaiteStore,
  fn: () => T | Promise<T>
): Promise<T> {
  return naiteContext.run(store, fn);
}
