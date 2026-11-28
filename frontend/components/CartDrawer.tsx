"use client";

import React from 'react';
import { Button } from './Button';

interface CartItem {
  sku: string;
  name: string;
  price: number;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemove: (sku: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({ isOpen, onClose, items, onRemove, onCheckout }: CartDrawerProps) {
  if (!isOpen) return null;

  const total = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-[#12131A] text-white p-6 flex flex-col justify-between border-l border-white/10 shadow-2xl">
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-white/10 pb-4">
            <span className="font-mono text-xs uppercase tracking-widest text-indigo-400">
              [CART DRAWER // LIVE STATE]
            </span>
            <button onClick={onClose} className="text-gray-400 hover:text-white text-lg font-mono">×</button>
          </div>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {items.length === 0 ? (
              <div className="text-gray-500 font-mono text-xs py-12 text-center">
                Your cart is empty. Quick add an item from the storefront.
              </div>
            ) : (
              items.map((item) => (
                <div key={item.sku} className="p-3 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center font-mono">
                  <div>
                    <div className="text-sm font-semibold">{item.name}</div>
                    <div className="text-xs text-gray-400">${item.price.toFixed(2)} × {item.quantity}</div>
                  </div>
                  <button
                    onClick={() => onRemove(item.sku)}
                    className="text-xs text-rose-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-4 font-mono">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total:</span>
            <span className="text-white font-bold">${total.toFixed(2)}</span>
          </div>
          <Button className="w-full" onClick={onCheckout} disabled={items.length === 0}>
            Proceed to Secure Checkout
          </Button>
        </div>
      </div>
    </div>
  );
}
