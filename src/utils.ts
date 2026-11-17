import type { SerializableCheckResult, StackFrame } from './types.js';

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

/**
 * Check whether a value can be passed across worker/process boundaries
 * (structured clone / process.send), e.g. via vitest task.meta
 * Circular references are allowed (visited objects are skipped)
 *
 * @example
 * isSerializable({ a: 1, b: 'hello' }) // { valid: true }
 * isSerializable({ fn: () => {} }) // { valid: false, reason: 'Function at fn' }
 * isSerializable({ deep: { nested: Promise.resolve() } }) // { valid: false, reason: 'Promise at deep.nested' }
 */
export function isSerializable(
  value: unknown,
  path: string[] = [],
  seen: WeakSet<object> = new WeakSet()
): SerializableCheckResult {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return { valid: true };
  }

  if (typeof value === 'function') {
    return { valid: false, reason: `Function at ${formatPath(path)}` };
  }
  if (typeof value === 'symbol') {
    return { valid: false, reason: `Symbol at ${formatPath(path)}` };
  }
  if (typeof value !== 'object') {
    return { valid: false, reason: `Unknown value at ${formatPath(path)}` };
  }

  if (value instanceof Promise) {
    return { valid: false, reason: `Promise at ${formatPath(path)}` };
  }
  if (value instanceof RegExp) {
    return { valid: false, reason: `RegExp at ${formatPath(path)}` };
  }
  if (value instanceof WeakMap) {
    return { valid: false, reason: `WeakMap at ${formatPath(path)}` };
  }
  if (value instanceof WeakSet) {
    return { valid: false, reason: `WeakSet at ${formatPath(path)}` };
  }
  const WeakRefCtor = (globalThis as { WeakRef?: new (...args: never[]) => object })
    .WeakRef;
  if (WeakRefCtor && value instanceof WeakRefCtor) {
    return { valid: false, reason: `WeakRef at ${formatPath(path)}` };
  }

  // Allow circular references without infinite recursion
  if (seen.has(value)) {
    return { valid: true };
  }
  seen.add(value);

  if (
    value instanceof Date ||
    value instanceof ArrayBuffer ||
    ArrayBuffer.isView(value)
  ) {
    return { valid: true };
  }

  if (value instanceof Map) {
    let i = 0;
    for (const [k, v] of value) {
      const keyResult = isSerializable(k, [...path, `Map.key[${i}]`], seen);
      if (!keyResult.valid) return keyResult;

      const valResult = isSerializable(v, [...path, `Map.value[${i}]`], seen);
      if (!valResult.valid) return valResult;
      i++;
    }
    return { valid: true };
  }

  if (value instanceof Set) {
    let i = 0;
    for (const item of value) {
      const result = isSerializable(item, [...path, `Set[${i}]`], seen);
      if (!result.valid) return result;
      i++;
    }
    return { valid: true };
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const result = isSerializable(value[i], [...path, `[${i}]`], seen);
      if (!result.valid) return result;
    }
    return { valid: true };
  }

  // Errors are allowed, but their extra properties must be serializable
  if (value instanceof Error) {
    const entries = Object.entries(value).filter(
      ([key]) => !['name', 'message', 'stack'].includes(key)
    );
    for (const [key, nested] of entries) {
      const result = isSerializable(nested, [...path, key], seen);
      if (!result.valid) return result;
    }
    return { valid: true };
  }

  // Only plain objects (Object.prototype or null prototype) are allowed
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    const constructorName =
      (value as { constructor?: { name?: string } }).constructor?.name ??
      'Unknown';
    return {
      valid: false,
      reason: `Class instance (${constructorName}) at ${formatPath(path)}`,
    };
  }

  for (const [key, nested] of Object.entries(value)) {
    const result = isSerializable(nested, [...path, key], seen);
    if (!result.valid) return result;
  }
  return { valid: true };
}

function formatPath(path: string[]): string {
  if (path.length === 0) return '(root)';
  return path.join('.');
}
