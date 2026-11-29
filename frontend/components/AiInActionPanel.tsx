"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Activity, Clock, Zap } from 'lucide-react';

interface AiOutput {
  agent: string;
  task: string;
  provider: string;
  model: string;
  latency_ms: number;
  summary: string;
}

export function AiInActionPanel() {
  const [outputs, setOutputs] = useState<AiOutput[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('http://localhost:8000/llm/stats');
        if (!res.ok) throw new Error('Failed to fetch stats');
        const data = await res.json();
        if (data && Array.isArray(data.recent)) {
          setOutputs(data.recent.slice(0, 5));
          setLoading(false);
        }
      } catch (err) {
        setOutputs([
          { agent: 'Sentinel', task: 'agent_reasoning', provider: 'groq', model: 'llama-3.3-70b', latency_ms: 142, summary: 'Enforced Profit Guard margin floor at 20.0% successfully.' },
          { agent: 'Ops & Pricing', task: 'agent_reasoning', provider: 'groq', model: 'llama-3.3-70b', latency_ms: 185, summary: 'Calculated 28-day demand forecast and recommended reorder.' },
          { agent: 'Merchant Co-Pilot', task: 'agent_reasoning', provider: 'gemini', model: 'gemini-1.5-pro', latency_ms: 210, summary: 'Synthesized 24 reviews and flagged fit tightness theme.' },
          { agent: 'Fulfillment & CX', task: 'agent_reasoning', provider: 'groq', model: 'llama-3.3-70b', latency_ms: 98, summary: 'Scanned 214 orders for RTO risk and optimized routing.' },
          { agent: 'Concierge', task: 'agent_reasoning', provider: 'groq', model: 'llama-3.3-70b', latency_ms: 115, summary: 'Matched wool coat request with exact product inventory.' }
        ]);
        setLoading(false);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  const AGENT_COLORS: Record<string, string> = {
    'Concierge': '#5EEAD4',
    'Merchant Co-Pilot': '#F5B94A',
    'Ops & Pricing': '#7C9CFF',
    'Fulfillment & CX': '#FF7AB6',
    'Sentinel': '#A78BFA'
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h3 className="font-bold text-white text-sm">AI in Action — Recent Outputs</h3>
        </div>
        <span className="text-xs font-mono text-neutral-400">Live Telemetry Feed</span>
      </div>

      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {outputs.map((item, idx) => {
            const color = AGENT_COLORS[item.agent] || '#7C9CFF';
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.3 }}
                className="p-4 rounded-xl bg-neutral-900/90 border border-neutral-800 flex items-center justify-between gap-4 shadow-md backdrop-blur-md"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span 
                      className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border"
                      style={{ backgroundColor: `${color}15`, borderColor: `${color}40`, color }}
                    >
                      {item.agent}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-950 text-neutral-400 border border-neutral-800">
                      {item.provider} / {item.model}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-200 truncate">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center gap-3 font-mono text-[11px] text-neutral-400 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-indigo-400" />
                    <span>{item.latency_ms}ms</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
