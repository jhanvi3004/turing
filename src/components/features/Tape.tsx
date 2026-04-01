// ─────────────────────────────────────────────────────────────
// Tape.tsx — Infinite scrolling tape display
// Visually centered on the head index with smooth transitions
// ─────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import type { SparseTape } from '../../engine/types';

interface TapeProps {
  tape: SparseTape;
  headIndex: number;
  blankSymbol: string;
  status: 'RUNNING' | 'ACCEPTED' | 'REJECTED';
}

const VISIBLE_CELLS = 21; // Must be odd for centering
const HALF = Math.floor(VISIBLE_CELLS / 2);

export default function Tape({ tape, headIndex, blankSymbol, status }: TapeProps) {
  const cells = useMemo(() => {
    const result: { index: number; symbol: string }[] = [];
    for (let i = headIndex - HALF; i <= headIndex + HALF; i++) {
      result.push({
        index: i,
        symbol: tape[i] !== undefined ? tape[i] : blankSymbol,
      });
    }
    return result;
  }, [tape, headIndex, blankSymbol]);

  const headColor =
    status === 'ACCEPTED'
      ? 'from-emerald-400 to-green-500'
      : status === 'REJECTED'
        ? 'from-red-400 to-rose-500'
        : 'from-violet-400 to-cyan-400';

  const headBorder =
    status === 'ACCEPTED'
      ? 'border-emerald-400 shadow-emerald-400/50'
      : status === 'REJECTED'
        ? 'border-red-400 shadow-red-400/50'
        : 'border-violet-400 shadow-violet-400/50';

  return (
    <div className="flex flex-col items-center gap-2 w-full" id="tape-display">
      {/* Head pointer triangle */}
      <div className="relative w-full flex justify-center">
        <div
          className={`w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[14px] bg-gradient-to-r ${headColor}`}
          style={{
            borderTopColor: status === 'ACCEPTED' ? '#34d399' : status === 'REJECTED' ? '#f87171' : '#a78bfa',
          }}
        />
      </div>

      {/* Tape cells */}
      <div className="flex items-center gap-0 overflow-hidden">
        {cells.map(({ index, symbol }) => {
          const isHead = index === headIndex;
          return (
            <div
              key={index}
              className={`
                relative flex flex-col items-center transition-all duration-300 ease-out
                ${isHead ? 'z-10 scale-110' : 'z-0'}
              `}
            >
              {/* Cell */}
              <div
                className={`
                  w-12 h-14 flex items-center justify-center font-mono text-lg font-bold
                  border transition-all duration-300
                  ${isHead
                    ? `border-2 ${headBorder} shadow-lg bg-slate-800/90 text-white`
                    : 'border-slate-600/50 bg-slate-800/40 text-slate-300 hover:bg-slate-700/50'
                  }
                  ${index === headIndex - HALF ? 'rounded-l-lg' : ''}
                  ${index === headIndex + HALF ? 'rounded-r-lg' : ''}
                  backdrop-blur-sm
                `}
              >
                <span className={`transition-all duration-200 ${symbol === blankSymbol ? 'opacity-30 text-sm' : ''}`}>
                  {symbol}
                </span>
              </div>

              {/* Index label */}
              <span
                className={`
                  text-[10px] mt-1 font-mono tabular-nums
                  ${isHead ? 'text-violet-300 font-semibold' : 'text-slate-500'}
                `}
              >
                {index}
              </span>
            </div>
          );
        })}
      </div>

      {/* Left/right fade indicators */}
      <div className="relative w-full flex justify-center -mt-[52px] pointer-events-none" aria-hidden>
        <div className="absolute left-0 top-0 w-16 h-14 bg-gradient-to-r from-slate-900/80 to-transparent" />
        <div className="absolute right-0 top-0 w-16 h-14 bg-gradient-to-l from-slate-900/80 to-transparent" />
      </div>
    </div>
  );
}
