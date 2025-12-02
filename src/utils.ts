import type { StackFrame } from './types.js';

/**
 * Get nested property value from object using dot notation
 * Replaces radashi's get() function
 *
 * @example
 * get({ a: { b: { c: 1 } } }, 'a.b.c') // returns 1
 */
export function get(obj: unknown, path: string): unknown {
  if (!obj || typeof obj !== 'object') {
    return undefined;
  }

  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (!current || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }

  return current;
}

/**
 * Parse a single stack frame line into structured data
 * Handles two formats:
 * - "at FunctionName (filePath:lineNumber:columnNumber)"
 * - "at filePath:lineNumber:columnNumber" (anonymous)
 */
export function parseStackFrame(line: string): StackFrame | null {
  // Pattern 1: "at FunctionName (filePath:lineNumber:columnNumber)"
  const matchWithFunc = line.match(/at\s+(.+?)\s+\((.+?):(\d+):\d+\)/);
  if (matchWithFunc) {
    const functionName = matchWithFunc[1];
    const filePath = matchWithFunc[2];
    const lineNumberStr = matchWithFunc[3];

    // If filePath contains ":" (e.g., "node:internal/...")
    if (filePath.includes(':')) {
      return { functionName, filePath, lineNumber: 0 };
    }

    return {
      functionName,
      filePath,
      lineNumber: Number.parseInt(lineNumberStr, 10),
    };
  }

  // Pattern 2: "at filePath:lineNumber:columnNumber" (no function name)
  const matchNoFunc = line.match(/at\s+(.+?):(\d+):\d+$/);
  if (matchNoFunc) {
    const filePath = matchNoFunc[1];
    const lineNumberStr = matchNoFunc[2];

    return {
      functionName: null,
      filePath,
      lineNumber: Number.parseInt(lineNumberStr, 10),
    };
  }

  return null;
}

/**
 * Extract call stack from current execution context
 * - Excludes extractCallStack itself and Naite.t
 * - Stops at runWithContext/runWithMockContext
 * - Includes node: internal paths with lineNumber 0
 */
export function extractCallStack(): StackFrame[] {
  const stack = new Error().stack;
  if (!stack) return [];

  const lines = stack.split('\n');

  // Call stack structure:
  // [0]: "Error"
  // [1]: "at extractCallStack"
  // [2]: "at Naite.t"
  // [3]: actual call location starts here
  const frames = lines
    .slice(3)
    .map(parseStackFrame)
    .filter((frame): frame is StackFrame => frame !== null);

  // Cut at runWithContext functions
  const contextIndex = frames.findIndex(
    (f) =>
      f.functionName?.includes('runWithContext') ||
      f.functionName?.includes('runWithMockContext')
  );

  return contextIndex >= 0 ? frames.slice(0, contextIndex + 1) : frames;
}

/**
 * Match a key against a wildcard pattern
 *
 * @example
 * matchesPattern('syncer:a', 'syncer:*') // true
 * matchesPattern('syncer:a:b', 'syncer:*') // true
 * matchesPattern('syncer:renderTemplate:user', 'syncer:*:user') // true
 */
export function matchesPattern(key: string, pattern: string): boolean {
  const keyParts = key.split(':');
  const patternParts = pattern.split(':');

  // If last part is *, match prefix (any length)
  if (patternParts[patternParts.length - 1] === '*') {
    const prefixParts = patternParts.slice(0, -1);
    return prefixParts.every((part, i) => part === keyParts[i]);
  }

  // Must have same length
  if (patternParts.length !== keyParts.length) {
    return false;
  }

  // Each part must be * or exact match
  return patternParts.every((part, i) => part === '*' || part === keyParts[i]);
}
