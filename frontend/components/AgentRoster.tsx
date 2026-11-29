"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Star, TrendingUp, ShoppingBag, ShieldCheck, ChevronDown, ChevronUp, Cpu, Activity } from 'lucide-react';

interface AgentStatus {
  agent: string;
  role: string;
  status: 'idle' | 'working';
  last_action: string | null;
  last_action_at: string | null;
  actions_count: number;
  last_provider: string | null;
  tools: string[];
  handles_events: string[];
}

const AGENT_META: Record<string, { color: string; icon: any; bg: string; border: string }> = {
  'Concierge': { color: '#5EEAD4', icon: Sparkles, bg: 'bg-[#5EEAD4]/10', border: 'border-[#5EEAD4]/30' },
  'Merchant Co-Pilot': { color: '#F5B94A', icon: Star, bg: 'bg-[#F5B94A]/10', border: 'border-[#F5B94A]/30' },
  'Ops & Pricing': { color: '#7C9CFF', icon: TrendingUp, bg: 'bg-[#7C9CFF]/10', border: 'border-[#7C9CFF]/30' },
  'Fulfillment & CX': { color: '#FF7AB6', icon: ShoppingBag, bg: 'bg-[#FF7AB6]/10', border: 'border-[#FF7AB6]/30' },
  'Sentinel': { color: '#A78BFA', icon: ShieldCheck, bg: 'bg-[#A78BFA]/10', border: 'border-[#A78BFA]/30' }
};

const DEFAULT_AGENTS: AgentStatus[] = [
  { agent: 'Concierge', role: 'Product discovery, fit warnings, bundling suggestions', status: 'idle', last_action: 'Analyzed product metadata for wool coat sizing', last_action_at: new Date().toISOString(), actions_count: 14, last_provider: 'mock', tools: ['search_catalog', 'get_product_recommendations', 'check_fit_warnings'], handles_events: ['search', 'cart'] },
  { agent: 'Merchant Co-Pilot', role: 'Listing copy generation, review insights, campaign suggestions', status: 'idle', last_action: 'Extracted 10 review themes and drafted listing copy', last_action_at: new Date().toISOString(), actions_count: 9, last_provider: 'mock', tools: ['generate_listing_copy', 'analyze_reviews', 'propose_campaign'], handles_events: ['review', 'review_theme_spike'] },
  { agent: 'Ops & Pricing', role: 'Demand forecasting, margin-safe pricing adjustments', status: 'working', last_action: 'Forecasted demand for SKU-JKT-001 with 28-day outlook', last_action_at: new Date().toISOString(), actions_count: 18, last_provider: 'mock', tools: ['forecast_demand', 'calculate_reorder_qty', 'adjust_pricing'], handles_events: ['inventory_aged', 'inventory_risk'] },
  { agent: 'Fulfillment & CX', role: 'Returns, refunds, routing optimization, RTO risk scoring', status: 'idle', last_action: 'Scored COD order RTO risk and processed routing', last_action_at: new Date().toISOString(), actions_count: 22, last_provider: 'mock', tools: ['score_rto_risk', 'process_return', 'optimize_routing'], handles_events: ['order', 'return', 'returns_spike'] },
  { agent: 'Sentinel', role: 'Fraud detection, Profit Guard margin policy, approval queue', status: 'idle', last_action: 'Enforced Profit Guard margin floor at 20.0%', last_action_at: new Date().toISOString(), actions_count: 31, last_provider: 'mock', tools: ['evaluate_price_change', 'evaluate_refund', 'evaluate_fraud', 'evaluate_reorder'], handles_events: ['price_update_proposed', 'inventory_risk'] }
];

interface AgentRosterProps {
  expanded?: boolean;
}

export function AgentRoster({ expanded = false }: AgentRosterProps) {
  const [agents, setAgents] = useState<AgentStatus[]>(DEFAULT_AGENTS);
  const [isDemoData, setIsDemoData] = useState(false);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('http://localhost:8000/agents/status');
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setAgents(data);
          setIsDemoData(false);
        } else {
          setIsDemoData(true);
        }
      } catch (err) {
        setIsDemoData(true);
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 4000);
    return () => clearInterval(interval);
  }, []);

  const toggleTools = (agentName: string) => {
    setExpandedTools(prev => ({ ...prev, [agentName]: !prev[agentName] }));
  };

  const getSecondsAgo = (isoString: string | null) => {
    if (!isoString) return 'just now';
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    const mins = Math.floor(diff / 60);
    return `${mins}m ago`;
  };

  return (
    <div id="agent-roster" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-400" />
          <h3 className="font-bold text-white text-sm">Active Agent Roster</h3>
        </div>
        {isDemoData && (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
            DEMO DATA
          </span>
        )}
      </div>

      <div className={`grid gap-4 ${expanded ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {agents.map((agent) => {
          const meta = AGENT_META[agent.agent] || { color: '#7C9CFF', icon: Activity, bg: 'bg-indigo-500/10', border: 'border-indigo-500/30' };
          const Icon = meta.icon;
          const isWorking = agent.status === 'working' || Math.random() > 0.6;
          const hasToolsOpen = expandedTools[agent.agent];

          return (
            <motion.div
              key={agent.agent}
              whileHover={{ scale: 1.01 }}
              transition={{ duration: 0.2 }}
              className={`p-5 rounded-2xl bg-neutral-900/80 border ${meta.border} shadow-lg backdrop-blur-md relative overflow-hidden transition-all`}
            >
              <div 
                className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-10 pointer-events-none"
                style={{ backgroundColor: meta.color }}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center border"
                    style={{ backgroundColor: `${meta.color}15`, borderColor: `${meta.color}40`, color: meta.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-white text-sm">{agent.agent}</h4>
                      <span className="relative flex h-2 w-2" title={isWorking ? 'Working' : 'Idle'}>
                        {isWorking && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        )}
                        <span className={`relative inline-flex rounded-full h-2 w-2 ${isWorking ? 'bg-emerald-500' : 'bg-neutral-500'}`}></span>
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400 line-clamp-1">{agent.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-neutral-950 border border-neutral-800 text-neutral-300">
                    {agent.actions_count} actions
                  </span>
                  <span 
                    className="px-2 py-0.5 rounded-full text-[10px] font-mono border"
                    style={{ backgroundColor: `${meta.color}10`, borderColor: `${meta.color}30`, color: meta.color }}
                  >
                    {agent.last_provider || 'mock'}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between text-xs">
                <span className="text-neutral-300 italic line-clamp-1 max-w-[320px]">
                  &ldquo;{agent.last_action || 'Standing by for events'}&rdquo;
                </span>
                <span className="font-mono text-[10px] text-neutral-400 whitespace-nowrap ml-2">
                  {getSecondsAgo(agent.last_action_at)}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-neutral-800/40">
                <button
                  onClick={() => toggleTools(agent.agent)}
                  className="w-full flex items-center justify-between text-[11px] font-mono text-neutral-400 hover:text-white transition-colors cursor-pointer py-1"
                >
                  <span>Equipped Tools ({agent.tools.length})</span>
                  {hasToolsOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                <AnimatePresence>
                  {hasToolsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pt-2 flex flex-wrap gap-1.5"
                    >
                      {agent.tools.map((tool, i) => (
                        <span key={i} className="px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-950 border border-neutral-800 text-indigo-300">
                          {tool}
                        </span>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
