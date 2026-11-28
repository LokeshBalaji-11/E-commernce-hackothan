"use client";

import React from 'react';
import { AgentActivity } from '../src/contracts/types';

interface ActivityFeedProps {
  activities: AgentActivity[];
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <div className="text-gray-500 font-mono text-xs p-4 text-center border border-dashed border-white/10 rounded-xl">
        No recent activity recorded on event bus.
      </div>
    );
  }

  return (
    <div className="space-y-2 font-mono text-xs max-h-[300px] overflow-y-auto pr-1">
      {activities.map((act, idx) => (
        <div
          key={idx}
          className="p-3 rounded-lg bg-white/5 border border-white/5 flex items-start justify-between gap-3 animate-fadeIn"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">
                {act.agent}
              </span>
              <span className="text-gray-400">→</span>
              <span className="text-white font-medium">{act.reasoning}</span>
            </div>
            <div className="text-[10px] text-gray-500 flex gap-3">
              <span>Read: {act.read}</span>
              <span>Wrote: {act.wrote}</span>
              {act.handed_off_to && <span>Handoff: {act.handed_off_to}</span>}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] text-gray-300">
              {act.provider}
            </span>
            <span className="text-[9px] text-gray-500">{act.latency_ms}ms</span>
          </div>
        </div>
      ))}
    </div>
  );
}
