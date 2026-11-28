export type AgentName = 
  | 'Concierge'
  | 'Merchant Co-Pilot'
  | 'Ops & Pricing'
  | 'Fulfillment & CX'
  | 'Sentinel';

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  cost: number;
  price: number;
  margin: number;
  stock: number;
  created_at: string;
}

export interface Order {
  id: number;
  order_id: string;
  customer_id: number;
  total_amount: number;
  payment_method: string;
  status: string;
  rto_risk: number;
  created_at: string;
}

export interface ReturnItem {
  id: number;
  return_id: string;
  order_id: number;
  reason_text: string;
  status: string;
  created_at: string;
}

export interface AgentActivity {
  agent: AgentName;
  read: string;
  wrote: string;
  handed_off_to?: AgentName;
  timestamp: string;
  reasoning: string;
  provider: string;
  latency_ms: number;
}

export type NegotiationMessageType = 'PROPOSAL' | 'OBJECTION' | 'COUNTER_PROPOSAL' | 'VALIDATION';

export interface NegotiationMessage {
  thread_id: string;
  topic: string;
  type: NegotiationMessageType;
  agent: AgentName;
  params: Record<string, any>;
  evidence: string;
  timestamp: string;
}

export interface NegotiationResolution {
  thread_id: string;
  winner: AgentName;
  score_breakdown: Record<string, any>;
}

export interface ApprovalQueueItem {
  proposal_id: string;
  agent: AgentName;
  action_type: string;
  payload: string;
  status: 'pending' | 'approved' | 'rejected' | 'rolled_back';
  created_at: string;
}

export interface AuditLogItem {
  id: number;
  action: string;
  agent: AgentName;
  details: string;
  status: string;
  timestamp: string;
}

export interface SystemEvent {
  event_id: string;
  event_type: string;
  source_agent: AgentName;
  payload: string;
  timestamp: string;
}
