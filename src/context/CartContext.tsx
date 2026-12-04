import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MenuItem, Store } from "../lib/types";

export type CartLine = {
  itemId: number;
  name: string;
  emoji: string;
  image: string | null;
  price: number;
  qty: number;
  isVeg: boolean;
};

export type CartState = {
  storeId: number | null;
  storeName: string;
  storeEmoji: string;
  storeSlug: string;
  lines: CartLine[];
  coupon: { code: string; discount: number } | null;
};

const EMPTY: CartState = {
  storeId: null,
  storeName: "",
  storeEmoji: "🍽️",
  storeSlug: "",
  lines: [],
  coupon: null,
};

const KEY = "foodiescart.cart.v1";

type CartValue = {
  cart: CartState;
  count: number;
  subtotal: number;
  addItem: (store: Store, item: MenuItem, qty?: number) => { startedNew: boolean };
  setQty: (itemId: number, qty: number) => void;
  removeItem: (itemId: number) => void;
  clear: () => void;
  applyCoupon: (code: string, discount: number) => void;
  removeCoupon: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartValue | null>(null);

function load(): CartState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as CartState;
    if (!parsed || !Array.isArray(parsed.lines)) return EMPTY;
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(load);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(cart));
  }, [cart]);

  const addItem = useCallback((store: Store, item: MenuItem, qty = 1) => {
    let startedNew = false;
    setCart((current) => {
      if (current.storeId !== store.id) {
        startedNew = current.lines.length > 0 || current.storeId !== null;
        return {
          storeId: store.id,
          storeName: store.name,
          storeEmoji: store.emoji,
          storeSlug: store.accent,
          lines: [
            {
              itemId: item.id,
              name: item.name,
              emoji: item.emoji,
              image: item.image ?? null,
              price: item.price,
              qty,
              isVeg: item.is_veg === 1,
            },
          ],
          coupon: null,
        };
      }

      const existing = current.lines.find((line) => line.itemId === item.id);
      const lines = existing
        ? current.lines.map((line) =>
            line.itemId === item.id ? { ...line, qty: Math.min(20, line.qty + qty) } : line,
          )
        : [
            ...current.lines,
            {
              itemId: item.id,
              name: item.name,
              emoji: item.emoji,
              image: item.image ?? null,
              price: item.price,
              qty,
              isVeg: item.is_veg === 1,
            },
          ];
      return { ...current, lines, coupon: null };
    });
    return { startedNew };
  }, []);

  const setQty = useCallback((itemId: number, qty: number) => {
    setCart((current) => {
      const lines =
        qty <= 0
          ? current.lines.filter((line) => line.itemId !== itemId)
          : current.lines.map((line) =>
              line.itemId === itemId ? { ...line, qty: Math.min(20, qty) } : line,
            );
      if (lines.length === 0) return { ...EMPTY };
      return { ...current, lines };
    });
  }, []);

  const removeItem = useCallback((itemId: number) => {
    setCart((current) => {
      const lines = current.lines.filter((line) => line.itemId !== itemId);
      return lines.length === 0 ? { ...EMPTY } : { ...current, lines };
    });
  }, []);

  const clear = useCallback(() => setCart({ ...EMPTY }), []);
  const applyCoupon = useCallback(
    (code: string, discount: number) => setCart((c) => ({ ...c, coupon: { code, discount } })),
    [],
  );
  const removeCoupon = useCallback(() => setCart((c) => ({ ...c, coupon: null })), []);

  const count = useMemo(() => cart.lines.reduce((sum, line) => sum + line.qty, 0), [cart.lines]);
  const subtotal = useMemo(
    () => cart.lines.reduce((sum, line) => sum + line.price * line.qty, 0),
    [cart.lines],
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        count,
        subtotal,
        addItem,
        setQty,
        removeItem,
        clear,
        applyCoupon,
        removeCoupon,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
