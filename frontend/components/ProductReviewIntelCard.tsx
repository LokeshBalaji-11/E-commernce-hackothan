"use client";

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, MessageSquare, Sparkles, ArrowRight } from 'lucide-react';

interface ReviewTheme {
  theme: string;
  count: number;
  share: number;
  trend: 'up' | 'down' | 'flat';
  trend_pct: number;
  quotes: string[];
}

interface SuggestedFix {
  proposal_id: string;
  agent: string;
  action_type: string;
  title: string;
  description: string;
  payload: string;
  status: string;
}

interface ProductReviewIntelProps {
  sku: string;
  onViewApprovals: () => void;
  isFixApproved?: boolean;
}

export function ProductReviewIntelCard({ sku, onViewApprovals, isFixApproved }: ProductReviewIntelProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ total_reviews: number; themes: ReviewTheme[]; suggested_fix: SuggestedFix } | null>(null);

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      setData({
        total_reviews: 24,
        themes: [
          { theme: 'Fit', count: 14, share: 0.58, trend: 'up', trend_pct: 24, quotes: ["Sizing is slightly snug across the shoulders.", "Recommend going up one size for best fit."] },
          { theme: 'Quality', count: 10, share: 0.32, trend: 'up', trend_pct: 12, quotes: ["Exceptional craftsmanship and material.", "Feels very premium for the price point."] }
        ],
        suggested_fix: {
          proposal_id: `prop_sizing_${sku.toLowerCase()}`,
          agent: 'Merchant Co-Pilot',
          action_type: 'UPDATE_SIZING_GUIDE',
          title: "Update sizing guide: 'Runs small, size up'",
          description: 'Multiple customers mentioned fit tightness. Merchant Co-Pilot proposes updating product metadata to advise sizing up.',
          payload: `{"sku": "${sku}", "recommendation": "Runs small, size up"}`,
          status: 'pending'
        }
      });
      setLoading(false);
    }, 600);
  }, [sku]);

  if (loading) {
    return (
      <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-6 space-y-4 animate-pulse">
        <div className="h-5 bg-neutral-800 rounded w-1/3"></div>
        <div className="space-y-3">
          <div className="h-10 bg-neutral-800/80 rounded-xl"></div>
          <div className="h-10 bg-neutral-800/80 rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-6 space-y-6 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-white text-sm">What Shoppers Say</h3>
            <p className="text-xs text-neutral-400">Based on {data.total_reviews} synthetic reviews</p>
          </div>
        </div>
        {isFixApproved && (
          <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Fix Applied
          </span>
        )}
      </div>

      {/* Theme Chips & Counts */}
      <div className="flex flex-wrap gap-2">
        {data.themes.map((t, idx) => (
          <div key={idx} className="px-3 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center gap-2 text-xs font-mono">
            <span className="text-white font-medium">{t.theme}</span>
            <span className="text-indigo-400 font-bold">· {t.count}</span>
          </div>
        ))}
      </div>

      {/* Animated Horizontal Bars & Trends */}
      <div className="space-y-4">
        {data.themes.map((t, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-300 font-medium">{t.theme}</span>
              <div className="flex items-center gap-2 font-mono">
                <span className={`flex items-center gap-0.5 text-[11px] ${t.trend === 'up' ? 'text-emerald-400' : 'text-neutral-400'}`}>
                  {t.trend === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  +{t.trend_pct}%
                </span>
                <span className="text-neutral-400">{Math.round(t.share * 100)}%</span>
              </div>
            </div>
            <div className="h-2 w-full bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${t.share * 100}%` }}
                transition={{ duration: 0.8, delay: idx * 0.1 }}
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Two Quotes */}
      <div className="space-y-2 pt-2 border-t border-neutral-800">
        <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">Sample Shopper Quotes</span>
        <div className="grid gap-2">
          {data.themes[0]?.quotes.slice(0, 2).map((quote, i) => (
            <div key={i} className="p-3 rounded-xl bg-neutral-950/60 border border-neutral-800/80 text-xs text-neutral-300 italic">
              &ldquo;{quote}&rdquo;
            </div>
          ))}
        </div>
      </div>

      {/* Suggested Fix Action */}
      {!isFixApproved && data.suggested_fix && (
        <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/30 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs font-bold text-white">{data.suggested_fix.title}</span>
            </div>
            <p className="text-[11px] text-neutral-400 line-clamp-1">{data.suggested_fix.description}</p>
          </div>
          <button
            onClick={onViewApprovals}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center gap-1.5"
          >
            View Fix <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
