"use client";

import React, { useState } from 'react';
import { Button } from './Button';

export function ConciergeChat() {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'concierge'; text: string }>>([
    { sender: 'concierge', text: 'Hello! I am Concierge. Looking for sizing advice or product recommendations?' }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input;
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInput('');
    setTyping(true);

    setTimeout(() => {
      setTyping(false);
      setMessages(prev => [
        ...prev,
        {
          sender: 'concierge',
          text: `Based on your preference for tailored fits in ${userMsg}, I recommend our Aero Wool Overcoat. It runs true to size with a structured silhouette.`
        }
      ]);
    }, 1200);
  };

  return (
    <div className="fixed bottom-6 right-6 w-80 bg-[#12131A] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 flex flex-col font-sans">
      <div className="p-3 bg-white/5 border-b border-white/10 flex justify-between items-center font-mono text-xs">
        <span className="flex items-center gap-2 text-[#5EEAD4]">
          <span className="w-2 h-2 rounded-full bg-[#5EEAD4] animate-pulse" />
          Concierge AI [Active]
        </span>
        <span className="text-gray-500 text-[10px]">LIVE</span>
      </div>

      <div className="p-3 space-y-3 max-h-60 overflow-y-auto text-xs">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-2.5 rounded-xl max-w-[85%] ${
              m.sender === 'user'
                ? 'ml-auto bg-indigo-600 text-white'
                : 'bg-white/10 text-gray-200'
            }`}
          >
            {m.text}
          </div>
        ))}
        {typing && (
          <div className="p-2.5 rounded-xl bg-white/10 text-gray-400 italic text-[11px] animate-pulse">
            Concierge is typing...
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-2 border-t border-white/10 flex gap-2 bg-black/40">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about fit, bundling..."
          className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
        />
        <Button size="sm" type="submit">Send</Button>
      </form>
    </div>
  );
}
