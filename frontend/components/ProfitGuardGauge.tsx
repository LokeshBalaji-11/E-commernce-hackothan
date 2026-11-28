"use client";

import React from 'react';

interface ProfitGuardGaugeProps {
  currentMargin: number; // e.g. 0.24 (24%)
  marginFloor: number;   // e.g. 0.20 (20%)
}

export function ProfitGuardGauge({ currentMargin, marginFloor }: ProfitGuardGaugeProps) {
  const isBreach = currentMargin < marginFloor;
  const percentage = Math.min(Math.max(currentMargin * 100, 0), 100);
  const floorPercentage = marginFloor * 100;

  return (
    <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3 font-mono">
      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-400">PROFIT GUARD MARGIN FLOOR</span>
        <span className={`px-2 py-0.5 rounded text-[10px] ${isBreach ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
          {isBreach ? '● BREACH DETECTED' : '● MARGIN SAFE'}
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-gray-300">
          <span>Current Margin: <strong className={isBreach ? 'text-rose-400' : 'text-emerald-400'}>{(currentMargin * 100).toFixed(1)}%</strong></span>
          <span>Floor: <strong>{(marginFloor * 100).toFixed(1)}%</strong></span>
        </div>
        <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden relative">
          <div
            className={`h-full transition-all duration-500 ${isBreach ? 'bg-rose-500' : 'bg-emerald-500'}`}
            style={{ width: `${percentage}%` }}
          />
          {/* Floor marker */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-glow"
            style={{ left: `${floorPercentage}%` }}
            title={`Margin Floor: ${floorPercentage}%`}
          />
        </div>
      </div>
      <div className="text-[10px] text-gray-500">
        Sentinel automatically intercepts any pricing mutation below the {floorPercentage}% floor.
      </div>
    </div>
  );
}
