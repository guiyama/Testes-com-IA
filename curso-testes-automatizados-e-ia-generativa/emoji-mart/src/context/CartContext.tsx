import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartContextType, CartItem, Emoji } from '../types';

const CartContext = createContext<CartContextType | undefined>(undefined);
const cartStorageKey = 'emoji-mart-cart';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isEmoji = (value: unknown): value is Emoji =>
  isRecord(value) &&
  typeof value.id === 'string' &&
  typeof value.symbol === 'string' &&
  typeof value.name === 'string' &&
  typeof value.description === 'string' &&
  typeof value.price === 'number' &&
  typeof value.category === 'string';

const isCartItem = (value: unknown): value is CartItem =>
  isRecord(value) &&
  isEmoji(value.emoji) &&
  typeof value.quantity === 'number' &&
  Number.isInteger(value.quantity) &&
  value.quantity > 0;

const restoreCart = (): CartItem[] => {
  try {
    const storedCart = window.localStorage.getItem(cartStorageKey);
    if (storedCart === null) return [];

    const parsedCart: unknown = JSON.parse(storedCart);
    if (Array.isArray(parsedCart) && parsedCart.every(isCartItem)) return parsedCart;
    console.error('Invalid cart data in local storage; starting with an empty cart.');
  } catch (error) {
    console.error('Could not restore cart data from local storage.', error);
  }

  return [];
};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(restoreCart);

  useEffect(() => {
    window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  }, [cart]);

  const addToCart = (emoji: Emoji) => {
    setCart(currentCart => {
      const existingItem = currentCart.find(item => item.emoji.id === emoji.id);
      if (existingItem) {
        return currentCart.map(item =>
          item.emoji.id === emoji.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...currentCart, { emoji, quantity: 1 }];
    });
  };

  const removeFromCart = (emojiId: string) => {
    setCart(currentCart => currentCart.filter(item => item.emoji.id !== emojiId));
  };

  const updateQuantity = (emojiId: string, quantity: number) => {
    setCart(currentCart =>
      currentCart.map(item =>
        item.emoji.id === emojiId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const total = cart.reduce(
    (sum, item) => sum + item.emoji.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}