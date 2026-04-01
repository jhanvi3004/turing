// ─────────────────────────────────────────────────────────────
// StateGraph.tsx — React Flow state diagram visualisation
// Nodes = states, Edges = transitions, auto-laid-out via dagre
// ─────────────────────────────────────────────────────────────

import { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  type Node,
  type Edge,
  type NodeTypes,
  Handle,
  Position,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import type { TMConfig } from '../../engine/types';

interface StateGraphProps {
  config: TMConfig;
  currentState: string;
  status: 'RUNNING' | 'ACCEPTED' | 'REJECTED';
}

// ── Custom Node Component ──────────────────────────────────

interface StateNodeData {
  label: string;
  isStart: boolean;
  isAccept: boolean;
  isReject: boolean;
  isCurrent: boolean;
  machineStatus: 'RUNNING' | 'ACCEPTED' | 'REJECTED';
  [key: string]: unknown;
}

function StateNode({ data }: { data: StateNodeData }) {
  const { label, isStart, isAccept, isReject, isCurrent, machineStatus } = data;

  let bgColor = 'bg-slate-700/60';
  let borderColor = 'border-slate-500/50';
  let textColor = 'text-slate-200';
  let shadow = '';
  let ring = '';

  if (isCurrent) {
    if (machineStatus === 'ACCEPTED') {
      bgColor = 'bg-emerald-500/20';
      borderColor = 'border-emerald-400';
      textColor = 'text-emerald-300';
      shadow = 'shadow-lg shadow-emerald-500/30';
      ring = 'ring-2 ring-emerald-400/40';
    } else if (machineStatus === 'REJECTED') {
      bgColor = 'bg-red-500/20';
      borderColor = 'border-red-400';
      textColor = 'text-red-300';
      shadow = 'shadow-lg shadow-red-500/30';
      ring = 'ring-2 ring-red-400/40';
    } else {
      bgColor = 'bg-violet-500/20';
      borderColor = 'border-violet-400';
      textColor = 'text-violet-200';
      shadow = 'shadow-lg shadow-violet-500/30';
      ring = 'ring-2 ring-violet-400/40';
    }
  } else if (isAccept) {
    borderColor = 'border-emerald-500/50';
    textColor = 'text-emerald-300/80';
  } else if (isReject) {
    borderColor = 'border-red-500/50';
    textColor = 'text-red-300/80';
  } else if (isStart) {
    borderColor = 'border-cyan-500/50';
    textColor = 'text-cyan-300/80';
  }

  return (
    <div className="relative">
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-slate-500 !border-slate-600 !w-2 !h-2"
      />

      {/* Start arrow indicator */}
      {isStart && (
        <div className="absolute -left-6 top-1/2 -translate-y-1/2 text-cyan-400 text-lg">▸</div>
      )}

      <div
        className={`
          px-4 py-2.5 rounded-xl border-2 backdrop-blur-sm
          transition-all duration-300
          ${bgColor} ${borderColor} ${textColor} ${shadow} ${ring}
          ${isAccept ? 'ring-2 ring-offset-1 ring-offset-transparent ring-emerald-500/30' : ''}
          ${isCurrent ? 'animate-pulse' : ''}
          min-w-[60px] text-center
        `}
      >
        <span className="text-sm font-mono font-semibold">{label}</span>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-500 !border-slate-600 !w-2 !h-2"
      />
    </div>
  );
}

const nodeTypes: NodeTypes = {
  stateNode: StateNode,
};

// ── Dagre Layout ───────────────────────────────────────────

function getLayoutedElements(
  nodes: Node[],
  edges: Edge[],
  direction: 'TB' | 'LR' = 'LR'
) {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: direction,
    nodesep: 80,
    ranksep: 120,
    edgesep: 40,
    marginx: 30,
    marginy: 30,
  });

  nodes.forEach((node) => {
    g.setNode(node.id, { width: 100, height: 50 });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.source, edge.target);
  });

  dagre.layout(g);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = g.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - 50,
        y: nodeWithPosition.y - 25,
      },
    };
  });

  return { nodes: layoutedNodes, edges };
}

// ── Merge parallel edges ───────────────────────────────────

interface TransSummary {
  source: string;
  target: string;
  labels: string[];
}

function buildEdgeSummaries(config: TMConfig): TransSummary[] {
  const map = new Map<string, TransSummary>();

  for (const t of config.transitions) {
    const key = `${t.key.state}→${t.value.nextState}`;
    if (!map.has(key)) {
      map.set(key, {
        source: t.key.state,
        target: t.value.nextState,
        labels: [],
      });
    }
    map.get(key)!.labels.push(`${t.key.read}/${t.value.write},${t.value.move}`);
  }

  return Array.from(map.values());
}

// ── Main Component ─────────────────────────────────────────

function StateGraphInner({ config, currentState, status }: StateGraphProps) {
  const { fitView } = useReactFlow();

  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    // Build nodes from config states
    const rawNodes: Node[] = config.states.map((s) => ({
      id: s,
      type: 'stateNode',
      position: { x: 0, y: 0 },
      data: {
        label: s,
        isStart: s === config.startState,
        isAccept: config.acceptStates.includes(s),
        isReject: config.rejectStates.includes(s),
        isCurrent: s === currentState,
        machineStatus: status,
      } satisfies StateNodeData,
    }));

    // Build edges from transition summaries
    const summaries = buildEdgeSummaries(config);
    const rawEdges: Edge[] = summaries.map((s, i) => {
      const isSelfLoop = s.source === s.target;
      const isActiveEdge = s.source === currentState && status === 'RUNNING';

      return {
        id: `e-${i}`,
        source: s.source,
        target: s.target,
        label: s.labels.join('\n'),
        type: isSelfLoop ? 'default' : 'default',
        animated: isActiveEdge,
        style: {
          stroke: isActiveEdge ? '#a78bfa' : '#475569',
          strokeWidth: isActiveEdge ? 2 : 1,
        },
        labelStyle: {
          fill: isActiveEdge ? '#c4b5fd' : '#94a3b8',
          fontSize: 10,
          fontFamily: 'monospace',
          fontWeight: isActiveEdge ? 600 : 400,
        },
        labelBgStyle: {
          fill: '#0f172a',
          fillOpacity: 0.85,
        },
        labelBgPadding: [6, 3] as [number, number],
        labelBgBorderRadius: 4,
      };
    });

    return getLayoutedElements(rawNodes, rawEdges);
  }, [config, currentState, status]);

  // Fit view when the graph changes
  const onInit = useCallback(() => {
    setTimeout(() => fitView({ padding: 0.2 }), 100);
  }, [fitView]);

  return (
    <ReactFlow
      nodes={layoutedNodes}
      edges={layoutedEdges}
      nodeTypes={nodeTypes}
      onInit={onInit}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      proOptions={{ hideAttribution: true }}
      nodesDraggable
      nodesConnectable={false}
      panOnDrag
      zoomOnScroll
      minZoom={0.3}
      maxZoom={2}
      className="!bg-transparent"
    >
      <Background color="#334155" gap={20} size={1} />
    </ReactFlow>
  );
}

export default function StateGraph(props: StateGraphProps) {
  return (
    <ReactFlowProvider>
      <StateGraphInner {...props} />
    </ReactFlowProvider>
  );
}
