/**
 * Naite - Test framework that embeds test traces in production code
 * using AsyncLocalStorage
 */

// Main exports
export { Naite } from './naite.js';
export { NaiteQuery } from './query.js';

// Context management
export {
  getContext,
  createStore,
  runWithContext,
  runWithExistingContext,
} from './context.js';

// Type exports
export type {
  StackFrame,
  NaiteTrace,
  NaiteStore,
  ComparisonOperator,
} from './types.js';

// Utility exports (for advanced usage)
export {
  get,
  extractCallStack,
  parseStackFrame,
  matchesPattern,
} from './utils.js';
