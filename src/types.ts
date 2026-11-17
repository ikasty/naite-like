/**
 * Stack frame information from a call stack
 */
export interface StackFrame {
  functionName: string | null;
  filePath: string;
  lineNumber: number;
}

/**
 * Any JavaScript value can be recorded by Naite.t()
 * Serializability is checked only when exporting via Naite.getAllTraces()
 */
export type NaiteData =
  | null
  | undefined
  | bigint
  | boolean
  | number
  | object
  | string
  | symbol;

/**
 * A single trace entry created by Naite.t()
 */
export interface NaiteTrace {
  key: string;
  data: NaiteData;
  stack: StackFrame[];
  at: Date;
}

/**
 * Registry mapping trace keys to their payload types
 * Empty by default; extend it via module augmentation to get typed queries
 *
 * @example
 * declare module 'naite-like' {
 *   interface NaiteEventRegistry {
 *     'user:created': { id: number; name: string };
 *   }
 * }
 *
 * Naite.get('user:created').first().name; // typed as string
 */
export interface NaiteEventRegistry {}

/**
 * Array type returned by NaiteQuery.result()
 * Index access returns Payload (not Payload | undefined) to pair well with expect()
 */
export interface NaiteResult<Payload> extends Array<Payload> {
  0: Payload;
  1: Payload;
  [index: number]: Payload;
  find<Match extends Payload>(
    predicate: (value: Payload, index: number, values: Payload[]) => value is Match
  ): Match;
  find(
    predicate: (value: Payload, index: number, values: Payload[]) => boolean
  ): Payload;
}

/**
 * Storage type for Naite traces
 * Maps keys to arrays of traces
 */
export type NaiteStore = Map<string, NaiteTrace[]>;

/**
 * Serialized trace returned by Naite.getAllTraces()
 * Safe to pass across process/thread boundaries (e.g. vitest task.meta)
 */
export type SerializedTrace = {
  key: string;
  value: unknown;
  filePath: string;
  lineNumber: number;
  at: string;
};

/**
 * Result of isSerializable()
 */
export interface SerializableCheckResult {
  valid: boolean;
  reason?: string;
}

/**
 * Comparison operators for NaiteQuery.where()
 */
export type ComparisonOperator = '>' | '<' | '>=' | '<=' | '=' | '!=';
