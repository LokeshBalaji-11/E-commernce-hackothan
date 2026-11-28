"use client";

import React, { useState, useEffect } from 'react';
import { Preloader } from '@/components/Preloader';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { AgentGraph } from '@/components/AgentGraph';
import { ApprovalQueueComponent } from '@/components/ApprovalQueueComponent';
import { ActivityFeed } from '@/components/ActivityFeed';
import { ProfitGuardGauge } from '@/components/ProfitGuardGauge';
import { ConciergeChat } from '@/components/ConciergeChat';
import { mockEventReplayer } from '../../src/contracts/mockServer';
import { AgentActivity, ApprovalQueueItem, SystemEvent } from '../../src/contracts/types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000';
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === '1' || true;

export default function DemoPage() {
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'graph' | 'approvals' | 'audit'>('overview');
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [approvalItems, setApprovalItems] = useState<ApprovalQueueItem[]>([]);
  const [currentMargin, setCurrentMargin] = useState(0.12);
  const [marginFloor, setMarginFloor] = useState(0.20);
  const [returnBannerActive, setReturnBannerActive] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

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
        payload: '{"sku": "SKU-8821", "old_price": 50.0, "new_price": 42.50}',
        status: 'pending',
        created_at: new Date().toISOString()
      }
    ]);

    if (USE_MOCKS) {
      const unsubscribe = mockEventReplayer.subscribe((evt: SystemEvent) => {
        setActivities(prev => [
          {
            agent: evt.source_agent,
            read: 'event_bus',
            wrote: evt.event_type,
            timestamp: evt.timestamp,
            reasoning: `Processed event: ${evt.event_type}`,
            provider: 'MOCK',
            latency_ms: Math.floor(Math.random() * 50) + 10
          },
          ...prev
        ]);
      });
      return unsubscribe;
    }
  }, []);

  const handleSimulateReturns = () => {
    setLoadingAction('returns');
    setTimeout(() => {
      if (USE_MOCKS) {
        mockEventReplayer.replaySequence('return-to-catalog', item => {
          if (item && item.action_type) {
            setApprovalItems(prev => [item, ...prev]);
          }
        });
      }
      setReturnBannerActive(true);
      setLoadingAction(null);
    }, 600);
  };

  const handleAgeInventory = () => {
    setLoadingAction('inventory');
    setTimeout(() => {
      if (USE_MOCKS) {
        mockEventReplayer.replaySequence('dead-stock-negotiation', item => {
          if (item && item.proposal_id) {
            setApprovalItems(prev => [item, ...prev]);
          }
        });
      }
      setLoadingAction(null);
    }, 600);
  };

  const handleRunConflict = () => {
    setLoadingAction('conflict');
    setTimeout(() => {
      setActivities(prev => [
        {
          agent: 'Sentinel',
          read: 'negotiation_threads',
          wrote: 'approval_queue',
          handed_off_to: 'Merchant Co-Pilot',
          timestamp: new Date().toISOString(),
          reasoning: 'Intercepted price conflict: Ops & Pricing markdown violated Profit Guard floor.',
          provider: 'GROQ',
          latency_ms: 184
        },
        ...prev
      ]);
      setLoadingAction(null);
    }, 600);
  };

  const handleResetDemo = () => {
    setLoadingAction('reset');
    setTimeout(() => {
      setReturnBannerActive(false);
      setCurrentMargin(0.24);
      setApprovalItems([
        {
          proposal_id: 'prop_price_882',
          agent: 'Ops & Pricing',
          action_type: 'PRICE_UPDATE',
          payload: '{"sku": "SKU-8821", "old_price": 50.0, "new_price": 42.50}',
          status: 'pending',
          created_at: new Date().toISOString()
        }
      ]);
      setLoadingAction(null);
    }, 600);
  };

  const handleDecide = (proposalId: string, decision: 'approve' | 'reject' | 'rollback') => {
    setApprovalItems(prev =>
      prev.map(item =>
        item.proposal_id === proposalId
          ? {
              ...item,
              status: decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'rolled_back'
            }
          : item
      )
    );
  };

  return (
    <>
      {!loaded && <Preloader onComplete={() => setLoaded(true)} />}

      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 w-full">
        {/* LEFT: Editorial Light Storefront */}
        <section className="bg-[#F6F3EE] text-[#111] p-8 md:p-12 flex flex-col justify-between border-r border-gray-300/50 selection:bg-black selection:text-white relative">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
                [COMMERCEOS // EDITORIAL STOREFRONT]
              </span>
              <span className="font-mono text-xs text-emerald-700 bg-emerald-100 px-2 py-1 rounded-full font-medium">
                ● Sentinel Guard Active
              </span>
            </div>

            {returnBannerActive && (
              <div className="bg-amber-100 border border-amber-300 text-amber-900 p-4 rounded-xl text-xs font-mono animate-slideDown flex justify-between items-center">
                <span>⚠️ Sizing & Return Advisory: Aero Wool Overcoat has a 14% higher return rate due to sleeve length. Concierge is advising customers.</span>
                <button onClick={() => setReturnBannerActive(false)} className="text-amber-700 font-bold px-2">×</button>
              </div>
            )}

            <div className="space-y-3 pt-4">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight font-display">
                Autonomous Curated Lifestyle.
              </h1>
              <p className="text-gray-600 text-sm max-w-md font-sans">
                Real-time multi-agent oversight optimizing product discovery, pricing margins, and fulfillment integrity.
              </p>
            </div>

            {/* Product Grid */}
            <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { name: 'Aero Wool Overcoat', price: '$199.00', sku: 'SKU-JKT-001', tag: 'High Return Risk' },
                { name: 'Urban Puffer Jacket', price: '$89.00', sku: 'SKU-JKT-002', tag: 'Optimal Margin' },
              ].map(p => (
                <div key={p.sku} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 group hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs text-gray-400">{p.sku}</span>
                    <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full font-mono">
                      {p.tag}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg font-display">{p.name}</h3>
                  <div className="flex justify-between items-center pt-2">
                    <span className="font-mono font-bold text-base">{p.price}</span>
                    <Button size="sm" variant="secondary">Quick Add</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-gray-300 flex justify-between items-center text-xs text-gray-500 font-mono">
            <span>TEAM IRREGULARS // HACKATHON</span>
            <span>STOREFRONT V0.1</span>
          </div>

          <ConciergeChat />
        </section>

        {/* RIGHT: Dark Control Plane */}
        <section className="bg-[#07080C] text-white p-8 md:p-12 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase tracking-widest text-indigo-400">
                [CONTROL PLANE // MULTI-AGENT ORCHESTRATION]
              </span>
              <div className="flex gap-1 font-mono text-xs bg-white/5 p-1 rounded-xl border border-white/10">
                {(['overview', 'graph', 'approvals', 'audit'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer capitalize ${
                      activeTab === tab ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Demo Control Bar */}
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 flex flex-wrap gap-2 items-center justify-between">
              <span className="font-mono text-xs text-gray-400">DEMO TRIGGERS:</span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={handleSimulateReturns} disabled={loadingAction !== null}>
                  {loadingAction === 'returns' ? 'Simulating...' : 'Simulate 5 Returns'}
                </Button>
                <Button size="sm" variant="secondary" onClick={handleAgeInventory} disabled={loadingAction !== null}>
                  {loadingAction === 'inventory' ? 'Aging...' : 'Age Inventory'}
                </Button>
                <Button size="sm" variant="secondary" onClick={handleRunConflict} disabled={loadingAction !== null}>
                  {loadingAction === 'conflict' ? 'Running...' : 'Run Conflict Demo'}
                </Button>
                <Button size="sm" variant="danger" onClick={handleResetDemo} disabled={loadingAction !== null}>
                  {loadingAction === 'reset' ? 'Resetting...' : 'Reset'}
                </Button>
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-6 animate-fadeIn">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ProfitGuardGauge currentMargin={currentMargin} marginFloor={marginFloor} />
                  <Card glow>
                    <div className="text-gray-400 text-xs font-mono">PENDING APPROVALS</div>
                    <div className="text-3xl font-bold mt-1 font-mono text-indigo-400">
                      {approvalItems.filter(i => i.status === 'pending').length}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1">Sentinel enforcement active</div>
                  </Card>
                </div>

                <div className="space-y-3">
                  <h3 className="font-mono text-xs text-gray-400 uppercase tracking-widest">Live Agent Topology</h3>
                  <AgentGraph />
                </div>
              </div>
            )}

            {activeTab === 'graph' && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="font-mono text-xs text-gray-400 uppercase tracking-widest">Shared Store State & Agent Graph</h3>
                <AgentGraph />
              </div>
            )}

            {activeTab === 'approvals' && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="font-mono text-xs text-gray-400 uppercase tracking-widest">Approval Queue & Sentinel Guard</h3>
                <ApprovalQueueComponent items={approvalItems} onDecide={handleDecide} />
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="font-mono text-xs text-gray-400 uppercase tracking-widest">Immutable Event Bus & Audit Log</h3>
                <ActivityFeed activities={activities} />
              </div>
            )}
          </div>

          <div className="pt-8 border-t border-white/10 flex justify-between items-center text-xs text-gray-500 font-mono">
            <span>API: {API_BASE}</span>
            <span>MOCK MODE: {USE_MOCKS ? 'ON' : 'OFF'}</span>
          </div>
        </section>
      </main>
    </>
  );
}
