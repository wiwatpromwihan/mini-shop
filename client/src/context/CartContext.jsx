import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch } from '../api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const applyCart = useCallback((data) => {
    setItems(data?.items || []);
    setTotal(Number(data?.total || 0));
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/cart');
      applyCart(data);
    } finally {
      setLoading(false);
    }
  }, [user, applyCart]);

  useEffect(() => {
    refreshCart().catch(() => {});
  }, [refreshCart]);

  const addToCart = useCallback(
    async (productId, quantity = 1) => {
      const data = await apiFetch('/cart/items', {
        method: 'POST',
        body: { productId, quantity },
      });
      applyCart(data);
    },
    [applyCart]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      const data = await apiFetch(`/cart/items/${productId}`, {
        method: 'PATCH',
        body: { quantity },
      });
      applyCart(data);
    },
    [applyCart]
  );

  const removeItem = useCallback(
    async (productId) => {
      const data = await apiFetch(`/cart/items/${productId}`, {
        method: 'DELETE',
      });
      applyCart(data);
    },
    [applyCart]
  );

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        total,
        itemCount,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
