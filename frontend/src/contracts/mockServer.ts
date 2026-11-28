import { AgentActivity, NegotiationMessage, ApprovalQueueItem, SystemEvent } from './types';

export interface DemoSequence {
  id: string;
  title: string;
  description: string;
  events: Array<{
    delay_ms: number;
    event: SystemEvent;
    negotiation?: NegotiationMessage;
    queue_item?: ApprovalQueueItem;
  }>;
}

export const DEMO_SEQUENCES: Record<string, DemoSequence> = {
  'return-to-catalog': {
    id: 'return-to-catalog',
    title: 'Return-to-Catalog Workflow',
    description: 'Fulfillment & CX processes a return, updates RTO risk, and hands off to Ops & Pricing for restocking.',
    events: [
      {
        delay_ms: 500,
        event: {
          event_id: 'evt_ret_01',
          event_type: 'RETURN_PROCESSED',
          source_agent: 'Fulfillment & CX',
          payload: JSON.stringify({ return_id: 'RET-9921', order_id: 'ORD-104', action: 'restock_approved' }),
          timestamp: new Date().toISOString()
        }
      },
      {
        delay_ms: 1500,
        event: {
          event_id: 'evt_ret_02',
          event_type: 'CATALOG_SYNC',
          source_agent: 'Ops & Pricing',
          payload: JSON.stringify({ sku: 'SKU-JKT-001', stock_restored: 1, reason: 'Verified return quality good' }),
          timestamp: new Date().toISOString()
        }
      }
    ]
  },
  'dead-stock-negotiation': {
    id: 'dead-stock-negotiation',
    title: 'Dead-Stock Negotiation & Profit Guard',
    description: 'Ops & Pricing proposes a markdown. Sentinel objects due to Profit Guard margin floor violation. Merchant Co-Pilot proposes a bundle counter. Sentinel validates.',
    events: [
      {
        delay_ms: 500,
        event: {
          event_id: 'evt_neg_01',
          event_type: 'NEGOTIATION_STARTED',
          source_agent: 'Ops & Pricing',
          payload: JSON.stringify({ thread_id: 'thr_ds_1', topic: 'Clearance SKU-8821' }),
          timestamp: new Date().toISOString()
        },
        negotiation: {
          thread_id: 'thr_ds_1',
          topic: 'Clearance SKU-8821',
          type: 'PROPOSAL',
          agent: 'Ops & Pricing',
          params: { sku: 'SKU-8821', proposed_price: 42.50, margin: 0.142 },
          evidence: 'Inventory aged 95 days. Holding cost is high.',
          timestamp: new Date().toISOString()
        }
      },
      {
        delay_ms: 1800,
        event: {
          event_id: 'evt_neg_02',
          event_type: 'NEGOTIATION_OBJECTION',
          source_agent: 'Sentinel',
          payload: JSON.stringify({ thread_id: 'thr_ds_1', objection: 'Margin floor violation (14.2% < 20%)' }),
          timestamp: new Date().toISOString()
        },
        negotiation: {
          thread_id: 'thr_ds_1',
          topic: 'Clearance SKU-8821',
          type: 'OBJECTION',
          agent: 'Sentinel',
          params: { sku: 'SKU-8821', current_margin: 0.142, floor: 0.20 },
          evidence: 'margin 14.2% < floor 20%; max safe discount 8%',
          timestamp: new Date().toISOString()
        }
      },
      {
        delay_ms: 2800,
        event: {
          event_id: 'evt_neg_02_b',
          event_type: 'NEGOTIATION_COUNTER',
          source_agent: 'Ops & Pricing',
          payload: JSON.stringify({ thread_id: 'thr_ds_1', counter: 'Revise individual markdown or bundle' }),
          timestamp: new Date().toISOString()
        },
        negotiation: {
          thread_id: 'thr_ds_1',
          topic: 'Clearance SKU-8821',
          type: 'COUNTER_PROPOSAL',
          agent: 'Ops & Pricing',
          params: { suggested_action: 'Apply safe 8% discount or bundle', sku: 'SKU-8821' },
          evidence: 'Ops & Pricing adjusts discount to respect 8% max safe threshold.',
          timestamp: new Date().toISOString()
        }
      },
      {
        delay_ms: 3600,
        event: {
          event_id: 'evt_neg_02_c',
          event_type: 'NEGOTIATION_COUNTER',
          source_agent: 'Merchant Co-Pilot',
          payload: JSON.stringify({ thread_id: 'thr_ds_1', counter: 'Bundle with SKU-TOP-102 at $79' }),
          timestamp: new Date().toISOString()
        },
        negotiation: {
          thread_id: 'thr_ds_1',
          topic: 'Clearance SKU-8821',
          type: 'COUNTER_PROPOSAL',
          agent: 'Merchant Co-Pilot',
          params: { suggested_bundle: 'SKU-8821 + SKU-TOP-102', bundle_price: 79.00 },
          evidence: 'Bundling preserves blended margin above 22%.',
          timestamp: new Date().toISOString()
        }
      },
      {
        delay_ms: 4500,
        event: {
          event_id: 'evt_neg_03',
          event_type: 'SENTINEL_VALIDATION',
          source_agent: 'Sentinel',
          payload: JSON.stringify({ status: 'approved', profit_guard: 'passed_via_bundle' }),
          timestamp: new Date().toISOString()
        },
        negotiation: {
          thread_id: 'thr_ds_1',
          topic: 'Clearance SKU-8821',
          type: 'VALIDATION',
          agent: 'Sentinel',
          params: { final_action: 'bundle_approved', blended_margin: 0.23 },
          evidence: 'Profit Guard margin floor (20%) satisfied by bundle pricing.',
          timestamp: new Date().toISOString()
        },
        queue_item: {
          proposal_id: 'prop_bundle_88',
          agent: 'Merchant Co-Pilot',
          action_type: 'CREATE_BUNDLE',
          payload: '{\"items\": [\"SKU-8821\", \"SKU-TOP-102\"], \"price\": 79.0}',
          status: 'pending',
          created_at: new Date().toISOString()
        }
      }
    ]
  },
  'finance-search': {
    id: 'finance-search',
    title: 'Finance Search & Margin Analysis',
    description: 'Sentinel and Ops & Pricing query margin health across top categories to verify safety thresholds.',
    events: [
      {
        delay_ms: 500,
        event: {
          event_id: 'evt_fin_01',
          event_type: 'FINANCE_PROGRESS',
          source_agent: 'Sentinel',
          payload: JSON.stringify({ query: 'margin_audit', status: 'scanning_categories', average_margin: 0.34 }),
          timestamp: new Date().toISOString()
        }
      }
    ]
  }
};

export const mockEventReplayer = {
  subscribers: [] as Array<(evt: SystemEvent) => void>,
  subscribe(cb: (evt: SystemEvent) => void) {
    this.subscribers.push(cb);
    return () => {
      this.subscribers = this.subscribers.filter(s => s !== cb);
    };
  },
  emit(evt: SystemEvent) {
    this.subscribers.forEach(cb => cb(evt));
  },
  replaySequence(seqId: string, onQueueItem?: (item: ApprovalQueueItem) => void) {
    const seq = DEMO_SEQUENCES[seqId];
    if (!seq) return;
    seq.events.forEach(step => {
      setTimeout(() => {
        this.emit(step.event);
        if (step.queue_item && onQueueItem) {
          onQueueItem(step.queue_item);
        }
      }, step.delay_ms);
    });
  }
};
