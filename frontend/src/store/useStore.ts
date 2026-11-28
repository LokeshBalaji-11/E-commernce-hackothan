import { create } from 'zustand';
import { PRODUCTS, Product } from '../data/products';

export interface CartItem {
  sku: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
}

export interface PriceOverride {
  price: number;
  prevPrice: number;
  by: string;
  at: string;
}

export interface Bundle {
  id: string;
  title: string;
  items: string[]; // skus
  bundlePrice: number;
  originalPrice: number;
}

interface StoreState {
  products: Product[];
  cart: CartItem[];
  priceOverrides: Record<string, PriceOverride>;
  bundles: Bundle[];
  sizingFlags: Record<string, string>;
  
  // Actions
  addToCart: (product: { sku: string; name: string; price: number }, size?: string) => void;
  removeFromCart: (sku: string) => void;
  updateCartQty: (sku: string, delta: number) => void;
  clearCart: () => void;
  
  applyPrice: (sku: string, newPrice: number, agent: string) => void;
  rollbackPrice: (sku: string) => void;
  
  addBundle: (bundle: Bundle) => void;
  removeBundle: (id: string) => void;
  
  setSizingFlag: (sku: string, flag: string) => void;
  decrementStock: (sku: string, qty: number) => void;
  resetAll: () => void;
}

export const useStore = create<StoreState>((set) => ({
  products: PRODUCTS,
  cart: [],
  priceOverrides: {},
  bundles: [
    {
      id: 'bnd_1',
      title: 'Winter Layers Bundle',
      items: ['SKU-8821', 'SKU-TOP-102'],
      bundlePrice: 135,
      originalPrice: 160
    }
  ],
  sizingFlags: {
    'SKU-JKT-002': 'Runs slightly small. Consider sizing up.'
  },

  addToCart: (product, size) => set((state) => {
    const existing = state.cart.find((i) => i.sku === product.sku && i.size === size);
    if (existing) {
      return {
        cart: state.cart.map((i) =>
          i.sku === product.sku && i.size === size
            ? { ...i, quantity: i.quantity + 1 }
            : i
        )
      };
    }
    return {
      cart: [...state.cart, { ...product, quantity: 1, size }]
    };
  }),

  removeFromCart: (sku) => set((state) => ({
    cart: state.cart.filter((i) => i.sku !== sku)
  })),

  updateCartQty: (sku, delta) => set((state) => ({
    cart: state.cart.map((i) => {
      if (i.sku === sku) {
        const next = i.quantity + delta;
        return next > 0 ? { ...i, quantity: next } : null;
      }
      return i;
    }).filter(Boolean) as CartItem[]
  })),

  clearCart: () => set({ cart: [] }),

  applyPrice: (sku, newPrice, agent) => set((state) => {
    const product = state.products.find((p) => p.sku === sku);
    if (!product) return state;
    const prevPrice = state.priceOverrides[sku]?.price ?? product.price;
    return {
      priceOverrides: {
        ...state.priceOverrides,
        [sku]: {
          price: newPrice,
          prevPrice,
          by: agent,
          at: new Date().toISOString()
        }
      },
      products: state.products.map((p) =>
        p.sku === sku ? { ...p, price: newPrice } : p
      )
    };
  }),

  rollbackPrice: (sku) => set((state) => {
    const override = state.priceOverrides[sku];
    if (!override) return state;
    const originalProduct = PRODUCTS.find((p) => p.sku === sku);
    if (!originalProduct) return state;

    const nextOverrides = { ...state.priceOverrides };
    delete nextOverrides[sku];

    return {
      priceOverrides: nextOverrides,
      products: state.products.map((p) =>
        p.sku === sku ? { ...p, price: originalProduct.price } : p
      )
    };
  }),

  addBundle: (bundle) => set((state) => ({
    bundles: [...state.bundles, bundle]
  })),

  removeBundle: (id) => set((state) => ({
    bundles: state.bundles.filter((b) => b.id !== id)
  })),

  setSizingFlag: (sku, flag) => set((state) => ({
    sizingFlags: { ...state.sizingFlags, [sku]: flag }
  })),

  decrementStock: (sku, qty) => set((state) => ({
    products: state.products.map((p) =>
      p.sku === sku ? { ...p, stock: Math.max(0, p.stock - qty) } : p
    )
  })),

  resetAll: () => set({
    products: PRODUCTS,
    cart: [],
    priceOverrides: {},
    bundles: [
      {
        id: 'bnd_1',
        title: 'Winter Layers Bundle',
        items: ['SKU-8821', 'SKU-TOP-102'],
        bundlePrice: 135,
        originalPrice: 160
      }
    ],
    sizingFlags: {
      'SKU-JKT-002': 'Runs slightly small. Consider sizing up.'
    }
  })
}));
