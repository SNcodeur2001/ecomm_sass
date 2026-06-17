import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  product_id: string;
  shop_id: string;
  name: string;
  price: number;
  image_path?: string | null;
  quantity: number;
};

type State = {
  items: CartItem[];
  shopId: string | null;
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  remove: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
};

export const useCart = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      shopId: null,
      add: (item, qty = 1) =>
        set((s) => {
          // If switching shop, clear cart
          if (s.shopId && s.shopId !== item.shop_id) {
            return { items: [{ ...item, quantity: qty }], shopId: item.shop_id };
          }
          const existing = s.items.find((i) => i.product_id === item.product_id);
          const items = existing
            ? s.items.map((i) => i.product_id === item.product_id ? { ...i, quantity: i.quantity + qty } : i)
            : [...s.items, { ...item, quantity: qty }];
          return { items, shopId: item.shop_id };
        }),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.product_id !== id) })),
      setQty: (id, qty) => set((s) => ({
        items: qty <= 0 ? s.items.filter((i) => i.product_id !== id)
          : s.items.map((i) => i.product_id === id ? { ...i, quantity: qty } : i),
      })),
      clear: () => set({ items: [], shopId: null }),
      total: () => get().items.reduce((a, i) => a + i.price * i.quantity, 0),
      count: () => get().items.reduce((a, i) => a + i.quantity, 0),
    }),
    { name: "wa-shop-cart" },
  ),
);
