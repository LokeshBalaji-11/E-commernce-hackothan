"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, ArrowRight, ShieldAlert } from 'lucide-react';

interface ReviewSummary {
  themes: Array<{ theme: string; count: number; skus: string[] }>;
  spikes: Array<{ sku: string; theme: string; count: number; trend_pct: number }>;
}

interface ReviewIntelligenceTabProps {
  onViewApprovals: () => void;
}

export function ReviewIntelligenceTab({ onViewApprovals }: ReviewIntelligenceTabProps) {
  const [data, setData] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setData({
        themes: [
          { theme: 'Fit', count: 42, skus: ['SKU-JKT-001', 'SKU-JKT-002', 'SKU-APP-001'] },
          { theme: 'Quality', count: 28, skus: ['SKU-JKT-003', 'SKU-FTW-001'] },
          { theme: 'Shipping', count: 19, skus: ['SKU-ACC-001', 'SKU-APP-002'] },
          { theme: 'Value', count: 15, skus: ['SKU-APP-004', 'SKU-FTW-003'] }
        ],
        spikes: [
          { sku: 'SKU-JKT-001', theme: 'Fit', count: 12, trend_pct: 45 },
          { sku: 'SKU-JKT-002', theme: 'Quality', count: 8, trend_pct: 30 },
          { sku: 'SKU-APP-001', theme: 'Fit', count: 6, trend_pct: 22 }
        ]
      });
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-neutral-900 rounded-2xl"></div>
        <div className="h-40 bg-neutral-900 rounded-2xl"></div>
      </div>
    );
  }

  if (!data) return null;

  const totalMentions = data.themes.reduce((sum, t) => sum + t.count, 0);

  return (
    <div className="space-y-6">
      {/* Store-wide Theme Bars */}
      <div className="p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            <div>
              <h3 className="font-bold text-white text-sm">Store-wide Synthetic Review Themes</h3>
              <p className="text-[11px] text-neutral-400">Denominator: {totalMentions} total synthetic review theme mentions</p>
            </div>
          </div>
          <span className="text-xs font-mono text-neutral-400">Aggregated Analysis</span>
        </div>

        <div className="space-y-3">
          {data.themes.map((t, idx) => {
            const sharePct = Math.round((t.count / totalMentions) * 100);
            return (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-neutral-200 font-medium">{t.theme}</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-neutral-400">{sharePct}% share</span>
                    <span className="text-indigo-400 font-bold">{t.count} mentions</span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${sharePct}%` }}
                    transition={{ duration: 0.8, delay: idx * 0.1 }}
                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Spike Alert List */}
      <div className="p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-white text-sm">Review Sentiment Spikes</h3>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Action Required
          </span>
        </div>

        <div className="space-y-3">
          {data.spikes.map((spike, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-white">{spike.sku}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {spike.theme}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  {spike.count} recent synthetic complaints detected (+{spike.trend_pct}% surge)
                </p>
              </div>
              <button
                onClick={onViewApprovals}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                View proposed fix <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
