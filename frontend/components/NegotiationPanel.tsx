"use client";

import React, { useState, useEffect } from 'react';
import { Button } from './Button';

interface NegotiationThreadSummary {
  id: number;
  thread_id: string;
  sku: string;
  outcome: string;
  topic: string;
  status: string;
  created_at: string;
}

interface NegotiationMessageItem {
  id: number;
  agent: string;
  message: string;
  timestamp: string;
}

interface NegotiationPanelProps {
  onResolution?: (winner: string) => void;
}

export function NegotiationPanel({ onResolution }: NegotiationPanelProps) {
  const [threads, setThreads] = useState<NegotiationThreadSummary[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threadDetail, setThreadDetail] = useState<{ thread_id: string; sku: string; outcome: string; topic: string; messages: NegotiationMessageItem[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchThreads = async () => {
    try {
      const res = await fetch('http://localhost:8000/negotiations');
      if (!res.ok) throw new Error('Failed to fetch negotiations');
      const data = await res.json();
      if (Array.isArray(data)) {
        setThreads(data);
        if (data.length > 0 && !selectedThreadId) {
          setSelectedThreadId(data[0].thread_id);
        }
      }
    } catch (err) {
      console.error('Failed to load negotiations', err);
    }
  };

  useEffect(() => {
    fetchThreads();
  }, []);

  useEffect(() => {
    if (!selectedThreadId) return;
    const fetchDetail = async () => {
      try {
        const res = await fetch(`http://localhost:8000/negotiations/${selectedThreadId}`);
        if (!res.ok) throw new Error('Failed to fetch thread detail');
        const data = await res.json();
        setThreadDetail(data);
        if (onResolution && data.outcome) {
          onResolution(data.outcome === 'approved' ? 'Sentinel' : 'Ops & Pricing');
        }
      } catch (err) {
        console.error('Failed to load thread detail', err);
      }
    };
    fetchDetail();
  }, [selectedThreadId]);

  const handleRunDemoNegotiate = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/demo/negotiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Negotiation conflict demo failed');
      }
      const data = await res.json();
      await fetchThreads();
      if (data.thread_id) {
        setSelectedThreadId(data.thread_id);
      }
    } catch (err: any) {
      alert(err.message || 'Error running conflict demo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 font-mono text-xs animate-fadeIn">
      <div className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/10">
        <div className="flex items-center gap-3">
          <span className="text-gray-400">THREADS: <strong className="text-white">{threads.length}</strong></span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase font-semibold bg-indigo-500/20 text-indigo-300">
            ● Dynamic Engine
          </span>
        </div>
        <Button size="sm" variant="primary" disabled={loading} onClick={handleRunDemoNegotiate}>
          {loading ? 'Running Conflict Demo...' : 'Run Conflict Demo'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Thread List */}
        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 border-r border-white/10 pr-3">
          <div className="text-gray-400 text-[10px] mb-2 font-bold uppercase tracking-wider">Negotiation History</div>
          {threads.map(t => {
            const isSelected = t.thread_id === selectedThreadId;
            const badgeColor = t.outcome === 'approved' ? 'bg-emerald-500/20 text-emerald-300' : (t.outcome === 'escalated' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300');
            return (
              <div
                key={t.thread_id}
                onClick={() => setSelectedThreadId(t.thread_id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all space-y-1.5 ${
                  isSelected ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 bg-black/40 hover:border-white/20'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-indigo-300 font-bold">{t.sku}</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] uppercase ${badgeColor}`}>{t.outcome}</span>
                </div>
                <p className="text-gray-400 text-[10px] truncate">{t.topic}</p>
                <div className="text-[9px] text-gray-500">{t.created_at ? new Date(t.created_at).toLocaleTimeString() : ''}</div>
              </div>
            );
          })}
        </div>

        {/* Thread Messages */}
        <div className="md:col-span-2 space-y-3 max-h-[400px] overflow-y-auto pr-1">
          <div className="text-gray-400 text-[10px] mb-2 font-bold uppercase tracking-wider">
            {threadDetail ? `Thread: ${threadDetail.thread_id} (${threadDetail.sku})` : 'Select a negotiation thread'}
          </div>

          {threadDetail && threadDetail.messages && threadDetail.messages.map((m) => (
            <div key={`${threadDetail.thread_id}-${m.id}`} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 animate-fadeIn">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400" />
                  <span className="text-indigo-300 font-bold">{m.agent}</span>
                </div>
                <span className="text-[10px] text-gray-400">{m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}</span>
              </div>
              <div className="text-gray-200 text-xs font-sans whitespace-pre-wrap">
                {m.message}
              </div>
            </div>
          ))}

          {!threadDetail && (
            <div className="p-6 text-center text-gray-500 border border-dashed border-white/10 rounded-xl">
              Choose a thread on the left or run conflict demo to inspect dynamic multi-agent negotiation messages.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
