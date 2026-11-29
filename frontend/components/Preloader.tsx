"use client";

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

type PreloaderState = 'idle' | 'playing' | 'done';
let globalPreloaderState: PreloaderState = 'idle';

export function Preloader() {
  const containerRef = useRef<HTMLDivElement>(null);
  const lineGrowRef = useRef<HTMLDivElement>(null);
  const logLinesRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const wordmarkRef = useRef<HTMLSpanElement>(null);

  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    const force = params.get('preloader') === '1';
    if (force) {
      globalPreloaderState = 'idle';
      try { sessionStorage.removeItem('cos_intro_seen'); } catch(e) {}
      return true;
    }
    const seen = sessionStorage.getItem('cos_intro_seen');
    if (seen || globalPreloaderState === 'done') {
      globalPreloaderState = 'done';
      return false;
    }
    return true;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const force = params.get('preloader') === '1';
    if (force) {
      globalPreloaderState = 'idle';
      try { sessionStorage.removeItem('cos_intro_seen'); } catch(e) {}
    }

    if (globalPreloaderState === 'done') {
      setShouldRender(false);
      return;
    }

    const seen = sessionStorage.getItem('cos_intro_seen');
    if (seen && !force) {
      globalPreloaderState = 'done';
      setShouldRender(false);
      return;
    }

    if (globalPreloaderState === 'playing') {
      return;
    }

    globalPreloaderState = 'playing';
    document.body.style.overflow = 'hidden';

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      globalPreloaderState = 'done';

      try {
        sessionStorage.setItem('cos_intro_seen', 'true');
        document.documentElement.setAttribute('data-preloader', 'off');
      } catch (e) {}

      document.body.style.overflow = '';
      setShouldRender(false);
    };

    // Hard failsafe at 3.5s
    const failsafeTimer = setTimeout(() => {
      finish();
    }, 3500);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tl: gsap.core.Timeline | null = null;

    if (prefersReduced) {
      if (containerRef.current) {
        gsap.to(containerRef.current, {
          opacity: 0,
          duration: 0.5,
          onComplete: finish
        });
      } else {
        setTimeout(finish, 500);
      }
    } else {
      tl = gsap.timeline({
        onComplete: () => {
          clearTimeout(failsafeTimer);
          finish();
        }
      });

      if (lineGrowRef.current) {
        tl.fromTo(
          lineGrowRef.current,
          { width: '0%', opacity: 1 },
          { width: '100%', duration: 0.4, ease: 'power2.out' }
        );
      }

      const counterObj = { val: 0 };
      tl.to(
        counterObj,
        {
          val: 100,
          duration: 1.2,
          ease: 'power1.out',
          onUpdate: () => {
            if (counterRef.current) {
              counterRef.current.innerText = Math.floor(counterObj.val).toString().padStart(3, '0');
            }
          }
        },
        '0.4'
      );

      if (logLinesRef.current) {
        tl.to(logLinesRef.current, { opacity: 1, duration: 0.2 }, '0.4');
      }

      tl.fromTo(
        '.agent-orb',
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, stagger: 0.1, duration: 0.5, ease: 'back.out(1.7)' },
        '1.0'
      );

      tl.fromTo(
        '.agent-line',
        { strokeDashoffset: 100 },
        { strokeDashoffset: 0, duration: 0.6, stagger: 0.1, ease: 'power2.out' },
        '1.1'
      );

      if (wordmarkRef.current) {
        tl.fromTo(
          wordmarkRef.current,
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' },
          '1.2'
        );
      }

      if (containerRef.current) {
        tl.to(
          containerRef.current,
          {
            clipPath: 'circle(150% at 50% 50%)',
            duration: 0.8,
            ease: 'power4.inOut'
          },
          '2.2'
        );
      }
    }

    const handleSkip = (e: KeyboardEvent | MouseEvent) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
      if (tl) tl.kill();
      clearTimeout(failsafeTimer);
      if (containerRef.current) {
        gsap.to(containerRef.current, {
          opacity: 0,
          duration: 0.3,
          onComplete: finish
        });
      } else {
        finish();
      }
    };

    window.addEventListener('keydown', handleSkip);
    const el = containerRef.current;
    if (el) {
      el.addEventListener('click', handleSkip);
    }

    return () => {
      clearTimeout(failsafeTimer);
      window.removeEventListener('keydown', handleSkip);
      if (el) {
        el.removeEventListener('click', handleSkip);
      }
      document.body.style.overflow = '';
      if (tl) tl.kill();
    };
  }, []);

  if (!shouldRender) return null;

  return (
    <div
      id="preloader-overlay"
      ref={containerRef}
      className="fixed inset-0 z-50 bg-[#07080C] text-white flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden"
      style={{ clipPath: 'circle(0% at 50% 50%)' }}
    >
      <div className="film-grain"></div>

      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center pointer-events-none">
        <div ref={lineGrowRef} className="h-[1px] bg-indigo-500/85 shadow-[0_0_12px_rgba(99,102,241,0.8)]"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center space-y-10 max-w-2xl px-6 w-full">
        
        <div ref={logLinesRef} className="opacity-0 font-mono text-xs text-neutral-400 space-y-1.5 w-full max-w-md bg-neutral-950/80 p-4 rounded-xl border border-neutral-800/80 shadow-2xl backdrop-blur-md">
          <div className="flex items-center gap-2 text-emerald-400">
            <span>✓</span> <span>{"> mounting shared state"}</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-400">
            <span>✓</span> <span>{"> agents online 5/5"}</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-400">
            <span>✓</span> <span>{"> sentinel guardrails armed"}</span>
          </div>
        </div>

        <div ref={wordmarkRef} className="opacity-0 text-center space-y-2">
          <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight font-display bg-clip-text text-transparent bg-gradient-to-r from-white via-neutral-200 to-indigo-400">
            CommerceOS
          </h1>
          <p className="text-xs font-mono text-indigo-400 uppercase tracking-widest">
            Multi-Agent Control Plane
          </p>
        </div>

        <div className="relative w-64 h-64 flex items-center justify-center">
          <div className="absolute w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-400 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)]">
            <div className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></div>
          </div>

          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 256 256">
            {[
              { angle: 0 },
              { angle: 72 },
              { angle: 144 },
              { angle: 216 },
              { angle: 288 },
            ].map((node, i) => {
              const rad = (node.angle - 90) * (Math.PI / 180);
              const x2 = 128 + 80 * Math.cos(rad);
              const y2 = 128 + 80 * Math.sin(rad);
              return (
                <line
                  key={i}
                  x1="128"
                  y1="128"
                  x2={x2}
                  y2={y2}
                  stroke="rgba(99, 102, 241, 0.3)"
                  strokeWidth="1.5"
                  strokeDasharray="100"
                  className="agent-line"
                />
              );
            })}
          </svg>

          {[
            { name: 'Concierge', color: '#5EEAD4', angle: 0 },
            { name: 'Merchant', color: '#F5B94A', angle: 72 },
            { name: 'Ops', color: '#7C9CFF', angle: 144 },
            { name: 'Fulfillment', color: '#FF7AB6', angle: 216 },
            { name: 'Sentinel', color: '#A78BFA', angle: 288 },
          ].map((agent) => {
            const rad = (agent.angle - 90) * (Math.PI / 180);
            const x = 128 + 80 * Math.cos(rad) - 16;
            const y = 128 + 80 * Math.sin(rad) - 16;
            return (
              <div
                key={agent.name}
                className="agent-orb absolute w-8 h-8 rounded-full flex items-center justify-center opacity-0 scale-0 shadow-lg cursor-pointer group"
                style={{
                  left: `${x}px`,
                  top: `${y}px`,
                  backgroundColor: agent.color,
                  boxShadow: `0 0 18px ${agent.color}`,
                }}
                title={agent.name}
              >
                <div className="absolute -bottom-6 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900 text-white text-[10px] font-mono px-2 py-0.5 rounded border border-neutral-800 whitespace-nowrap z-30">
                  {agent.name}
                </div>
              </div>
            );
          })}
        </div>

        <div className="absolute bottom-8 left-8 font-mono text-4xl sm:text-5xl font-bold tracking-widest text-neutral-300">
          <span ref={counterRef}>000</span>%
        </div>

        <div className="absolute bottom-8 right-8 font-mono text-xs text-neutral-500 uppercase tracking-widest">
          [CLICK OR ESC TO SKIP]
        </div>

      </div>
    </div>
  );
}
