import React from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  agent?: 'concierge' | 'merchant' | 'ops' | 'fulfillment' | 'sentinel' | 'success' | 'danger';
  children: React.ReactNode;
  className?: string;
}

export function Badge({ agent = 'concierge', children, className }: BadgeProps) {
  const agentStyles = {
    concierge: 'bg-[#5EEAD4]/15 text-[#5EEAD4] border-[#5EEAD4]/30',
    merchant: 'bg-[#F5B94A]/15 text-[#F5B94A] border-[#F5B94A]/30',
    ops: 'bg-[#7C9CFF]/15 text-[#7C9CFF] border-[#7C9CFF]/30',
    fulfillment: 'bg-[#FF7AB6]/15 text-[#FF7AB6] border-[#FF7AB6]/30',
    sentinel: 'bg-[#A78BFA]/15 text-[#A78BFA] border-[#A78BFA]/30',
    success: 'bg-[#3DDC97]/15 text-[#3DDC97] border-[#3DDC97]/30',
    danger: 'bg-[#FF5C5C]/15 text-[#FF5C5C] border-[#FF5C5C]/30',
  };

  return (
    <span
      className={clsx(
        'px-2.5 py-0.5 text-xs font-mono uppercase tracking-wider rounded-full border inline-flex items-center gap-1.5',
        agentStyles[agent],
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      {children}
    </span>
  );
}
