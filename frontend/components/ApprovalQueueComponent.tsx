"use client";

import React, { useState } from 'react';
import { ApprovalQueueItem } from '../src/contracts/types';
import { Button } from './Button';

interface ApprovalQueueProps {
  items: ApprovalQueueItem[];
  onDecide: (proposalId: string, decision: 'approve' | 'reject' | 'rollback', reason?: string) => void;
  loadingId?: string | null;
}

export function ApprovalQueueComponent({ items, onDecide, loadingId }: ApprovalQueueProps) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reasonText, setReasonText] = useState('');

  if (items.length === 0) {
    return (
      <div className="text-gray-500 font-mono text-xs p-4 text-center border border-dashed border-white/10 rounded-xl">
        No pending approval items. Sentinel queue is clear.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        let payloadParsed: any = {};
        try {
          payloadParsed = JSON.parse(item.payload);
        } catch {
          payloadParsed = { raw: item.payload };
        }

        const isApproved = item.status === 'approved';
        const isRejected = item.status === 'rejected' || item.status === 'rolled_back';
        const isLoading = loadingId === item.proposal_id || loadingId === String(item.id);

        const cardClasses = isApproved
          ? 'p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 backdrop-blur-md transition-all space-y-3'
          : isRejected
          ? 'p-4 rounded-xl border border-rose-500/40 bg-rose-500/5 backdrop-blur-md transition-all space-y-3 animate-shake'
          : 'p-4 rounded-xl border border-white/10 bg-black/40 backdrop-blur-md transition-all space-y-3 hover:border-white/20';

        const badgeClasses = isApproved
          ? 'px-2 py-0.5 rounded uppercase text-[10px] tracking-wider bg-emerald-500/20 text-emerald-300'
          : isRejected
          ? 'px-2 py-0.5 rounded uppercase text-[10px] tracking-wider bg-rose-500/20 text-rose-300'
          : 'px-2 py-0.5 rounded uppercase text-[10px] tracking-wider bg-amber-500/20 text-amber-300';

        return (
          <div key={item.proposal_id || item.id} className={cardClasses}>
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-indigo-400 font-semibold">{item.agent}</span>
              <span className="text-gray-400">{item.action_type}</span>
              <span className={badgeClasses}>{item.status}</span>
            </div>

            <div className="bg-white/5 p-3 rounded-lg font-mono text-xs text-gray-300 space-y-1">
              <div className="text-gray-500 text-[10px]">PROPOSED DIFF:</div>
              {Object.entries(payloadParsed).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-gray-400">{k}:</span>
                  <span className="text-white font-semibold">{String(v)}</span>
                </div>
              ))}
            </div>

            {rejectingId === (item.proposal_id || item.id) ? (
              <div className="space-y-2 pt-2">
                <input
                  type="text"
                  placeholder="Enter rejection reason..."
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                />
                <div className="flex gap-2 justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setRejectingId(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={isLoading}
                    onClick={() => {
                      onDecide(item.proposal_id || String(item.id), 'reject', reasonText || 'Policy violation / manual rejection');
                      setRejectingId(null);
                      setReasonText('');
                    }}
                  >
                    {isLoading ? 'Rejecting...' : 'Confirm Reject'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 pt-1 justify-end">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={isLoading}
                  onClick={() => onDecide(item.proposal_id || String(item.id), 'rollback')}
                >
                  {isLoading ? 'Processing...' : 'Rollback'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={isLoading}
                  onClick={() => setRejectingId(item.proposal_id || String(item.id))}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={isLoading}
                  onClick={() => onDecide(item.proposal_id || String(item.id), 'approve')}
                >
                  {isLoading ? 'Approving...' : 'Approve'}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
