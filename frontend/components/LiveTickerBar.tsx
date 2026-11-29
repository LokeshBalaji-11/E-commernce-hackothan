"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, ShoppingBag, Users, AlertTriangle, Pause, Play } from 'lucide-react';

interface LiveTickerBarProps {
  ordersToday: number;
  revenueToday: number;
  lowStockCount: number;
  activeViewers: number;
  isPaused: boolean;
  onTogglePause: () => void;
}

function formatNum(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function LiveTickerBar({
  ordersToday,
  revenueToday,
  lowStockCount,
  activeViewers,
  isPaused,
  onTogglePause
}: LiveTickerBarProps) {
  return (
    <div className="w-full bg-neutral-900/90 border-b border-neutral-800/80 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-2.5 text-xs text-neutral-300 font-mono flex flex-wrap items-center justify-between gap-4 z-30">
      <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {!isPaused && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isPaused ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
          </span>
          <span className="text-neutral-300 uppercase tracking-wider text-[10px] font-bold">
            {isPaused ? 'SIMULATOR PAUSED' : 'SIMULATED LIVE FEED'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-neutral-800 pl-4">
          <ShoppingBag className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-neutral-400">Orders Today:</span>
          <motion.span 
            key={ordersToday}
            initial={{ scale: 1.2, color: '#818cf8' }}
            animate={{ scale: 1, color: '#ffffff' }}
            className="font-bold"
            suppressHydrationWarning
          >
            {formatNum(ordersToday)}
          </motion.span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-neutral-800 pl-4">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-neutral-400">Revenue:</span>
          <motion.span 
            key={revenueToday}
            initial={{ scale: 1.2, color: '#34d399' }}
            animate={{ scale: 1, color: '#ffffff' }}
            className="font-bold text-emerald-400"
            suppressHydrationWarning
          >
            ${formatNum(revenueToday)}
          </motion.span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-neutral-800 pl-4">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-neutral-400">Low Stock SKUs:</span>
          <span className="font-bold text-amber-400" suppressHydrationWarning>{lowStockCount}</span>
        </div>

        <div className="flex items-center gap-1.5 border-l border-neutral-800 pl-4">
          <Users className="w-3.5 h-3.5 text-pink-400" />
          <span className="text-neutral-400">Active Viewers:</span>
          <motion.span 
            key={activeViewers}
            initial={{ opacity: 0.5 }}
            animate={{ opacity: 1 }}
            className="font-bold text-pink-400"
            suppressHydrationWarning
          >
            {activeViewers}
          </motion.span>
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        <button
          onClick={onTogglePause}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 border border-neutral-700/60 transition-all cursor-pointer text-[11px]"
        >
          {isPaused ? <Play className="w-3 h-3 text-emerald-400" /> : <Pause className="w-3 h-3 text-amber-400" />}
          <span>{isPaused ? 'Resume Stream' : 'Pause Stream'}</span>
        </button>
      </div>
    </div>
  );
}
