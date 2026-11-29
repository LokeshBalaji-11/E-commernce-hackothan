"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, RotateCcw, ShieldAlert, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';

interface DemoDirectorBarProps {
  onSimulateReturns: () => void;
  onAgeInventory: () => void;
  onRunConflictDemo: () => void;
  onReset: () => void;
  isPresentationMode: boolean;
}

export function DemoDirectorBar({
  onSimulateReturns,
  onAgeInventory,
  onRunConflictDemo,
  onReset,
  isPresentationMode
}: DemoDirectorBarProps) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (isPresentationMode) return null;

  const handleAction = async (actionId: string, actionFn: () => void, successText: string) => {
    if (loadingAction) return;
    setLoadingAction(actionId);
    
    // Simulate short execution / sequence delay
    await new Promise(resolve => setTimeout(resolve, 800));
    actionFn();
    
    setLoadingAction(null);
    setToastMessage(successText);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  return (
    <>
      {/* Floating Glass Demo Director Bar */}
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-45 flex items-center gap-2 bg-neutral-900/90 border border-neutral-700/60 backdrop-blur-xl px-4 py-2.5 rounded-2xl shadow-2xl">
        <div className="flex items-center gap-2 pr-2 border-r border-neutral-800 text-[11px] font-mono text-neutral-400">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
          <span>Director</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleAction('returns', onSimulateReturns, 'Simulate 5 Returns executed successfully.')}
            disabled={loadingAction !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 text-xs font-medium border border-neutral-700/50 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingAction === 'returns' ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" /> : <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />}
            <span>Simulate Returns</span>
          </button>

          <button
            onClick={() => handleAction('age', onAgeInventory, 'Inventory Aging sequence applied.')}
            disabled={loadingAction !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 text-xs font-medium border border-neutral-700/50 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingAction === 'age' ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" /> : <Clock className="w-3.5 h-3.5 text-amber-400" />}
            <span>Age Inventory</span>
          </button>

          <button
            onClick={() => handleAction('conflict', onRunConflictDemo, 'Conflict Demo started. Opening Negotiation tab.')}
            disabled={loadingAction !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white text-xs font-medium shadow-lg shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingAction === 'conflict' ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" /> : <Play className="w-3.5 h-3.5 text-white" />}
            <span>Run Conflict Demo</span>
          </button>

          <button
            onClick={() => handleAction('reset', onReset, 'Store state reset to default.')}
            disabled={loadingAction !== null}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-neutral-300 hover:text-white text-xs font-medium border border-neutral-700/50 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingAction === 'reset' ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-neutral-300" /> : <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />}
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Completion Toast */}
      <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-50 pointer-events-none">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="pointer-events-auto bg-neutral-900 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-2.5 text-xs font-mono"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
