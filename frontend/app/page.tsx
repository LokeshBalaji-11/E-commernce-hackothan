"use client";

import React, { useState } from 'react';
import { Preloader } from '@/components/Preloader';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';

export default function Home() {
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'agents' | 'approvals'>('overview');

  return (
    <>
      {!loaded && <Preloader onComplete={() => setLoaded(true)} />}

      <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 w-full">
        {/* LEFT: Editorial Light Storefront */}
        <section className="bg-[#F6F3EE] text-[#111] p-8 md:p-16 flex flex-col justify-between border-r border-gray-300/50 selection:bg-black selection:text-white">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
                [STOREFRONT // LIVE_CATALOG]
              </span>
              <span className="font-mono text-xs text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full">
                ● Sentinel Guard active
              </span>
            </div>

            <div className="space-y-3 pt-8">
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight font-display">
                Curated Luxury & Lifestyle.
              </h1>
              <p className="text-gray-600 text-lg max-w-md font-sans">
                Autonomous multi-agent orchestration optimizing discovery, pricing, fulfillment, and brand integrity in real-time.
              </p>
            </div>

            {/* Featured Product Preview */}
            <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { name: 'Aero Wool Overcoat', price: '$199.00', sku: 'SKU-JKT-001', tag: 'High Return Risk' },
                { name: 'Urban Puffer Jacket', price: '$89.00', sku: 'SKU-JKT-002', tag: 'Thin Margin 4.5%' },
              ].map((p) => (
                <div key={p.sku} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs text-gray-400">{p.sku}</span>
                    <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {p.tag}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg">{p.name}</h3>
                  <div className="flex justify-between items-center pt-2">
                    <span className="font-mono font-bold">{p.price}</span>
                    <Button size="sm" variant="secondary">View Fit & AI Notes</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-12 border-t border-gray-300 flex justify-between items-center text-xs text-gray-500 font-mono">
            <span>TEAM IRREGULARS // HACKATHON 2026</span>
            <span>COMMERCEOS V0.1</span>
          </div>
        </section>

        {/* RIGHT: Dark Control Plane */}
        <section className="bg-[#07080C] text-white p-8 md:p-16 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <span className="font-mono text-xs uppercase tracking-widest text-indigo-400">
                [CONTROL PLANE // MULTI-AGENT ORCHESTRATION]
              </span>
              <div className="flex gap-2 font-mono text-xs">
                {(['overview', 'agents', 'approvals'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      activeTab === tab ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight font-display">System State</h2>
                  <p className="text-gray-400 text-sm">5 Agents sharing one live store state via event bus.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Card glow>
                    <div className="text-gray-400 text-xs font-mono">ACTIVE APPROVALS</div>
                    <div className="text-3xl font-bold mt-1 font-mono text-indigo-400">3</div>
                    <div className="text-xs text-gray-500 mt-1">Pending Sentinel Review</div>
                  </Card>
                  <Card>
                    <div className="text-gray-400 text-xs font-mono">PROFIT GUARD FLOOR</div>
                    <div className="text-3xl font-bold mt-1 font-mono text-emerald-400">12.0%</div>
                    <div className="text-xs text-gray-500 mt-1">Hard Margin Protection</div>
                  </Card>
                </div>

                {/* Live Agent Feed Preview */}
                <div className="space-y-3">
                  <div className="text-xs font-mono text-gray-400">RECENT AGENT ACTIONS</div>
                  {[
                    { agent: 'sentinel', text: 'Blocked price cut on SKU-JKT-002 (violates 12% margin floor)' },
                    { agent: 'fulfillment', text: 'Flagged 8 returns on SKU-JKT-001 for "tight shoulders"' },
                    { agent: 'ops', text: 'Generated demand forecast: 4 SKUs unsold 45+ days' },
                  ].map((act, i) => (
                    <div key={i} className="glass-panel p-3 rounded-lg flex items-center justify-between text-sm">
                      <span className="text-gray-300 font-sans">{act.text}</span>
                      <Badge agent={act.agent as any}>{act.agent}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'agents' && (
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight font-display">Active Agents</h2>
                <div className="space-y-3">
                  {[
                    { name: 'Concierge', role: 'Discovery, fit warnings, bundling', color: 'concierge' },
                    { name: 'Merchant Co-Pilot', role: 'Listing copy, review insights, campaigns', color: 'merchant' },
                    { name: 'Ops & Pricing', role: 'Demand forecasting, margin-safe pricing', color: 'ops' },
                    { name: 'Fulfillment & CX', role: 'Returns, refunds, routing, RTO risk', color: 'fulfillment' },
                    { name: 'Sentinel', role: 'Fraud detection, Profit Guard, approval queue', color: 'sentinel' },
                  ].map((ag) => (
                    <Card key={ag.name} className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-base">{ag.name}</h4>
                        <p className="text-xs text-gray-400 font-sans mt-0.5">{ag.role}</p>
                      </div>
                      <Badge agent={ag.color as any}>Online</Badge>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'approvals' && (
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight font-display">Sentinel Approval Queue</h2>
                <div className="space-y-3">
                  <Card className="border-indigo-500/30 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs text-indigo-300">PROP-001 // Ops & Pricing</span>
                      <Badge agent="sentinel">Pending Review</Badge>
                    </div>
                    <p className="text-sm">Proposal: Lower price on SKU-JKT-002 from $89.00 to $82.00 to clear slow inventory.</p>
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="primary">Approve</Button>
                      <Button size="sm" variant="danger">Reject & Rollback</Button>
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>

          <div className="pt-12 border-t border-white/10 flex justify-between items-center text-xs text-gray-500 font-mono">
            <span>BACKEND: FASTAPI :8000</span>
            <span>STATUS: ALL SYSTEMS NOMINAL</span>
          </div>
        </section>
      </main>
    </>
  );
}
