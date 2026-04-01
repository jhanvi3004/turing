// ─────────────────────────────────────────────────────────────
// Universal Turing Machine — Pure Reducer (Fetch-Decode-Execute)
// ─────────────────────────────────────────────────────────────

import type {
  HistoryState,
  TMAction,
  TMConfig,
  TMState,
  SparseTape,
  TransitionValue,
} from './types';
import { buildTransitionLookup, transitionLookupKey } from './types';

const MAX_HISTORY = 100;

// ── Helpers ─────────────────────────────────────────────────

/** Read a symbol from the sparse tape (returns blank for unvisited cells) */
function readTape(tape: SparseTape, index: number, blank: string): string {
  return tape[index] !== undefined ? tape[index] : blank;
}

/** Write a symbol to the sparse tape (immutable — returns new object) */
function writeTape(tape: SparseTape, index: number, symbol: string): SparseTape {
  return { ...tape, [index]: symbol };
}

/** Move the head index by one step in the given direction */
function moveHead(index: number, direction: 'L' | 'R' | 'S'): number {
  switch (direction) {
    case 'L': return index - 1;
    case 'R': return index + 1;
    case 'S': return index;
  }
}

/** Initialise the tape from an input string */
function inputToTape(input: string, blank: string): SparseTape {
  const tape: SparseTape = {};
  for (let i = 0; i < input.length; i++) {
    tape[i] = input[i];
  }
  // If input is empty, leave the tape completely empty (all reads → blank)
  return tape;
}

/** Create the initial TMState from a config + input string */
export function createInitialTMState(config: TMConfig, input: string): TMState {
  return {
    tape: inputToTape(input, config.blankSymbol),
    headIndex: 0,
    currentState: config.startState,
    status: 'RUNNING',
    stepCount: 0,
  };
}

/** Create the full initial HistoryState */
export function createInitialHistoryState(
  config: TMConfig,
  input: string = ''
): HistoryState {
  return {
    current: createInitialTMState(config, input),
    config,
    history: [],
    initialInput: input,
  };
}

// ── Single Step (Fetch → Decode → Execute) ──────────────────

/**
 * Execute exactly one step of the Turing Machine.
 *
 * Fetch:   read tape[headIndex]
 * Decode:  look up δ(currentState, readSymbol)
 * Execute: write symbol, move head, transition state
 *
 * If no transition is defined → REJECT.
 * If next state ∈ acceptStates → ACCEPT.
 */
function executeStep(state: TMState, config: TMConfig): TMState {
  // Machine has already halted — no-op
  if (state.status !== 'RUNNING') return state;

  const blank = config.blankSymbol;
  const lookup = buildTransitionLookup(config.transitions);

  // ── FETCH ──
  const readSymbol = readTape(state.tape, state.headIndex, blank);

  // ── DECODE ──
  const key = transitionLookupKey(state.currentState, readSymbol);
  const transition: TransitionValue | undefined = lookup.get(key);

  if (!transition) {
    // Undefined transition → REJECT
    return {
      ...state,
      status: 'REJECTED',
      stepCount: state.stepCount + 1,
    };
  }

  // ── EXECUTE ──
  const newTape = writeTape(state.tape, state.headIndex, transition.write);
  const newHead = moveHead(state.headIndex, transition.move);
  const newState = transition.nextState;

  // Determine new status
  let newStatus: 'RUNNING' | 'ACCEPTED' | 'REJECTED' = 'RUNNING';
  if (config.acceptStates.includes(newState)) {
    newStatus = 'ACCEPTED';
  } else if (config.rejectStates.includes(newState)) {
    newStatus = 'REJECTED';
  }

  return {
    tape: newTape,
    headIndex: newHead,
    currentState: newState,
    status: newStatus,
    stepCount: state.stepCount + 1,
  };
}

// ── Reducer ─────────────────────────────────────────────────

export function tmReducer(state: HistoryState, action: TMAction): HistoryState {
  switch (action.type) {
    case 'STEP': {
      if (state.current.status !== 'RUNNING') return state;

      // Push current snapshot to history (capped)
      const newHistory = [...state.history, state.current].slice(-MAX_HISTORY);
      const nextCurrent = executeStep(state.current, state.config);

      return {
        ...state,
        current: nextCurrent,
        history: newHistory,
      };
    }

    case 'UNDO': {
      if (state.history.length === 0) return state;

      const newHistory = [...state.history];
      const previous = newHistory.pop()!;

      return {
        ...state,
        current: previous,
        history: newHistory,
      };
    }

    case 'RESET': {
      return createInitialHistoryState(state.config, state.initialInput);
    }

    case 'LOAD_CONFIG': {
      const input = action.input ?? '';
      return createInitialHistoryState(action.config, input);
    }

    case 'SET_INPUT': {
      return {
        ...state,
        current: createInitialTMState(state.config, action.input),
        history: [],
        initialInput: action.input,
      };
    }

    case 'UPDATE_TRANSITIONS': {
      const newConfig: TMConfig = {
        ...state.config,
        transitions: action.transitions,
      };
      return {
        ...state,
        config: newConfig,
      };
    }

    // RUN, PAUSE, SET_SPEED are handled by the hook (they control setInterval),
    // not the pure reducer. We return state unchanged.
    case 'RUN':
    case 'PAUSE':
    case 'SET_SPEED':
      return state;

    default:
      return state;
  }
}
