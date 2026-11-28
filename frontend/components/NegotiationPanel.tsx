"use client";

import React, { useState, useEffect } from 'react';
import { NegotiationMessage, AgentName } from '../src/contracts/types';
import { Button } from './Button';

interface NegotiationPanelProps {
  onResolution: (winner: AgentName) => void;
}

export function NegotiationPanel({ onResolution }: NegotiationPanelProps) {
  const [round, setRound] = useState(1);
  const [status, setStatus] = useState<'Negotiating' | 'Consensus' | 'Awaiting human'>('Negotiating');
  const [messages, setMessages] = useState<NegotiationMessage[]>([]);
  const [typing, setTyping] = useState(true);
  const [resolved, setResolved] = useState(false);

  const mockThread: NegotiationMessage[] = [
    {
      thread_id: 'thr_ds_1',
      topic: 'Clearance SKU-8821 Margin & Dead Stock',
      type: 'PROPOSAL',
      agent: 'Ops & Pricing',
      params: { sku: 'SKU-8821', proposed_price: 42.50, discount: '15%' },
      evidence: 'Inventory aged 95 days. Holding cost exceeds projected gain.',
      timestamp: '12:00:01'
    },
    {
      thread_id: 'thr_ds_1',
      topic: 'Clearance SKU-8821 Margin & Dead Stock',
      type: 'OBJECTION',
      agent: 'Merchant Co-Pilot',
      params: { objection: 'Margin floor breach', current_margin: '14.2%' },
      evidence: 'margin 14.2% < floor 20%; max safe discount 8%',
      timestamp: '12:00:02'
    },
    {
      thread_id: 'thr_ds_1',
      topic: 'Clearance SKU-8821 Margin & Dead Stock',
      type: 'COUNTER_PROPOSAL',
      agent: 'Merchant Co-Pilot',
      params: { bundle: 'SKU-8821 + SKU-102', bundle_price: 79.00 },
      evidence: 'Bundling preserves blended margin above 22%.',
      timestamp: '12:00:03'
    },
    {
      thread_id: 'thr_ds_1',
      topic: 'Clearance SKU-8821 Margin & Dead Stock',
      type: 'VALIDATION',
      agent: 'Sentinel',
      params: { final_action: 'bundle_approved', blended_margin: '23.1%' },
      evidence: 'Profit Guard margin floor (20%) satisfied by bundle pricing.',
      timestamp: '12:00:04'
    }
  ];

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stepDelay = prefersReduced ? 0 : 1200;

    let idx = 0;
    setTyping(true);

    const interval = setInterval(() => {
      if (idx < mockThread.length) {
        setMessages(prev => [...prev, mockThread[idx]]);
        idx++;
        if (idx === 2) setRound(2);
        if (idx === 4) {
          setRound(3);
          setStatus('Consensus');
          setResolved(true);
          setTyping(false);
          onResolution('Sentinel');
          clearInterval(interval);
        }
      }
    }, stepDelay);

    return () => clearInterval(interval);
  }, []);

  const handleReplay = () => {
    setMessages([]);
    setRound(1);
    setStatus('Negotiating');
    setResolved(false);
    setTyping(true);

    let idx = 0;
    const interval = setInterval(() => {
      if (idx < mockThread.length) {
        setMessages(prev => [...prev, mockThread[idx]]);
        idx++;
        if (idx === 2) setRound(2);
        if (idx === 4) {
          setRound(3);
          setStatus('Consensus');
          setResolved(true);
          setTyping(false);
          clearInterval(interval);
        }
      }
    }, 1200);
  };

  const getTypeChipStyle = (type: string) => {
    switch (type) {
      case 'PROPOSAL': return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'OBJECTION': return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'COUNTER_PROPOSAL': return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
      case 'VALIDATION': return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      default: return 'bg-white/10 text-white border-white/20';
    }
  };

  return (
    <div className="space-y-4 font-mono text-xs animate-fadeIn">
      <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-gray-400">ROUND: <strong className="text-white">{round}/3</strong></span>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-semibold ${
            status === 'Consensus' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
          }`}>
            ● {status}
          </span>
        </div>
        <Button size="sm" variant="secondary" onClick={handleReplay}>
          Replay Negotiation
        </Button>
      </div>

      <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 animate-fadeIn">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                <span className="text-indigo-300 font-bold">{m.agent}</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] border ${getTypeChipStyle(m.type)}`}>
                {m.type}
              </span>
            </div>

            <div className="text-gray-300 text-[11px] font-sans">
              {m.topic} — {JSON.stringify(m.params)}
            </div>

            <div className="p-2 rounded bg-black/40 text-[10px] text-gray-400 font-mono border border-white/5">
              <strong>Evidence:</strong> {m.evidence}
            </div>
          </div>
        ))}

        {typing && (
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-gray-400 italic text-[11px] animate-pulse">
            Agents negotiating next parameters...
          </div>
        )}
      </div>

      {resolved && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 animate-slideDown">
          <div className="flex justify-between items-center">
            <span className="font-bold text-emerald-300">⚖️ Consensus Reached (Winner: Sentinel)</span>
            <span className="text-[10px] text-emerald-400">Profit Guard Floor Enforced</span>
          </div>
          <p className="text-gray-300 text-xs font-sans">
            Direct markdown rejected due to 14.2% margin breach. Merchant bundle proposal approved at 23.1% blended margin.
          </p>
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>Profit Compliance (20% floor)</span>
              <span className="text-emerald-400 font-bold">100% (23.1%)</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 w-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
