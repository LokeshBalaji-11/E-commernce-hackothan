"use client";

import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function TopBarAiBadge() {
  const [showTooltip, setShowTooltip] = useState(false);
  const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === '1';

  const config = useMocks ? {
    text: 'FIXTURES',
    color: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
    tooltip: 'Running in mock/fixture mode with simulated data.'
  } : {
    text: 'LIVE API',
    color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-500',
    tooltip: 'Connected to live FastAPI backend at ' + (process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000')
  };

  return (
    <div className="relative">
      <div 
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono cursor-pointer transition-all ${config.color}`}
      >
        <span className={`w-2 h-2 rounded-full ${config.dot} animate-pulse`} />
        <span>{config.text}</span>
        <HelpCircle className="w-3.5 h-3.5 opacity-70" />
      </div>

      {showTooltip && (
        <div className="absolute top-full right-0 mt-2 w-72 p-3 rounded-xl bg-neutral-900 border border-neutral-800 shadow-2xl text-xs text-neutral-300 z-50 backdrop-blur-md">
          <p className="font-bold text-white mb-1">API Execution Mode</p>
          <p>{config.tooltip}</p>
        </div>
      )}
    </div>
  );
}
