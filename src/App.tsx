// ─────────────────────────────────────────────────────────────
// App.tsx — Universal Turing Machine Simulator
// ─────────────────────────────────────────────────────────────

import { useState, useCallback, useMemo } from 'react';
import Tape from './components/features/Tape';
import TransitionTable from './components/features/TransitionTable';
import StateGraph from './components/features/StateGraph';
import { useTuringMachine } from './hooks/useTuringMachine';
import { benchmarks } from './data/benchmarks';

export default function App() {
  const {
    state,
    isRunning,
    canUndo,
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
  } = useTuringMachine();

  const [inputValue, setInputValue] = useState(benchmarks[0].defaultInput);
  const [selectedBenchmark, setSelectedBenchmark] = useState(benchmarks[0].id);

  const { current, config } = state;

  // Read the symbol under the head for transition highlighting
  const currentRead = useMemo(() => {
    const sym = current.tape[current.headIndex];
    return sym !== undefined ? sym : config.blankSymbol;
  }, [current.tape, current.headIndex, config.blankSymbol]);

  const handleBenchmarkChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const id = e.target.value;
      setSelectedBenchmark(id);
      const bench = benchmarks.find((b) => b.id === id);
      if (bench) {
        setInputValue(bench.defaultInput);
        loadConfig(bench.config, bench.defaultInput);
      }
    },
    [loadConfig]
  );

  const handleSetInput = useCallback(() => {
    setInput(inputValue);
  }, [inputValue, setInput]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleSetInput();
    },
    [handleSetInput]
  );

  // Status badge
  const statusBadge = useMemo(() => {
    switch (current.status) {
      case 'RUNNING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30">
            <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            Running
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Accepted
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/30">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            Rejected
          </span>
        );
    }
  }, [current.status]);

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-[#0a0e1a] via-[#0f1629] to-[#0a0e1a] text-slate-200 overflow-hidden">
      {/* ── Top Bar ──────────────────────────────────────── */}
      <header className="flex-shrink-0 border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-xl">
        <div className="px-6 py-3 flex items-center justify-between gap-4 flex-wrap">
          {/* Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-violet-500/25">
              TM
            </div>
            <div>
              <h1 className="text-base font-bold bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent leading-tight">
                Universal Turing Machine
              </h1>
              <p className="text-[11px] text-slate-500">{config.name}</p>
            </div>
          </div>

          {/* Status + Info */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 text-xs">
              <div className="flex flex-col items-center">
                <span className="text-slate-500 text-[10px] uppercase tracking-wider">State</span>
                <span className="font-mono text-cyan-300 font-bold">{current.currentState}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-slate-500 text-[10px] uppercase tracking-wider">Step</span>
                <span className="font-mono text-amber-300 tabular-nums font-bold">{current.stepCount}</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-slate-500 text-[10px] uppercase tracking-wider">Head</span>
                <span className="font-mono text-slate-300 tabular-nums">{current.headIndex}</span>
              </div>
            </div>
            {statusBadge}
          </div>
        </div>

        {/* ── Control Bar ──────────────────────────────── */}
        <div className="px-6 py-2 flex items-center gap-3 border-t border-slate-700/30 flex-wrap bg-slate-800/20">
          {/* Benchmark Select */}
          <select
            value={selectedBenchmark}
            onChange={handleBenchmarkChange}
            className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:border-violet-400 outline-none cursor-pointer"
            id="benchmark-select"
          >
            {benchmarks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.config.name}
              </option>
            ))}
          </select>

          {/* Divider */}
          <div className="w-px h-6 bg-slate-700/50" />

          {/* Input field */}
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] text-slate-500 uppercase tracking-wider">Input:</label>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type tape input..."
              className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-200 font-mono w-36 focus:border-violet-400 outline-none placeholder:text-slate-600"
              id="tape-input"
            />
            <button
              onClick={handleSetInput}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600 transition-colors"
              id="set-input-btn"
            >
              Set
            </button>
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-slate-700/50" />

          {/* Execution Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={step}
              disabled={current.status !== 'RUNNING'}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 border border-violet-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              id="step-btn"
            >
              ▶︎ Step
            </button>

            {isRunning ? (
              <button
                onClick={pause}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 transition-all"
                id="pause-btn"
              >
                ⏸ Pause
              </button>
            ) : (
              <button
                onClick={run}
                disabled={current.status !== 'RUNNING'}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                id="run-btn"
              >
                ▶▶ Run
              </button>
            )}

            <button
              onClick={undo}
              disabled={!canUndo}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              id="undo-btn"
            >
              ↩ Undo
            </button>

            <button
              onClick={reset}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 border border-slate-600 transition-all"
              id="reset-btn"
            >
              ⟳ Reset
            </button>
          </div>

          {/* Divider */}
          <div className="w-px h-6 bg-slate-700/50" />

          {/* Speed Slider */}
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-slate-500 uppercase tracking-wider">Speed:</label>
            <input
              type="range"
              min={20}
              max={1000}
              step={10}
              value={1020 - speed}
              onChange={(e) => setSpeed(1020 - Number(e.target.value))}
              className="w-20 h-1.5 accent-violet-500 cursor-pointer"
              id="speed-slider"
            />
            <span className="text-[11px] text-slate-500 tabular-nums w-12">{speed}ms</span>
          </div>
        </div>
      </header>

      {/* ── Tape (centred strip) ─────────────────────────── */}
      <div className="flex-shrink-0 px-6 py-5 flex justify-center border-b border-slate-700/30 bg-slate-900/30">
        <Tape
          tape={current.tape}
          headIndex={current.headIndex}
          blankSymbol={config.blankSymbol}
          status={current.status}
        />
      </div>

      {/* ── Bottom Split: State Graph + Transition Table ── */}
      <div className="flex-1 flex min-h-0">
        {/* State Graph */}
        <div className="flex-1 relative border-r border-slate-700/30" id="state-graph-panel">
          <div className="absolute top-3 left-4 z-10">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-900/70 backdrop-blur-sm px-2 py-1 rounded">
              State Diagram
            </span>
          </div>
          <StateGraph
            config={config}
            currentState={current.currentState}
            status={current.status}
          />
        </div>

        {/* Transition Table */}
        <div className="w-[480px] flex-shrink-0 bg-slate-900/40 flex flex-col overflow-hidden" id="transition-table-panel">
          <TransitionTable
            transitions={config.transitions}
            currentState={current.currentState}
            currentRead={currentRead}
            status={current.status}
            onUpdate={updateTransitions}
          />
        </div>
      </div>
    </div>
  );
}
