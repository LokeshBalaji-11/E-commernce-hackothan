"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { 
  ShoppingBag, Search, ShieldCheck, Activity, Layers, CheckCircle2, 
  Sparkles, TrendingUp, AlertTriangle, ArrowRight, X, Sliders, RefreshCcw, 
  ChevronRight, Star, MessageSquare
} from 'lucide-react';
import { useStore } from '../../src/store/useStore';
import { Preloader } from '@/components/Preloader';
import { AgentGraph } from '@/components/AgentGraph';
import { ApprovalQueueComponent } from '@/components/ApprovalQueueComponent';
import { ActivityFeed } from '@/components/ActivityFeed';
import { ProfitGuardGauge } from '@/components/ProfitGuardGauge';
import { ConciergeChat } from '@/components/ConciergeChat';
import { NegotiationPanel } from '@/components/NegotiationPanel';
import { CartDrawer } from '@/components/CartDrawer';
import { LiveTickerBar } from '@/components/LiveTickerBar';
import { ReviewIntelligenceTab } from '@/components/ReviewIntelligenceTab';
import { ProductReviewIntelCard } from '@/components/ProductReviewIntelCard';
import { ForecastingTab } from '@/components/ForecastingTab';
import { AgentRoster } from '@/components/AgentRoster';
import { AiInActionPanel } from '@/components/AiInActionPanel';
import { TopBarAiBadge } from '@/components/TopBarAiBadge';
import { mockEventReplayer } from '../../src/contracts/mockServer';
import { AgentActivity, ApprovalQueueItem, SystemEvent } from '../../src/contracts/types';

