import React, { useState, useEffect, useCallback } from 'react';
import { CartContext, useAuth, useModal } from './contexts';
import { apiFetch } from '../utils/api';

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const { showPopup, showToast } = useModal();
  const storageKey = user?._id ? `cartItems_${user._id}` : 'cartItems_guest';
  const couponStorageKey = user?._id ? `cartCoupon_${user._id}` : 'cartCoupon_guest';

  const [cartItems, setCartItems] = useState(() => {
    try {
      const localData = localStorage.getItem(storageKey);
      return localData ? JSON.parse(localData) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const raw = sessionStorage.getItem(couponStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const localData = localStorage.getItem(storageKey);
      setCartItems(localData ? JSON.parse(localData) : []);
    } catch {
      setCartItems([]);
    }
    try {
      const rawCoupon = sessionStorage.getItem(couponStorageKey);
      setAppliedCoupon(rawCoupon ? JSON.parse(rawCoupon) : null);
    } catch {
      setAppliedCoupon(null);
    }
  }, [storageKey, couponStorageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(cartItems));
  }, [cartItems, storageKey]);

  useEffect(() => {
    if (appliedCoupon) {
      sessionStorage.setItem(couponStorageKey, JSON.stringify(appliedCoupon));
    } else {
      sessionStorage.removeItem(couponStorageKey);
    }
  }, [appliedCoupon, couponStorageKey]);

  const syncCartWithServer = useCallback(async () => {
    if (cartItems.length === 0) return;
    try {
      const latestPlants = await apiFetch('/api/plants');
      if (!Array.isArray(latestPlants)) return;

      const plantMap = new Map(latestPlants.map((p) => [p._id, p]));
      const notices = [];
      let changed = false;

      const nextItems = [];
      for (const item of cartItems) {
        const fresh = plantMap.get(item._id);
        if (!fresh || fresh.stock <= 0) {
          changed = true;
          notices.push(`${item.name} is no longer in stock and was removed.`);
          continue;
        }

        const clampedQty = Math.min(item.quantity, fresh.stock);
        if (clampedQty !== item.quantity) {
          changed = true;
          notices.push(`${fresh.name} quantity adjusted to ${clampedQty} (available stock).`);
        } else if (fresh.price !== item.price || fresh.stock !== item.stock) {
          changed = true;
        }

        nextItems.push({ ...fresh, quantity: clampedQty });
      }

      if (changed) {
        setCartItems(nextItems);
        if (notices.length > 0) {
          showToast({
            title: 'Bag Updated',
            message: notices[0],
            type: 'info',
          });
        }
      }
    } catch {
      // Ignore silent sync failures when offline
    }
  }, [cartItems, showToast]);

  const addToCart = useCallback((plant, quantityToAdd = 1) => {
    if (!user) {
      showPopup({
        title: 'Sign In Required',
        message: 'Please sign in to add plants to your shopping bag.',
        type: 'error',
      });
      return false;
    }

    if (plant.stock === 0) {
      showToast({
        title: 'Out of Stock',
        message: `${plant.name} is currently sold out.`,
        type: 'error',
      });
      return false;
    }

    const existing = cartItems.find((item) => item._id === plant._id);
    const maxStock = typeof plant.stock === 'number' ? plant.stock : Infinity;
    const currentQty = existing ? existing.quantity : 0;
    const desiredQty = currentQty + quantityToAdd;

    if (desiredQty > maxStock) {
      showToast({
        title: 'Stock Limit Reached',
        message: `Only ${maxStock} unit${maxStock === 1 ? '' : 's'} of ${plant.name} available.`,
        type: 'error',
      });
      return false;
    }

    if (existing) {
      setCartItems((prev) =>
        prev.map((item) =>
          item._id === plant._id ? { ...item, ...plant, quantity: item.quantity + quantityToAdd } : item
        )
      );
      showToast({
        title: 'Bag Updated',
        message: `${plant.name} quantity updated to ${desiredQty}.`,
        type: 'success',
      });
    } else {
      setCartItems((prev) => [...prev, { ...plant, quantity: quantityToAdd }]);
      showToast({
        title: 'Added to Bag',
        message: `${plant.name} has been added to your shopping bag.`,
        type: 'success',
      });
    }
    return true;
  }, [user, cartItems, showPopup, showToast]);

  const removeFromCart = useCallback((plantId) => {
    setCartItems((prev) => prev.filter((item) => item._id !== plantId));
  }, []);

  const updateQuantity = useCallback((plantId, newQuantity) => {
    if (newQuantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item._id !== plantId));
      return;
    }

    setCartItems((prev) =>
      prev.map((item) => {
        if (item._id !== plantId) return item;
        const maxStock = typeof item.stock === 'number' ? item.stock : Infinity;
        if (newQuantity > maxStock) {
          showToast({
            title: 'Stock Limit Reached',
            message: `Only ${maxStock} unit${maxStock === 1 ? '' : 's'} of ${item.name} available.`,
            type: 'error',
          });
          return { ...item, quantity: maxStock };
        }
        return { ...item, quantity: newQuantity };
      })
    );
  }, [showToast]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setAppliedCoupon(null);
  }, []);

  const applyCoupon = useCallback(async (code, subtotal) => {
    const res = await apiFetch('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
    setAppliedCoupon({
      code: res.code,
      discountPercent: res.discountPercent,
      minOrderAmount: res.minOrderAmount || 0,
      expiresAt: res.expiresAt || null,
    });
    return res;
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        appliedCoupon,
        addToCart,
        removeFromCart,
        clearCart,
        updateQuantity,
        syncCartWithServer,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
