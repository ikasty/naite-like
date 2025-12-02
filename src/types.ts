/**
 * Stack frame information from a call stack
 */
export interface StackFrame {
  functionName: string | null;
  filePath: string;
  lineNumber: number;
}

/**
 * A single trace entry created by Naite.t()
 */
export interface NaiteTrace {
  key: string;
  data: unknown;
  stack: StackFrame[];
  at: Date;
}

/**
 * Storage type for Naite traces
 * Maps keys to arrays of traces
 */
export type NaiteStore = Map<string, NaiteTrace[]>;

/**
 * Comparison operators for NaiteQuery.where()
 */
export type ComparisonOperator = '>' | '<' | '>=' | '<=' | '=' | '!=';
