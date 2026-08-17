import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../lib/api";
import { toast } from "sonner";

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [cart, setCart] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sc_cart") || "[]"); } catch { return []; }
  });

  useEffect(() => {
    api.get("/settings").then((r) => setSettings(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    localStorage.setItem("sc_cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (item, qty = 1, silent = false) => {
    setCart((prev) => {
      const key = item.product_id + (item.variation_id || "");
      const existing = prev.find((c) => c.product_id + (c.variation_id || "") === key);
      if (existing) {
        return prev.map((c) =>
          c.product_id + (c.variation_id || "") === key ? { ...c, qty: Math.min(c.qty + qty, c.max_qty || 99) } : c
        );
      }
      return [...prev, { ...item, qty }];
    });
    if (!silent) toast.success(`${item.name} added to cart`);
  };

  const updateQty = (idx, qty) => {
    setCart((prev) => prev.map((c, i) => (i === idx ? { ...c, qty: Math.max(1, qty) } : c)));
  };

  const removeFromCart = (idx) => setCart((prev) => prev.filter((_, i) => i !== idx));
  const clearCart = () => setCart([]);

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const count = cart.reduce((s, c) => s + c.qty, 0);

  return (
    <StoreContext.Provider value={{ settings, setSettings, cart, addToCart, updateQty, removeFromCart, clearCart, subtotal, count }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
