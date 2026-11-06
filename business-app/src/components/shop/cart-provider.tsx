"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { z } from "zod";
import { OrderItemRequestSchema } from "@/lib/api/schemas";
import type { OrderItemRequest } from "@/lib/api/types";
import { changeCart } from "@/lib/shop/model";

// Demo variant IDs can refer to different products in the real database.
const key =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_API_MOCKING === "enabled"
    ? "fieldwork.cart.mock.v1"
    : "fieldwork.cart.api.v1";
type CartContextValue = {
  items: OrderItemRequest[];
  change: (variantId: number, quantity: number, stock: number) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<OrderItemRequest[]>(() => {
    try {
      const stored = z
        .array(OrderItemRequestSchema)
        .max(100)
        .parse(JSON.parse(localStorage.getItem(key) || "[]"));
      return new Set(stored.map((item) => item.variantId)).size ===
        stored.length
        ? stored
        : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      /* Shopping still works when storage is unavailable. */
    }
  }, [items]);

  function change(variantId: number, quantity: number, stock: number) {
    const next = changeCart(items, variantId, quantity, stock);
    setItems(next);
  }

  return (
    <CartContext.Provider value={{ items, change, clear: () => setItems([]) }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("CartProvider is required.");
  return context;
}
