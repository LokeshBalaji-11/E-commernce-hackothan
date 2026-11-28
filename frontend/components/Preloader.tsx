"use client";

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export function Preloader({ onComplete }: { onComplete: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const svgLineRef = useRef<SVGSVGElement>(null);
  const [statusText, setStatusText] = useState('booting shared state...');

  useEffect(() => {
    // Check if played this session
    const hasPlayed = sessionStorage.getItem('commerceos_preloader_played');
    if (hasPlayed) {
      onComplete();
      return;
    }

    // Check prefers-reduced-motion
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      sessionStorage.setItem('commerceos_preloader_played', 'true');
      onComplete();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        sessionStorage.setItem('commerceos_preloader_played', 'true');
        onComplete();
      },
    });

    // Step 1: Status lines
    tl.to({}, { duration: 0.3, onStart: () => setStatusText('booting shared state...') })
      .to({}, { duration: 0.3, onStart: () => setStatusText('agents online: 5/5') })
      .to({}, { duration: 0.3, onStart: () => setStatusText('sentinel guardrails armed') });

    // Step 2 & 4: Wordmark reveal & Counter 000 -> 100
    const counterObj = { val: 0 };
    tl.to(counterObj, {
      val: 100,
      duration: 1.2,
      ease: 'power2.out',
      onUpdate: () => {
        if (counterRef.current) {
          counterRef.current.innerText = Math.floor(counterObj.val).toString().padStart(3, '0');
        }
      },
    }, '-=0.5');

    // Step 3: Five agent nodes lighting up along SVG line
    tl.to('.agent-node', {
      scale: 1.2,
      opacity: 1,
      stagger: 0.15,
      ease: 'back.out(1.7)',
    }, '-=1.0');

    // Step 5: Clip path wipe upward exit
    tl.to(containerRef.current, {
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
      duration: 0.8,
      ease: 'power4.inOut',
    }, '+=0.2');

    // Skip handler
    const handleSkip = () => {
      tl.progress(1);
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') handleSkip();
    });

    return () => {
      tl.kill();
    };
  }, [onComplete]);

  return (
    <div
      ref={containerRef}
      onClick={() => {
        sessionStorage.setItem('commerceos_preloader_played', 'true');
        onComplete();
      }}
      className="fixed inset-0 z-50 bg-[#07080C] text-white flex flex-col items-center justify-center cursor-pointer select-none"
      style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' }}
    >
      <div className="absolute top-8 left-8 font-mono text-xs text-gray-400">
        [SYS_BOOT_SEQUENCE // TEAM IRREGULARS]
      </div>
      <div className="absolute top-8 right-8 font-mono text-xs text-gray-500">
        [ESC TO SKIP]
      </div>

      <div className="text-center space-y-8 max-w-xl px-4">
        {/* Status text */}
        <div className="font-mono text-sm text-indigo-400 h-6">
          &gt; {statusText}
        </div>

        {/* Wordmark */}
        <h1 ref={textRef} className="text-6xl md:text-7xl font-bold tracking-tighter font-display">
          Commerce<span className="text-indigo-400">OS</span>
        </h1>

        {/* 5 Agent Nodes & SVG Line */}
        <div className="relative py-6 w-72 mx-auto">
          <svg className="absolute top-1/2 left-0 w-full h-2 -translate-y-1/2 overflow-visible" ref={svgLineRef}>
            <line x1="0" y1="1" x2="100%" y2="1" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
          <div className="flex justify-between relative z-10">
            {[
              { name: 'Concierge', color: '#5EEAD4' },
              { name: 'Merchant', color: '#F5B94A' },
              { name: 'Ops', color: '#7C9CFF' },
              { name: 'Fulfillment', color: '#FF7AB6' },
              { name: 'Sentinel', color: '#A78BFA' },
            ].map((agent, i) => (
              <div
                key={agent.name}
                className="agent-node w-5 h-5 rounded-full opacity-30 scale-75 transition-transform"
                style={{ backgroundColor: agent.color, boxShadow: `0 0 15px ${agent.color}` }}
                title={agent.name}
              />
            ))}
          </div>
        </div>

        {/* Large counter */}
        <div className="font-mono text-5xl md:text-6xl font-bold text-gray-300 tracking-widest">
          <span ref={counterRef}>000</span>%
        </div>
      </div>
    </div>
  );
}
