"use client";

import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Sparkles, Tag, AlertCircle, Package, TrendingUp, ShieldCheck } from 'lucide-react';

interface CartItem {
  sku: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemove: (sku: string) => void;
  onUpdateQty: (sku: string, delta: number) => void;
  onAddToCart: (product: { sku: string; name: string; price: number }, size?: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({ isOpen, onClose, items, onRemove, onUpdateQty, onAddToCart, onCheckout }: CartDrawerProps) {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typedSummary, setTypedSummary] = useState('');
  const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

  useEffect(() => {
    if (!isOpen || items.length === 0) {
      setInsights(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const payloadItems = items.map(i => ({ sku: i.sku, size: i.size || 'M', qty: i.quantity }));
        const res = await fetch('http://localhost:8000/cart/insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: payloadItems })
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.detail || 'Failed to fetch cart insights');
        }
        const data = await res.json();
        setInsights(data);
      } catch (err: any) {
        if (!useMocks) {
          setError(err.message || 'Error loading cart insights');
        } else {
          // Fallback mock fixture in mock mode
          setInsights({
            lines: items.map(i => ({
              sku: i.sku,
              name: i.name,
              deal_score: 82,
              verdict: 'great_deal',
              reasons: [{ label: 'Price', detail: 'benchmark (simulated) $120.00', source: 'price' }],
              fit_advice: null,
              stock_note: 'In stock',
              return_risk: 'low',
              bundle: null
            })),
            cart: {
              summary: 'Your cart contains great selections with high savings.',
              total_savings: 35.0,
              provider: 'template',
              model: 'mock',
              latency_ms: 10
            }
          });
        }
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [isOpen, items, useMocks]);

  // Typing animation for cart summary
  useEffect(() => {
    if (!insights?.cart?.summary) return;
    const text = insights.cart.summary;
    let idx = 0;
    setTypedSummary('');
    const interval = setInterval(() => {
      if (idx <= text.length) {
        setTypedSummary(text.substring(0, idx));
        idx++;
      } else {
        clearInterval(interval);
      }
    }, 20);
    return () => clearInterval(interval);
  }, [insights?.cart?.summary]);

  if (!isOpen) return null;

  const total = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg bg-[#12131A] text-white p-6 flex flex-col justify-between border-l border-white/10 shadow-2xl overflow-y-auto">
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-widest text-indigo-400">
                [CART DRAWER // AI INSIGHTS]
              </span>
              <span className={`px-2 py-0.5 rounded text-[9px] font-mono ${useMocks ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                {useMocks ? 'AI: DEMO MODE' : 'AI: LIVE'}
              </span>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white text-lg font-mono">×</button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono">
              Error: {error}
            </div>
          )}

          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {items.length === 0 ? (
              <div className="text-gray-500 font-mono text-xs py-12 text-center">
                Your cart is empty. Quick add an item from the storefront.
              </div>
            ) : loading && !insights ? (
              <div className="space-y-3">
                {[1, 2].map(n => (
                  <div key={n} className="p-4 rounded-xl bg-white/5 border border-white/10 animate-pulse space-y-3">
                    <div className="h-4 bg-white/10 rounded w-3/4" />
                    <div className="h-3 bg-white/10 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : (
              items.map((item, idx) => {
                const lineInsight = insights?.lines?.find((l: any) => l.sku === item.sku) || {};
                const dealScore = lineInsight.deal_score ?? 80;
                const verdict = lineInsight.verdict || 'great_deal';
                const reasons = lineInsight.reasons || [];
                const fitAdvice = lineInsight.fit_advice;
                const stockNote = lineInsight.stock_note;
                const bundle = lineInsight.bundle;

                const verdictColor = verdict === 'great_deal' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : (verdict === 'fair' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/40');

                return (
                  <div key={item.sku} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3 font-mono">
                    <div className="flex justify-between items-start gap-3">
                      <div className="w-12 h-12 rounded-lg bg-gradient-to-tr from-indigo-600/30 to-purple-600/30 flex items-center justify-center shrink-0 border border-white/10 text-xs font-bold">
                        {item.sku.slice(-3)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate text-white">{item.name}</div>
                        <div className="text-xs text-gray-400">${item.price.toFixed(2)} each</div>
                      </div>
                      {/* Deal score animated ring */}
                      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                        <svg className="w-10 h-10 transform -rotate-90">
                          <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" className="text-neutral-800 fill-none" />
                          <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="3" strokeDasharray="100" strokeDashoffset={100 - dealScore} className="text-emerald-400 fill-none transition-all duration-1000" />
                        </svg>
                        <span className="absolute text-[10px] font-bold">{dealScore}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className={`px-2 py-0.5 rounded text-[10px] uppercase border font-bold ${verdictColor}`}>
                        {verdict.replace('_', ' ')}
                      </span>
                      {reasons.map((r: any, rIdx: number) => (
                        <span key={rIdx} className="px-2 py-0.5 rounded text-[9px] bg-neutral-900 text-neutral-300 border border-neutral-800">
                          {r.label}: {r.detail}
                        </span>
                      ))}
                    </div>

                    {fitAdvice && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fitAdvice}</span>
                      </div>
                    )}

                    {stockNote && (
                      <div className="flex items-center gap-1.5 text-[11px] text-indigo-300 bg-indigo-500/10 p-2 rounded border border-indigo-500/20">
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span>{stockNote}</span>
                      </div>
                    )}

                    {bundle && (
                      <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-lg border border-white/10 text-[11px]">
                        <div>
                          <span className="text-purple-300 font-semibold">Bundle: {bundle.name}</span>
                          <span className="block text-[10px] text-gray-400">Save extra ${bundle.extra_savings}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => onAddToCart({ sku: bundle.sku, name: bundle.name, price: 45.0 })}
                        >
                          Add & save ${bundle.extra_savings}
                        </Button>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-white/5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-gray-400">Qty:</span>
                        <button onClick={() => onUpdateQty(item.sku, -1)} className="px-2 py-0.5 bg-white/10 rounded hover:bg-white/20">-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => onUpdateQty(item.sku, 1)} className="px-2 py-0.5 bg-white/10 rounded hover:bg-white/20">+</button>
                      </div>
                      <button onClick={() => onRemove(item.sku)} className="text-xs text-rose-400 hover:underline">Remove</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* AI Concierge Card */}
          {insights?.cart && (
            <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2 font-mono">
              <div className="flex justify-between items-center text-[10px] text-neutral-400">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="font-bold text-white">AI Concierge Summary</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 uppercase">{insights.cart.provider}</span>
                  <span>{insights.cart.latency_ms}ms</span>
                </div>
              </div>
              <p className="text-xs text-neutral-200 font-sans leading-relaxed">
                {typedSummary}
              </p>
              {insights.cart.total_savings > 0 && (
                <div className="text-[11px] text-emerald-400 font-semibold pt-1">
                  Total Cart Savings: ${insights.cart.total_savings.toFixed(2)}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-white/10 pt-4 space-y-4 font-mono">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total:</span>
            <span className="text-white font-bold">${total.toFixed(2)}</span>
          </div>
          <Button 
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-xl shadow-lg shadow-indigo-600/30" 
            onClick={onCheckout} 
            disabled={items.length === 0}
          >
            Place test order
          </Button>
        </div>
      </div>
    </div>
  );
}
