// ─────────────────────────────────────────────────────────────
// TransitionTable.tsx — CRUD interface for the δ function
// Professional spreadsheet-style with active row highlighting
// ─────────────────────────────────────────────────────────────

import { useState, useCallback, useMemo } from 'react';
import type { TransitionMap, TransitionRule, Direction } from '../../engine/types';

interface TransitionTableProps {
  transitions: TransitionMap;
  currentState: string;
  currentRead: string;
  status: 'RUNNING' | 'ACCEPTED' | 'REJECTED';
  onUpdate: (transitions: TransitionMap) => void;
}

const DIRECTIONS: Direction[] = ['L', 'R', 'S'];

const emptyRule = (): TransitionRule => ({
  key: { state: '', read: '' },
  value: { nextState: '', write: '', move: 'R' },
});

export default function TransitionTable({
  transitions,
  currentState,
  currentRead,
  status,
  onUpdate,
}: TransitionTableProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<TransitionRule>(emptyRule());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRule, setNewRule] = useState<TransitionRule>(emptyRule());

  // Which row is the "active" transition being executed?
  const activeIndex = useMemo(() => {
    if (status !== 'RUNNING') return -1;
    return transitions.findIndex(
      (t) => t.key.state === currentState && t.key.read === currentRead
    );
  }, [transitions, currentState, currentRead, status]);

  const handleDelete = useCallback(
    (index: number) => {
      const next = transitions.filter((_, i) => i !== index);
      onUpdate(next);
      if (editingIndex === index) {
        setEditingIndex(null);
      }
    },
    [transitions, onUpdate, editingIndex]
  );

  const handleEditStart = useCallback(
    (index: number) => {
      setEditingIndex(index);
      setEditDraft(structuredClone(transitions[index]));
    },
    [transitions]
  );

  const handleEditSave = useCallback(() => {
    if (editingIndex === null) return;
    if (!editDraft.key.state || !editDraft.key.read) return;
    const next = [...transitions];
    next[editingIndex] = editDraft;
    onUpdate(next);
    setEditingIndex(null);
  }, [editingIndex, editDraft, transitions, onUpdate]);

  const handleEditCancel = useCallback(() => {
    setEditingIndex(null);
  }, []);

  const handleAdd = useCallback(() => {
    if (!newRule.key.state || !newRule.key.read) return;
    // Check for duplicate key
    const dup = transitions.some(
      (t) => t.key.state === newRule.key.state && t.key.read === newRule.key.read
    );
    if (dup) {
      alert('Duplicate transition: (state, read) pair already exists.');
      return;
    }
    onUpdate([...transitions, newRule]);
    setNewRule(emptyRule());
    setShowAddForm(false);
  }, [newRule, transitions, onUpdate]);

  const dirLabel = (d: Direction) =>
    d === 'L' ? '← L' : d === 'R' ? 'R →' : '· S';

  return (
    <div className="flex flex-col h-full" id="transition-table">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <span className="text-violet-400">δ</span> Transition Function
          <span className="text-slate-500 text-xs font-normal ml-1">({transitions.length} rules)</span>
        </h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-violet-500/20 text-violet-300 hover:bg-violet-500/30 border border-violet-500/30 transition-colors"
          id="add-transition-btn"
        >
          {showAddForm ? '✕ Cancel' : '+ Add Rule'}
        </button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div className="px-4 py-3 bg-violet-500/5 border-b border-violet-500/20 flex flex-wrap gap-2 items-end">
          <FieldInput label="State" value={newRule.key.state} onChange={(v) => setNewRule({ ...newRule, key: { ...newRule.key, state: v } })} />
          <FieldInput label="Read" value={newRule.key.read} onChange={(v) => setNewRule({ ...newRule, key: { ...newRule.key, read: v } })} maxLen={1} />
          <FieldInput label="Write" value={newRule.value.write} onChange={(v) => setNewRule({ ...newRule, value: { ...newRule.value, write: v } })} maxLen={1} />
          <FieldInput label="Next" value={newRule.value.nextState} onChange={(v) => setNewRule({ ...newRule, value: { ...newRule.value, nextState: v } })} />
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-500 uppercase">Dir</label>
            <select
              value={newRule.value.move}
              onChange={(e) => setNewRule({ ...newRule, value: { ...newRule.value, move: e.target.value as Direction } })}
              className="bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 focus:border-violet-400 outline-none"
            >
              {DIRECTIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleAdd}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-colors self-end"
          >
            ✓ Save
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-auto flex-1 scrollbar-thin">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-800/90 backdrop-blur-sm">
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">State</th>
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Read</th>
              <th className="px-3 py-2.5 text-center text-[11px] font-semibold text-slate-500 uppercase tracking-wider">→</th>
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Write</th>
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Next</th>
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Dir</th>
              <th className="px-3 py-2.5 text-right text-[11px] font-semibold text-slate-400 uppercase tracking-wider w-20">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/30">
            {transitions.map((rule, idx) => {
              const isActive = idx === activeIndex;
              const isEditing = idx === editingIndex;
              return (
                <tr
                  key={idx}
                  className={`
                    transition-colors duration-200
                    ${isActive
                      ? 'bg-violet-500/15 ring-1 ring-inset ring-violet-400/30'
                      : 'hover:bg-slate-800/40'
                    }
                  `}
                >
                  {isEditing ? (
                    <>
                      <td className="px-3 py-1.5"><MiniInput value={editDraft.key.state} onChange={(v) => setEditDraft({ ...editDraft, key: { ...editDraft.key, state: v } })} /></td>
                      <td className="px-3 py-1.5"><MiniInput value={editDraft.key.read} onChange={(v) => setEditDraft({ ...editDraft, key: { ...editDraft.key, read: v } })} maxLen={1} /></td>
                      <td className="px-3 py-1.5 text-center text-slate-600">→</td>
                      <td className="px-3 py-1.5"><MiniInput value={editDraft.value.write} onChange={(v) => setEditDraft({ ...editDraft, value: { ...editDraft.value, write: v } })} maxLen={1} /></td>
                      <td className="px-3 py-1.5"><MiniInput value={editDraft.value.nextState} onChange={(v) => setEditDraft({ ...editDraft, value: { ...editDraft.value, nextState: v } })} /></td>
                      <td className="px-3 py-1.5">
                        <select
                          value={editDraft.value.move}
                          onChange={(e) => setEditDraft({ ...editDraft, value: { ...editDraft.value, move: e.target.value as Direction } })}
                          className="bg-slate-800 border border-slate-600 rounded px-1.5 py-1 text-xs text-slate-200 outline-none focus:border-violet-400"
                        >
                          {DIRECTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <button onClick={handleEditSave} className="text-emerald-400 hover:text-emerald-300 text-xs mr-2">✓</button>
                        <button onClick={handleEditCancel} className="text-slate-500 hover:text-slate-300 text-xs">✕</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-3 py-2 font-mono text-cyan-300">{rule.key.state}</td>
                      <td className="px-3 py-2 font-mono text-amber-300 font-bold">{rule.key.read}</td>
                      <td className="px-3 py-2 text-center text-slate-600">→</td>
                      <td className="px-3 py-2 font-mono text-emerald-300 font-bold">{rule.value.write}</td>
                      <td className="px-3 py-2 font-mono text-cyan-300">{rule.value.nextState}</td>
                      <td className="px-3 py-2 font-mono text-slate-300 text-xs">{dirLabel(rule.value.move)}</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => handleEditStart(idx)} className="text-slate-500 hover:text-violet-300 text-xs mr-2 transition-colors">✎</button>
                        <button onClick={() => handleDelete(idx)} className="text-slate-500 hover:text-red-400 text-xs transition-colors">✕</button>
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>

        {transitions.length === 0 && (
          <div className="flex items-center justify-center h-32 text-slate-500 text-sm">
            No transitions defined. Click "+ Add Rule" to begin.
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tiny sub-components ─────────────────────────────────────

function FieldInput({
  label,
  value,
  onChange,
  maxLen,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLen?: number;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] text-slate-500 uppercase">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(maxLen ? e.target.value.slice(0, maxLen) : e.target.value)}
        className="bg-slate-800 border border-slate-600 rounded px-2 py-1.5 text-sm text-slate-200 w-20 focus:border-violet-400 outline-none font-mono"
      />
    </div>
  );
}

function MiniInput({
  value,
  onChange,
  maxLen,
}: {
  value: string;
  onChange: (v: string) => void;
  maxLen?: number;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(maxLen ? e.target.value.slice(0, maxLen) : e.target.value)}
      className="bg-slate-700/50 border border-slate-600 rounded px-1.5 py-1 text-xs text-slate-200 w-16 focus:border-violet-400 outline-none font-mono"
    />
  );
}
