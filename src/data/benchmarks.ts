// ─────────────────────────────────────────────────────────────
// Benchmark: aⁿbⁿcⁿ Recogniser
//
// Language: L = { aⁿbⁿcⁿ | n ≥ 1 }
// This is NOT context-free — requires full TM power.
//
// Algorithm:
//   1. Replace the first unmarked 'a' with 'X', scan right to
//      find the first unmarked 'b', replace with 'Y', then scan
//      right to find the first unmarked 'c', replace with 'Z'.
//   2. Rewind to the start and repeat.
//   3. When no unmarked 'a' remains, verify no unmarked 'b' or
//      'c' remains — if so, ACCEPT; otherwise REJECT.
// ─────────────────────────────────────────────────────────────

import type { TMConfig } from '../engine/types';

export const anbncnBenchmark: TMConfig = {
  name: 'aⁿbⁿcⁿ Recogniser',
  states: ['q0', 'q1', 'q2', 'q3', 'q4', 'qAccept', 'qReject'],
  inputAlphabet: ['a', 'b', 'c'],
  tapeAlphabet: ['a', 'b', 'c', 'X', 'Y', 'Z', '␣'],
  blankSymbol: '␣',
  startState: 'q0',
  acceptStates: ['qAccept'],
  rejectStates: ['qReject'],
  transitions: [
    // ── q0: Find next unmarked 'a' ──────────────────────────
    // Found 'a' → mark it X, go find a 'b'
    { key: { state: 'q0', read: 'a' }, value: { nextState: 'q1', write: 'X', move: 'R' } },
    // Skip X's (previously marked a's)
    { key: { state: 'q0', read: 'X' }, value: { nextState: 'q0', write: 'X', move: 'R' } },
    // No more a's → go verify everything is marked
    { key: { state: 'q0', read: 'Y' }, value: { nextState: 'q4', write: 'Y', move: 'R' } },
    // Blank at start with nothing → reject (empty string)
    { key: { state: 'q0', read: '␣' }, value: { nextState: 'qReject', write: '␣', move: 'S' } },
    // Unexpected 'b' or 'c' before finishing a's → reject
    { key: { state: 'q0', read: 'b' }, value: { nextState: 'qReject', write: 'b', move: 'S' } },
    { key: { state: 'q0', read: 'c' }, value: { nextState: 'qReject', write: 'c', move: 'S' } },

    // ── q1: Skip a's and Y's to find first unmarked 'b' ────
    { key: { state: 'q1', read: 'a' }, value: { nextState: 'q1', write: 'a', move: 'R' } },
    { key: { state: 'q1', read: 'Y' }, value: { nextState: 'q1', write: 'Y', move: 'R' } },
    // Found 'b' → mark it Y, go find a 'c'
    { key: { state: 'q1', read: 'b' }, value: { nextState: 'q2', write: 'Y', move: 'R' } },
    // No 'b' found (hit blank, X, Z, or c before b) → reject
    { key: { state: 'q1', read: '␣' }, value: { nextState: 'qReject', write: '␣', move: 'S' } },
    { key: { state: 'q1', read: 'X' }, value: { nextState: 'qReject', write: 'X', move: 'S' } },
    { key: { state: 'q1', read: 'Z' }, value: { nextState: 'qReject', write: 'Z', move: 'S' } },
    { key: { state: 'q1', read: 'c' }, value: { nextState: 'qReject', write: 'c', move: 'S' } },

    // ── q2: Skip b's and Z's to find first unmarked 'c' ────
    { key: { state: 'q2', read: 'b' }, value: { nextState: 'q2', write: 'b', move: 'R' } },
    { key: { state: 'q2', read: 'Z' }, value: { nextState: 'q2', write: 'Z', move: 'R' } },
    // Found 'c' → mark it Z, rewind
    { key: { state: 'q2', read: 'c' }, value: { nextState: 'q3', write: 'Z', move: 'L' } },
    // No 'c' found → reject
    { key: { state: 'q2', read: '␣' }, value: { nextState: 'qReject', write: '␣', move: 'S' } },
    { key: { state: 'q2', read: 'a' }, value: { nextState: 'qReject', write: 'a', move: 'S' } },
    { key: { state: 'q2', read: 'X' }, value: { nextState: 'qReject', write: 'X', move: 'S' } },
    { key: { state: 'q2', read: 'Y' }, value: { nextState: 'qReject', write: 'Y', move: 'S' } },

    // ── q3: Rewind to beginning ─────────────────────────────
    { key: { state: 'q3', read: 'a' }, value: { nextState: 'q3', write: 'a', move: 'L' } },
    { key: { state: 'q3', read: 'b' }, value: { nextState: 'q3', write: 'b', move: 'L' } },
    { key: { state: 'q3', read: 'Y' }, value: { nextState: 'q3', write: 'Y', move: 'L' } },
    { key: { state: 'q3', read: 'Z' }, value: { nextState: 'q3', write: 'Z', move: 'L' } },
    // Hit an X → we're at the start region, step right and restart
    { key: { state: 'q3', read: 'X' }, value: { nextState: 'q0', write: 'X', move: 'R' } },
    // Hit blank (went too far left) → step right and restart
    { key: { state: 'q3', read: '␣' }, value: { nextState: 'q0', write: '␣', move: 'R' } },

    // ── q4: Verify all b's and c's are marked ──────────────
    { key: { state: 'q4', read: 'Y' }, value: { nextState: 'q4', write: 'Y', move: 'R' } },
    { key: { state: 'q4', read: 'Z' }, value: { nextState: 'q4', write: 'Z', move: 'R' } },
    // Reached blank after only Y's and Z's → all matched → ACCEPT
    { key: { state: 'q4', read: '␣' }, value: { nextState: 'qAccept', write: '␣', move: 'S' } },
    // Found unmarked b or c → counts don't match → reject
    { key: { state: 'q4', read: 'b' }, value: { nextState: 'qReject', write: 'b', move: 'S' } },
    { key: { state: 'q4', read: 'c' }, value: { nextState: 'qReject', write: 'c', move: 'S' } },
    { key: { state: 'q4', read: 'a' }, value: { nextState: 'qReject', write: 'a', move: 'S' } },
    { key: { state: 'q4', read: 'X' }, value: { nextState: 'qReject', write: 'X', move: 'S' } },
  ],
};

