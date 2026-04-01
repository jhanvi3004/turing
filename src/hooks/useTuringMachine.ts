// ─────────────────────────────────────────────────────────────
// useTuringMachine — Custom hook connecting UI to the reducer
// ─────────────────────────────────────────────────────────────

import { useReducer, useCallback, useRef, useState, useEffect } from 'react';
import { tmReducer, createInitialHistoryState } from '../engine/tmReducer';
import type { TMConfig, TransitionMap, HistoryState } from '../engine/types';
import { benchmarks } from '../data/benchmarks';

export interface UseTuringMachineReturn {
  /** Full reducer state */
  state: HistoryState;
  /** Whether the machine is auto-running */
  isRunning: boolean;
  /** Whether undo is available */
  canUndo: boolean;
  /** Simulation speed in ms per step */
  speed: number;
  /** Execute a single step */
  step: () => void;
  /** Start auto-running */
  run: () => void;
  /** Pause auto-running */
  pause: () => void;
  /** Reset to initial state */
  reset: () => void;
  /** Undo one step */
  undo: () => void;
  /** Load a new machine configuration */
  loadConfig: (config: TMConfig, input?: string) => void;
  /** Set the tape input (resets execution) */
  setInput: (input: string) => void;
  /** Update the transition function */
  updateTransitions: (transitions: TransitionMap) => void;
  /** Set simulation speed (ms per step) */
  setSpeed: (speed: number) => void;
}

export function useTuringMachine(): UseTuringMachineReturn {
  // Initialise with the first benchmark
  const defaultBenchmark = benchmarks[0];
  const [state, dispatch] = useReducer(
    tmReducer,
    createInitialHistoryState(defaultBenchmark.config, defaultBenchmark.defaultInput)
  );

  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeedState] = useState(200); // ms per step

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef(state);

  // Keep stateRef in sync so the interval callback sees the latest state
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Clear interval when machine halts
  useEffect(() => {
    if (state.current.status !== 'RUNNING' && isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsRunning(false);
    }
  }, [state.current.status, isRunning]);

  // Manage auto-run interval when speed or isRunning changes
  useEffect(() => {
    if (isRunning) {
      // Clear previous interval
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => {
        if (stateRef.current.current.status === 'RUNNING') {
          dispatch({ type: 'STEP' });
        }
      }, speed);
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, speed]);

  const step = useCallback(() => {
    if (state.current.status === 'RUNNING') {
      dispatch({ type: 'STEP' });
    }
  }, [state.current.status]);

  const run = useCallback(() => {
    if (state.current.status === 'RUNNING') {
      setIsRunning(true);
    }
  }, [state.current.status]);

  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    dispatch({ type: 'RESET' });
  }, []);

  const undo = useCallback(() => {
    setIsRunning(false);
    dispatch({ type: 'UNDO' });
  }, []);

  const loadConfig = useCallback((config: TMConfig, input?: string) => {
    setIsRunning(false);
    dispatch({ type: 'LOAD_CONFIG', config, input });
  }, []);

  const setInput = useCallback((input: string) => {
    setIsRunning(false);
    dispatch({ type: 'SET_INPUT', input });
  }, []);

  const updateTransitions = useCallback((transitions: TransitionMap) => {
    dispatch({ type: 'UPDATE_TRANSITIONS', transitions });
  }, []);

  const setSpeed = useCallback((newSpeed: number) => {
    setSpeedState(newSpeed);
  }, []);

  return {
    state,
    isRunning,
    canUndo: state.history.length > 0,
    speed,
    step,
    run,
    pause,
    reset,
    undo,
    loadConfig,
    setInput,
    updateTransitions,
    setSpeed,
  };
}
