"use client";

import React, { useMemo } from 'react';
import { ReactFlow, Background, Controls, Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface AgentGraphProps {
  activeAgent?: string;
  onSelectAgent?: (agent: string) => void;
}

export function AgentGraph({ activeAgent, onSelectAgent }: AgentGraphProps) {
  const nodes: Node[] = useMemo(
    () => [
      {
        id: 'sentinel',
        type: 'default',
        position: { x: 250, y: 50 },
        data: {
          label: (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#A78BFA]/10 border border-[#A78BFA]/30 text-white font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A78BFA] animate-pulse" />
              <span>Sentinel [Guard]</span>
            </div>
          ),
        },
      },
      {
        id: 'concierge',
        type: 'default',
        position: { x: 50, y: 180 },
        data: {
          label: (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#5EEAD4]/10 border border-[#5EEAD4]/30 text-white font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5EEAD4]" />
              <span>Concierge</span>
            </div>
          ),
        },
      },
      {
        id: 'merchant',
        type: 'default',
        position: { x: 450, y: 180 },
        data: {
          label: (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F5B94A]/10 border border-[#F5B94A]/30 text-white font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5B94A]" />
              <span>Merchant Co-Pilot</span>
            </div>
          ),
        },
      },
      {
        id: 'ops',
        type: 'default',
        position: { x: 150, y: 320 },
        data: {
          label: (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#7C9CFF]/10 border border-[#7C9CFF]/30 text-white font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7C9CFF]" />
              <span>Ops & Pricing</span>
            </div>
          ),
        },
      },
      {
        id: 'fulfillment',
        type: 'default',
        position: { x: 350, y: 320 },
        data: {
          label: (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FF7AB6]/10 border border-[#FF7AB6]/30 text-white font-mono text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF7AB6]" />
              <span>Fulfillment & CX</span>
            </div>
          ),
        },
      },
    ],
    []
  );

  const edges: Edge[] = useMemo(
    () => [
      { id: 'e1', source: 'ops', target: 'sentinel', animated: true, style: { stroke: '#7C9CFF' } },
      { id: 'e2', source: 'merchant', target: 'sentinel', animated: true, style: { stroke: '#F5B94A' } },
      { id: 'e3', source: 'fulfillment', target: 'sentinel', animated: true, style: { stroke: '#FF7AB6' } },
      { id: 'e4', source: 'concierge', target: 'sentinel', animated: true, style: { stroke: '#5EEAD4' } },
      { id: 'e5', source: 'ops', target: 'merchant', animated: false, style: { stroke: '#555', strokeDasharray: '4 4' } },
    ],
    []
  );

  return (
    <div className="w-full h-[320px] bg-[#0c0d12] rounded-xl border border-white/10 overflow-hidden relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        attributionPosition="bottom-right"
        className="bg-transparent"
      >
        <Background color="#222" gap={16} />
        <Controls className="bg-black/80 border border-white/10 fill-white rounded-lg p-1" />
      </ReactFlow>
    </div>
  );
}
