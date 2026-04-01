// ─────────────────────────────────────────────────────────────
// Universal Turing Machine — Core Type Definitions
// Formal model: M = (Q, Σ, Γ, δ, q₀, q_accept, q_reject)
// ─────────────────────────────────────────────────────────────

/** Head movement direction */
export type Direction = 'L' | 'R' | 'S';

/** Machine execution status */
export type HaltStatus = 'RUNNING' | 'ACCEPTED' | 'REJECTED';

// ── Transition Function δ: Q × Γ → Q × Γ × {L, R, S} ──────

/** The left-hand side of a transition rule */
export interface TransitionKey {
  state: string;
  read: string;
}

/** The right-hand side of a transition rule */
export interface TransitionValue {
  nextState: string;
  write: string;
  move: Direction;
}

/** A single complete transition rule */
export interface TransitionRule {
  key: TransitionKey;
  value: TransitionValue;
}

/** Serialisable transition-function representation */
export type TransitionMap = TransitionRule[];

// ── Sparse Tape ─────────────────────────────────────────────

/**
 * Infinite tape modelled as a sparse object.
 * Only cells that have been written to appear as keys.
 * Reading a missing key yields the blank symbol.
 */
export type SparseTape = { [index: number]: string };

// ── Machine Snapshot ────────────────────────────────────────

/** Complete instantaneous description of the TM at one point in time */
export interface TMState {
  tape: SparseTape;
  headIndex: number;
  currentState: string;
  status: HaltStatus;
  stepCount: number;
}

// ── Machine Definition (Configuration) ─────────────────────

/** Full formal specification of a Turing Machine */
export interface TMConfig {
  /** Human-readable name */
  name: string;
  /** Set of states Q */
  states: string[];
  /** Input alphabet Σ (subset of Γ, excluding blank) */
  inputAlphabet: string[];
  /** Tape alphabet Γ */
  tapeAlphabet: string[];
  /** Transition function δ */
  transitions: TransitionMap;
  /** Initial state q₀ */
  startState: string;
  /** Accepting states F ⊂ Q */
  acceptStates: string[];
  /** Rejecting states (optional explicit set) */
  rejectStates: string[];
  /** The blank symbol (default '␣') */
  blankSymbol: string;
}

// ── History-aware State (for useReducer) ────────────────────

/** Reducer state that wraps TMState with an undo history stack */
export interface HistoryState {
  current: TMState;
  config: TMConfig;
  history: TMState[];          // max 100 snapshots
  initialInput: string;        // to support RESET
}

// ── Reducer Actions ─────────────────────────────────────────

export type TMAction =
  | { type: 'STEP' }
  | { type: 'RUN' }
  | { type: 'PAUSE' }
  | { type: 'RESET' }
  | { type: 'UNDO' }
  | { type: 'LOAD_CONFIG'; config: TMConfig; input?: string }
  | { type: 'SET_INPUT'; input: string }
  | { type: 'UPDATE_TRANSITIONS'; transitions: TransitionMap }
  | { type: 'SET_SPEED'; speed: number };

// ── Utility helpers ─────────────────────────────────────────

/** Build a lookup key string for the transition map */
export function transitionLookupKey(state: string, symbol: string): string {
  return `${state}|${symbol}`;
}

/** Build a fast-lookup map from the rule list */
export function buildTransitionLookup(
  rules: TransitionMap
): Map<string, TransitionValue> {
  const map = new Map<string, TransitionValue>();
  for (const rule of rules) {
    map.set(transitionLookupKey(rule.key.state, rule.key.read), rule.value);
  }
  return map;
}
