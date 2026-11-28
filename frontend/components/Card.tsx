import React from 'react';
import { clsx } from 'clsx';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'dark' | 'light';
  glow?: boolean;
}

export function Card({
  children,
  variant = 'dark',
  glow = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-xl p-5 transition-all duration-300 relative overflow-hidden',
        variant === 'dark' ? 'glass-panel text-white' : 'glass-panel-light text-[#111] bg-white/80',
        glow && 'shadow-[0_0_30px_rgba(124,156,255,0.15)] border-indigo-500/30',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