export default function DemoPage() {
  const { 
    products, 
    cart, 
    addToCart, 
    removeFromCart, 
    updateCartQty, 
    clearCart,
    priceOverrides,
    applyPrice,
    rollbackPrice,
    bundles,
    sizingFlags,
    decrementStock
  } = useStore();

  const [controlPlaneOpen, setControlPlaneOpen] = useState(false);
  const [panelExpanded, setPanelExpanded] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('commerceos_panel_expanded') === 'true';
    }
    return false;
  });
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'forecast' | 'graph' | 'approvals' | 'audit' | 'negotiation'>('overview');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cartOpen, setCartOpen] = useState(false);

  // Live store simulator state
  const [ordersToday, setOrdersToday] = useState(1428);
  const [revenueToday, setRevenueToday] = useState(124500);
  const [activeViewers, setActiveViewers] = useState(342);
  const [isPaused, setIsPaused] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: string; message: string }>>([]);
  const [orderCounter, setOrderCounter] = useState(1043);

  // Agent control plane simulated state
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [approvalItems, setApprovalItems] = useState<ApprovalQueueItem[]>([]);
  const [currentMargin, setCurrentMargin] = useState(0.24);
  const [marginFloor, setMarginFloor] = useState(0.20);
  const [forecastStatuses, setForecastStatuses] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('http://localhost:8000/forecast/summary')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const map: Record<string, string> = {};
          data.forEach(item => {
            map[item.sku] = item.status;
          });
          setForecastStatuses(map);
        }
      })
      .catch(err => console.error("Failed to load forecast summary in demo", err));
  }, []);

  useEffect(() => {
    setActivities([
      {
        agent: 'Sentinel',
        read: 'products.margin',
        wrote: 'audit_log',
        handed_off_to: 'Ops & Pricing',
        timestamp: new Date().toISOString(),
        reasoning: 'Initialized Profit Guard margin floor at 20.0%',
        provider: 'MOCK',
        latency_ms: 12
      }
    ]);
    setApprovalItems([
      {
        proposal_id: 'prop_price_882',
        agent: 'Ops & Pricing',
        action_type: 'PRICE_UPDATE',
        payload: JSON.stringify({ sku: 'SKU-8821', old_price: 50.0, new_price: 42.50 }),
        status: 'pending',
        created_at: new Date().toISOString()
      },
      {
        proposal_id: 'prop_sizing_sku-jkt-001',
        agent: 'Merchant Co-Pilot',
        action_type: 'UPDATE_SIZING_GUIDE',
        payload: JSON.stringify({ sku: 'SKU-JKT-001', recommendation: 'Runs small, size up' }),
        status: 'pending',
        created_at: new Date().toISOString()
      }
    ]);

    const unsubscribe = mockEventReplayer.subscribe((evt: SystemEvent) => {
      setActivities(prev => [
        {
          agent: evt.source_agent,
          read: 'event_bus',
          wrote: evt.event_type,
          timestamp: evt.timestamp,
          reasoning: `Processed event: ${evt.event_type}`,
          provider: 'MOCK',
          latency_ms: Math.floor(Math.random() * 40) + 10
        },
        ...prev
      ]);
    });
    return unsubscribe;
  }, []);

  // Live store simulator interval (4-6 seconds)
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      const inStockProducts = products.filter(p => p.stock > 0);
      if (inStockProducts.length === 0) return;

      const randomProduct = inStockProducts[Math.floor(Math.random() * inStockProducts.length)];
      const nextOrderNum = orderCounter + 1;
      setOrderCounter(nextOrderNum);

      const sizes = ['S', 'M', 'L', 'XL'];
      const randomSize = sizes[Math.floor(Math.random() * sizes.length)];

      decrementStock(randomProduct.sku, 1);
      setOrdersToday(prev => prev + 1);
      setRevenueToday(prev => prev + Math.round(randomProduct.price));

      const toastMessage = `Order #${nextOrderNum} · ${randomProduct.name} · Size ${randomSize}`;
      const toastId = Math.random().toString(36).substring(2, 9);
      setToasts(prev => [...prev.slice(-3), { id: toastId, message: toastMessage }]);

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== toastId));
      }, 4000);

      setActivities(prev => [
        {
          agent: 'Fulfillment & CX',
          read: 'store.orders',
          wrote: 'inventory.stock',
          timestamp: new Date().toISOString(),
          reasoning: `Processed Order #${nextOrderNum}: purchased ${randomProduct.name} (Size ${randomSize}) for $${randomProduct.price}`,
          provider: 'MOCK',
          latency_ms: Math.floor(Math.random() * 30) + 15
        },
        ...prev
      ]);

    }, Math.floor(Math.random() * 2000) + 4000);

    return () => clearInterval(interval);
  }, [isPaused, products, orderCounter, decrementStock]);

  // Active viewers drift effect
  useEffect(() => {
    if (isPaused) return;
    const viewerInterval = setInterval(() => {
      setActiveViewers(prev => Math.max(280, prev + (Math.floor(Math.random() * 7) - 3)));
    }, 3000);
    return () => clearInterval(viewerInterval);
  }, [isPaused]);

  const categories = ['All', 'Outerwear', 'Knitwear', 'Denim', 'Accessories', 'Footwear'];

  const filteredProducts = products.filter(p => {
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const lowStockCount = products.filter(p => p.stock <= 5).length;

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'forecast', label: 'Forecast' },
    { id: 'graph', label: 'Agent Graph' },
    { id: 'approvals', label: 'Approvals' },
    { id: 'audit', label: 'Audit Log' },
    { id: 'negotiation', label: 'Negotiation' },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-indigo-500 selection:text-white relative">

      {/* Sticky Glass Top Nav */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-neutral-950/80 border-b border-neutral-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          
          {/* Wordmark */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-neutral-200 to-neutral-400">
                CommerceOS
              </span>
              <span className="text-[10px] block font-mono text-indigo-400 tracking-wider uppercase">
                Multi-Agent Control Plane
              </span>
            </div>
          </div>

          {/* Search Input */}
          <div className="hidden md:flex items-center relative max-w-md w-full">
            <Search className="absolute left-3.5 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search products, SKUs, tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900/90 border border-neutral-800 rounded-full pl-10 pr-4 py-2 text-sm text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3">
            <TopBarAiBadge />
            
            {/* Agent Control Plane Pill */}
            <button
              onClick={() => setControlPlaneOpen(true)}
              className="group flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 hover:border-indigo-500/50 transition-all cursor-pointer shadow-sm hover:shadow-indigo-500/10"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-medium text-neutral-300 group-hover:text-white">
                Agent Control Plane
              </span>
              <Activity className="w-3.5 h-3.5 text-indigo-400 ml-0.5" />
            </button>

            {/* Cart Button with Count Badge */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white transition-all cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow-md">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>

        </div>
      </header>

      {/* Thin LIVE Ticker Bar Under Nav */}
      <LiveTickerBar 
        ordersToday={ordersToday}
        revenueToday={revenueToday}
        lowStockCount={lowStockCount}
        activeViewers={activeViewers}
        isPaused={isPaused}
        onTogglePause={() => setIsPaused(prev => !prev)}
      />

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 py-3 bg-neutral-950 border-b border-neutral-900">
        <div className="relative w-full">
          <Search className="absolute left-3.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search products, SKUs, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-neutral-900 border border-neutral-800 rounded-full pl-10 pr-4 py-2 text-sm text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-neutral-900/80 via-neutral-900/40 to-transparent border border-neutral-800/80 p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl space-y-6 z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/35 text-indigo-300 text-xs font-medium tracking-wide shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Autonomous Multi-Agent Store State
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Intelligence meets <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 animate-gradient">
                autonomous retail.
              </span>
            </h1>
            <p className="text-[#B6B9C6] text-base sm:text-lg leading-relaxed">
              <a 
                href="#agent-roster" 
                onClick={(e) => { 
                  e.preventDefault(); 
                  setControlPlaneOpen(true); 
                  setActiveTab('overview'); 
                }} 
                className="text-indigo-400 hover:text-indigo-300 underline font-medium cursor-pointer transition-colors"
              >
                Five specialized AI agents
              </a> collaborate in real-time to optimize pricing, curate collections, prevent margin violations with Profit Guard, and resolve customer support loops autonomously.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setControlPlaneOpen(true)}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
              >
                Explore Control Plane <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#catalog"
                className="px-6 py-3 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 font-medium text-sm border border-neutral-700/60 transition-all"
              >
                Browse Live Catalog
              </a>
            </div>
          </div>

          {/* Fixed Right-Hand Profit Guard Card (Glass Style, Uncut, Readable Numbers & Sparkline) */}
          <div className="relative w-full lg:w-[420px] shrink-0 z-10">
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600/20 via-purple-600/20 to-pink-600/20 rounded-3xl blur-2xl transform rotate-6 scale-95 pointer-events-none"></div>
            <div className="relative w-full rounded-2xl bg-neutral-900/95 border border-neutral-800/90 p-6 sm:p-7 flex flex-col justify-between shadow-2xl backdrop-blur-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-white block">Profit Guard</span>
                    <span className="text-[11px] text-emerald-400 font-mono">Active Margin Shield</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  Floor: 20.0%
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs text-neutral-300">
                  <span className="text-[#B6B9C6]">Sentinel Intercepts</span>
                  <span className="text-white font-mono font-bold text-sm">1,428</span>
                </div>
                <div className="flex justify-between items-center text-xs text-neutral-300">
                  <span className="text-[#B6B9C6]">Protected Margin</span>
                  <span className="text-emerald-400 font-mono font-bold text-sm">24.2% avg</span>
                </div>
                <div className="flex justify-between items-center text-xs text-neutral-300">
                  <span className="text-[#B6B9C6]">Active Agents</span>
                  <span className="text-indigo-400 font-mono font-bold text-sm">5 / 5 Live</span>
                </div>

                {/* Tiny Sparkline Preview */}
                <div className="pt-1">
                  <div className="flex justify-between items-center text-[10px] text-neutral-400 mb-1 font-mono">
                    <span>Margin Trend (24h)</span>
                    <span className="text-emerald-400">+1.8%</span>
                  </div>
                  <div className="h-8 w-full bg-neutral-950/90 rounded-lg border border-neutral-800/80 px-2 flex items-end gap-1 overflow-hidden">
                    {[40, 55, 48, 62, 75, 68, 85, 78, 92, 88, 95, 90].map((h, i) => (
                      <div 
                        key={i} 
                        style={{ height: `${h}%` }} 
                        className="flex-1 bg-gradient-to-t from-emerald-500/40 to-emerald-400 rounded-t-[2px]"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-neutral-950/95 rounded-xl p-3.5 border border-neutral-800/80 flex items-center justify-between shadow-inner">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-xs font-mono text-neutral-200">SKU-8821 Margin Safe</span>
                </div>
                <span className="text-xs font-mono text-indigo-400 font-semibold px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">Verified</span>
              </div>
            </div>
          </div>
        </section>

        {/* Category Filter Chips */}
        <section id="catalog" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Curated Collections</h2>
              <p className="text-sm text-neutral-400">Live products managed by CommerceOS multi-agent engine.</p>
            </div>
            
            <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                      : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Responsive Product Grid (4 columns desktop, 2 mobile) */}
          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center rounded-3xl bg-neutral-900/40 border border-neutral-800">
              <p className="text-neutral-400 text-sm">No products found matching your search or category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map(product => {
                const override = priceOverrides[product.sku];
                const displayPrice = override ? override.price : product.price;
                const hasOverride = !!override;
                const sizingFlag = sizingFlags[product.sku];
                const isLowStock = product.stock <= 5 && product.stock > 0;
                const isSoldOut = product.stock === 0;

                return (
                  <motion.div
                    key={product.sku}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="group relative bg-neutral-900/60 hover:bg-neutral-900 border border-neutral-800 hover:border-indigo-500/40 rounded-2xl overflow-hidden flex flex-col justify-between shadow-lg hover:shadow-2xl hover:shadow-indigo-500/10 transition-all transform hover:-translate-y-1.5 hover:rotate-[0.5deg]"
                  >
                    <div>
                      {/* Image Container with Hover Zoom & Badges */}
                      <div className="relative aspect-square w-full bg-neutral-950 overflow-hidden">
                        <Image
                          src={`/products/${product.sku.toLowerCase()}.svg`}
                          alt={product.name}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                        {/* Top Badges */}
                        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                          {(forecastStatuses[product.sku] === 'stockout_risk' || forecastStatuses[product.sku] === 'reorder_soon') && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-500/90 text-neutral-950 backdrop-blur-md shadow-lg animate-pulse">
                              ⚡ Selling fast
                            </span>
                          )}
                          {isLowStock && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-500/90 text-neutral-950 backdrop-blur-md shadow-lg">
                              Only {product.stock} left
                            </span>
                          )}
                          {isSoldOut && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-rose-500/90 text-white backdrop-blur-md shadow-lg">
                              Sold Out
                            </span>
                          )}
                          {sizingFlag && (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-indigo-600/90 text-white backdrop-blur-md shadow-lg">
                              Runs small, size up
                            </span>
                          )}
                        </div>

                        {hasOverride && (
                          <div className="absolute top-3 right-3 z-10">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/90 text-neutral-950 backdrop-blur-md shadow-lg">
                              Updated by {override.by}
                            </span>
                          </div>
                        )}

                        {/* Quick Add Overlay Button on Hover */}
                        <div className="absolute inset-x-0 bottom-3 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20 px-3">
                          <button
                            onClick={() => addToCart({ sku: product.sku, name: product.name, price: displayPrice })}
                            disabled={isSoldOut}
                            className="w-full py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-neutral-950 font-semibold text-xs shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" /> Quick Add
                          </button>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider">
                            {product.category}
                          </span>
                          <div className="flex items-center gap-1 text-amber-400 text-xs">
                            <Star className="w-3 h-3 fill-amber-400" />
                            <span className="font-mono text-[11px]">{product.rating}</span>
                          </div>
                        </div>

                        <h3 className="font-bold text-white text-sm line-clamp-1 group-hover:text-indigo-300 transition-colors">
                          {product.name}
                        </h3>

                        <div className="flex items-baseline gap-2 pt-1">
                          <span className="font-mono font-bold text-white text-base">
                            ${displayPrice.toFixed(2)}
                          </span>
                          {hasOverride && (
                            <span className="font-mono text-xs text-neutral-500 line-through">
                              ${override.prevPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

      </main>

      {/* Live Order Toasts (Bottom-Left) */}
      <div className="fixed bottom-6 left-6 z-40 space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="pointer-events-auto bg-neutral-900/95 border border-indigo-500/40 text-neutral-200 px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-3 text-xs font-mono"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Slide-Over Agent Control Plane */}
      <AnimatePresence>
        {controlPlaneOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setControlPlaneOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            />

            {/* Slide-Over Panel (520px or 900px, Dark Glass) */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`fixed top-0 right-0 bottom-0 w-full ${panelExpanded ? 'sm:w-[900px]' : 'sm:w-[520px]'} bg-neutral-950/95 backdrop-blur-xl border-l border-neutral-800 z-50 flex flex-col shadow-2xl overflow-hidden transition-all duration-300`}
            >
              {/* Header */}
              <div className="p-6 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold text-white text-base">Agent Control Plane</h2>
                    <p className="text-xs text-neutral-400">Multi-Agent State & Profit Guard Engine</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const next = !panelExpanded;
                      setPanelExpanded(next);
                      sessionStorage.setItem('commerceos_panel_expanded', String(next));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-indigo-500/50 text-neutral-300 hover:text-white transition-all text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {panelExpanded ? 'Collapse (520px)' : 'Expand (900px)'}
                  </button>
                  <button
                    onClick={() => setControlPlaneOpen(false)}
                    className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-white transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Segmented Tab Bar with Sliding Indicator */}
              <div className="relative border-b border-neutral-800 bg-neutral-900/30 px-4">
                <div className="flex overflow-x-auto no-scrollbar relative space-x-2 py-2">
                  {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`relative px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer z-10 ${
                          isActive ? 'text-white' : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {tab.label}
                        {isActive && (
                          <motion.div
                            layoutId="activeTabIndicator"
                            className="absolute inset-0 bg-indigo-600 rounded-lg -z-10 shadow-sm shadow-indigo-600/30"
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Body Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <ProfitGuardGauge currentMargin={currentMargin} marginFloor={marginFloor} />
                    <AgentRoster expanded={panelExpanded} />
                    <AiInActionPanel />
                    <ProductReviewIntelCard 
                      sku="SKU-JKT-001" 
                      onViewApprovals={() => setActiveTab('approvals')}
                      isFixApproved={approvalItems.some(i => i.proposal_id === 'prop_sizing_sku-jkt-001' && i.status === 'approved')}
                    />
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <ReviewIntelligenceTab onViewApprovals={() => setActiveTab('approvals')} />
                )}

                {activeTab === 'forecast' && (
                  <ForecastingTab onViewApprovals={() => setActiveTab('approvals')} />
                )}

                {activeTab === 'graph' && (
                  <div className="h-[450px] rounded-2xl border border-neutral-800 overflow-hidden bg-neutral-900/40">
                    <AgentGraph />
                  </div>
                )}

                {activeTab === 'approvals' && (
                  <ApprovalQueueComponent 
                    items={approvalItems}
                    onDecide={(id, decision) => {
                      setApprovalItems(prev => prev.map(i => i.proposal_id === id ? { ...i, status: decision === 'approve' ? 'approved' : 'rejected' } : i));
                    }}
                  />
                )}

                {activeTab === 'audit' && (
                  <ActivityFeed activities={activities} />
                )}

                {activeTab === 'negotiation' && (
                  <NegotiationPanel onResolution={() => {}} />
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Concierge Chat Widget (Collapses to floating button when control plane is open) */}
      <div className="fixed bottom-6 right-6 z-40">
        {controlPlaneOpen ? (
          <button
            onClick={() => setControlPlaneOpen(false)}
            className="flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/30 transition-all cursor-pointer font-medium text-xs"
          >
            <MessageSquare className="w-4 h-4" /> Concierge Assistant
          </button>
        ) : (
          <div className="w-80 sm:w-96 shadow-2xl rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950/90 backdrop-blur-md">
            <ConciergeChat />
          </div>
        )}
      </div>

      {/* Cart Drawer */}
      <CartDrawer 
        isOpen={cartOpen} 
        onClose={() => setCartOpen(false)} 
        items={cart}
        onRemove={removeFromCart}
        onCheckout={() => alert('Proceeding to secure checkout...')}
      />

      {/* Footer with Replay Intro Link */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-neutral-500">
        <div>© 2026 CommerceOS · Irregulars Hackathon</div>
        <div>
          <a
            href="/demo?preloader=1"
            onClick={(e) => {
              e.preventDefault();
              try {
                sessionStorage.removeItem('cos_intro_seen');
              } catch(err) {}
              window.location.href = '/demo?preloader=1';
            }}
            className="text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
          >
            Replay intro
          </a>
        </div>
      </footer>
    </div>
  );
}