/** Simple binary palindrome checker */
export const palindromeBenchmark: TMConfig = {
  name: 'Binary Palindrome Checker',
  states: ['q0', 'q1_0', 'q1_1', 'q2_0', 'q2_1', 'q3', 'qAccept', 'qReject'],
  inputAlphabet: ['0', '1'],
  tapeAlphabet: ['0', '1', 'X', '␣'],
  blankSymbol: '␣',
  startState: 'q0',
  acceptStates: ['qAccept'],
  rejectStates: ['qReject'],
  transitions: [
    // q0: Read leftmost symbol
    { key: { state: 'q0', read: '0' }, value: { nextState: 'q1_0', write: 'X', move: 'R' } },
    { key: { state: 'q0', read: '1' }, value: { nextState: 'q1_1', write: 'X', move: 'R' } },
    { key: { state: 'q0', read: 'X' }, value: { nextState: 'qAccept', write: 'X', move: 'S' } },
    { key: { state: 'q0', read: '␣' }, value: { nextState: 'qAccept', write: '␣', move: 'S' } },

    // q1_0: Remembered '0', scan to the right end
    { key: { state: 'q1_0', read: '0' }, value: { nextState: 'q1_0', write: '0', move: 'R' } },
    { key: { state: 'q1_0', read: '1' }, value: { nextState: 'q1_0', write: '1', move: 'R' } },
    { key: { state: 'q1_0', read: '␣' }, value: { nextState: 'q2_0', write: '␣', move: 'L' } },
    { key: { state: 'q1_0', read: 'X' }, value: { nextState: 'q2_0', write: 'X', move: 'L' } },

    // q1_1: Remembered '1', scan to the right end
    { key: { state: 'q1_1', read: '0' }, value: { nextState: 'q1_1', write: '0', move: 'R' } },
    { key: { state: 'q1_1', read: '1' }, value: { nextState: 'q1_1', write: '1', move: 'R' } },
    { key: { state: 'q1_1', read: '␣' }, value: { nextState: 'q2_1', write: '␣', move: 'L' } },
    { key: { state: 'q1_1', read: 'X' }, value: { nextState: 'q2_1', write: 'X', move: 'L' } },

    // q2_0: Check rightmost is '0'
    { key: { state: 'q2_0', read: '0' }, value: { nextState: 'q3', write: 'X', move: 'L' } },
    { key: { state: 'q2_0', read: '1' }, value: { nextState: 'qReject', write: '1', move: 'S' } },
    { key: { state: 'q2_0', read: 'X' }, value: { nextState: 'qAccept', write: 'X', move: 'S' } },

    // q2_1: Check rightmost is '1'
    { key: { state: 'q2_1', read: '1' }, value: { nextState: 'q3', write: 'X', move: 'L' } },
    { key: { state: 'q2_1', read: '0' }, value: { nextState: 'qReject', write: '0', move: 'S' } },
    { key: { state: 'q2_1', read: 'X' }, value: { nextState: 'qAccept', write: 'X', move: 'S' } },

    // q3: Rewind to leftmost
    { key: { state: 'q3', read: '0' }, value: { nextState: 'q3', write: '0', move: 'L' } },
    { key: { state: 'q3', read: '1' }, value: { nextState: 'q3', write: '1', move: 'L' } },
    { key: { state: 'q3', read: 'X' }, value: { nextState: 'q0', write: 'X', move: 'R' } },
  ],
};

/** All available benchmarks */
export const benchmarks: { id: string; config: TMConfig; defaultInput: string }[] = [
  { id: 'anbncn', config: anbncnBenchmark, defaultInput: 'aabbcc' },
  { id: 'palindrome', config: palindromeBenchmark, defaultInput: '10101' },
];
