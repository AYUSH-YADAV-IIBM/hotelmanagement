import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [tableCode, setTableCode] = useState('T-01');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const addItem = (entry) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.cartKey === entry.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === entry.cartKey
            ? {
                ...i,
                quantity: i.quantity + entry.quantity,
                total: i.total + entry.total,
              }
            : i
        );
      }
      return [...prev, entry];
    });
  };

  const updateQuantity = (cartKey, delta) => {
    setItems((prev) =>
      prev
        .map((entry) => {
          if (entry.cartKey !== cartKey) return entry;
          const nextQty = entry.quantity + delta;
          if (nextQty <= 0) return null;
          return {
            ...entry,
            quantity: nextQty,
            total: entry.unitPrice * nextQty,
          };
        })
        .filter(Boolean)
    );
  };

  const removeItem = (cartKey) => {
    setItems((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalAmount = items.reduce((sum, entry) => sum + entry.total, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        tableCode,
        setTableCode,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
