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
    sizingFlags
  } = useStore();

  const [loaded, setLoaded] = useState(false);
  const [controlPlaneOpen, setControlPlaneOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'graph' | 'approvals' | 'audit' | 'negotiation'>('overview');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [cartOpen, setCartOpen] = useState(false);

  // Agent control plane simulated state
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [approvalItems, setApprovalItems] = useState<ApprovalQueueItem[]>([]);
  const [currentMargin, setCurrentMargin] = useState(0.24);
  const [marginFloor, setMarginFloor] = useState(0.20);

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

  const categories = ['All', 'Outerwear', 'Knitwear', 'Denim', 'Accessories', 'Footwear'];

  const filteredProducts = products.filter(p => {
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'graph', label: 'Agent Graph' },
    { id: 'approvals', label: 'Approvals' },
    { id: 'audit', label: 'Audit Log' },
    { id: 'negotiation', label: 'Negotiation' },
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans selection:bg-indigo-500 selection:text-white relative">
      {!loaded && <Preloader onComplete={() => setLoaded(true)} />}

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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" /> Autonomous Multi-Agent Store State
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Intelligence meets <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
                autonomous retail.
              </span>
            </h1>
            <p className="text-neutral-400 text-base sm:text-lg leading-relaxed">
              Five specialized AI agents collaborate in real-time to optimize pricing, curate collections, prevent margin violations with Profit Guard, and resolve customer support loops autonomously.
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

          {/* Decorative Gradient Shape */}
          <div className="relative w-full lg:w-96 h-80 flex items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600/20 via-purple-600/20 to-pink-600/20 rounded-3xl blur-2xl transform rotate-6 scale-95"></div>
            <div className="relative w-full h-full rounded-2xl bg-neutral-900/90 border border-neutral-800 p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm font-semibold text-white">Profit Guard Active</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Floor: 20%
                </span>
              </div>
              <div className="space-y-3 py-2">
                <div className="flex justify-between text-xs text-neutral-400">
                  <span>Sentinel Intercepts</span>
                  <span className="text-neutral-200 font-mono">1,428</span>
                </div>
                <div className="flex justify-between text-xs text-neutral-400">
                  <span>Margin Violations Blocked</span>
                  <span className="text-emerald-400 font-mono">42</span>
                </div>
                <div className="flex justify-between text-xs text-neutral-400">
                  <span>Active Agentic Nodes</span>
                  <span className="text-indigo-400 font-mono">5 / 5 Live</span>
                </div>
              </div>
              <div className="bg-neutral-950 rounded-xl p-3 border border-neutral-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-xs font-mono text-neutral-300">SKU-8821 Margin Safe</span>
                </div>
                <span className="text-xs text-indigo-400 font-medium">Verified</span>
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
                const hasOverride = priceOverrides[product.sku];
                const activePrice = hasOverride ? hasOverride.price : product.price;
                const sizingNote = sizingFlags[product.sku];

                return (
                  <div
                    key={product.sku}
                    className="group relative rounded-2xl bg-neutral-900/60 hover:bg-neutral-900 border border-neutral-800/80 hover:border-neutral-700 transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-md hover:shadow-2xl hover:-translate-y-1"
                  >
                    <div>
                      {/* Top image with hover zoom & stock pill */}
                      <div className="relative h-48 w-full overflow-hidden bg-neutral-950">
                        <Image
                          src={product.image || '/products/SKU-8821.svg'}
                          alt={product.name}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        
                        {/* Overlay badges */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10">
                          <span className="px-2 py-1 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-mono text-white tracking-wide border border-white/10">
                            {product.sku}
                          </span>
                          {product.stock <= 5 ? (
                            <span className="px-2 py-1 rounded-md bg-rose-500/90 text-white font-semibold text-[10px] shadow-md animate-pulse">
                              Only {product.stock} left
                            </span>
                          ) : product.tags[0] ? (
                            <span className="px-2 py-1 rounded-md bg-white/20 backdrop-blur-md text-[10px] font-medium text-white border border-white/10">
                              {product.tags[0]}
                            </span>
                          ) : null}
                        </div>

                        {/* Quick-add button that appears on hover */}
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-20">
                          <button
                            onClick={() => addToCart({ sku: product.sku, name: product.name, price: activePrice })}
                            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-xl flex items-center gap-2 transform translate-y-2 group-hover:translate-y-0 transition-all cursor-pointer"
                          >
                            <ShoppingBag className="w-4 h-4" /> Quick Add
                          </button>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-indigo-400 font-medium uppercase tracking-wider">
                            {product.category}
                          </span>
                          <div className="flex items-center gap-1 text-yellow-400 text-xs font-medium">
                            <Star className="w-3.5 h-3.5 fill-yellow-400" />
                            <span>{product.rating}</span>
                            <span className="text-neutral-500">({product.reviewCount})</span>
                          </div>
                        </div>

                        <h3 className="font-semibold text-neutral-100 text-sm sm:text-base group-hover:text-indigo-300 transition-colors line-clamp-1">
                          {product.name}
                        </h3>
                        <p className="text-xs text-neutral-400 line-clamp-2">
                          {product.description}
                        </p>

                        {sizingNote && (
                          <div className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{sizingNote}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 pt-0 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-white font-mono">
                            ${activePrice.toFixed(2)}
                          </span>
                          {hasOverride && (
                            <span className="text-xs text-neutral-500 line-through font-mono">
                              ${hasOverride.prevPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-neutral-400 font-mono">
                          Stock: {product.stock}
                        </span>
                      </div>

                      <button
                        onClick={() => addToCart({ sku: product.sku, name: product.name, price: activePrice })}
                        className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-indigo-600 text-neutral-200 hover:text-white font-medium text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </main>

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

            {/* Slide-Over Panel (520px, Dark Glass) */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full sm:w-[520px] bg-neutral-950/95 backdrop-blur-xl border-l border-neutral-800 z-50 flex flex-col shadow-2xl overflow-hidden"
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
                <button
                  onClick={() => setControlPlaneOpen(false)}
                  className="p-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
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
                    <div className="space-y-3">
                      <h3 className="text-xs font-mono uppercase text-neutral-400 tracking-wider">Active Safeguards</h3>
                      <div className="p-4 rounded-2xl bg-neutral-900/60 border border-neutral-800 space-y-2">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-white font-medium">Profit Guard Margin Floor</span>
                          <span className="font-mono text-emerald-400">20.0%</span>
                        </div>
                        <p className="text-xs text-neutral-400">
                          Sentinel automatically rejects any price reductions that bring gross margin below 20%.
                        </p>
                      </div>
                    </div>
                  </div>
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
    </div>
  );
}
